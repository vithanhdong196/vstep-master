/* ============================================================================
 * VSTEP Master — Official MOET Scoring Engine & Rubric / Gemini AI Evaluator
 * ============================================================================ */

window.VstepScoring = (function () {
  /**
   * Official VSTEP / MOET rounding to nearest 0.5:
   * .00 - .24 -> .0
   * .25 - .74 -> .5
   * .75 - .99 -> +1.0
   */
  function roundHalf(value) {
    if (typeof value !== "number" || Number.isNaN(value)) return 0;
    const clamped = Math.max(0, Math.min(10, value));
    const whole = Math.floor(clamped);
    const frac = clamped - whole;
    if (frac < 0.25) return whole;
    if (frac < 0.75) return whole + 0.5;
    return Math.min(10, whole + 1);
  }

  function getBandInfo(overallRounded) {
    if (overallRounded >= 8.5) {
      return { level: "C1", bac: "Bậc 5", badgeClass: "badge-c1", desc: "Sử dụng ngôn ngữ thành thạo, linh hoạt học thuật" };
    }
    if (overallRounded >= 6.0) {
      return { level: "B2", bac: "Bậc 4", badgeClass: "badge-b2", desc: "Đạt chuẩn đầu ra Thạc sĩ / Giáo viên chuyên môn" };
    }
    if (overallRounded >= 4.0) {
      return { level: "B1", bac: "Bậc 3", badgeClass: "badge-b1", desc: "Đạt chuẩn đầu ra Đại học / Đầu vào Cao học" };
    }
    return { level: "Dưới B1", bac: "Dưới Bậc 3", badgeClass: "badge-danger", desc: "Chưa đủ điều kiện cấp chứng chỉ VSTEP" };
  }

  function computeOverall(scores) {
    const L = Number(scores.listening || 0);
    const R = Number(scores.reading || 0);
    const W = Number(scores.writing || 0);
    const S = Number(scores.speaking || 0);
    const raw = (L + R + W + S) / 4;
    const rounded = roundHalf(raw);
    return {
      raw: Math.round(raw * 100) / 100,
      rounded,
      band: getBandInfo(rounded)
    };
  }

  function scoreObjective(correct, total) {
    if (!total) return 0;
    const raw = (correct / total) * 10;
    return roundHalf(raw);
  }

  function countWords(text) {
    const trimmed = (text || "").trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }

  /* Smart local rubric evaluator for Writing (works 100% offline) */
  function evaluateWritingLocal(text, taskItem) {
    const clean = (text || "").trim();
    const words = countWords(clean);
    const minWords = taskItem.minWords || (taskItem.part === "Task 2" ? 250 : 120);
    const paragraphs = clean ? clean.split(/\n\s*\n/).filter(p => p.trim().length > 0).length : 0;
    const sentences = clean ? clean.split(/[.!?]+/).filter(s => s.trim().length > 2).length : 0;
    const avgWordsPerSentence = sentences ? words / sentences : 0;

    const lower = clean.toLowerCase();
    const tokens = (lower.match(/[a-z']+/g) || []);
    const uniqueTokens = new Set(tokens);
    const lexicalRatio = tokens.length ? uniqueTokens.size / tokens.length : 0;

    const linkers = [
      "firstly", "secondly", "finally", "moreover", "furthermore", "however",
      "therefore", "consequently", "although", "in addition", "on the one hand",
      "on the other hand", "for example", "for instance", "in conclusion",
      "overall", "as a result", "because", "while", "since", "besides", "meanwhile"
    ];
    const usedLinkers = linkers.filter(l => lower.includes(l));

    const contractions = lower.match(/\b(don't|can't|won't|isn't|aren't|doesn't|didn't|i'm|it's|we're|they're)\b/g) || [];
    const isFormal = (taskItem.topic || "").toLowerCase().includes("formal") || taskItem.part === "Task 2";
    const isTask1 = (taskItem.part || "").toLowerCase().includes("task 1");

    // Task Fulfillment (highest weight in VSTEP Writing rubric per ZIM.vn ~40-50%)
    let tf = 4;
    if (words >= minWords * 1.15) tf = 8.5;
    else if (words >= minWords) tf = 7.5;
    else if (words >= minWords * 0.8) tf = 6.0;
    else if (words >= minWords * 0.5) tf = 4.5;
    else if (words >= 20) tf = 3.0;
    else tf = 1.0;

    // Register & structure checks
    const hasFormalSalutation = /\b(dear sir|dear madam|dear mr\.|dear ms\.|dear course|dear hotel|dear director|dear hiring|dear admissions|dear building|dear customer)/i.test(clean);
    const hasFormalSignoff = /\b(yours faithfully|yours sincerely|sincerely yours|best regards)\b/i.test(clean);
    const hasInformalSalutation = /\b(hi |hello |dear [a-z]+,)/i.test(clean);
    const hasInformalSignoff = /\b(best wishes|best,|warmly|love,|cheers,|take care)\b/i.test(clean);

    if (isFormal && contractions.length > 1) tf -= 0.5;
    if (isTask1 && isFormal && words >= 60 && (!hasFormalSalutation || !hasFormalSignoff)) tf -= 0.5;
    if (isTask1 && !isFormal && words >= 60 && (!hasInformalSalutation || !hasInformalSignoff)) tf -= 0.5;

    // Organization
    let org = 4;
    if (paragraphs >= 4 && usedLinkers.length >= 4) org = 8.5;
    else if (paragraphs >= 3 && usedLinkers.length >= 3) org = 7.5;
    else if (paragraphs >= 2 && usedLinkers.length >= 2) org = 6.0;
    else if (paragraphs >= 1 && words >= 50) org = 4.5;
    else org = 2.0;

    // Vocabulary
    let voc = 4;
    if (words >= 80) {
      if (lexicalRatio >= 0.62) voc = 8.5;
      else if (lexicalRatio >= 0.52) voc = 7.0;
      else if (lexicalRatio >= 0.44) voc = 6.0;
      else voc = 5.0;
    } else if (words >= 20) {
      voc = 3.5;
    } else {
      voc = 1.5;
    }

    // Grammar
    let gram = 4;
    if (words >= 80) {
      if (avgWordsPerSentence >= 15 && avgWordsPerSentence <= 26) gram = 8.0;
      else if (avgWordsPerSentence >= 11 && avgWordsPerSentence <= 30) gram = 7.0;
      else gram = 5.5;
      if (clean.includes("because") || clean.includes("which") || clean.includes("although") || clean.includes("if ")) {
        gram += 0.5;
      }
    } else if (words >= 20) {
      gram = 3.5;
    } else {
      gram = 1.5;
    }

    // Weighted overall (Task Fulfillment ~40%, Organization 20%, Vocabulary 20%, Grammar 20%)
    const total = roundHalf(tf * 0.4 + org * 0.2 + voc * 0.2 + gram * 0.2);
    const tips = [];
    if (words < minWords) {
      tips.push(`Cần viết thêm ít nhất ${minWords - words} từ để đạt ngưỡng tối thiểu ${minWords} từ.`);
    } else {
      tips.push(`Đạt yêu cầu độ dài (${words}/${minWords} từ).`);
    }
    if (isTask1) {
      if (isFormal) {
        if (!hasFormalSalutation) tips.push("Thiếu lời chào trang trọng (VD: Dear Sir/Madam, hoặc Dear Mr./Ms. [Họ],).");
        if (!hasFormalSignoff) tips.push("Thiếu kết thư trang trọng (VD: Yours faithfully, / Yours sincerely,).");
      } else {
        if (!hasInformalSalutation) tips.push("Nên mở thư thân mật rõ ràng (VD: Hi [Tên], / Dear [Tên],).");
        if (!hasInformalSignoff) tips.push("Nên thêm kết thư thân mật (VD: Best wishes, / Cheers, / Take care,).");
      }
    } else {
      if (paragraphs < 4) {
        tips.push("Task 2 chuẩn gồm 4 đoạn rõ ràng: Mở bài (30–40 từ) → Thân bài 1 (80–100 từ) → Thân bài 2 (80–100 từ) → Kết bài (30–40 từ).");
      }
    }
    if (usedLinkers.length < 3) {
      tips.push("Hãy bổ sung thêm từ nối (However, Furthermore, Consequently, For instance...) để tăng điểm Organization.");
    } else {
      tips.push(`Đã sử dụng tốt ${usedLinkers.length} từ/cụm nối: ${usedLinkers.slice(0, 5).join(", ")}.`);
    }
    if (isFormal && contractions.length > 0) {
      tips.push(`Phát hiện ${contractions.length} dạng viết tắt (${[...new Set(contractions)].join(", ")}) — nên viết đầy đủ trong văn phong trang trọng.`);
    }
    if (lexicalRatio < 0.5 && words >= 80) {
      tips.push("Độ đa dạng từ vựng còn lặp. Thử paraphrase các từ khóa chính bằng từ đồng nghĩa.");
    }

    // British vs American English spelling consistency check (VSTEP accepts both, rewards consistency)
    const spellingPairs = [
      ["colour", "color"], ["favour", "favor"], ["behaviour", "behavior"],
      ["centre", "center"], ["programme", "program"], ["analyse", "analyze"],
      ["organise", "organize"], ["recognise", "recognize"], ["realise", "realize"],
      ["travelling", "traveling"], ["cancelled", "canceled"], ["neighbour", "neighbor"],
      ["labour", "labor"], ["organisation", "organization"], ["globalisation", "globalization"]
    ];
    const usedUk = [];
    const usedUs = [];
    spellingPairs.forEach(([uk, us]) => {
      if (new RegExp(`\\b${uk}\\b`, "i").test(clean)) usedUk.push(uk);
      if (new RegExp(`\\b${us}\\b`, "i").test(clean)) usedUs.push(us);
    });
    if (usedUk.length && usedUs.length) {
      tips.push(`Chính tả đang pha trộn Anh – Anh (${usedUk.join(", ")}) và Anh – Mỹ (${usedUs.join(", ")}). VSTEP chấp nhận cả hai nhưng nên giữ nhất quán 1 chuẩn trong cùng bài viết.`);
    } else if (usedUk.length) {
      tips.push(`Điểm cộng: Bạn đang dùng nhất quán chính tả Anh – Anh (${usedUk.join(", ")}).`);
    } else if (usedUs.length) {
      tips.push(`Điểm cộng: Bạn đang dùng nhất quán chính tả Anh – Mỹ (${usedUs.join(", ")}).`);
    }

    return {
      source: "local-rubric",
      overall: total,
      band: getBandInfo(total),
      criteria: [
        { name: "Task Fulfillment (~40–50%)", score: roundHalf(tf) },
        { name: "Organization", score: roundHalf(org) },
        { name: "Vocabulary", score: roundHalf(voc) },
        { name: "Grammar", score: roundHalf(gram) }
      ],
      stats: { words, minWords, paragraphs, sentences, avgWordsPerSentence: Math.round(avgWordsPerSentence * 10) / 10, uniqueRatio: Math.round(lexicalRatio * 100) },
      feedback: tips
    };
  }

  /* Smart local rubric evaluator for Speaking */
  function evaluateSpeakingLocal(transcript, durationSec, item) {
    const clean = (transcript || "").trim();
    const words = countWords(clean);
    const mins = Math.max(0.25, (durationSec || 60) / 60);
    const wpm = words ? Math.round(words / mins) : 0;
    const lower = clean.toLowerCase();
    const fillers = (lower.match(/\b(um|uh|er|ah|like|you know)\b/g) || []).length;
    const markers = ["firstly", "secondly", "finally", "moreover", "however", "in my opinion", "for example", "because", "on the other hand", "actually", "overall"];
    const usedMarkers = markers.filter(m => lower.includes(m));
    const uniqueCount = new Set(lower.match(/[a-z']+/g) || []).size;

    let flu = words >= 120 ? 7.5 : words >= 60 ? 6.0 : words >= 25 ? 4.5 : 3.0;
    if (wpm >= 100 && wpm <= 165) flu += 0.5;
    if (fillers >= 5) flu -= 1.0;

    const voc = uniqueCount >= 90 ? 8.0 : uniqueCount >= 55 ? 7.0 : uniqueCount >= 30 ? 5.5 : 3.5;
    const gram = words >= 90 ? 7.0 : words >= 45 ? 5.5 : 4.0;
    const org = usedMarkers.length >= 3 ? 8.0 : usedMarkers.length >= 2 ? 6.5 : 5.0;
    const pron = words >= 40 ? 6.5 : 5.0; // Heuristic baseline without acoustic engine

    const overall = roundHalf((flu + voc + gram + org + pron) / 5);
    const tips = [];
    if (words === 0) {
      tips.push("Chưa có transcript ghi âm. Bạn có thể nói trực tiếp khi bật mic (trình duyệt hỗ trợ SpeechRecognition) hoặc dán nội dung để tự đánh giá.");
    } else {
      tips.push(`Tốc độ nói ước tính: ~${wpm} từ/phút (${words} từ). Mức tự nhiên lý tưởng: 110–150 từ/phút.`);
    }
    if (fillers > 2) tips.push(`Có khoảng ${fillers} từ đệm (um/uh/like...). Hãy tập dừng ngắn tự nhiên thay vì lặp từ đệm.`);
    if (usedMarkers.length < 2) tips.push("Nên thêm từ nối tổ chức ý: First of all, On the other hand, In my opinion, For example...");
    else tips.push(`Đã dùng các cụm liên kết tốt: ${usedMarkers.slice(0, 4).join(", ")}.`);
    tips.push("Lưu ý: Điểm Phát âm (Pronunciation) ở chế độ offline chỉ là ước tính; hãy nghe lại bản ghi âm để tự kiểm tra âm cuối và trọng âm.");

    return {
      source: "local-rubric",
      overall,
      band: getBandInfo(overall),
      criteria: [
        { name: "Grammar Range & Accuracy", score: roundHalf(gram) },
        { name: "Lexical Resource", score: roundHalf(voc) },
        { name: "Pronunciation", score: roundHalf(pron) },
        { name: "Fluency & Coherence", score: roundHalf(flu) },
        { name: "Content & Organisation", score: roundHalf(org) }
      ],
      stats: { words, wpm, fillers },
      feedback: tips
    };
  }

  /* Optional Gemini API grading for Writing */
  async function gradeWritingWithGemini(text, taskItem, apiKey, model) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model || "gemini-2.5-flash")}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const systemPrompt =
      `You are an official VSTEP (B1-B2-C1) examiner. Grade the following ${taskItem.part} response strictly on a 0-10 scale (0.5 increments) using the 4 VSTEP criteria: Task Fulfillment, Organization, Vocabulary, Grammar. ` +
      `Return ONLY valid JSON with this exact shape:\n` +
      `{"overall":7.0,"criteria":[{"name":"Task Fulfillment","score":7.0},{"name":"Organization","score":7.0},{"name":"Vocabulary","score":7.0},{"name":"Grammar","score":7.0}],"feedback":["Vietnamese bullet 1","Vietnamese bullet 2","Vietnamese bullet 3"],"upgradedSample":"Short improved excerpt in English"}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          role: "user",
          parts: [{ text: `${systemPrompt}\n\nPROMPT:\n${taskItem.prompt}\n\nSTUDENT RESPONSE:\n${text}` }]
        }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.2 }
      })
    });
    if (!res.ok) throw new Error(`Gemini API lỗi (${res.status}). Đã chuyển sang chấm nội bộ.`);
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const parsed = JSON.parse(rawText);
    const overall = roundHalf(Number(parsed.overall || 0));
    return {
      source: "gemini-ai",
      overall,
      band: getBandInfo(overall),
      criteria: Array.isArray(parsed.criteria) ? parsed.criteria : [],
      stats: { words: countWords(text), minWords: taskItem.minWords || 120 },
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : [],
      upgradedSample: parsed.upgradedSample || ""
    };
  }

  /* Optional Gemini API Question Generator */
  async function generateQuestionWithGemini(skill, part, level, topic, apiKey, model) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model || "gemini-2.5-flash")}:generateContent?key=${encodeURIComponent(apiKey)}`;
    let schemaHint = "";
    if (skill === "reading") {
      schemaHint = `{"title":"Vietnamese short title","topic":"${topic}","passage":["para 1","para 2","para 3"],"questions":[{"stem":"...","options":["A","B","C","D"],"answer":0,"explanation":"Vietnamese explanation"}]}`;
    } else if (skill === "listening") {
      schemaHint = `{"title":"Vietnamese short title","topic":"${topic}","accent":"en-US","script":"English spoken script","questions":[{"stem":"...","options":["A","B","C","D"],"answer":0,"explanation":"Vietnamese explanation"}]}`;
    } else if (skill === "writing") {
      schemaHint = `{"title":"Vietnamese short title","topic":"${topic}","minWords":${part === "Task 2" ? 250 : 120},"prompt":"English prompt","checklist":["Vietnamese point 1","Vietnamese point 2"],"sample":"Full model response in English"}`;
    } else {
      schemaHint = `{"title":"Vietnamese short title","topic":"${topic}","situation":"Situation text for Part 2 or null","topicMain":"Main topic for Part 3 or null","branches":["b1","b2","b3"],"followUps":["q1","q2"],"prompts":["q1","q2","q3"],"sample":"Model speaking response in English"}`;
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          role: "user",
          parts: [{ text: `Create 1 authentic Vietnamese VSTEP (${level}) exam item for ${skill} ${part} on topic "${topic}". Return ONLY valid JSON matching: ${schemaHint}` }]
        }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.7 }
      })
    });
    if (!res.ok) throw new Error(`Gemini API lỗi (${res.status})`);
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    return JSON.parse(rawText);
  }

  return {
    roundHalf,
    getBandInfo,
    computeOverall,
    scoreObjective,
    countWords,
    evaluateWritingLocal,
    evaluateSpeakingLocal,
    gradeWritingWithGemini,
    generateQuestionWithGemini
  };
})();
