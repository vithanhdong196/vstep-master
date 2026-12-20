/* ============================================================================
 * VSTEP Master — Unified Cross-Platform High-Clarity TTS Adapter (v4.2.0)
 * - Uses native Android/iOS Capacitor TextToSpeech inside APK
 * - Prefers clearest high-quality en-US & en-GB voices (Google Speech / Neural)
 * - Randomly rotates distinct male & female voices across exam items
 * - Splits Part 2 dialogues ("Man:" / "Woman:") into 2 distinct voices/pitches
 * - Uses clear exam-room pacing (default rate 0.88 on Android)
 * ============================================================================ */

window.VstepTTS = (function () {
  let cachedNativeVoices = [];
  let voicesLoaded = false;
  let lastVoiceIdx = -1;

  function getNativePlugin() {
    try {
      return window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TextToSpeech
        ? window.Capacitor.Plugins.TextToSpeech
        : null;
    } catch (_) {
      return null;
    }
  }

  function isSupported() {
    return !!getNativePlugin() || ("speechSynthesis" in window);
  }

  function isNative() {
    return !!getNativePlugin();
  }

  /* Heuristic quality scorer: higher = clearer, more natural exam-style voice */
  function scoreVoiceQuality(v) {
    const id = `${v.voiceURI || ""} ${v.name || ""}`.toLowerCase();
    let score = 0;
    // Penalize clearly robotic / compact / offline legacy synthesizers
    if (/(espeak|pico|flite|compact|bad|robot|eloquence)/.test(id)) score -= 50;
    // Strongly reward neural / natural / network / enhanced voices
    if (/(neural|natural|wavenet|enhanced|premium|online|network)/.test(id)) score += 40;
    // Reward well-known Google Speech Services clear English voices (US/GB)
    if (/(en-us-x-|en-gb-x-|google)/.test(id)) score += 25;
    if (/(sfg|tpd|tpc|iom|iol|fis|rjs|gbc|gbd|gbg|gba|samantha|daniel|karen|serena|aria|jenny|guy|ryan|libby|sonia)/.test(id)) score += 18;
    // Prefer exact en-US / en-GB over other regional variants
    const lang = (v.lang || "").toLowerCase();
    if (lang.startsWith("en-us") || lang.startsWith("en-gb")) score += 15;
    else if (lang.startsWith("en")) score += 3;
    else score -= 100;
    return score;
  }

  function guessGender(v) {
    const id = `${v.voiceURI || ""} ${v.name || ""}`.toLowerCase();
    if (/(female|woman|sfg|tpc|iol|fis|gba|gbc|samantha|karen|serena|aria|jenny|libby|sonia|victoria|kate|susan|zira|hazel)/.test(id)) return "female";
    if (/(male|man|tpd|iom|rjs|gbd|gbg|daniel|guy|ryan|david|george|mark|oliver|thomas)/.test(id)) return "male";
    return "unknown";
  }

  async function ensureNativeVoices() {
    const native = getNativePlugin();
    if (!native) return [];
    if (voicesLoaded && cachedNativeVoices.length) return cachedNativeVoices;
    try {
      const res = await native.getSupportedVoices();
      const all = (res && Array.isArray(res.voices)) ? res.voices : [];
      const english = all
        .map((v, idx) => ({ ...v, _origIndex: idx, _score: scoreVoiceQuality(v), _gender: guessGender(v) }))
        .filter(v => v._score > -20)
        .sort((a, b) => b._score - a._score);
      // Keep top 8 clearest voices for rich variety without picking low-quality ones
      cachedNativeVoices = english.slice(0, 8);
      voicesLoaded = true;
    } catch (_) {
      cachedNativeVoices = [];
    }
    return cachedNativeVoices;
  }

  function pickVoice(pool, langPref, roleGender) {
    if (!pool || !pool.length) return null;
    const normPref = (langPref || "").toLowerCase().slice(0, 5);
    let candidates = pool;

    // Filter by requested accent (en-US / en-GB) if available
    const accentMatch = candidates.filter(v => (v.lang || "").toLowerCase().startsWith(normPref));
    if (accentMatch.length) candidates = accentMatch;

    // Filter by requested gender (male / female) if specified (e.g. dialogue speaker)
    if (roleGender === "male" || roleGender === "female") {
      const gMatch = candidates.filter(v => v._gender === roleGender);
      if (gMatch.length) return gMatch[Math.floor(Math.random() * gMatch.length)];
    }

    // Otherwise randomly pick a different voice than the previous clip
    if (candidates.length === 1) return candidates[0];
    let idx = Math.floor(Math.random() * candidates.length);
    if (candidates.length > 1 && idx === lastVoiceIdx) {
      idx = (idx + 1) % candidates.length;
    }
    lastVoiceIdx = idx;
    return candidates[idx];
  }

  /* Split multi-speaker Part 2 scripts like "Woman: ... Man: ..." into segments */
  function parseDialogueSegments(text) {
    const hasLabels = /(?:^|\n|\s)(Woman|Man|Female|Male)\s*:/i.test(text);
    if (!hasLabels) return [{ role: "auto", text }];
    const parts = text.split(/(?=(?:Woman|Man|Female|Male)\s*:)/i).map(s => s.trim()).filter(Boolean);
    return parts.map(p => {
      const m = p.match(/^(Woman|Man|Female|Male)\s*:\s*([\s\S]+)$/i);
      if (!m) return { role: "auto", text: p };
      const role = /woman|female/i.test(m[1]) ? "female" : "male";
      return { role, text: m[2].trim() };
    });
  }

  function stop() {
    const native = getNativePlugin();
    if (native) {
      try { native.stop(); } catch (_) {}
    }
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
  }

  function speakNativeSegment(native, segText, lang, rate, voiceObj, role) {
    const pitch = role === "male" ? 0.90 : role === "female" ? 1.06 : 1.0;
    const opts = {
      text: segText,
      lang: (voiceObj && voiceObj.lang) || lang || "en-US",
      rate: Math.max(0.6, Math.min(1.4, rate)),
      pitch: voiceObj && voiceObj._gender === role ? 1.0 : pitch,
      volume: 1.0,
      category: "ambient"
    };
    if (voiceObj && typeof voiceObj._origIndex === "number") {
      opts.voice = voiceObj._origIndex;
    }
    return native.speak(opts);
  }

  function speak(text, lang, rate, onEnd) {
    const content = String(text || "").trim();
    if (!content) {
      if (onEnd) onEnd();
      return true;
    }
    const targetLang = lang || "en-US";
    // On Android APK, 1.0 can feel slightly rushed; default to crisp 0.88–0.92 exam pace
    const baseRate = Number(rate) || 0.9;
    const segments = parseDialogueSegments(content);

    // 1. Native Android/iOS Capacitor TextToSpeech plugin (clear, high-quality, random M/F voices!)
    const native = getNativePlugin();
    if (native) {
      const nativeRate = Math.max(0.75, Math.min(1.25, baseRate * 0.94));
      ensureNativeVoices()
        .then(pool => native.stop().catch(() => {}).then(() => pool))
        .then(async pool => {
          const autoVoice = pickVoice(pool, targetLang, null);
          const femaleVoice = pickVoice(pool, targetLang, "female") || autoVoice;
          const maleVoice = pickVoice(pool, targetLang, "male") || autoVoice;
          for (const seg of segments) {
            const v = seg.role === "female" ? femaleVoice : seg.role === "male" ? maleVoice : autoVoice;
            await speakNativeSegment(native, seg.text, targetLang, nativeRate, v, seg.role);
          }
        })
        .then(() => { if (onEnd) onEnd(); })
        .catch(() => { if (onEnd) onEnd(); });
      return true;
    }

    // 2. Web Speech API fallback (desktop Chrome/Edge/Safari/Firefox)
    if (!("speechSynthesis" in window)) {
      return false;
    }
    try { window.speechSynthesis.cancel(); } catch (_) {}
    setTimeout(() => {
      try {
        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
        const rawVoices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
        const scored = rawVoices
          .map(v => ({ raw: v, lang: v.lang, name: v.name, voiceURI: v.voiceURI, _score: scoreVoiceQuality(v), _gender: guessGender(v) }))
          .filter(v => v._score > -20)
          .sort((a, b) => b._score - a._score)
          .slice(0, 8);

        const autoV = pickVoice(scored, targetLang, null);
        const femaleV = pickVoice(scored, targetLang, "female") || autoV;
        const maleV = pickVoice(scored, targetLang, "male") || autoV;

        let idx = 0;
        const playNext = () => {
          if (idx >= segments.length) {
            if (onEnd) onEnd();
            return;
          }
          const seg = segments[idx++];
          const chosen = seg.role === "female" ? femaleV : seg.role === "male" ? maleV : autoV;
          const u = new SpeechSynthesisUtterance(seg.text);
          u.lang = (chosen && chosen.lang) || targetLang;
          u.rate = baseRate;
          if (chosen && chosen.raw) u.voice = chosen.raw;
          u.pitch = seg.role === "male" ? 0.92 : seg.role === "female" ? 1.05 : 1.0;
          u.onend = playNext;
          u.onerror = playNext;
          window.speechSynthesis.speak(u);
        };
        playNext();
      } catch (_) {
        if (onEnd) onEnd();
      }
    }, 80);
    return true;
  }

  return { isSupported, isNative, speak, stop, ensureNativeVoices };
})();
