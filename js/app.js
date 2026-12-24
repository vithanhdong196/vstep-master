/* ============================================================================
 * VSTEP Master — Main Application Controller
 * ============================================================================ */

(function () {
  "use strict";

  const Store = window.VstepStore;
  const Scoring = window.VstepScoring;

  let currentView = "dashboard";
  let studyTab = "a2"; // a2 | B1 | B2 | C1
  let pronGroup = "all"; // all | intro | consonants | vowels | diphthongs
  let activeVideoId = "Qejo8-epylk";
  let bankTab = "sync"; // sync | manage | contribute | generate
  let practiceTab = "full"; // full | single
  let practiceFilter = { skill: "all", level: "all", search: "", limit: 24 };
  let cmsFilter = { skill: "all", status: "all", search: "" };

  // Active exam session state (single skill) & full 4-skill mock test state
  let session = null;
  let mockSession = null;
  let timerInterval = null;
  let mediaRecorder = null;
  let recordedChunks = [];
  let recognition = null;
  let recordedAudioUrl = null;
  let ttsActive = false;

  // Notebook review state
  let flashcardIdx = 0;
  let flashcardFlipped = false;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(iso) {
    if (!iso) return "Chưa có";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString("vi-VN", {
      hour: "2-digit", minute: "2-digit",
      day: "2-digit", month: "2-digit", year: "numeric"
    });
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function skillLabel(skill) {
    const map = { listening: "Listening", reading: "Reading", writing: "Writing", speaking: "Speaking", full: "Full" };
    return map[skill] || skill;
  }

  const SVG_SUN = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
  const SVG_MOON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

  function skillIcon(skill, size = 16) {
    const s = Number(size) || 16;
    const map = {
      listening: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/></svg>`,
      reading: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
      writing: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/></svg>`,
      speaking: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`
    };
    const svg = map[skill] || `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>`;
    return `<span class="skill-inline-icon" aria-hidden="true">${svg}</span>`;
  }

  function levelBadgeClass(level) {
    if (level === "C1") return "badge-c1";
    if (level === "B2") return "badge-b2";
    return "badge-b1";
  }

  function statusBadge(status) {
    if (status === "published") return `<span class="badge badge-success">Đã xuất bản</span>`;
    if (status === "review") return `<span class="badge badge-warning">Chờ duyệt</span>`;
    if (status === "draft") return `<span class="badge badge-neutral">Bản nháp</span>`;
    return `<span class="badge badge-neutral">${esc(status)}</span>`;
  }

  function toast(message, type = "info") {
    const container = $("#toastContainer");
    if (!container) return;
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => { el.remove(); }, 3600);
  }

  function cleanupMediaAndTimers() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    if (typeof part1Timer !== "undefined" && part1Timer) {
      clearInterval(part1Timer);
      part1Timer = null;
    }
    if (typeof part1State !== "undefined") part1State = null;
    stopTts();
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      try { mediaRecorder.stop(); } catch (_) {}
    }
    if (recognition) {
      try { recognition.stop(); } catch (_) {}
      recognition = null;
    }
  }

  function stopTts() {
    if (window.VstepTTS) {
      window.VstepTTS.stop();
    } else if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    ttsActive = false;
  }

  function applyTheme() {
    const theme = Store.getState().settings.theme || "light";
    document.documentElement.setAttribute("data-theme", theme);
    const isDark = theme === "dark";
    const iconSvg = isDark ? SVG_SUN : SVG_MOON;
    if ($("#themeIcon")) $("#themeIcon").innerHTML = iconSvg;
    if ($("#themeLabel")) $("#themeLabel").textContent = isDark ? "Chế độ sáng" : "Chế độ tối";
    if ($("#btnMobileTheme")) $("#btnMobileTheme").innerHTML = iconSvg;
  }

  function toggleTheme() {
    const cur = Store.getState().settings.theme || "light";
    Store.updateSettings({ theme: cur === "dark" ? "light" : "dark" });
    applyTheme();
  }

  function updateSidebarMeta() {
    const st = Store.getState();
    const stats = Store.getStats();
    const fullCount = (window.VSTEP_FULL_EXAMS && Array.isArray(window.VSTEP_FULL_EXAMS.exams)) ? window.VSTEP_FULL_EXAMS.exams.length : 0;
    $("#sidebarBankBadge").textContent = fullCount ? `Ngân hàng v${window.VSTEP_FULL_EXAMS.version}` : `Ngân hàng v${st.bankVersion}`;
    $("#sidebarBankCount").textContent = fullCount ? `${fullCount} đề đầy đủ (100/kỹ năng)` : `${stats.totalPublished} đề/bài sẵn sàng`;
    $("#sidebarLastSync").textContent = st.lastSyncAt
      ? `Đồng bộ: ${formatDate(st.lastSyncAt)}`
      : (stats.hasDemoUpdate ? "Có bản cập nhật đề mới!" : "Đã cập nhật mới nhất");

    const revBadge = $("#navReviewCount");
    if (stats.totalReview > 0) {
      revBadge.textContent = stats.totalReview;
      revBadge.hidden = false;
    } else {
      revBadge.hidden = true;
    }

    const nbBadge = $("#navNotebookCount");
    const bnavDot = $("#bnavNotebookDot");
    if (stats.dueNotebook > 0) {
      nbBadge.textContent = stats.dueNotebook;
      nbBadge.hidden = false;
      if (bnavDot) bnavDot.hidden = false;
    } else {
      nbBadge.hidden = true;
      if (bnavDot) bnavDot.hidden = true;
    }

    $$(".nav-item").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === currentView);
    });

    const primaryBottomViews = new Set(["dashboard", "study", "practice", "notebook"]);
    $$(".bnav-item[data-view]").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === currentView);
    });
    if ($("#btnBottomMore")) {
      $("#btnBottomMore").classList.toggle("active", !primaryBottomViews.has(currentView));
    }
  }

  function navigate(view) {
    if ((session && !session.submitted) || (mockSession && !mockSession.submitted)) {
      if (!confirm("Bạn đang làm bài thi dở. Thoát khỏi phòng thi và bỏ tiến độ hiện tại?")) {
        return;
      }
      cleanupMediaAndTimers();
      session = null;
      mockSession = null;
    } else if ((session && session.submitted) || (mockSession && mockSession.submitted)) {
      cleanupMediaAndTimers();
      session = null;
      mockSession = null;
    }
    currentView = view;
    closeMobileSidebar();
    updateSidebarMeta();
    render();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function openMobileSidebar() {
    $("#sidebar").classList.add("open");
    $("#sidebarBackdrop").classList.add("open");
  }
  function closeMobileSidebar() {
    $("#sidebar").classList.remove("open");
    $("#sidebarBackdrop").classList.remove("open");
  }

  async function handleQuickSync(btnEl) {
    const orig = btnEl ? btnEl.innerHTML : "";
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = "Đang đồng bộ..."; }
    try {
      const res = await Store.syncNow();
      if (!res.ok) {
        toast(res.error || "Đồng bộ thất bại.", "error");
      } else if (res.upToDate) {
        toast(`Ngân hàng đề đang ở bản mới nhất (v${res.version}).`, "info");
      } else {
        toast(`Đã cập nhật v${res.version}: +${res.added} đề mới, ${res.updated} cập nhật!`, "success");
      }
      updateSidebarMeta();
      render();
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = orig; }
    }
  }

  /* ==========================================================================
   * MAIN RENDER DISPATCHER
   * ========================================================================== */
  function render() {
    updateSidebarMeta();
    document.body.classList.toggle("exam-active", Boolean(session || mockSession));
    const root = $("#viewContainer");
    if (mockSession) {
      renderMockExamView(root);
      return;
    }
    if (session) {
      renderExamView(root);
      return;
    }
    switch (currentView) {
      case "dashboard": renderDashboard(root); break;
      case "study": renderStudyView(root); break;
      case "practice": renderPracticeHub(root); break;
      case "bank": renderBankView(root); break;
      case "notebook": renderNotebookView(root); break;
      case "calculator": renderCalculatorView(root); break;
      case "settings": renderSettingsView(root); break;
      default: renderDashboard(root);
    }
  }

  /* ==========================================================================
   * 1B. STUDY HUB VIEW (A2 PRONUNCIATION 43 VIDEOS + B1 / B2 / C1 ROADMAPS)
   * ========================================================================== */
  function renderStudyView(root) {
    const data = window.VSTEP_STUDY_DATA;
    const prog = Store.getState().studyProgress || { doneVideos: [], doneChecklist: [] };
    const doneSet = new Set(prog.doneVideos || []);
    const checkSet = new Set(prog.doneChecklist || []);

    if (!data) {
      root.innerHTML = `<div class="card empty-state">Không tìm thấy dữ liệu lộ trình học.</div>`;
      return;
    }

    const totalVid = data.pronunciation.length;
    const doneVidCount = data.pronunciation.filter(v => doneSet.has(v.id)).length;
    const pctVid = Math.round((doneVidCount / Math.max(1, totalVid)) * 100);

    const tabsHtml = `
      <div class="tabs">
        <button class="tab-btn ${studyTab === "a2" ? "active" : ""}" data-study-tab="a2">🌱 Nền tảng A2 · Phát âm (${doneVidCount}/${totalVid})</button>
        <button class="tab-btn ${studyTab === "B1" ? "active" : ""}" data-study-tab="B1">📘 Cấp độ B1 (4.0–5.5)</button>
        <button class="tab-btn ${studyTab === "B2" ? "active" : ""}" data-study-tab="B2">📗 Cấp độ B2 (6.0–8.0)</button>
        <button class="tab-btn ${studyTab === "C1" ? "active" : ""}" data-study-tab="C1">📕 Cấp độ C1 (8.5–10.0)</button>
      </div>
    `;

    let bodyHtml = "";

    if (studyTab === "a2") {
      const filtered = data.pronunciation.filter(v => pronGroup === "all" || v.group === pronGroup);
      const current = filtered.find(v => v.id === activeVideoId) || data.pronunciation.find(v => v.id === activeVideoId) || filtered[0];
      if (current) activeVideoId = current.id;
      const curIdx = data.pronunciation.findIndex(v => v.id === current.id);
      const prevV = curIdx > 0 ? data.pronunciation[curIdx - 1] : null;
      const nextV = curIdx < data.pronunciation.length - 1 ? data.pronunciation[curIdx + 1] : null;
      const isDone = doneSet.has(current.id);
      const isFileProto = window.location.protocol === "file:";
      const originParam = (!isFileProto && /^https?:\/\//i.test(window.location.origin))
        ? `&origin=${encodeURIComponent(window.location.origin)}`
        : "";
      const embedUrl = `https://www.youtube.com/embed/${current.id}?rel=0&playsinline=1&enablejsapi=1${originParam}`;
      const watchUrl = `https://www.youtube.com/watch?v=${current.id}&list=PL7YqrWXed1abz3FwdKMZEwclWMZ2cMHio`;
      const thumbUrl = `https://i.ytimg.com/vi/${current.id}/hqdefault.jpg`;

      const playerHtml = isFileProto
        ? `<a href="${watchUrl}" target="_blank" rel="noopener noreferrer" class="video-frame-wrap" style="display:flex;align-items:center;justify-content:center;text-decoration:none;background:#0b0e14 url('${thumbUrl}') center/cover no-repeat">
            <div style="background:rgba(0,0,0,0.68);color:#fff;padding:14px 22px;border-radius:999px;font-weight:700;display:flex;align-items:center;gap:10px;box-shadow:0 8px 24px rgba(0,0,0,0.4)">
              <span style="font-size:20px;color:#ff4d4f">▶</span> Xem video trên YouTube
            </div>
          </a>
          <div class="text-muted mb-2" style="font-size:12px">
            Lưu ý: Khi mở trực tiếp file <code>index.html</code> (<code>file://</code>), YouTube chặn trình phát nhúng (lỗi 153). Hãy mở qua <strong>http://localhost</strong> (hoặc bản Android APK) để xem trực tiếp trong ứng dụng, hoặc bấm nút trên để mở YouTube.
          </div>`
        : `<div class="video-frame-wrap">
            <iframe
              src="${embedUrl}"
              title="${esc(current.title)}"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowfullscreen
              referrerpolicy="strict-origin-when-cross-origin"
              loading="lazy"></iframe>
          </div>`;

      bodyHtml = `
        <div class="card mb-3">
          <div class="row-between mb-1">
            <strong>Tiến độ hoàn thành khóa 42 Ngày Phát Âm IPA (Dan Hauer)</strong>
            <span class="badge badge-success">${doneVidCount}/${totalVid} video (${pctVid}%)</span>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pctVid}%;background:var(--success)"></div></div>
        </div>

        <div class="subpart-tabs">
          <button class="subpart-btn ${pronGroup === "all" ? "active" : ""}" data-pron-group="all">Tất cả (43)</button>
          <button class="subpart-btn ${pronGroup === "intro" ? "active" : ""}" data-pron-group="intro">Giới thiệu</button>
          <button class="subpart-btn ${pronGroup === "consonants" ? "active" : ""}" data-pron-group="consonants">Phụ âm (1–24)</button>
          <button class="subpart-btn ${pronGroup === "vowels" ? "active" : ""}" data-pron-group="vowels">Nguyên âm đơn (25–35)</button>
          <button class="subpart-btn ${pronGroup === "diphthongs" ? "active" : ""}" data-pron-group="diphthongs">Nguyên âm đôi (36–42)</button>
        </div>

        <div class="video-tabs" role="tablist" aria-label="Danh sách video phát âm">
          ${filtered.map(v => `
            <button type="button" class="video-tab-btn ${v.id === current.id ? "active" : ""} ${doneSet.has(v.id) ? "done" : ""}" data-vid-id="${v.id}" title="${esc(v.title)}">
              ${doneSet.has(v.id) ? "✓ " : ""}${v.ep === 0 ? "Intro" : `#${v.ep} ${esc(v.symbol)}`}
            </button>
          `).join("")}
        </div>

        <div class="card">
          <div class="row-between">
            <div>
              <span class="badge badge-primary">${esc(current.type)}</span>
              <h2 style="margin:6px 0 0;font-size:19px">${esc(current.title)}</h2>
            </div>
            <button type="button" class="btn ${isDone ? "btn-success" : "btn-outline"} btn-sm" id="btnToggleDoneVid">
              ${isDone ? "✅ Đã học xong" : "☐ Đánh dấu đã học"}
            </button>
          </div>

          ${playerHtml}

          <div class="row-between mb-3">
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${prevV ? `<button class="btn btn-outline btn-sm" data-vid-jump="${prevV.id}">← ${esc(prevV.symbol)}</button>` : ""}
              ${nextV ? `<button class="btn btn-primary btn-sm" data-vid-jump="${nextV.id}">Bài tiếp: ${esc(nextV.symbol)} →</button>` : ""}
            </div>
            <a class="btn btn-ghost btn-sm" href="${watchUrl}" target="_blank" rel="noopener noreferrer">📺 Mở bằng YouTube</a>
          </div>

          <div class="grid grid-2">
            <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:var(--radius-sm);padding:13px">
              <strong style="font-size:13.5px">👄 Cách đặt khẩu hình & luồng hơi</strong>
              <p style="margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(current.mouth)}</p>
            </div>
            <div style="background:var(--warning-soft);border:1px solid rgba(240,140,0,0.25);border-radius:var(--radius-sm);padding:13px">
              <strong style="font-size:13.5px">⚠️ Lỗi người Việt hay mắc</strong>
              <p style="margin:6px 0 0;font-size:13.5px;line-height:1.6">${esc(current.mistake)}</p>
            </div>
          </div>

          <div class="mt-3">
            <strong style="font-size:13.5px">🔊 Từ vựng ví dụ (chạm để nghe phát âm chuẩn qua TTS):</strong>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
              ${current.examples.map(([word, ipa]) => `
                <button type="button" class="example-chip" data-speak-word="${esc(word)}">
                  <strong>${esc(word)}</strong>
                  <span class="text-muted">${esc(ipa)}</span>
                  <span aria-hidden="true">🔊</span>
                </button>
              `).join("")}
            </div>
          </div>
        </div>

        ${data.a2Foundations ? `
          <div class="grid grid-2 mt-3">
            <div class="card">
              <h3 class="card-title">📖 Ngữ pháp nền A2 bắt buộc (trước khi vào B1)</h3>
              <div class="list-stack">
                ${data.a2Foundations.grammar.map(g => `
                  <div style="padding:9px 11px;background:var(--bg-subtle);border-radius:8px;font-size:13px">
                    <strong>${esc(g.rule)}</strong>
                    <div class="text-muted mt-1"><em>VD: ${esc(g.example)}</em></div>
                  </div>
                `).join("")}
              </div>
            </div>
            <div class="card">
              <h3 class="card-title">💡 Mẹo chuyển tiếp A2 → B1</h3>
              <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.75">
                ${data.a2Foundations.tips.map(t => `<li>${esc(t)}</li>`).join("")}
              </ul>
            </div>
          </div>

          <div class="card mt-3">
            <h3 class="card-title">🗂️ Từ vựng nền tảng A2 cốt lõi (chạm để nghe phát âm)</h3>
            <div class="grid grid-3">
              ${data.a2Foundations.vocab.map(grp => `
                <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:11px">
                  <strong style="font-size:13px">${esc(grp.theme)}</strong>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                    ${grp.items.map(([w, vi]) => `
                      <button type="button" class="example-chip" data-speak-word="${esc(w)}" title="${esc(vi)}" style="font-size:12px;padding:4px 9px">
                        <strong>${esc(w)}</strong> <span class="text-muted">· ${esc(vi)}</span> 🔊
                      </button>
                    `).join("")}
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}
      `;
    } else {
      const lv = data.levels[studyTab];
      const lvDone = lv.skills.filter(s => checkSet.has(s.key)).length;
      const pct = Math.round((lvDone / Math.max(1, lv.skills.length)) * 100);
      bodyHtml = `
        <div class="card mb-3">
          <div class="row-between mb-2">
            <div>
              <span class="badge ${lv.badgeClass}">${esc(lv.badge)}</span>
              <h2 style="margin:6px 0 4px;font-size:20px">Lộ trình ôn tập VSTEP ${esc(studyTab)}</h2>
              <p class="text-muted" style="margin:0;font-size:13.5px">${esc(lv.goal)}</p>
              ${lv.resources ? `<div class="text-muted mt-1" style="font-size:12.5px">📚 <strong>${esc(lv.resources)}</strong></div>` : ""}
            </div>
            <button class="btn btn-primary" id="btnPracticeLevel">🚀 Luyện đề ưu tiên ${esc(studyTab)}</button>
          </div>
          <div class="row-between mb-1" style="font-size:13px">
            <span>Tiến độ trọng tâm 4 kỹ năng</span>
            <strong>${lvDone}/${lv.skills.length} mục (${pct}%)</strong>
          </div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>

        <div class="card mb-3">
          <h3 class="card-title">Trọng tâm & Mẹo vượt qua TỪNG kỹ năng (${esc(studyTab)})</h3>
          <div class="grid grid-2">
            ${lv.skills.map(s => `
              <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:12px">
                <label style="display:flex;align-items:flex-start;gap:9px;cursor:pointer">
                  <input type="checkbox" data-study-check="${esc(s.key)}" ${checkSet.has(s.key) ? "checked" : ""} style="margin-top:4px;flex-shrink:0" />
                  <div>
                    <strong style="font-size:14.5px">${skillIcon(s.skill.toLowerCase())} ${esc(s.skill)}</strong>
                    <div class="text-muted" style="font-size:13px;margin-top:2px">${esc(s.text)}</div>
                  </div>
                </label>
                ${Array.isArray(s.tips) ? `<ul style="margin:8px 0 0;padding-left:20px;font-size:12.5px;line-height:1.6">${s.tips.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
              </div>
            `).join("")}
          </div>
        </div>

        <div class="grid grid-2 mb-3">
          <div class="card">
            <h3 class="card-title">📖 Ngữ pháp cốt lõi & Ví dụ (${esc(studyTab)})</h3>
            <div class="list-stack">
              ${lv.grammar.map(g => typeof g === "string"
                ? `<div style="padding:8px 10px;background:var(--bg-subtle);border-radius:8px;font-size:13.5px">• ${esc(g)}</div>`
                : `<div style="padding:9px 11px;background:var(--bg-subtle);border-radius:8px;font-size:13px">
                    <strong>${esc(g.rule)}</strong>
                    <div class="text-muted mt-1"><em>VD: ${esc(g.example)}</em></div>
                  </div>`
              ).join("")}
            </div>
          </div>

          <div class="card">
            <h3 class="card-title">💡 Lưu ý vàng đạt chuẩn ${esc(studyTab)}</h3>
            <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.75">
              ${(lv.generalTips || []).map(t => `<li>${esc(t)}</li>`).join("")}
            </ul>
            <div class="mt-3" style="display:flex;gap:8px;flex-wrap:wrap">
              <button class="btn btn-primary-soft btn-sm" id="btnGoSingleLevel">🎯 Luyện bài lẻ trình độ ${esc(studyTab)}</button>
              <button class="btn btn-outline btn-sm" id="btnGoPronA2">🌱 Quay lại ôn phát âm A2</button>
            </div>
          </div>
        </div>

        ${Array.isArray(lv.vocab) ? `
          <div class="card">
            <h3 class="card-title">🗂️ Từ vựng & Collocations trọng tâm (${esc(studyTab)} — chạm để nghe phát âm)</h3>
            <div class="grid grid-3">
              ${lv.vocab.map(grp => `
                <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:10px;padding:11px">
                  <strong style="font-size:13px">${esc(grp.theme)}</strong>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                    ${grp.items.map(([w, vi]) => `
                      <button type="button" class="example-chip" data-speak-word="${esc(w)}" title="${esc(vi)}" style="font-size:12px;padding:4px 9px">
                        <strong>${esc(w)}</strong> <span class="text-muted">· ${esc(vi)}</span> 🔊
                      </button>
                    `).join("")}
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}
      `;
    }

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Lộ trình học & Phát âm (A2 → B1 → B2 → C1)</h1>
          <p class="page-subtitle">Nền tảng phát âm IPA tích hợp trọn bộ <strong>43 video YouTube Dan Hauer</strong> kèm ghi chú khẩu hình chi tiết và lộ trình ôn tập theo từng bậc.</p>
        </div>
      </div>
      ${tabsHtml}
      ${bodyHtml}
    `;

    $$("[data-study-tab]").forEach(btn => {
      btn.onclick = () => { studyTab = btn.dataset.studyTab; renderStudyView(root); };
    });
    $$("[data-pron-group]").forEach(btn => {
      btn.onclick = () => {
        pronGroup = btn.dataset.pronGroup;
        const first = data.pronunciation.find(v => pronGroup === "all" || v.group === pronGroup);
        if (first) activeVideoId = first.id;
        renderStudyView(root);
      };
    });
    $$("[data-vid-id]").forEach(btn => {
      btn.onclick = () => { activeVideoId = btn.dataset.vidId; renderStudyView(root); };
    });
    $$("[data-vid-jump]").forEach(btn => {
      btn.onclick = () => {
        activeVideoId = btn.dataset.vidJump;
        pronGroup = "all";
        renderStudyView(root);
      };
    });
    if ($("#btnToggleDoneVid")) {
      $("#btnToggleDoneVid").onclick = () => {
        const added = Store.toggleDoneVideo(activeVideoId);
        toast(added ? "Đã đánh dấu hoàn thành bài phát âm!" : "Đã bỏ đánh dấu hoàn thành.", added ? "success" : "info");
        renderStudyView(root);
      };
    }
    $$("[data-speak-word]").forEach(btn => {
      btn.onclick = () => {
        const w = btn.dataset.speakWord;
        if (window.VstepTTS) {
          window.VstepTTS.speak(w, "en-US", 0.85);
          toast(`Phát âm mẫu: ${w}`, "info");
        }
      };
    });
    $$("[data-study-check]").forEach(inp => {
      inp.onchange = () => {
        Store.toggleStudyCheck(inp.dataset.studyCheck);
        renderStudyView(root);
      };
    });
    if ($("#btnPracticeLevel")) {
      $("#btnPracticeLevel").onclick = () => {
        mockGenConfig.level = studyTab;
        previewMockSet = buildFullMockSet(mockGenConfig);
        practiceTab = "full";
        navigate("practice");
      };
    }
    if ($("#btnGoSingleLevel")) {
      $("#btnGoSingleLevel").onclick = () => {
        practiceTab = "single";
        practiceSubMode = "micro";
        practiceFilter.level = studyTab;
        practiceFilter.skill = "all";
        practiceFilter.limit = 24;
        navigate("practice");
      };
    }
    if ($("#btnGoPronA2")) {
      $("#btnGoPronA2").onclick = () => { studyTab = "a2"; renderStudyView(root); };
    }
  }

  /* ==========================================================================
   * 1. DASHBOARD VIEW
   * ========================================================================== */
  function renderDashboard(root) {
    const st = Store.getState();
    const stats = Store.getStats();

    const chartHtml = stats.recentScores.length
      ? `<div class="chart-bars">
          ${stats.recentScores.map(a => {
            const h = Math.max(8, Math.round((a.score / 10) * 100));
            return `<div class="chart-col" title="${esc(a.title)} — ${a.score}/10">
              <div class="chart-bar-val">${a.score}</div>
              <div class="chart-bar" style="height:${h}%"></div>
              <div class="chart-label">${esc(skillLabel(a.skill).slice(0, 4))}</div>
            </div>`;
          }).join("")}
        </div>`
      : `<div class="empty-state">Chưa có lịch sử làm bài. Hãy bắt đầu 1 bài luyện tập để xem biểu đồ điểm!</div>`;

    const skillBar = (sk) => {
      const val = stats.skillAvg[sk];
      const pct = val !== null ? (val / 10) * 100 : 0;
      return `<div class="bar-row">
        <div class="bar-label">
          <span>${skillIcon(sk, 15)} ${skillLabel(sk)}</span>
          <span class="mono">${val !== null ? `${val}/10` : "Chưa thi"}</span>
        </div>
        <div class="bar-track"><div class="bar-fill skill-${sk}" style="width:${pct}%"></div></div>
      </div>`;
    };

    root.innerHTML = `
      <div class="hero-banner">
        <div>
          <h2>Chào mừng đến với VSTEP Master</h2>
          <p>Phòng thi mô phỏng VSTEP.3-5 (B1–B2–C1) sát thực tế, tích hợp <strong>ngân hàng đề cập nhật liên tục</strong>, đọc Listening bằng TTS đa giọng, ghi âm Speaking trực tiếp và chấm điểm Writing/Speaking theo rubric Bộ GD&ĐT.</p>
        </div>
        <div class="hero-actions">
          <button class="btn btn-white btn-lg" id="heroStartFullMock">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
            <span>Thi thử 4 kỹ năng</span>
          </button>
          <button class="btn btn-white-outline btn-lg" id="heroStartPractice">Luyện từng kỹ năng</button>
          <button class="btn btn-white-outline btn-lg" id="heroSyncNow">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>
            <span>${stats.hasDemoUpdate ? "Cập nhật đề mới" : "Kiểm tra đề mới"}</span>
          </button>
        </div>
      </div>

      <div class="grid grid-4 mb-3">
        <div class="card kpi-card">
          <div class="kpi-label">Ngân hàng đề đầy đủ</div>
          <div class="kpi-value">${(window.VSTEP_FULL_EXAMS && window.VSTEP_FULL_EXAMS.exams) ? window.VSTEP_FULL_EXAMS.exams.length : stats.totalPublished}</div>
          <div class="kpi-sub">Phiên bản v${esc((window.VSTEP_FULL_EXAMS && window.VSTEP_FULL_EXAMS.version) || st.bankVersion)} · Chuẩn VSTEP.3-5</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Lượt làm bài đã hoàn thành</div>
          <div class="kpi-value">${stats.attemptsCount}</div>
          <div class="kpi-sub">Lưu tự động trên máy</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Điểm Overall ước tính</div>
          <div class="kpi-value">${stats.overallEst !== null ? stats.overallEst.toFixed(1) : "—"}</div>
          <div class="kpi-sub">${stats.overallBand ? `<span class="badge ${stats.overallBand.badgeClass}">${stats.overallBand.level} (${stats.overallBand.bac})</span>` : "Làm bài để xếp bậc"}</div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-label">Thẻ từ vựng / lỗi cần ôn</div>
          <div class="kpi-value">${stats.dueNotebook}</div>
          <div class="kpi-sub">Tổng ${st.notebook.length} mục trong sổ tay</div>
        </div>
      </div>

      <div class="grid grid-4 mb-3">
        ${["listening", "reading", "writing", "speaking"].map(sk => {
          const info = {
            listening: { meta: "100 đề · Đủ 3 Part (35 câu)", desc: "P1 (1–8), P2 (9–20), P3 (21–35) chuẩn A–D" },
            reading: { meta: "100 đề · Đủ 4 bài (40 câu)", desc: "Passage 1–4 tăng dần B1 → C1, 60 phút" },
            writing: { meta: "100 đề · Đủ 2 Task", desc: "Task 1 (≥120 từ) + Task 2 (≥250 từ), 60 phút" },
            speaking: { meta: "100 đề · Đủ 3 Part", desc: "P1 (3') + P2 (1'+2') + P3 (1'+3'), mind-map" }
          }[sk];
          const fullBySk = (window.VSTEP_FULL_EXAMS && Array.isArray(window.VSTEP_FULL_EXAMS.exams))
            ? window.VSTEP_FULL_EXAMS.exams.filter(e => e.skill === sk).length
            : stats.bySkill[sk];
          return `
            <div class="card skill-card" data-skill="${sk}">
              <div class="skill-head">
                <div class="skill-icon">${skillIcon(sk, 22)}</div>
                <span class="badge badge-primary">${fullBySk} đề chuẩn</span>
              </div>
              <div>
                <h3 class="card-title" style="margin-bottom:2px">${skillLabel(sk)}</h3>
                <div class="skill-meta">${info.meta}</div>
                <p class="text-muted" style="font-size:13px;margin:8px 0 0">${info.desc}</p>
              </div>
              <button class="btn btn-primary-soft btn-sm w-full" data-quick-skill="${sk}">Luyện ${skillLabel(sk)}</button>
            </div>
          `;
        }).join("")}
      </div>

      <div class="grid grid-2">
        <div class="card">
          <div class="row-between mb-2">
            <h3 class="card-title" style="margin:0">Biểu đồ điểm gần đây</h3>
            <span class="badge badge-neutral">Thang 10</span>
          </div>
          ${chartHtml}
        </div>
        <div class="card">
          <h3 class="card-title">Năng lực trung bình theo kỹ năng</h3>
          ${skillBar("listening")}
          ${skillBar("reading")}
          ${skillBar("writing")}
          ${skillBar("speaking")}
          <div class="mt-2 row-between">
            <span class="text-muted" style="font-size:12.5px">Muốn thử tính kịch bản điểm?</span>
            <button class="btn btn-ghost btn-sm" id="dashGoCalc">Mở công cụ tính điểm →</button>
          </div>
        </div>
      </div>

      <div class="card mt-3">
        <div class="row-between mb-2">
          <h3 class="card-title" style="margin:0">Nhật ký cập nhật ngân hàng đề</h3>
          <button class="btn btn-outline btn-sm" id="dashGoBank">Quản lý & Đồng bộ →</button>
        </div>
        <div class="list-stack">
          ${st.syncLogs.slice(0, 4).map(log => `
            <div class="row-between" style="padding:8px 10px;background:var(--bg-subtle);border-radius:8px;font-size:13px">
              <div>
                <span class="badge badge-primary">v${esc(log.version)}</span>
                <strong style="margin-left:6px">${esc(log.note)}</strong>
              </div>
              <span class="text-muted">${formatDate(log.at)}</span>
            </div>
          `).join("")}
        </div>
      </div>
    `;

    $("#heroStartFullMock").onclick = () => { practiceTab = "full"; navigate("practice"); };
    $("#heroStartPractice").onclick = () => { practiceTab = "single"; navigate("practice"); };
    $("#heroSyncNow").onclick = (e) => handleQuickSync(e.currentTarget);
    $("#dashGoCalc").onclick = () => navigate("calculator");
    $("#dashGoBank").onclick = () => navigate("bank");
    $$("[data-quick-skill]").forEach(btn => {
      btn.onclick = () => {
        practiceTab = "single";
        practiceFilter.skill = btn.dataset.quickSkill;
        practiceFilter.limit = 24;
        navigate("practice");
      };
    });
  }

  /* ==========================================================================
   * 2. PRACTICE HUB VIEW (DYNAMIC RANDOM 4-SKILL MOCK & SINGLE-SKILL PRACTICE)
   * ========================================================================== */
  let mockGenConfig = { level: "balanced", avoidRecent: true };
  let previewMockSet = null;

  function buildFullMockSet(options = {}) {
    const levelMode = options.level || mockGenConfig.level || "balanced";
    const avoidRecent = options.avoidRecent !== undefined ? options.avoidRecent : mockGenConfig.avoidRecent;
    const st = Store.getState();
    const published = st.items.filter(i => i.status === "published");

    // Track recently used sub-item IDs from past full mock attempts to reduce repetition
    const recentIds = new Set();
    if (avoidRecent) {
      st.attempts.filter(a => a.skill === "full" && Array.isArray(a.itemIds)).slice(0, 5).forEach(a => {
        a.itemIds.forEach(id => recentIds.add(id));
      });
    }

    const filterPool = (skill, partPrefix) => {
      let pool = published.filter(i =>
        i.skill === skill && (!partPrefix || (i.part || "").toLowerCase().startsWith(partPrefix.toLowerCase()))
      );
      if (["B1", "B2", "C1"].includes(levelMode)) {
        const leveled = pool.filter(i => i.level === levelMode);
        if (leveled.length) pool = leveled;
      }
      if (avoidRecent) {
        const fresh = pool.filter(i => !recentIds.has(i.id));
        if (fresh.length) pool = fresh;
      }
      if (!pool.length) {
        pool = published.filter(i => i.skill === skill);
      }
      return pool;
    };

    const pickRandom = (arr, excludeIds) => {
      if (!arr.length) return null;
      const candidates = excludeIds ? arr.filter(x => !excludeIds.has(x.id)) : arr;
      const src = candidates.length ? candidates : arr;
      return src[Math.floor(Math.random() * src.length)];
    };

    const used = new Set();
    const draw = (skill, partPrefix) => {
      const picked = pickRandom(filterPool(skill, partPrefix), used);
      if (picked) used.add(picked.id);
      return picked;
    };

    const lisP1Pool = filterPool("listening", "Part 1");
    const lisP1Items = [];
    for (let k = 0; k < 8; k++) {
      const p1 = pickRandom(lisP1Pool, used);
      if (p1) { used.add(p1.id); lisP1Items.push(p1); }
    }

    const lisP2Pool = filterPool("listening", "Part 2");
    const lisP2Items = [];
    for (let k = 0; k < 3; k++) {
      const p2 = pickRandom(lisP2Pool, used);
      if (p2) { used.add(p2.id); lisP2Items.push(p2); }
    }

    const lisP3Pool = filterPool("listening", "Part 3");
    const lisP3Items = [];
    for (let k = 0; k < 3; k++) {
      const p3 = pickRandom(lisP3Pool, used);
      if (p3) { used.add(p3.id); lisP3Items.push(p3); }
    }

    const lisItems = [
      buildListeningBundle(1, lisP1Items),
      buildListeningBundle(2, lisP2Items),
      buildListeningBundle(3, lisP3Items)
    ].filter(Boolean);

    const rawRdItems = [
      draw("reading", "Passage 1"),
      draw("reading", "Passage 2"),
      draw("reading", "Passage 3"),
      draw("reading", "Passage 4")
    ].filter(Boolean);
    while (rawRdItems.length < 4) {
      const extra = draw("reading", "");
      if (!extra || rawRdItems.some(r => r.id === extra.id)) break;
      rawRdItems.push(extra);
    }
    const rdItems = rawRdItems.map((it, idx) => buildReadingPassage10Q(it, idx + 1));

    const wrItems = [
      draw("writing", "Task 1"),
      draw("writing", "Task 2")
    ].filter(Boolean);

    const spItems = [
      draw("speaking", "Part 1"),
      draw("speaking", "Part 2"),
      draw("speaking", "Part 3")
    ].filter(Boolean);

    const code = Math.random().toString(36).slice(2, 7).toUpperCase();
    return {
      id: `mock-rand-${Date.now().toString(36)}-${code}`,
      code,
      levelMode,
      title: `Đề ngẫu nhiên #${code} (Đủ 4 kỹ năng)`,
      itemIds: [...lisItems, ...rdItems, ...wrItems, ...spItems].map(x => x.id),
      skills: {
        listening: { label: "Listening", durationSec: 40 * 60, items: lisItems },
        reading:   { label: "Reading",   durationSec: 60 * 60, items: rdItems },
        writing:   { label: "Writing",   durationSec: 60 * 60, items: wrItems },
        speaking:  { label: "Speaking",  durationSec: 12 * 60, items: spItems }
      }
    };
  }

  let practiceSubMode = "full-skill"; // full-skill (400 full exams) | micro (individual parts)

  function resolveFullSkillExamItems(spec) {
    const byId = new Map(Store.getState().items.map(i => [i.id, i]));
    if (spec.skill === "listening") {
      const p1 = (spec.part1Ids || []).map(id => byId.get(id)).filter(Boolean);
      const p2 = (spec.part2Ids || []).map(id => byId.get(id)).filter(Boolean);
      const p3 = (spec.part3Ids || []).map(id => byId.get(id)).filter(Boolean);
      return [
        buildListeningBundle(1, p1),
        buildListeningBundle(2, p2),
        buildListeningBundle(3, p3)
      ].filter(Boolean);
    }
    if (spec.skill === "reading") {
      const ps = (spec.passageIds || []).map(id => byId.get(id)).filter(Boolean);
      return ps.map((it, idx) => buildReadingPassage10Q(it, idx + 1));
    }
    if (spec.skill === "writing") {
      return [byId.get(spec.task1Id), byId.get(spec.task2Id)].filter(Boolean);
    }
    return [byId.get(spec.part1Id), byId.get(spec.part2Id), byId.get(spec.part3Id)].filter(Boolean);
  }

  function startFullSkillExam(spec) {
    const items = resolveFullSkillExamItems(spec);
    if (!items.length) {
      toast("Không tìm thấy dữ liệu thành phần cho đề này.", "error");
      return;
    }
    const empty = { label: "", durationSec: 0, items: [] };
    const mockSet = {
      id: spec.id,
      code: spec.id,
      title: spec.title,
      onlySkill: spec.skill,
      skills: {
        listening: spec.skill === "listening" ? { label: "Listening", durationSec: 40 * 60, items } : empty,
        reading:   spec.skill === "reading"   ? { label: "Reading",   durationSec: 60 * 60, items } : empty,
        writing:   spec.skill === "writing"   ? { label: "Writing",   durationSec: 60 * 60, items } : empty,
        speaking:  spec.skill === "speaking"  ? { label: "Speaking",  durationSec: 12 * 60, items } : empty
      }
    };
    startMockSession(mockSet);
    mockSession.activeSkill = spec.skill;
    mockSession.onlySkill = spec.skill;
    render();
  }

  function renderPracticeHub(root) {
    const st = Store.getState();
    const published = st.items.filter(i => i.status === "published");

    if (practiceTab === "full") {
      if (!previewMockSet) {
        previewMockSet = buildFullMockSet(mockGenConfig);
      }
      const stats = Store.getStats();
      const fullHistory = st.attempts.filter(a => a.skill === "full").slice(0, 10);

      root.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Thi thử trọn bộ & Luyện tập</h1>
            <p class="page-subtitle">Hệ thống <strong>tự động ghép đề ngẫu nhiên đủ 4 kỹ năng</strong> trực tiếp từ ngân hàng đề — không dùng đề cố định.</p>
          </div>
          <div class="header-actions">
            <label class="badge ${st.settings.examMode ? "badge-danger" : "badge-info"}" style="cursor:pointer;padding:7px 12px;font-size:13px">
              <input type="checkbox" id="toggleExamMode" ${st.settings.examMode ? "checked" : ""} style="margin-right:4px" />
              ${st.settings.examMode ? "🔒 Chế độ Thi thật" : "💡 Chế độ Luyện tập"}
            </label>
          </div>
        </div>

        <div class="tabs">
          <button class="tab-btn active" data-prac-tab="full">🏆 Thi thử trọn bộ (Random 4 kỹ năng)</button>
          <button class="tab-btn" data-prac-tab="single">🎯 Luyện từng kỹ năng (${published.length})</button>
        </div>

        <div class="card mb-3" style="border-color:var(--primary)">
          <div class="row-between mb-2">
            <div>
              <h3 class="card-title" style="margin:0 0 4px">🎲 Trình ghép đề thi thử ngẫu nhiên VSTEP.3-5</h3>
              <div class="text-muted" style="font-size:13px">
                Nguồn trộn hiện tại: <strong>🎧 ${stats.bySkill.listening}</strong> Listening · <strong>📖 ${stats.bySkill.reading}</strong> Reading · <strong>✍️ ${stats.bySkill.writing}</strong> Writing · <strong>🎙️ ${stats.bySkill.speaking}</strong> Speaking
              </div>
            </div>
            <span class="badge badge-primary">Mã đề: #${esc(previewMockSet.code)}</span>
          </div>

          <div class="toolbar" style="margin-bottom:14px">
            <select id="mockGenLevel" aria-label="Chọn độ khó ưu tiên">
              <option value="balanced" ${mockGenConfig.level === "balanced" ? "selected" : ""}>Chuẩn VSTEP (Cân bằng B1 → C1)</option>
              <option value="all" ${mockGenConfig.level === "all" ? "selected" : ""}>Ngẫu nhiên toàn bộ ngân hàng</option>
              <option value="B1" ${mockGenConfig.level === "B1" ? "selected" : ""}>Ưu tiên Bậc 3 (B1)</option>
              <option value="B2" ${mockGenConfig.level === "B2" ? "selected" : ""}>Ưu tiên Bậc 4 (B2)</option>
              <option value="C1" ${mockGenConfig.level === "C1" ? "selected" : ""}>Ưu tiên Bậc 5 (C1)</option>
            </select>
            <label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer">
              <input type="checkbox" id="mockAvoidRecent" ${mockGenConfig.avoidRecent ? "checked" : ""} />
              Tránh lặp lại các bài đã thi gần đây
            </label>
          </div>

          <div class="grid grid-2 mb-3">
            ${["listening", "reading", "writing", "speaking"].map(sk => {
              const sObj = previewMockSet.skills[sk];
              const mins = Math.round(sObj.durationSec / 60);
              return `
                <div style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px 14px">
                  <div class="row-between mb-1">
                    <strong>${skillIcon(sk)} ${skillLabel(sk)}</strong>
                    <span class="badge badge-neutral">${mins} phút</span>
                  </div>
                  <ul style="margin:6px 0 0;padding-left:18px;font-size:12.5px;color:var(--text-muted);line-height:1.55">
                    ${sObj.items.map(it => `<li><strong style="color:var(--text)">${esc(it.part)}:</strong> ${esc(it.title)} <span class="badge ${levelBadgeClass(it.level)}" style="font-size:10px;padding:1px 5px">${esc(it.level)}</span></li>`).join("")}
                  </ul>
                </div>
              `;
            }).join("")}
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
            <button class="btn btn-primary btn-lg" id="btnStartPreviewMock">🚀 Bắt đầu thi đề ngẫu nhiên này</button>
            <button class="btn btn-outline btn-lg" id="btnRerollMock">🎲 Đổi tổ hợp đề khác</button>
          </div>
        </div>

        <div class="card">
          <h3 class="card-title">Lịch sử các đề thi thử trọn bộ gần đây</h3>
          ${fullHistory.length === 0
            ? `<div class="text-muted" style="font-size:13.5px">Chưa có bài thi trọn bộ nào. Nhấn <strong>Bắt đầu thi đề ngẫu nhiên này</strong> để làm thử ngay!</div>`
            : `<div class="table-wrap">
                <table>
                  <thead><tr><th>Mã / Tên đề</th><th>Listening</th><th>Reading</th><th>Writing</th><th>Speaking</th><th>Overall</th><th>Thời gian</th></tr></thead>
                  <tbody>
                    ${fullHistory.map(a => {
                      const bd = a.breakdown || {};
                      const band = Scoring.getBandInfo(a.score || 0);
                      return `<tr>
                        <td><strong>${esc(a.title)}</strong></td>
                        <td>${typeof bd.listening === "number" ? bd.listening.toFixed(1) : "—"}</td>
                        <td>${typeof bd.reading === "number" ? bd.reading.toFixed(1) : "—"}</td>
                        <td>${typeof bd.writing === "number" ? bd.writing.toFixed(1) : "—"}</td>
                        <td>${typeof bd.speaking === "number" ? bd.speaking.toFixed(1) : "—"}</td>
                        <td><strong>${Number(a.score || 0).toFixed(1)}</strong> <span class="badge ${band.badgeClass}">${esc(band.level)}</span></td>
                        <td class="text-muted">${formatDate(a.at)}</td>
                      </tr>`;
                    }).join("")}
                  </tbody>
                </table>
              </div>`
          }
        </div>
      `;

      $("#toggleExamMode").onchange = (e) => {
        Store.updateSettings({ examMode: e.target.checked });
        render();
        toast(e.target.checked ? "Đã bật Chế độ Thi thật (khóa tua lại Audio)." : "Đã chuyển sang Chế độ Luyện tập.", "info");
      };
      $$("[data-prac-tab]").forEach(btn => {
        btn.onclick = () => { practiceTab = btn.dataset.pracTab; render(); };
      });
      $("#mockGenLevel").onchange = (e) => {
        mockGenConfig.level = e.target.value;
        previewMockSet = buildFullMockSet(mockGenConfig);
        render();
      };
      $("#mockAvoidRecent").onchange = (e) => {
        mockGenConfig.avoidRecent = e.target.checked;
        previewMockSet = buildFullMockSet(mockGenConfig);
        render();
      };
      $("#btnRerollMock").onclick = () => {
        previewMockSet = buildFullMockSet(mockGenConfig);
        toast(`Đã tạo tổ hợp đề ngẫu nhiên mới #${previewMockSet.code}!`, "info");
        render();
      };
      $("#btnStartPreviewMock").onclick = () => {
        const chosen = previewMockSet;
        previewMockSet = null; // next visit generates a fresh random set
        startMockSession(chosen);
      };
      return;
    }

    const fullExams = (window.VSTEP_FULL_EXAMS && Array.isArray(window.VSTEP_FULL_EXAMS.exams))
      ? window.VSTEP_FULL_EXAMS.exams
      : [];

    if (practiceSubMode === "full-skill" && fullExams.length) {
      const fList = fullExams.filter(e => {
        if (practiceFilter.skill !== "all" && e.skill !== practiceFilter.skill) return false;
        if (practiceFilter.search) {
          const q = practiceFilter.search.toLowerCase();
          if (!((e.title || "").toLowerCase().includes(q) || (e.topic || "").toLowerCase().includes(q) || (e.id || "").toLowerCase().includes(q))) {
            return false;
          }
        }
        return true;
      });
      const fVisible = fList.slice(0, practiceFilter.limit);
      const fHasMore = fList.length > fVisible.length;

      root.innerHTML = `
        <div class="page-header">
          <div>
            <h1 class="page-title">Thi thử trọn bộ & Luyện tập</h1>
            <p class="page-subtitle">Ngân hàng <strong>400 đề chuẩn cấu trúc (v4.0.0 — 20/12/2026)</strong>: 100 Listening (35 câu) · 100 Reading (40 câu) · 100 Writing (2 Task) · 100 Speaking (3 Part).</p>
          </div>
          <div class="header-actions">
            <label class="badge ${st.settings.examMode ? "badge-danger" : "badge-info"}" style="cursor:pointer;padding:7px 12px;font-size:13px">
              <input type="checkbox" id="toggleExamMode" ${st.settings.examMode ? "checked" : ""} style="margin-right:4px" />
              ${st.settings.examMode ? "🔒 Chế độ Thi thật" : "💡 Chế độ Luyện tập"}
            </label>
          </div>
        </div>

        <div class="tabs">
          <button class="tab-btn" data-prac-tab="full">🏆 Thi thử trọn bộ (Random 4 kỹ năng)</button>
          <button class="tab-btn active" data-prac-tab="single">🎯 Luyện từng kỹ năng (${fullExams.length} đề chuẩn)</button>
        </div>

        <div class="toolbar">
          <div style="display:flex;gap:6px">
            <button class="btn btn-primary btn-sm" data-submode="full-skill">📚 Đề đầy đủ chuẩn (400)</button>
            <button class="btn btn-outline btn-sm" data-submode="micro">🧩 Từng Part/Bài lẻ (${published.length})</button>
          </div>
          <input type="text" id="pracSearchInput" placeholder="Tìm mã đề (VD: FULL-LIS-010), chủ đề..." value="${esc(practiceFilter.search)}" />
          <select id="pracSkillFilter" aria-label="Lọc kỹ năng">
            <option value="all" ${practiceFilter.skill === "all" ? "selected" : ""}>Tất cả (400 đề)</option>
            <option value="listening" ${practiceFilter.skill === "listening" ? "selected" : ""}>🎧 Listening (100 đề · 35 câu)</option>
            <option value="reading" ${practiceFilter.skill === "reading" ? "selected" : ""}>📖 Reading (100 đề · 40 câu)</option>
            <option value="writing" ${practiceFilter.skill === "writing" ? "selected" : ""}>✍️ Writing (100 đề · 2 Task)</option>
            <option value="speaking" ${practiceFilter.skill === "speaking" ? "selected" : ""}>🎙️ Speaking (100 đề · 3 Part)</option>
          </select>
          <span class="text-muted" style="font-size:13px">Hiển thị <strong>${fVisible.length}/${fList.length}</strong> đề</span>
        </div>

        <div class="grid grid-2">
          ${fVisible.map(ex => `
            <div class="card skill-card">
              <div class="row-between">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                  <span class="badge badge-primary">${skillIcon(ex.skill)} ${skillLabel(ex.skill)}</span>
                  <span class="badge badge-info">${esc(ex.id)}</span>
                  <span class="badge badge-neutral">${ex.durationMin} phút</span>
                </div>
                <span class="badge badge-b2">${esc(ex.level)}</span>
              </div>
              <div>
                <h3 class="card-title" style="margin:6px 0 4px">${esc(ex.title)}</h3>
                <div class="skill-meta">${esc(ex.summary)} · Chủ đề: ${esc(ex.topic)}</div>
              </div>
              <button class="btn btn-primary btn-sm w-full" data-start-full-skill="${esc(ex.id)}">Bắt đầu làm đề chuẩn</button>
            </div>
          `).join("")}
        </div>
        ${fHasMore ? `<div style="text-align:center;margin-top:18px"><button class="btn btn-outline" id="btnLoadMorePrac">Xem thêm đề (${fList.length - fVisible.length} đề còn lại)</button></div>` : ""}
      `;

      $$("[data-prac-tab]").forEach(btn => btn.onclick = () => { practiceTab = btn.dataset.pracTab; render(); });
      $$("[data-submode]").forEach(btn => btn.onclick = () => { practiceSubMode = btn.dataset.submode; practiceFilter.limit = 24; render(); });
      $("#toggleExamMode").onchange = (e) => {
        Store.updateSettings({ examMode: e.target.checked });
        render();
      };
      $("#pracSearchInput").oninput = (e) => {
        practiceFilter.search = e.target.value;
        practiceFilter.limit = 24;
        render();
        const inp = $("#pracSearchInput");
        if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
      };
      $("#pracSkillFilter").onchange = (e) => { practiceFilter.skill = e.target.value; practiceFilter.limit = 24; render(); };
      if ($("#btnLoadMorePrac")) $("#btnLoadMorePrac").onclick = () => { practiceFilter.limit += 24; render(); };
      $$("[data-start-full-skill]").forEach(btn => {
        btn.onclick = () => {
          const spec = fullExams.find(x => x.id === btn.dataset.startFullSkill);
          if (spec) startFullSkillExam(spec);
        };
      });
      return;
    }

    const filtered = published.filter(i => {
      if (practiceFilter.skill !== "all" && i.skill !== practiceFilter.skill) return false;
      if (practiceFilter.level !== "all" && i.level !== practiceFilter.level) return false;
      if (practiceFilter.search) {
        const q = practiceFilter.search.toLowerCase();
        if (!((i.title || "").toLowerCase().includes(q) || (i.topic || "").toLowerCase().includes(q) || (i.part || "").toLowerCase().includes(q))) {
          return false;
        }
      }
      return true;
    });
    const visible = filtered.slice(0, practiceFilter.limit);
    const hasMore = filtered.length > visible.length;

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Thi thử trọn bộ & Luyện tập</h1>
          <p class="page-subtitle">Tùy chọn thi cả đề 4 kỹ năng hoặc luyện chuyên sâu từng kỹ năng, từng Part.</p>
        </div>
        <div class="header-actions">
          <div style="display:flex;gap:6px">
            <button class="btn btn-outline btn-sm" id="btnBackToFullSkill">📚 Đề đầy đủ chuẩn (400)</button>
            <button class="btn btn-primary btn-sm">🧩 Từng Part/Bài lẻ (${published.length})</button>
          </div>
          <label class="badge ${st.settings.examMode ? "badge-danger" : "badge-info"}" style="cursor:pointer;padding:7px 12px;font-size:13px">
            <input type="checkbox" id="toggleExamMode" ${st.settings.examMode ? "checked" : ""} style="margin-right:4px" />
            ${st.settings.examMode ? "🔒 Chế độ Thi thật" : "💡 Chế độ Luyện tập"}
          </label>
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn" data-prac-tab="full">🏆 Thi thử trọn bộ (Đủ 4 kỹ năng)</button>
        <button class="tab-btn active" data-prac-tab="single">🎯 Luyện từng kỹ năng (${published.length})</button>
      </div>

      <div class="toolbar">
        <input type="text" id="pracSearchInput" placeholder="Tìm tiêu đề, chủ đề, Part..." value="${esc(practiceFilter.search)}" />
        <select id="pracSkillFilter" aria-label="Lọc kỹ năng">
          <option value="all" ${practiceFilter.skill === "all" ? "selected" : ""}>Tất cả kỹ năng</option>
          <option value="listening" ${practiceFilter.skill === "listening" ? "selected" : ""}>🎧 Listening</option>
          <option value="reading" ${practiceFilter.skill === "reading" ? "selected" : ""}>📖 Reading</option>
          <option value="writing" ${practiceFilter.skill === "writing" ? "selected" : ""}>✍️ Writing</option>
          <option value="speaking" ${practiceFilter.skill === "speaking" ? "selected" : ""}>🎙️ Speaking</option>
        </select>
        <select id="pracLevelFilter" aria-label="Lọc trình độ">
          <option value="all" ${practiceFilter.level === "all" ? "selected" : ""}>Mọi trình độ (B1–C1)</option>
          <option value="B1" ${practiceFilter.level === "B1" ? "selected" : ""}>Bậc 3 (B1)</option>
          <option value="B2" ${practiceFilter.level === "B2" ? "selected" : ""}>Bậc 4 (B2)</option>
          <option value="C1" ${practiceFilter.level === "C1" ? "selected" : ""}>Bậc 5 (C1)</option>
        </select>
        <span class="text-muted" style="font-size:13px">Hiển thị <strong>${visible.length}/${filtered.length}</strong> đề</span>
      </div>

      ${filtered.length === 0 ? `<div class="card empty-state">Không tìm thấy đề phù hợp bộ lọc. Hãy kiểm tra cập nhật hoặc thêm đề mới trong Ngân hàng đề!</div>` : `
        <div class="grid grid-2">
          ${visible.map(item => {
            const qCount = item.questions ? item.questions.length : (item.skill === "writing" ? `≥${item.minWords || 120} từ` : `${Math.round((item.speakSec || 180) / 60)} phút`);
            return `
              <div class="card skill-card">
                <div class="row-between">
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                    <span class="badge badge-primary">${skillIcon(item.skill)} ${skillLabel(item.skill)} · ${esc(item.part || "")}</span>
                    <span class="badge ${levelBadgeClass(item.level)}">${esc(item.level)}</span>
                    <span class="badge badge-neutral">v${item.version || 1}</span>
                  </div>
                  <span class="text-muted" style="font-size:12px">${esc(qCount)}${typeof qCount === "number" ? " câu" : ""}</span>
                </div>
                <div>
                  <h3 class="card-title" style="margin:6px 0 4px">${esc(item.title)}</h3>
                  <div class="skill-meta">Chủ đề: ${esc(item.topic || "Chung")} · Nguồn: ${esc(item.source || "core")}</div>
                </div>
                <div class="row-between mt-1">
                  <button class="btn btn-primary btn-sm" data-start-item="${esc(item.id)}">Bắt đầu làm bài</button>
                  <button class="btn btn-ghost btn-sm" data-report-id="${esc(item.id)}" data-report-title="${esc(item.title)}">🚩 Báo lỗi</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
        ${hasMore ? `<div style="text-align:center;margin-top:18px"><button class="btn btn-outline" id="btnLoadMorePrac">Xem thêm đề (${filtered.length - visible.length} đề còn lại)</button></div>` : ""}
      `}
    `;

    $$("[data-prac-tab]").forEach(btn => {
      btn.onclick = () => { practiceTab = btn.dataset.pracTab; render(); };
    });
    if ($("#btnBackToFullSkill")) {
      $("#btnBackToFullSkill").onclick = () => { practiceSubMode = "full-skill"; practiceFilter.limit = 24; render(); };
    }
    $("#toggleExamMode").onchange = (e) => {
      Store.updateSettings({ examMode: e.target.checked });
      render();
      toast(e.target.checked ? "Đã bật Chế độ Thi thật (khóa tua lại Audio)." : "Đã chuyển sang Chế độ Luyện tập.", "info");
    };
    $("#pracSearchInput").oninput = (e) => {
      practiceFilter.search = e.target.value;
      practiceFilter.limit = 24;
      render();
      const inp = $("#pracSearchInput");
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    };
    $("#pracSkillFilter").onchange = (e) => { practiceFilter.skill = e.target.value; practiceFilter.limit = 24; render(); };
    $("#pracLevelFilter").onchange = (e) => { practiceFilter.level = e.target.value; practiceFilter.limit = 24; render(); };
    if ($("#btnLoadMorePrac")) {
      $("#btnLoadMorePrac").onclick = () => { practiceFilter.limit += 24; render(); };
    }
    $$("[data-start-item]").forEach(btn => {
      btn.onclick = () => startSession(btn.dataset.startItem);
    });
    bindReportButtons(root);
  }

  /* ==========================================================================
   * 3. EXAM SIMULATOR (LISTENING, READING, WRITING, SPEAKING)
   * ========================================================================== */
  function startSession(itemId) {
    const item = Store.getState().items.find(x => x.id === itemId);
    if (!item) return;

    cleanupMediaAndTimers();
    recordedAudioUrl = null;
    recordedChunks = [];

    const defaultSec =
      item.skill === "reading" ? 15 * 60 :
      item.skill === "listening" ? Math.max(180, (item.durationSec || 60) * 3) :
      item.skill === "writing" ? (item.recommendedMin || (item.part === "Task 2" ? 40 : 20)) * 60 :
      (item.prepSec || 0) + (item.speakSec || 180);

    session = {
      item,
      examMode: Store.getState().settings.examMode,
      startedAt: Date.now(),
      remainingSec: defaultSec,
      answers: {}, // qId -> optionIndex
      flagged: {}, // qId -> bool
      activeQ: 0,
      textResponse: "",
      transcript: "",
      audioPlayedCount: 0,
      audioPlaying: false,
      prepRemaining: item.skill === "speaking" ? (item.prepSec || 0) : 0,
      speakElapsed: 0,
      recording: false,
      submitted: false,
      gradingLoading: false,
      result: null
    };

    timerInterval = setInterval(() => {
      if (!session || session.submitted) return;
      if (session.item.skill === "speaking" && session.prepRemaining > 0) {
        session.prepRemaining -= 1;
        const prepEl = $("#prepTimerVal");
        if (prepEl) prepEl.textContent = formatMMSS(session.prepRemaining);
        if (session.prepRemaining === 0) {
          toast("Hết thời gian chuẩn bị! Bắt đầu trả lời.", "warning");
        }
        return;
      }
      if (session.remainingSec > 0) {
        session.remainingSec -= 1;
        const tEl = $("#examTimerVal");
        if (tEl) {
          tEl.textContent = formatMMSS(session.remainingSec);
          tEl.parentElement.classList.toggle("urgent", session.remainingSec <= 60);
        }
        if (session.recording) {
          session.speakElapsed += 1;
          const rEl = $("#recElapsed");
          if (rEl) rEl.textContent = formatMMSS(session.speakElapsed);
        }
      } else {
        toast("Hết giờ! Hệ thống tự động nộp bài.", "warning");
        submitSession();
      }
    }, 1000);

    render();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderExamView(root) {
    const { item } = session;
    const isObjective = item.skill === "listening" || item.skill === "reading";

    const topBar = `
      <div class="exam-topbar">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <button class="btn btn-ghost btn-sm" id="btnExitExam">← Thoát</button>
          <span class="badge badge-primary">${skillIcon(item.skill)} ${skillLabel(item.skill)} · ${esc(item.part || "")}</span>
          <span class="badge ${levelBadgeClass(item.level)}">${esc(item.level)}</span>
          <strong>${esc(item.title)}</strong>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <div class="exam-timer ${session.remainingSec <= 60 ? "urgent" : ""}">
            ⏱ <span id="examTimerVal">${formatMMSS(session.remainingSec)}</span>
          </div>
          <button class="btn btn-ghost btn-sm" data-report-id="${esc(item.id)}" data-report-title="${esc(item.title)}">🚩 Báo lỗi</button>
          ${!session.submitted ? `<button class="btn btn-primary btn-sm" id="btnSubmitExam">Nộp bài & Chấm điểm</button>` : `<button class="btn btn-outline btn-sm" id="btnNewPractice">Chọn đề khác</button>`}
        </div>
      </div>
    `;

    let resultBanner = "";
    if (session.submitted && session.result) {
      resultBanner = renderResultPanel(session.result, item);
    }

    let bodyHtml = "";
    if (item.skill === "listening") {
      bodyHtml = renderListeningBody(item);
    } else if (item.skill === "reading") {
      bodyHtml = renderReadingBody(item);
    } else if (item.skill === "writing") {
      bodyHtml = renderWritingBody(item);
    } else {
      bodyHtml = renderSpeakingBody(item);
    }

    root.innerHTML = `${topBar}${resultBanner}${bodyHtml}`;

    $("#btnExitExam").onclick = () => navigate("practice");
    if ($("#btnNewPractice")) $("#btnNewPractice").onclick = () => navigate("practice");
    if ($("#btnSubmitExam")) {
      $("#btnSubmitExam").onclick = () => {
        if (isObjective) {
          const total = (item.questions || []).length;
          const answered = Object.keys(session.answers).length;
          $("#confirmSubmitBody").innerHTML = answered < total
            ? `Bạn mới trả lời <strong>${answered}/${total}</strong> câu. Bạn vẫn muốn nộp bài ngay?`
            : `Bạn đã trả lời đủ <strong>${total}/${total}</strong> câu. Sẵn sàng nộp bài & xem đáp án chi tiết?`;
        } else {
          $("#confirmSubmitBody").textContent = "Xác nhận nộp bài để hệ thống chấm điểm theo tiêu chí VSTEP?";
        }
        $("#modalConfirmSubmit").showModal();
      };
    }

    bindReportButtons(root);
    bindExamHandlers(item);
  }

  function renderResultPanel(res, item) {
    const band = res.band || Scoring.getBandInfo(res.overall);
    const criteriaHtml = res.criteria && res.criteria.length
      ? `<div class="mt-2">
          ${res.criteria.map(c => `
            <div class="bar-row">
              <div class="bar-label"><span>${esc(c.name)}</span><span>${c.score}/10</span></div>
              <div class="bar-track"><div class="bar-fill" style="width:${(c.score / 10) * 100}%"></div></div>
            </div>
          `).join("")}
        </div>`
      : "";

    const feedbackHtml = res.feedback && res.feedback.length
      ? `<ul style="margin:8px 0 0;padding-left:18px;font-size:13.5px;line-height:1.6">
          ${res.feedback.map(f => `<li>${esc(f)}</li>`).join("")}
        </ul>`
      : "";

    const upgradeHtml = res.upgradedSample
      ? `<div class="mt-2"><strong>Gợi ý nâng cấp từ AI:</strong><div class="sample-box mt-1">${esc(res.upgradedSample)}</div></div>`
      : "";

    return `
      <div class="card mb-3" style="border-color:var(--primary)">
        <div class="score-hero">
          <div class="score-circle">
            <strong>${Number(res.overall).toFixed(1)}</strong>
            <span>${esc(band.level)}</span>
          </div>
          <div style="flex:1;min-width:220px">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
              <h2 style="margin:0;font-size:20px">Kết quả bài làm</h2>
              <span class="badge ${band.badgeClass}">${esc(band.level)} · ${esc(band.bac)}</span>
              ${res.source === "gemini-ai" ? `<span class="badge badge-info">✨ Chấm bởi Gemini AI</span>` : res.source === "local-rubric" ? `<span class="badge badge-neutral">Rubric nội bộ</span>` : `<span class="badge badge-success">Chấm tự động</span>`}
            </div>
            <p class="text-muted" style="margin:4px 0 0;font-size:13.5px">${esc(res.summary || band.desc)}</p>
            ${criteriaHtml}
            ${feedbackHtml}
            ${upgradeHtml}
            ${item.sample ? `<details class="mt-2"><summary style="cursor:pointer;font-weight:650;color:var(--primary-text)">Xem bài mẫu tham khảo</summary><div class="sample-box mt-1">${esc(item.sample)}</div></details>` : ""}
          </div>
        </div>
      </div>
    `;
  }

  function renderObjectiveQuestions(questions) {
    return questions.map((q, idx) => {
      const chosen = session.answers[q.id];
      const isFlagged = !!session.flagged[q.id];
      return `
        <div class="q-block ${session.activeQ === idx ? "active-q" : ""}" id="qblock-${idx}">
          <div class="q-head">
            <div class="q-stem">Câu ${idx + 1}: ${esc(q.stem)}</div>
            <button type="button" class="btn btn-ghost btn-sm" data-flag-q="${esc(q.id)}" title="Đánh dấu xem lại">
              ${isFlagged ? "🚩 Đã đánh dấu" : "🏳️ Đánh dấu"}
            </button>
          </div>
          <div class="options-list">
            ${q.options.map((opt, oi) => {
              let cls = "option-item";
              if (session.submitted) {
                if (oi === q.answer) cls += " correct";
                else if (oi === chosen && chosen !== q.answer) cls += " wrong";
              } else if (oi === chosen) {
                cls += " selected";
              }
              return `<label class="${cls}">
                <input type="radio" name="ans-${esc(q.id)}" value="${oi}" ${oi === chosen ? "checked" : ""} ${session.submitted ? "disabled" : ""} data-q-id="${esc(q.id)}" data-q-idx="${idx}" />
                <span><strong>${String.fromCharCode(65 + oi)}.</strong> ${esc(opt)}</span>
              </label>`;
            }).join("")}
          </div>
          ${session.submitted ? `
            <div class="explanation-box">
              <strong>Đáp án đúng: ${String.fromCharCode(65 + q.answer)}.</strong> ${esc(q.explanation || "")}
              ${chosen !== q.answer ? `<button class="btn btn-sm btn-outline" style="margin-left:8px" data-add-nb="${esc(q.id)}">+ Lưu vào sổ tay lỗi</button>` : ""}
            </div>
          ` : ""}
        </div>
      `;
    }).join("");
  }

  function renderPalette(questions) {
    return `
      <div class="card palette-card">
        <div class="row-between">
          <strong style="font-size:14px">Danh sách câu hỏi</strong>
          <span class="text-muted" style="font-size:12px">${Object.keys(session.answers).length}/${questions.length}</span>
        </div>
        <div class="palette-grid">
          ${questions.map((q, idx) => {
            const cls = [
              "pal-btn",
              session.answers[q.id] !== undefined ? "answered" : "",
              session.flagged[q.id] ? "flagged" : "",
              session.activeQ === idx ? "current" : ""
            ].filter(Boolean).join(" ");
            return `<button type="button" class="${cls}" data-jump-q="${idx}">${idx + 1}</button>`;
          }).join("")}
        </div>
        <div style="font-size:12px;color:var(--text-muted);display:flex;flex-direction:column;gap:4px">
          <span>🟦 Đã trả lời · 🟠 Chấm vàng = đánh dấu</span>
          <span>${session.examMode ? "🔒 Đang bật Chế độ Thi thật" : "💡 Đang bật Chế độ Luyện tập"}</span>
        </div>
      </div>
    `;
  }

  function renderListeningBody(item) {
    const replayLocked = session.examMode && session.audioPlayedCount >= 1 && !session.submitted;
    return `
      <div class="exam-layout">
        <div>
          <div class="card mb-2">
            <div class="audio-box">
              <div class="row-between">
                <strong>🎧 Trình phát Audio Listening (Web Speech TTS)</strong>
                <span class="badge ${replayLocked ? "badge-danger" : "badge-info"}">
                  ${replayLocked ? "Đã khóa nghe lại (Thi thật)" : `Đã phát: ${session.audioPlayedCount} lần`}
                </span>
              </div>
              <div class="audio-controls">
                <button class="btn btn-primary btn-sm" id="btnPlayTts" ${replayLocked ? "disabled" : ""}>▶ Phát Audio</button>
                <button class="btn btn-outline btn-sm" id="btnStopTts">⏹ Dừng</button>
                <select id="ttsAccentSelect" style="width:auto" ${replayLocked ? "disabled" : ""}>
                  <option value="en-US" ${(item.accent || "en-US") === "en-US" ? "selected" : ""}>Giọng Mỹ (en-US)</option>
                  <option value="en-GB" ${item.accent === "en-GB" ? "selected" : ""}>Giọng Anh (en-GB)</option>
                  <option value="en-AU" ${item.accent === "en-AU" ? "selected" : ""}>Giọng Úc (en-AU)</option>
                </select>
                <div class="audio-progress"><div class="audio-progress-fill" id="ttsProgress"></div></div>
              </div>
              <div class="text-muted" style="font-size:12px">
                Mẹo: Audio sử dụng giọng đọc tổng hợp tích hợp sẵn trên trình duyệt nên hoạt động ngay cả khi offline.
              </div>
            </div>
            ${session.submitted ? `<details class="mb-2"><summary style="cursor:pointer;font-weight:650;color:var(--primary-text)">Xem Transcript bài nghe</summary><div class="sample-box mt-1">${esc(item.script)}</div></details>` : ""}
          </div>
          ${renderObjectiveQuestions(item.questions || [])}
        </div>
        ${renderPalette(item.questions || [])}
      </div>
    `;
  }

  function renderReadingBody(item) {
    const paragraphs = Array.isArray(item.passage) ? item.passage : [item.passage || ""];
    return `
      <div class="exam-layout">
        <div class="exam-split">
          <div class="card passage-pane">
            <div class="row-between mb-2">
              <span class="badge badge-primary">${esc(item.part || "Passage")}</span>
              <span class="text-muted" style="font-size:12px">${esc(item.topic || "")}</span>
            </div>
            <h3 style="margin:0 0 12px">${esc(item.title)}</h3>
            ${paragraphs.map(p => `<p>${esc(p)}</p>`).join("")}
          </div>
          <div class="questions-pane">
            ${renderObjectiveQuestions(item.questions || [])}
          </div>
        </div>
        ${renderPalette(item.questions || [])}
      </div>
    `;
  }

  function renderWritingGuideHtml(item) {
    const isTask1 = (item.part || "").toLowerCase().includes("task 1");
    const isFormal = (item.topic || "").toLowerCase().includes("formal") || !isTask1;
    if (isTask1) {
      return `
        <details class="mt-2">
          <summary style="cursor:pointer;font-weight:650;color:var(--primary-text)">📐 Cấu trúc chuẩn Writing Task 1 (ZIM.vn)</summary>
          <div class="explanation-box mt-1">
            <strong>Văn phong:</strong> ${isFormal ? "Trang trọng (Formal) — không viết tắt (I'm, don't, can't)" : "Thân mật (Informal) — giao tiếp tự nhiên, có thể dùng viết tắt"}<br/>
            <strong>1. Salutation:</strong> ${isFormal ? "Dear Sir/Madam, hoặc Dear Mr./Ms. [Họ]," : "Hi [Tên], hoặc Dear [Tên],"}<br/>
            <strong>2. Opening:</strong> Nêu lý do viết thư (1–2 câu).<br/>
            <strong>3. Body (2–3 đoạn):</strong> Giải quyết đầy đủ mọi ý hỏi/gạch đầu dòng trong đề.<br/>
            <strong>4. Closing remarks:</strong> ${isFormal ? "I look forward to hearing from you." : "Hope to hear from you soon!"}<br/>
            <strong>5. Sign-off:</strong> ${isFormal ? "Yours faithfully, / Yours sincerely," : "Best wishes, / Best, / Cheers,"}<br/>
            <span class="text-muted">Gợi ý: 20 phút · Tối thiểu 120 từ · Trọng số 1/3 điểm Writing.</span>
          </div>
        </details>
      `;
    }
    return `
      <details class="mt-2">
        <summary style="cursor:pointer;font-weight:650;color:var(--primary-text)">📐 Cấu trúc chuẩn Writing Task 2 (ZIM.vn)</summary>
        <div class="explanation-box mt-1">
          <strong>1. Introduction (30–40 từ):</strong> Paraphrase đề bài + Thesis statement (nêu rõ quan điểm/hướng bài).<br/>
          <strong>2. Body 1 (80–100 từ):</strong> Topic sentence → Explanation → Specific Example.<br/>
          <strong>3. Body 2 (80–100 từ):</strong> Topic sentence → Explanation → Specific Example.<br/>
          <strong>4. Conclusion (30–40 từ):</strong> Khẳng định lại quan điểm & tóm tắt ý chính (không thêm ý mới).<br/>
          <span class="text-muted">Gợi ý: 40 phút · Tối thiểu 250 từ · Trọng số 2/3 điểm Writing · Chấp nhận chính tả Anh–Anh hoặc Anh–Mỹ (nên nhất quán 1 chuẩn).</span>
        </div>
      </details>
    `;
  }

  function renderWritingBody(item) {
    const minWords = item.minWords || (item.part === "Task 2" ? 250 : 120);
    const isTask1 = (item.part || "").toLowerCase().includes("task 1");
    const isFormal = (item.topic || "").toLowerCase().includes("formal") || !isTask1;
    const words = Scoring.countWords(session.textResponse);
    const ok = words >= minWords;
    return `
      <div class="exam-split">
        <div class="card">
          <div class="row-between mb-2">
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <span class="badge badge-primary">${esc(item.part)}</span>
              ${isTask1 ? `<span class="badge ${isFormal ? "badge-danger" : "badge-info"}">${isFormal ? "Formal (Trang trọng)" : "Informal (Thân mật)"}</span>` : `<span class="badge badge-info">Essay · 2/3 điểm</span>`}
            </div>
            <span class="badge badge-neutral">≥${minWords} từ · ${isTask1 ? "~20 phút" : "~40 phút"}</span>
          </div>
          <h3 style="margin:0 0 10px">${esc(item.title)}</h3>
          <div class="sample-box" style="white-space:pre-wrap">${esc(item.prompt)}</div>
          ${renderWritingGuideHtml(item)}
          ${item.checklist && item.checklist.length ? `
            <div class="mt-3">
              <strong style="font-size:13.5px">Checklist đạt điểm cao:</strong>
              <ul style="margin:6px 0 0;padding-left:18px;font-size:13px;color:var(--text-muted)">
                ${item.checklist.map(c => `<li>${esc(c)}</li>`).join("")}
              </ul>
            </div>
          ` : ""}
        </div>
        <div class="card">
          <label class="field" style="margin:0">
            <span>Bài làm của bạn</span>
            <textarea class="writing-editor" id="writingInput" placeholder="Gõ bài viết tiếng Anh tại đây..." ${session.submitted ? "readonly" : ""}>${esc(session.textResponse)}</textarea>
          </label>
          <div class="word-meter">
            <span>Số từ: <strong id="wordCountVal" class="${ok ? "text-success" : "text-warning"}">${words}</strong> / ${minWords}</span>
            <span class="badge ${ok ? "badge-success" : "badge-warning"}" id="wordCountBadge">${ok ? "Đạt độ dài" : `Cần thêm ${minWords - words} từ`}</span>
          </div>
          <div class="text-muted mt-1" style="font-size:12px">
            ${Store.getState().settings.geminiApiKey ? "✨ Đã kết nối Gemini API — khi nộp bài sẽ chấm chi tiết bằng AI." : "Đang dùng Rubric nội bộ (nhập Gemini API Key trong Cài đặt nếu muốn chấm sâu bằng AI)."}
          </div>
        </div>
      </div>
    `;
  }

  function renderSpeakingGuideHtml(item) {
    const part = (item.part || "").toLowerCase();
    if (part.includes("part 1")) {
      return `
        <details class="mt-2">
          <summary style="cursor:pointer;font-weight:650;color:var(--primary-text)">🗣️ Cấu trúc chuẩn Speaking Part 1 (ZIM.vn)</summary>
          <div class="explanation-box mt-1">
            <strong>Thời lượng:</strong> ~3 phút · Không chuẩn bị trước · 20–30 giây/câu (3–4 câu/ý)<br/>
            <strong>Khung 3 bước đạt chuẩn B2:</strong><br/>
            1. <em>Direct Answer:</em> Trả lời trực tiếp vào câu hỏi.<br/>
            2. <em>Reason:</em> Giải thích lý do ngắn gọn.<br/>
            3. <em>Detail / Example:</em> Thêm 1 chi tiết hoặc ví dụ bản thân.<br/>
            <span class="text-muted">Lưu ý giọng nói: Chọn Anh–Anh hay Anh–Mỹ đều được, miễn phát âm rõ và có ngữ điệu tự nhiên.</span>
          </div>
        </details>
      `;
    }
    if (part.includes("part 2")) {
      return `
        <details class="mt-2">
          <summary style="cursor:pointer;font-weight:650;color:var(--primary-text)">🗣️ Cấu trúc chuẩn Speaking Part 2 (ZIM.vn)</summary>
          <div class="explanation-box mt-1">
            <strong>Thời lượng:</strong> ~4 phút (<strong>1 phút chuẩn bị</strong> + <strong>2 phút trình bày</strong>)<br/>
            <strong>Khung 4 bước đạt chuẩn B2:</strong><br/>
            1. <em>Introduction & Choice:</em> Nêu tình huống và chọn 1 phương án tối ưu.<br/>
            2. <em>Supporting Arguments:</em> Đưa 2–3 ưu điểm/lý do bảo vệ lựa chọn.<br/>
            3. <em>Concession / Rejection:</em> Phân tích nhược điểm, lý do bác bỏ 2 phương án còn lại.<br/>
            4. <em>Conclusion:</em> Khẳng định lại quyết định.
          </div>
        </details>
      `;
    }
    return `
      <details class="mt-2">
        <summary style="cursor:pointer;font-weight:650;color:var(--primary-text)">🗣️ Cấu trúc chuẩn Speaking Part 3 (ZIM.vn)</summary>
        <div class="explanation-box mt-1">
          <strong>Thời lượng:</strong> ~5 phút (<strong>1 phút chuẩn bị</strong> + <strong>tối đa 3 phút trình bày</strong> + câu hỏi mở rộng)<br/>
          <strong>Khung 5 bước đạt chuẩn B2:</strong><br/>
          1. <em>Lead-in:</em> Giới thiệu chủ đề lớn.<br/>
          2. <em>Main Idea 1 + Example:</em> Triển khai ý gợi ý thứ nhất.<br/>
          3. <em>Main Idea 2 + Example:</em> Triển khai ý gợi ý thứ hai.<br/>
          4. <em>Main Idea 3 / Counter-argument:</em> Ý thứ ba hoặc góc nhìn mở rộng.<br/>
          5. <em>Conclusion:</em> Tóm tắt quan điểm cá nhân.
        </div>
      </details>
    `;
  }

  function renderSpeakingBody(item) {
    const prepHtml = session.prepRemaining > 0
      ? `<div class="badge badge-warning" style="padding:8px 14px;font-size:13.5px">⏳ Thời gian chuẩn bị còn: <strong id="prepTimerVal">${formatMMSS(session.prepRemaining)}</strong></div>`
      : `<div class="badge badge-success" style="padding:6px 12px">✅ Sẵn sàng nói!</div>`;

    let promptContent = "";
    if (item.part === "Part 1") {
      promptContent = `<ul style="padding-left:18px;line-height:1.7">${(item.prompts || []).map(p => `<li>${esc(p)}</li>`).join("")}</ul>`;
    } else if (item.part === "Part 2") {
      promptContent = `<div class="sample-box" style="white-space:pre-wrap">${esc(item.situation || "")}</div>`;
    } else {
      promptContent = `
        <div class="mindmap">
          <div class="mindmap-center">${esc(item.topicMain || item.title)}</div>
          <div class="mindmap-branches">
            ${(item.branches || []).map(b => `<div class="mindmap-node">${esc(b)}</div>`).join("")}
          </div>
        </div>
        ${item.followUps && item.followUps.length ? `
          <div class="mt-2">
            <strong>Câu hỏi mở rộng (Follow-up):</strong>
            <ul style="margin:4px 0 0;padding-left:18px;font-size:13.5px">
              ${item.followUps.map(f => `<li>${esc(f)}</li>`).join("")}
            </ul>
          </div>
        ` : ""}
      `;
    }

    return `
      <div class="exam-split">
        <div class="card">
          <div class="row-between mb-2">
            <span class="badge badge-primary">${esc(item.part)}</span>
            ${prepHtml}
          </div>
          <h3 style="margin:0 0 10px">${esc(item.title)}</h3>
          ${promptContent}
          ${renderSpeakingGuideHtml(item)}
        </div>
        <div class="card">
          <div class="recorder-box">
            ${session.recording
              ? `<div class="rec-indicator"><span class="rec-dot"></span> Đang ghi âm: <span id="recElapsed">${formatMMSS(session.speakElapsed)}</span></div>`
              : `<strong>🎙️ Phòng thu câu trả lời Speaking</strong>`
            }
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
              <button class="btn ${session.recording ? "btn-danger-soft" : "btn-primary"}" id="btnToggleRec" ${session.submitted ? "disabled" : ""}>
                ${session.recording ? "⏹ Dừng ghi âm" : "● Bắt đầu ghi âm"}
              </button>
            </div>
            ${recordedAudioUrl ? `<audio controls src="${recordedAudioUrl}" style="width:100%;margin-top:6px"></audio>` : `<span class="text-muted" style="font-size:12px">Hỗ trợ ghi âm trực tiếp qua micro trình duyệt + nhận diện giọng nói (Chrome/Edge).</span>`}
          </div>

          <label class="field mt-2">
            <span>Transcript câu trả lời (tự động nhận diện hoặc nhập/dán để chấm)</span>
            <textarea id="speakingTranscript" rows="7" placeholder="Nội dung bạn nói sẽ xuất hiện ở đây nếu trình duyệt hỗ trợ SpeechRecognition..." ${session.submitted ? "readonly" : ""}>${esc(session.transcript)}</textarea>
          </label>
        </div>
      </div>
    `;
  }

  function bindExamHandlers(item) {
    // Objective handlers
    $$("input[type='radio'][data-q-id]").forEach(inp => {
      inp.onchange = () => {
        session.answers[inp.dataset.qId] = Number(inp.value);
        session.activeQ = Number(inp.dataset.qIdx);
        render();
      };
    });
    $$("[data-flag-q]").forEach(btn => {
      btn.onclick = () => {
        const qid = btn.dataset.flagQ;
        session.flagged[qid] = !session.flagged[qid];
        render();
      };
    });
    $$("[data-jump-q]").forEach(btn => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.jumpQ);
        session.activeQ = idx;
        const el = $(`#qblock-${idx}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        $$(".pal-btn").forEach((b, i) => b.classList.toggle("current", i === idx));
      };
    });
    $$("[data-add-nb]").forEach(btn => {
      btn.onclick = () => {
        const q = (item.questions || []).find(x => x.id === btn.dataset.addNb);
        if (!q) return;
        const added = Store.addNotebookEntry({
          word: q.stem,
          meaning: `Đáp án đúng: ${String.fromCharCode(65 + q.answer)}. ${q.options[q.answer]}`,
          example: q.explanation || item.title,
          level: item.level
        });
        toast(added ? "Đã lưu vào Sổ tay lỗi sai!" : "Mục này đã có trong Sổ tay.", added ? "success" : "info");
        updateSidebarMeta();
      };
    });

    // Listening TTS (Cross-platform: Native Android Capacitor TTS + Web Speech fallback)
    if ($("#btnPlayTts")) {
      $("#btnPlayTts").onclick = () => {
        if (!window.VstepTTS || !window.VstepTTS.isSupported()) {
          toast("Thiết bị không hỗ trợ đọc giọng nói TTS.", "error");
          return;
        }
        stopTts();
        const accent = $("#ttsAccentSelect").value || item.accent || "en-US";
        const rate = Store.getState().settings.ttsRate || 0.96;
        const prog = $("#ttsProgress");
        const startT = Date.now();
        const estMs = Math.max(5000, (Scoring.countWords(item.script) / 2.3) * 1000);
        ttsActive = true;
        session.audioPlayedCount += 1;

        const pInt = setInterval(() => {
          if (!ttsActive) { clearInterval(pInt); return; }
          const pct = Math.min(100, ((Date.now() - startT) / estMs) * 100);
          if (prog) prog.style.width = `${pct}%`;
        }, 250);

        window.VstepTTS.speak(item.script || "", accent, rate, () => {
          ttsActive = false;
          clearInterval(pInt);
          if (prog) prog.style.width = "100%";
          if (session && session.examMode && !session.submitted) render();
        });

        toast("Đang phát Audio Listening...", "info");
        if (session.examMode) {
          $("#btnPlayTts").disabled = true;
        }
      };
    }
    if ($("#btnStopTts")) {
      $("#btnStopTts").onclick = () => { stopTts(); toast("Đã dừng audio.", "info"); };
    }

    // Writing live word counter
    if ($("#writingInput")) {
      const minWords = item.minWords || (item.part === "Task 2" ? 250 : 120);
      $("#writingInput").oninput = (e) => {
        session.textResponse = e.target.value;
        const words = Scoring.countWords(session.textResponse);
        const ok = words >= minWords;
        $("#wordCountVal").textContent = words;
        $("#wordCountVal").className = ok ? "text-success" : "text-warning";
        $("#wordCountBadge").textContent = ok ? "Đạt độ dài" : `Cần thêm ${minWords - words} từ`;
        $("#wordCountBadge").className = `badge ${ok ? "badge-success" : "badge-warning"}`;
      };
    }

    // Speaking recorder & SpeechRecognition
    if ($("#speakingTranscript")) {
      $("#speakingTranscript").oninput = (e) => { session.transcript = e.target.value; };
    }
    if ($("#btnToggleRec")) {
      $("#btnToggleRec").onclick = () => toggleSpeakingRecording();
    }
  }

  async function toggleSpeakingRecording() {
    if (session.recording) {
      session.recording = false;
      if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
      if (recognition) { try { recognition.stop(); } catch (_) {} }
      render();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast("Trình duyệt không hỗ trợ ghi âm micro.", "error");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordedChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) recordedChunks.push(e.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: "audio/webm" });
        if (recordedAudioUrl) URL.revokeObjectURL(recordedAudioUrl);
        recordedAudioUrl = URL.createObjectURL(blob);
        stream.getTracks().forEach(t => t.stop());
        if (session) render();
      };
      mediaRecorder.start();
      session.recording = true;
      session.prepRemaining = 0;

      // Live speech-to-text if supported
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        recognition = new SR();
        recognition.lang = "en-US";
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.onresult = (ev) => {
          let added = "";
          for (let i = ev.resultIndex; i < ev.results.length; i++) {
            added += ev.results[i][0].transcript + " ";
          }
          session.transcript = (session.transcript + " " + added).trim();
          const area = $("#speakingTranscript");
          if (area) area.value = session.transcript;
        };
        try { recognition.start(); } catch (_) {}
      }
      render();
      toast("Đang ghi âm câu trả lời...", "info");
    } catch (err) {
      toast("Không truy cập được micro: " + err.message, "error");
    }
  }

  async function submitSession() {
    if (!session || session.submitted) return;
    cleanupMediaAndTimers();
    session.submitted = true;
    session.recording = false;

    const { item } = session;
    let result = null;

    if (item.skill === "listening" || item.skill === "reading") {
      const qs = item.questions || [];
      let correct = 0;
      qs.forEach(q => {
        if (session.answers[q.id] === q.answer) correct++;
      });
      const score = Scoring.scoreObjective(correct, qs.length);
      result = {
        source: "auto",
        overall: score,
        band: Scoring.getBandInfo(score),
        summary: `Đúng ${correct}/${qs.length} câu hỏi → Quy đổi thang 10: ${score.toFixed(1)} điểm.`
      };
    } else if (item.skill === "writing") {
      const apiKey = Store.getState().settings.geminiApiKey;
      if (apiKey && Scoring.countWords(session.textResponse) >= 15) {
        try {
          toast("Đang chấm bài Writing bằng Gemini AI...", "info");
          result = await Scoring.gradeWritingWithGemini(
            session.textResponse, item, apiKey, Store.getState().settings.geminiModel
          );
        } catch (err) {
          toast(err.message, "warning");
          result = Scoring.evaluateWritingLocal(session.textResponse, item);
        }
      } else {
        result = Scoring.evaluateWritingLocal(session.textResponse, item);
      }
      result.summary = `Độ dài: ${result.stats.words}/${result.stats.minWords} từ · Điểm làm tròn 0.5 theo chuẩn VSTEP.`;
    } else {
      result = Scoring.evaluateSpeakingLocal(session.transcript, session.speakElapsed || 60, item);
      result.summary = `Thời lượng nói: ${formatMMSS(session.speakElapsed)} · ${result.stats.words} từ ghi nhận.`;
    }

    session.result = result;
    Store.saveAttempt({
      itemId: item.id,
      title: item.title,
      skill: item.skill,
      part: item.part,
      level: item.level,
      score: result.overall
    });

    toast(`Đã nộp bài! Điểm quy đổi: ${Number(result.overall).toFixed(1)} (${result.band.level})`, "success");
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ==========================================================================
   * OFFICIAL VSTEP READING NORMALIZER (40Q: 4 PASSAGES × 10Q, B1 → C1)
   * Aligned with ZIM.vn VSTEP Reading structure & time pacing
   * ========================================================================== */
  const READING_SPECS = {
    1: { label: "Passage 1 (Câu 1–10)", startQ: 1, level: "B1", pacing: "10–12 phút" },
    2: { label: "Passage 2 (Câu 11–20)", startQ: 11, level: "B1–B2", pacing: "12–14 phút" },
    3: { label: "Passage 3 (Câu 21–30)", startQ: 21, level: "B2", pacing: "15–16 phút" },
    4: { label: "Passage 4 (Câu 31–40)", startQ: 31, level: "B2–C1", pacing: "15 phút" }
  };

  function buildReadingPassage10Q(item, passageNum) {
    const spec = READING_SPECS[passageNum] || READING_SPECS[1];
    const baseQs = (item.questions || []).map((q, idx) => ({
      ...q,
      qType: q.qType || ["Main Idea", "Detail", "Vocabulary", "Detail", "Inference", "Purpose"][idx] || "Detail"
    }));
    const paras = Array.isArray(item.passage) ? item.passage : [item.passage || ""];
    const topicText = item.topic || "the passage topic";
    const idPrefix = `${item.id}-p${passageNum}`;

    // Pick a salient keyword from the passage for Vocabulary/Reference questions
    const fullText = paras.join(" ");
    const candidateWords = (fullText.match(/\b[a-z]{7,12}\b/gi) || []).filter(w =>
      !["however", "because", "through", "between", "without", "another", "overall", "whether"].includes(w.toLowerCase())
    );
    const vocabWord = candidateWords[0] || "approach";
    const refPronoun = /\bthey\b/i.test(fullText) ? "they" : /\btheir\b/i.test(fullText) ? "their" : "this";

    const extraBank = [
      {
        qType: "Vocabulary",
        stem: `The word "${vocabWord}" in the passage is closest in meaning to:`,
        options: ["Key factor / related concept", "Completely unrelated object", "Temporary holiday", "Outdated rule"],
        answer: 0,
        explanation: `Dựa vào ngữ cảnh trong bài, từ "${vocabWord}" mang nghĩa gắn liền với khái niệm/yếu tố chính được phân tích.`
      },
      {
        qType: "Negative Factual (NOT/EXCEPT)",
        stem: "Which of the following is NOT mentioned in the passage?",
        options: [
          `Key factors related to ${topicText.toLowerCase()}`,
          "Practical strategies or recommendations",
          "A mandatory global tax law passed in 1890",
          "Potential benefits or challenges discussed"
        ],
        answer: 2,
        explanation: "Đạo luật thuế toàn cầu năm 1890 hoàn toàn không được nhắc đến trong bài đọc."
      },
      {
        qType: "Reference",
        stem: `What does the word "${refPronoun}" in the passage most likely refer to?`,
        options: [
          `The main subjects or ideas in ${topicText.toLowerCase()}`,
          "The author's personal phone number",
          "An unrelated city government",
          "The final exam date"
        ],
        answer: 0,
        explanation: `Đại từ "${refPronoun}" quy chiếu ngược về danh từ/nhóm đối tượng chính đã nêu ở câu liền trước.`
      },
      {
        qType: "Inference",
        stem: "What can be inferred from the passage?",
        options: [
          "All problems will disappear overnight without effort",
          "Thoughtful planning and balanced measures improve long-term outcomes",
          "Experts unanimously reject every new approach",
          "Public awareness has zero effect on results"
        ],
        answer: 1,
        explanation: "Suy luận logic từ luận điểm toàn bài: cần lập kế hoạch cân bằng và giáo dục liên tục để đạt hiệu quả bền vững."
      },
      {
        qType: "Author's Purpose",
        stem: "What is the author's main purpose in writing this passage?",
        options: [
          "To sell a specific commercial gadget",
          `To examine and explain key aspects of ${topicText.toLowerCase()}`,
          "To tell a fictional adventure story",
          "To criticize every reader personally"
        ],
        answer: 1,
        explanation: "Mục đích chính của tác giả là phân tích khách quan các khía cạnh liên quan đến chủ đề bài viết."
      },
      {
        qType: "Sentence Insertion",
        stem: "Where would the following sentence best fit? \"However, turning awareness into lasting action requires clear guidance and cooperation.\"",
        options: [
          "At the very beginning before the title",
          "In the concluding paragraph to reinforce the solution",
          "Between two unrelated random numbers",
          "Nowhere—it contradicts the entire text"
        ],
        answer: 1,
        explanation: "Câu chứa từ nối 'However' tổng kết hướng giải quyết, phù hợp nhất ở đoạn kết bài."
      },
      {
        qType: "Detail",
        stem: "What tone does the author adopt throughout the passage?",
        options: ["Informative and balanced", "Hostile and aggressive", "Sarcastic and mocking", "Playful and childish"],
        answer: 0,
        explanation: "Giọng văn chuẩn bài đọc học thuật VSTEP: khách quan, cung cấp thông tin và cân bằng."
      }
    ];

    const finalQs = baseQs.slice(0, 10);
    let exIdx = 0;
    while (finalQs.length < 10 && exIdx < extraBank.length) {
      const tpl = extraBank[exIdx++];
      finalQs.push({
        id: `${idPrefix}-x${exIdx}`,
        ...tpl
      });
    }

    return {
      ...item,
      part: spec.label,
      startQ: spec.startQ,
      pacingHint: spec.pacing,
      targetLevel: spec.level,
      questions: finalQs
    };
  }

  /* ==========================================================================
   * OFFICIAL VSTEP LISTENING BUNDLES (35Q: P1 8Q, P2 12Q, P3 15Q — ALL A/B/C/D)
   * ========================================================================== */
  const LISTENING_SPECS = {
    1: {
      partLabel: "Part 1 (Câu 1–8)",
      startQ: 1,
      instructionSec: 60,
      prepSec: 45,
      clipFallbackSec: 20,
      breakSec: 5,
      unitLabel: "đoạn thông báo",
      spokenIntro: "Listening Test, Part 1. You will hear eight short announcements or instructions. There is one question for each announcement. Choose the best answer A, B, C, or D. You will hear each recording only once. You have forty-five seconds to read the eight questions.",
      desc: "<strong>Hướng dẫn (60s)</strong> → <strong>Đọc trước câu 1–8 (45s)</strong> → <strong>8 đoạn (~20s/đoạn, nghỉ 5s)</strong> · 4 phương án A–D · Kết hợp giọng <strong>Anh – Anh (en-GB)</strong> & <strong>Anh – Mỹ (en-US)</strong>."
    },
    2: {
      partLabel: "Part 2 (Câu 9–20)",
      startQ: 9,
      instructionSec: 30,
      prepSec: 25,
      clipFallbackSec: 135,
      breakSec: 35,
      unitLabel: "đoạn hội thoại",
      spokenIntro: "Listening Test, Part 2. You will hear three conversations. There are four questions for each conversation. Choose the best answer A, B, C, or D. You will hear each recording only once. You have twenty-five seconds to read questions nine to twelve.",
      desc: "<strong>Hướng dẫn (30s)</strong> → <strong>Đọc trước câu 9–12 (25s)</strong> → <strong>3 hội thoại (~2–2,5 phút/đoạn, nghỉ 35s)</strong> · 4 phương án A–D · Kết hợp giọng <strong>en-GB & en-US</strong>."
    },
    3: {
      partLabel: "Part 3 (Câu 21–35)",
      startQ: 21,
      instructionSec: 25,
      prepSec: 25,
      clipFallbackSec: 180,
      breakSec: 35,
      unitLabel: "bài giảng / diễn thuyết",
      spokenIntro: "Listening Test, Part 3. You will hear three lectures or talks. There are five questions for each talk. Choose the best answer A, B, C, or D. You will hear each recording only once. You have twenty-five seconds to read questions twenty-one to twenty-five.",
      desc: "<strong>Hướng dẫn (25s)</strong> → <strong>Đọc trước câu 21–25 (25s)</strong> → <strong>3 bài giảng (~3 phút/đoạn, nghỉ 35s)</strong> · 4 phương án A–D · Kết hợp giọng <strong>en-GB & en-US</strong>."
    }
  };

  function buildListeningBundle(partNum, items) {
    if (!items || !items.length) return null;
    const spec = LISTENING_SPECS[partNum];
    const clips = items.map((it, idx) => {
      // Official VSTEP Listening mixes British (en-GB) & American (en-US) English
      let acc = it.accent || (idx % 2 === 0 ? "en-US" : "en-GB");
      if (acc !== "en-GB" && acc !== "en-US") acc = idx % 2 === 0 ? "en-GB" : "en-US";
      return {
        index: idx + 1,
        itemId: it.id,
        title: it.title,
        accent: acc,
        script: it.script || "",
        questions: it.questions || []
      };
    });
    const allQuestions = clips.reduce((acc, c) => acc.concat(c.questions), []);
    return {
      id: `lis-p${partNum}-bundle-${clips.map(c => c.itemId).join("-").slice(0, 32)}`,
      skill: "listening",
      partNum,
      part: spec.partLabel,
      level: partNum === 1 ? "B1" : partNum === 2 ? "B2" : "C1",
      title: `Listening Part ${partNum} chuẩn (${allQuestions.length} câu · ${clips.length} ${spec.unitLabel})`,
      isListeningBundle: true,
      spec,
      startQ: spec.startQ,
      clips,
      questions: allQuestions
    };
  }

  let part1Timer = null;
  let part1State = null;

  function stopPart1Sequence() {
    if (part1Timer) { clearInterval(part1Timer); part1Timer = null; }
    stopTts();
    part1State = null;
  }

  function startPart1Sequence(bundle, onUpdate) {
    stopPart1Sequence();
    const spec = bundle.spec || LISTENING_SPECS[1];
    part1State = {
      bundleId: bundle.id,
      phase: "instruction",
      phaseSec: spec.instructionSec,
      clipIdx: 0,
      inBreak: false,
      clipStartedAt: 0
    };

    const speakText = (text, lang, onEnd) => {
      if (!window.VstepTTS || !window.VstepTTS.isSupported()) {
        if (onEnd) onEnd();
        return;
      }
      window.VstepTTS.speak(text, lang || "en-US", Store.getState().settings.ttsRate || 0.96, onEnd);
    };

    speakText(spec.spokenIntro, "en-US");

    const playCurrentClip = () => {
      if (!part1State || !bundle.clips[part1State.clipIdx]) return;
      const clip = bundle.clips[part1State.clipIdx];
      part1State.inBreak = false;
      part1State.phaseSec = spec.clipFallbackSec;
      part1State.clipStartedAt = Date.now();
      onUpdate();
      const labelWord = bundle.partNum === 1 ? "Announcement" : bundle.partNum === 2 ? "Conversation" : "Lecture";
      speakText(`${labelWord} number ${part1State.clipIdx + 1}. ${clip.script}`, clip.accent, () => {
        if (!part1State || part1State.phase !== "main" || part1State.inBreak) return;
        if (Date.now() - (part1State.clipStartedAt || 0) >= 3000) {
          if (part1State.clipIdx < bundle.clips.length - 1) {
            part1State.inBreak = true;
            part1State.phaseSec = spec.breakSec;
            onUpdate();
          } else {
            part1State.phase = "done";
            part1State.phaseSec = 0;
            if (part1Timer) { clearInterval(part1Timer); part1Timer = null; }
            toast(`Đã hoàn thành ${bundle.part}!`, "success");
            onUpdate();
          }
        }
      });
    };

    part1Timer = setInterval(() => {
      if (!part1State) { clearInterval(part1Timer); return; }
      if (part1State.phase === "instruction") {
        part1State.phaseSec -= 1;
        if (part1State.phaseSec <= 0) {
          part1State.phase = "prep";
          part1State.phaseSec = spec.prepSec;
          toast(`Hết hướng dẫn. Bắt đầu ${spec.prepSec}s đọc trước câu hỏi!`, "info");
        }
        onUpdate();
      } else if (part1State.phase === "prep") {
        part1State.phaseSec -= 1;
        if (part1State.phaseSec <= 0) {
          part1State.phase = "main";
          part1State.clipIdx = 0;
          playCurrentClip();
        } else {
          onUpdate();
        }
      } else if (part1State.phase === "main") {
        part1State.phaseSec -= 1;
        if (part1State.inBreak) {
          if (part1State.phaseSec <= 0) {
            part1State.clipIdx += 1;
            playCurrentClip();
          } else {
            onUpdate();
          }
        } else {
          if (part1State.phaseSec <= 0) {
            if (part1State.clipIdx < bundle.clips.length - 1) {
              part1State.inBreak = true;
              part1State.phaseSec = spec.breakSec;
            } else {
              part1State.phase = "done";
              if (part1Timer) { clearInterval(part1Timer); part1Timer = null; }
              toast(`Đã hoàn thành ${bundle.part}!`, "success");
            }
          }
          onUpdate();
        }
      }
    }, 1000);

    onUpdate();
  }

  function skipPart1Phase(bundle, onUpdate) {
    if (!part1State) return;
    const spec = bundle.spec || LISTENING_SPECS[1];
    stopTts();

    const triggerClip = (idx) => {
      part1State.clipIdx = idx;
      part1State.inBreak = false;
      part1State.phaseSec = spec.clipFallbackSec;
      part1State.clipStartedAt = Date.now();
      const clip = bundle.clips[idx];
      if (clip && window.VstepTTS && window.VstepTTS.isSupported()) {
        const labelWord = bundle.partNum === 1 ? "Announcement" : bundle.partNum === 2 ? "Conversation" : "Lecture";
        window.VstepTTS.speak(
          `${labelWord} number ${idx + 1}. ${clip.script || ""}`,
          clip.accent || "en-US",
          Store.getState().settings.ttsRate || 0.96,
          () => {
            if (!part1State || part1State.phase !== "main" || part1State.inBreak) return;
            if (Date.now() - (part1State.clipStartedAt || 0) >= 3000) {
              if (part1State.clipIdx < bundle.clips.length - 1) {
                part1State.inBreak = true;
                part1State.phaseSec = spec.breakSec;
              } else {
                part1State.phase = "done";
                if (part1Timer) { clearInterval(part1Timer); part1Timer = null; }
              }
              onUpdate();
            }
          }
        );
      }
    };

    if (part1State.phase === "instruction") {
      part1State.phase = "prep";
      part1State.phaseSec = spec.prepSec;
    } else if (part1State.phase === "prep") {
      part1State.phase = "main";
      triggerClip(0);
    } else if (part1State.phase === "main") {
      if (part1State.clipIdx < bundle.clips.length - 1) {
        triggerClip(part1State.clipIdx + 1);
      } else {
        part1State.phase = "done";
        if (part1Timer) { clearInterval(part1Timer); part1Timer = null; }
      }
    }
    onUpdate();
  }

  /* ==========================================================================
   * 3B. FULL 4-SKILL VSTEP MOCK EXAM RUNNER & UNIFIED MOET SCORER
   * ========================================================================== */
  const SKILL_ORDER = ["listening", "reading", "writing", "speaking"];

  function startMockSession(mockSet) {
    cleanupMediaAndTimers();
    session = null;
    mockSession = {
      set: mockSet,
      examMode: Store.getState().settings.examMode,
      activeSkill: "listening",
      activeSubIdx: { listening: 0, reading: 0, writing: 0, speaking: 0 },
      remainingBySkill: {
        listening: mockSet.skills.listening.durationSec,
        reading: mockSet.skills.reading.durationSec,
        writing: mockSet.skills.writing.durationSec,
        speaking: mockSet.skills.speaking.durationSec
      },
      completedSkills: { listening: false, reading: false, writing: false, speaking: false },
      answers: {}, // qId -> optionIndex
      flagged: {}, // qId -> bool
      playedCounts: {}, // itemId -> count
      writings: {}, // itemId -> text
      transcripts: {}, // itemId -> text
      submitted: false,
      result: null
    };

    timerInterval = setInterval(() => {
      if (!mockSession || mockSession.submitted) return;
      const sk = mockSession.activeSkill;
      if (mockSession.remainingBySkill[sk] > 0) {
        mockSession.remainingBySkill[sk] -= 1;
        const el = $("#mockTimerVal");
        if (el) {
          el.textContent = formatMMSS(mockSession.remainingBySkill[sk]);
          el.parentElement.classList.toggle("urgent", mockSession.remainingBySkill[sk] <= 120);
        }
      } else {
        const curIdx = SKILL_ORDER.indexOf(sk);
        mockSession.completedSkills[sk] = true;
        if (curIdx < SKILL_ORDER.length - 1) {
          mockSession.activeSkill = SKILL_ORDER[curIdx + 1];
          toast(`Hết giờ phần ${skillLabel(sk)}! Chuyển sang ${skillLabel(mockSession.activeSkill)}.`, "warning");
          render();
        } else {
          toast("Hết giờ toàn bài thi! Hệ thống tự động chấm điểm 4 kỹ năng.", "warning");
          submitMockSession();
        }
      }
    }, 1000);

    render();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function renderMockExamView(root) {
    const ms = mockSession;
    const sk = ms.activeSkill;
    const skillObj = ms.set.skills[sk];
    const items = skillObj.items || [];
    const subIdx = Math.min(ms.activeSubIdx[sk] || 0, Math.max(0, items.length - 1));
    const item = items[subIdx];
    const curStep = SKILL_ORDER.indexOf(sk);

    const isOnlySkill = !!ms.onlySkill;
    const topBar = `
      <div class="exam-topbar">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <button class="btn btn-ghost btn-sm" id="btnExitMock">← Thoát</button>
          <span class="badge badge-primary">${isOnlySkill ? `${skillIcon(sk)} Đề chuẩn ${skillLabel(sk)}` : "🏆 Thi thử 4 kỹ năng"}</span>
          <strong>${esc(ms.set.title)}</strong>
        </div>
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <div class="exam-timer ${ms.remainingBySkill[sk] <= 120 ? "urgent" : ""}">
            ⏱ ${skillLabel(sk)}: <span id="mockTimerVal">${formatMMSS(ms.remainingBySkill[sk])}</span>
          </div>
          ${!isOnlySkill && !ms.submitted && curStep < 3 ? `<button class="btn btn-outline btn-sm" id="btnMockNextSkill">Chuyển sang ${skillLabel(SKILL_ORDER[curStep + 1])} →</button>` : ""}
          ${!ms.submitted ? `<button class="btn btn-primary btn-sm" id="btnMockSubmitAll">${isOnlySkill ? "Nộp bài & Chấm điểm" : "Nộp toàn bộ đề (4 kỹ năng)"}</button>` : `<button class="btn btn-outline btn-sm" id="btnMockBackHub">Chọn đề khác</button>`}
        </div>
      </div>
    `;

    const stepper = isOnlySkill ? "" : `
      <div class="mock-stepper">
        ${SKILL_ORDER.map((s, i) => {
          const cls = [
            "mock-step",
            s === sk ? "active" : "",
            ms.completedSkills[s] && s !== sk ? "done" : ""
          ].filter(Boolean).join(" ");
          return `<button type="button" class="${cls}" data-mock-skill="${s}">
            <span class="mock-step-num">${ms.completedSkills[s] ? "✓" : i + 1}</span>
            <span>${skillIcon(s)} ${skillLabel(s)}</span>
          </button>`;
        }).join("")}
      </div>
    `;

    let resultBanner = "";
    if (ms.submitted && ms.result) {
      const r = ms.result;
      resultBanner = `
        <div class="card mb-3" style="border-color:var(--primary)">
          <div class="score-hero">
            <div class="score-circle">
              <strong>${r.overall.rounded.toFixed(1)}</strong>
              <span>${esc(r.overall.band.level)}</span>
            </div>
            <div style="flex:1;min-width:220px">
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                <h2 style="margin:0;font-size:20px">Bảng điểm VSTEP 4 kỹ năng chính thức</h2>
                <span class="badge ${r.overall.band.badgeClass}">${esc(r.overall.band.level)} · ${esc(r.overall.band.bac)}</span>
              </div>
              <p class="text-muted" style="margin:4px 0 0;font-size:13.5px">
                Trung bình gốc: <strong>${r.overall.raw.toFixed(2)}</strong> → Làm tròn 0,5 chuẩn Bộ GD&ĐT: <strong>${r.overall.rounded.toFixed(1)}</strong> (${esc(r.overall.band.desc)})
              </p>
              <div class="mock-score-grid">
                <div class="mock-score-box">
                  <div class="ms-label">🎧 Listening</div>
                  <div class="ms-val">${r.scores.listening.toFixed(1)}</div>
                  <div class="ms-sub">${r.details.listening}</div>
                </div>
                <div class="mock-score-box">
                  <div class="ms-label">📖 Reading</div>
                  <div class="ms-val">${r.scores.reading.toFixed(1)}</div>
                  <div class="ms-sub">${r.details.reading}</div>
                </div>
                <div class="mock-score-box">
                  <div class="ms-label">✍️ Writing</div>
                  <div class="ms-val">${r.scores.writing.toFixed(1)}</div>
                  <div class="ms-sub">${r.details.writing}</div>
                </div>
                <div class="mock-score-box">
                  <div class="ms-label">🎙️ Speaking</div>
                  <div class="ms-val">${r.scores.speaking.toFixed(1)}</div>
                  <div class="ms-sub">${r.details.speaking}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    const subpartTabs = `
      <div class="subpart-tabs">
        ${items.map((it, idx) => {
          let label = it.part || `Phần ${idx + 1}`;
          if (sk === "writing") {
            label = (it.part || "").toLowerCase().includes("task 1")
              ? "Task 1 (Thư · 1/3 điểm)"
              : "Task 2 (Luận · 2/3 điểm)";
          } else if (sk === "speaking") {
            const p = (it.part || "").toLowerCase();
            label = p.includes("part 1") ? "Part 1 (Tương tác · 3')"
              : p.includes("part 2") ? "Part 2 (Giải pháp · 1' + 2')"
              : "Part 3 (Chủ đề · 1' + 3')";
          }
          return `<button type="button" class="subpart-btn ${idx === subIdx ? "active" : ""}" data-mock-sub="${idx}">
            ${esc(label)}
          </button>`;
        }).join("")}
      </div>
    `;

    let bodyHtml = `<div class="card empty-state">Không có bài cho kỹ năng này.</div>`;
    if (item) {
      if (sk === "listening") {
        if (item.isListeningBundle) {
          const p1s = part1State && part1State.bundleId === item.id ? part1State : null;
          const totalClips = item.clips.length;
          const spec = item.spec || LISTENING_SPECS[item.partNum || 1];
          const phaseLabel = !p1s ? "Chưa bắt đầu — Nhấn để chạy đúng trình tự chuẩn VSTEP"
            : p1s.phase === "instruction" ? `Giai đoạn 1/3: Nghe hướng dẫn Part ${item.partNum} (${p1s.phaseSec}s)`
            : p1s.phase === "prep" ? `Giai đoạn 2/3: Đọc & chuẩn bị câu hỏi (${p1s.phaseSec}s)`
            : p1s.phase === "main" ? (p1s.inBreak ? `Nghỉ chuyển đoạn → Đoạn ${p1s.clipIdx + 2}/${totalClips} (${p1s.phaseSec}s)` : `Giai đoạn 3/3: Đang phát đoạn ${p1s.clipIdx + 1}/${totalClips} (${formatMMSS(p1s.phaseSec)})`)
            : `Đã hoàn tất phát ${totalClips} đoạn băng (chỉ nghe 1 lần)`;
          const alreadyDone = ms.examMode && (ms.playedCounts[item.id] || 0) >= 1 && !p1s;
          const activeClip = p1s && p1s.phase === "main" && item.clips[p1s.clipIdx] ? item.clips[p1s.clipIdx] : null;
          const showTranscript = ms.submitted || !ms.examMode;
          const qGroupedHtml = item.partNum === 1
            ? item.clips.map((c, idx) => {
                const q = c.questions[0];
                if (!q) return "";
                const qNum = (item.startQ || 1) + idx;
                const chosen = ms.answers[q.id];
                return `
                  <div class="q-block" style="${activeClip && activeClip.index === c.index ? "border-color:var(--primary);box-shadow:0 0 0 2px var(--primary-soft)" : ""}">
                    <div class="row-between mb-1">
                      <div class="q-stem">Câu ${qNum}: ${esc(q.stem)}</div>
                      <div style="display:flex;gap:6px;align-items:center">
                        <span class="badge badge-neutral" style="font-size:10.5px">${esc(c.accent)}</span>
                        ${!ms.examMode ? `<button type="button" class="btn btn-outline btn-sm" data-play-single-clip="${idx}">🔊 Nghe đoạn ${c.index}</button>` : ""}
                      </div>
                    </div>
                    <div class="options-list">
                      ${q.options.map((opt, oi) => {
                        let cls = "option-item";
                        if (ms.submitted) {
                          if (oi === q.answer) cls += " correct";
                          else if (oi === chosen && chosen !== q.answer) cls += " wrong";
                        } else if (oi === chosen) {
                          cls += " selected";
                        }
                        return `<label class="${cls}">
                          <input type="radio" name="mock-${esc(q.id)}" value="${oi}" ${oi === chosen ? "checked" : ""} ${ms.submitted ? "disabled" : ""} data-mock-q="${esc(q.id)}" />
                          <span><strong>${String.fromCharCode(65 + oi)}.</strong> ${esc(opt)}</span>
                        </label>`;
                      }).join("")}
                    </div>
                    ${ms.submitted ? `<div class="explanation-box"><strong>Đáp án đúng: ${String.fromCharCode(65 + q.answer)}.</strong> ${esc(q.explanation || "")}</div>` : ""}
                    ${showTranscript ? `<details class="mt-2"><summary style="cursor:pointer;font-size:12.5px;font-weight:650;color:var(--primary-text)">📄 Xem transcript đoạn ${c.index} — ${esc(c.title)}</summary><div class="sample-box mt-1" style="font-size:13px">${esc(c.script || "(Không có nội dung)")}</div></details>` : ""}
                  </div>
                `;
              }).join("")
            : (() => {
                let cursor = item.startQ || 1;
                return item.clips.map(c => {
                  const blockStart = cursor;
                  const blockEnd = cursor + (c.questions || []).length - 1;
                  cursor = blockEnd + 1;
                  return `<div class="card mb-2">
                    <div class="row-between mb-2">
                      <strong>${item.partNum === 2 ? "💬 Hội thoại" : "🎓 Bài giảng"} ${c.index}/${totalClips}: ${esc(c.title)}</strong>
                      <div style="display:flex;gap:6px;align-items:center">
                        <span class="badge badge-neutral">Câu ${blockStart}–${blockEnd}</span>
                        ${!ms.examMode ? `<button type="button" class="btn btn-outline btn-sm" data-play-single-clip="${c.index - 1}">🔊 Nghe đoạn ${c.index}</button>` : ""}
                      </div>
                    </div>
                    ${renderMockObjectiveQuestions(c.questions || [], blockStart)}
                    ${showTranscript ? `<details class="mt-2"><summary style="cursor:pointer;font-size:12.5px;font-weight:650;color:var(--primary-text)">📄 Xem transcript ${item.partNum === 2 ? "hội thoại" : "bài giảng"} ${c.index}</summary><div class="sample-box mt-1" style="font-size:13px">${esc(c.script || "(Không có nội dung)")}</div></details>` : ""}
                  </div>`;
                }).join("");
              })();

          bodyHtml = `
            <div class="card mb-2">
              <div class="audio-box">
                <div class="row-between">
                  <strong>🎧 ${esc(item.title)}</strong>
                  <span class="badge ${alreadyDone || p1s?.phase === "done" ? "badge-danger" : "badge-info"}">${esc(phaseLabel)}</span>
                </div>
                <div class="text-muted" style="font-size:12.5px">
                  Cấu trúc chuẩn: ${spec.desc}
                  ${activeClip ? `<br/><strong>Đang phát:</strong> Đoạn ${activeClip.index}/${totalClips} — ${esc(activeClip.title)}` : ""}
                </div>
                <div class="audio-controls">
                  <button class="btn btn-primary btn-sm" id="mockBtnStartP1" ${alreadyDone || p1s ? "disabled" : ""}>▶ Bắt đầu băng Listening Part ${item.partNum}</button>
                  ${p1s && p1s.phase !== "done" ? `<button class="btn btn-outline btn-sm" id="mockBtnSkipP1">Bỏ qua sang bước tiếp →</button>` : ""}
                  ${p1s ? `<button class="btn btn-ghost btn-sm" id="mockBtnStopP1">⏹ Dừng băng</button>` : ""}
                </div>
              </div>
            </div>
            ${qGroupedHtml}
          `;
        } else {
          const played = ms.playedCounts[item.id] || 0;
          const locked = ms.examMode && played >= 1 && !ms.submitted;
          bodyHtml = `
            <div class="card mb-2">
              <div class="audio-box">
                <div class="row-between">
                  <strong>🎧 ${esc(item.part)}: ${esc(item.title)}</strong>
                  <span class="badge ${locked ? "badge-danger" : "badge-info"}">${locked ? "Đã khóa nghe lại" : `Đã phát: ${played} lần`}</span>
                </div>
                <div class="audio-controls">
                  <button class="btn btn-primary btn-sm" id="mockBtnPlayTts" ${locked ? "disabled" : ""}>▶ Phát Audio</button>
                  <button class="btn btn-outline btn-sm" id="mockBtnStopTts">⏹ Dừng</button>
                  <span class="badge badge-neutral">${esc(item.accent || "en-US")}</span>
                </div>
              </div>
              ${ms.submitted ? `<details><summary style="cursor:pointer;font-weight:650;color:var(--primary-text)">Xem Transcript</summary><div class="sample-box mt-1">${esc(item.script)}</div></details>` : ""}
            </div>
            ${renderMockObjectiveQuestions(item.questions || [], 1)}
          `;
        }
      } else if (sk === "reading") {
        const paragraphs = Array.isArray(item.passage) ? item.passage : [item.passage || ""];
        bodyHtml = `
          <div class="exam-split">
            <div class="card passage-pane">
              <div class="row-between mb-2">
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <span class="badge badge-primary">${esc(item.part || "Passage")}</span>
                  <span class="badge badge-info">Gợi ý: ${esc(item.pacingHint || "15 phút")} · ${esc(item.targetLevel || item.level)}</span>
                </div>
                <span class="text-muted" style="font-size:12px">${esc(item.topic || "")}</span>
              </div>
              <h3 style="margin:0 0 12px">${esc(item.title)}</h3>
              ${paragraphs.map(p => `<p>${esc(p)}</p>`).join("")}
            </div>
            <div class="questions-pane">${renderMockObjectiveQuestions(item.questions || [], item.startQ || 1)}</div>
          </div>
        `;
      } else if (sk === "writing") {
        const val = ms.writings[item.id] || "";
        const minWords = item.minWords || (item.part === "Task 2" ? 250 : 120);
        const isTask1 = (item.part || "").toLowerCase().includes("task 1");
        const isFormal = (item.topic || "").toLowerCase().includes("formal") || !isTask1;
        const wc = Scoring.countWords(val);
        bodyHtml = `
          <div class="exam-split">
            <div class="card">
              <div class="row-between mb-2">
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <span class="badge badge-primary">${esc(item.part)}</span>
                  ${isTask1 ? `<span class="badge ${isFormal ? "badge-danger" : "badge-info"}">${isFormal ? "Formal" : "Informal"} · 1/3 điểm</span>` : `<span class="badge badge-info">Essay · 2/3 điểm</span>`}
                </div>
                <span class="badge badge-neutral">≥${minWords} từ · ${isTask1 ? "~20 phút" : "~40 phút"}</span>
              </div>
              <h3 style="margin:0 0 10px">${esc(item.title)}</h3>
              <div class="sample-box" style="white-space:pre-wrap">${esc(item.prompt)}</div>
              ${renderWritingGuideHtml(item)}
              ${ms.submitted && item.sample ? `<details class="mt-2"><summary style="cursor:pointer;font-weight:650;color:var(--primary-text)">Xem bài mẫu</summary><div class="sample-box mt-1">${esc(item.sample)}</div></details>` : ""}
            </div>
            <div class="card">
              <label class="field" style="margin:0">
                <span>Bài viết ${esc(item.part)}</span>
                <textarea class="writing-editor" id="mockWritingInput" placeholder="Gõ bài viết tiếng Anh tại đây..." ${ms.submitted ? "readonly" : ""}>${esc(val)}</textarea>
              </label>
              <div class="word-meter">
                <span>Số từ: <strong id="mockWordCount" class="${wc >= minWords ? "text-success" : "text-warning"}">${wc}</strong> / ${minWords}</span>
                <span class="badge ${wc >= minWords ? "badge-success" : "badge-warning"}">${wc >= minWords ? "Đạt độ dài" : `Thiếu ${minWords - wc} từ`}</span>
              </div>
            </div>
          </div>
        `;
      } else {
        const tr = ms.transcripts[item.id] || "";
        let promptHtml = "";
        if (item.part === "Part 1") {
          promptHtml = `<ul style="padding-left:18px;line-height:1.7">${(item.prompts || []).map(p => `<li>${esc(p)}</li>`).join("")}</ul>`;
        } else if (item.part === "Part 2") {
          promptHtml = `<div class="sample-box" style="white-space:pre-wrap">${esc(item.situation || "")}</div>`;
        } else {
          promptHtml = `
            <div class="mindmap">
              <div class="mindmap-center">${esc(item.topicMain || item.title)}</div>
              <div class="mindmap-branches">${(item.branches || []).map(b => `<div class="mindmap-node">${esc(b)}</div>`).join("")}</div>
            </div>
            ${item.followUps && item.followUps.length ? `<ul style="padding-left:18px;font-size:13.5px">${item.followUps.map(f => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
          `;
        }
        bodyHtml = `
          <div class="exam-split">
            <div class="card">
              <div class="row-between mb-2">
                <span class="badge badge-primary">${esc(item.part)}</span>
                <span class="badge badge-info">${
                  (item.part || "").toLowerCase().includes("part 1") ? "Không chuẩn bị · ~3 phút"
                  : (item.part || "").toLowerCase().includes("part 2") ? "Chuẩn bị 1' · Trình bày 2'"
                  : "Chuẩn bị 1' · Trình bày tối đa 3'"
                }</span>
              </div>
              <h3 style="margin:0 0 10px">${esc(item.title)}</h3>
              ${promptHtml}
              ${renderSpeakingGuideHtml(item)}
              ${ms.submitted && item.sample ? `<details class="mt-2"><summary style="cursor:pointer;font-weight:650;color:var(--primary-text)">Xem bài mẫu gợi ý</summary><div class="sample-box mt-1">${esc(item.sample)}</div></details>` : ""}
            </div>
            <div class="card">
              <label class="field" style="margin:0">
                <span>Nội dung trả lời / Transcript Speaking (${esc(item.part)})</span>
                <textarea id="mockSpeakingInput" rows="10" placeholder="Nhập hoặc dán nội dung bạn nói để hệ thống chấm rubric Speaking..." ${ms.submitted ? "readonly" : ""}>${esc(tr)}</textarea>
              </label>
              <div class="text-muted mt-1" style="font-size:12px">Mẹo: Để ghi âm micro trực tiếp từng câu, bạn có thể luyện riêng ở tab <strong>Luyện từng kỹ năng → Speaking</strong>.</div>
            </div>
          </div>
        `;
      }
    }

    root.innerHTML = `${topBar}${resultBanner}${stepper}${subpartTabs}${bodyHtml}`;

    $("#btnExitMock").onclick = () => navigate("practice");
    if ($("#btnMockBackHub")) $("#btnMockBackHub").onclick = () => { cleanupMediaAndTimers(); mockSession = null; render(); };
    if ($("#btnMockNextSkill")) {
      $("#btnMockNextSkill").onclick = () => {
        stopTts();
        ms.completedSkills[sk] = true;
        ms.activeSkill = SKILL_ORDER[curStep + 1];
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      };
    }
    if ($("#btnMockSubmitAll")) {
      $("#btnMockSubmitAll").onclick = () => {
        if (confirm("Xác nhận nộp toàn bộ đề thi 4 kỹ năng và tính điểm Overall chuẩn VSTEP?")) {
          submitMockSession();
        }
      };
    }

    $$("[data-mock-skill]").forEach(btn => {
      btn.onclick = () => {
        stopTts();
        ms.activeSkill = btn.dataset.mockSkill;
        render();
      };
    });
    $$("[data-mock-sub]").forEach(btn => {
      btn.onclick = () => {
        stopTts();
        ms.activeSubIdx[sk] = Number(btn.dataset.mockSub);
        render();
      };
    });

    $$("input[type='radio'][data-mock-q]").forEach(inp => {
      inp.onchange = () => {
        ms.answers[inp.dataset.mockQ] = Number(inp.value);
        render();
      };
    });

    if ($("#mockBtnStartP1") && item && item.isListeningBundle) {
      $("#mockBtnStartP1").onclick = () => {
        ms.playedCounts[item.id] = (ms.playedCounts[item.id] || 0) + 1;
        startPart1Sequence(item, () => { if (mockSession) renderMockExamView($("#viewContainer")); });
      };
    }
    if ($("#mockBtnSkipP1") && item && item.isListeningBundle) {
      $("#mockBtnSkipP1").onclick = () => {
        skipPart1Phase(item, () => { if (mockSession) renderMockExamView($("#viewContainer")); });
      };
    }
    if ($("#mockBtnStopP1")) {
      $("#mockBtnStopP1").onclick = () => {
        stopPart1Sequence();
        toast("Đã dừng băng Listening Part " + (item?.partNum || 1) + ".", "info");
        renderMockExamView($("#viewContainer"));
      };
    }
    $$("[data-play-single-clip]").forEach(btn => {
      btn.onclick = () => {
        if (!item || !item.clips) return;
        const c = item.clips[Number(btn.dataset.playSingleClip)];
        if (!c || !window.VstepTTS || !window.VstepTTS.isSupported()) {
          toast("Thiết bị không hỗ trợ đọc giọng nói TTS.", "error");
          return;
        }
        const labelWord = item.partNum === 1 ? "Announcement" : item.partNum === 2 ? "Conversation" : "Lecture";
        window.VstepTTS.speak(
          `${labelWord} number ${c.index}. ${c.script || ""}`,
          c.accent || "en-US",
          Store.getState().settings.ttsRate || 0.96
        );
        toast(`Đang phát đoạn ${c.index}: ${c.title}`, "info");
      };
    });
    if ($("#mockBtnPlayTts") && item) {
      $("#mockBtnPlayTts").onclick = () => {
        if (!window.VstepTTS || !window.VstepTTS.isSupported()) {
          toast("Thiết bị không hỗ trợ đọc giọng nói TTS.", "error");
          return;
        }
        ms.playedCounts[item.id] = (ms.playedCounts[item.id] || 0) + 1;
        window.VstepTTS.speak(item.script || "", item.accent || "en-US", Store.getState().settings.ttsRate || 0.96);
        toast(`Đang phát Audio ${item.part}...`, "info");
        if (ms.examMode) $("#mockBtnPlayTts").disabled = true;
      };
    }
    if ($("#mockBtnStopTts")) {
      $("#mockBtnStopTts").onclick = () => { stopTts(); toast("Đã dừng audio.", "info"); };
    }
    if ($("#mockWritingInput") && item) {
      const minW = item.minWords || (item.part === "Task 2" ? 250 : 120);
      $("#mockWritingInput").oninput = (e) => {
        ms.writings[item.id] = e.target.value;
        const wc = Scoring.countWords(e.target.value);
        const wcEl = $("#mockWordCount");
        if (wcEl) {
          wcEl.textContent = wc;
          wcEl.className = wc >= minW ? "text-success" : "text-warning";
        }
      };
    }
    if ($("#mockSpeakingInput") && item) {
      $("#mockSpeakingInput").oninput = (e) => {
        ms.transcripts[item.id] = e.target.value;
      };
    }
  }

  function renderMockObjectiveQuestions(questions, startNum = 1) {
    const ms = mockSession;
    return questions.map((q, idx) => {
      const chosen = ms.answers[q.id];
      return `
        <div class="q-block">
          <div class="row-between mb-1">
            <div class="q-stem">Câu ${startNum + idx}: ${esc(q.stem)}</div>
            ${q.qType ? `<span class="badge badge-neutral" style="font-size:10.5px">${esc(q.qType)}</span>` : ""}
          </div>
          <div class="options-list">
            ${q.options.map((opt, oi) => {
              let cls = "option-item";
              if (ms.submitted) {
                if (oi === q.answer) cls += " correct";
                else if (oi === chosen && chosen !== q.answer) cls += " wrong";
              } else if (oi === chosen) {
                cls += " selected";
              }
              return `<label class="${cls}">
                <input type="radio" name="mock-${esc(q.id)}" value="${oi}" ${oi === chosen ? "checked" : ""} ${ms.submitted ? "disabled" : ""} data-mock-q="${esc(q.id)}" />
                <span><strong>${String.fromCharCode(65 + oi)}.</strong> ${esc(opt)}</span>
              </label>`;
            }).join("")}
          </div>
          ${ms.submitted ? `<div class="explanation-box"><strong>Đáp án đúng: ${String.fromCharCode(65 + q.answer)}.</strong> ${esc(q.explanation || "")}</div>` : ""}
        </div>
      `;
    }).join("");
  }

  function submitMockSession() {
    if (!mockSession || mockSession.submitted) return;
    cleanupMediaAndTimers();
    const ms = mockSession;
    ms.submitted = true;
    SKILL_ORDER.forEach(s => { ms.completedSkills[s] = true; });

    // 1. Listening
    let lCorrect = 0, lTotal = 0;
    ms.set.skills.listening.items.forEach(it => {
      (it.questions || []).forEach(q => {
        lTotal++;
        if (ms.answers[q.id] === q.answer) lCorrect++;
      });
    });
    const lScore = Scoring.scoreObjective(lCorrect, lTotal);

    // 2. Reading
    let rCorrect = 0, rTotal = 0;
    ms.set.skills.reading.items.forEach(it => {
      (it.questions || []).forEach(q => {
        rTotal++;
        if (ms.answers[q.id] === q.answer) rCorrect++;
      });
    });
    const rScore = Scoring.scoreObjective(rCorrect, rTotal);

    // 3. Writing (Task 1 = 1/3, Task 2 = 2/3)
    const wrItems = ms.set.skills.writing.items;
    const w1 = wrItems[0] ? Scoring.evaluateWritingLocal(ms.writings[wrItems[0].id] || "", wrItems[0]).overall : 0;
    const w2 = wrItems[1] ? Scoring.evaluateWritingLocal(ms.writings[wrItems[1].id] || "", wrItems[1]).overall : w1;
    const wScore = Scoring.roundHalf((w1 + 2 * w2) / 3);

    // 4. Speaking (Average of Part 1, 2, 3)
    const spItems = ms.set.skills.speaking.items;
    const spScores = spItems.map(it => Scoring.evaluateSpeakingLocal(ms.transcripts[it.id] || "", 120, it).overall);
    const sScore = spScores.length ? Scoring.roundHalf(spScores.reduce((a, b) => a + b, 0) / spScores.length) : 0;

    const scores = { listening: lScore, reading: rScore, writing: wScore, speaking: sScore };
    const overall = Scoring.computeOverall(scores);
    const details = {
      listening: `Đúng ${lCorrect}/${lTotal} câu`,
      reading: `Đúng ${rCorrect}/${rTotal} câu`,
      writing: `T1: ${w1.toFixed(1)} · T2: ${w2.toFixed(1)}`,
      speaking: `${spItems.length} phần`
    };

    if (ms.onlySkill) {
      const onlyScore = scores[ms.onlySkill];
      const onlyBand = Scoring.getBandInfo(onlyScore);
      ms.result = {
        scores,
        overall: { raw: onlyScore, rounded: onlyScore, band: onlyBand },
        details
      };
      Store.saveAttempt({
        itemId: ms.set.id,
        title: ms.set.title,
        skill: ms.onlySkill,
        part: `Đề chuẩn (${details[ms.onlySkill]})`,
        level: onlyBand.level,
        score: onlyScore
      });
      toast(`Hoàn thành ${skillLabel(ms.onlySkill)}! Điểm: ${onlyScore.toFixed(1)} (${onlyBand.level})`, "success");
    } else {
      ms.result = { scores, overall, details };
      Store.saveAttempt({
        itemId: ms.set.id,
        title: ms.set.title,
        skill: "full",
        part: "4 kỹ năng",
        level: overall.band.level,
        score: overall.rounded,
        breakdown: scores,
        itemIds: ms.set.itemIds || []
      });
      toast(`Hoàn thành đề thi 4 kỹ năng! Overall: ${overall.rounded.toFixed(1)} (${overall.band.level})`, "success");
    }
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ==========================================================================
   * 4. CONTINUOUS QUESTION BANK CMS & SYNC VIEW
   * ========================================================================== */
  function renderBankView(root) {
    const st = Store.getState();
    const stats = Store.getStats();

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Ngân hàng đề & Cập nhật liên tục</h1>
          <p class="page-subtitle">Kiến trúc phiên bản hóa (Incremental Sync), duyệt đề 2 bước, đóng góp đề thi thật và sinh đề AI.</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-primary" id="btnBankSyncTop">${stats.hasDemoUpdate ? "⚡ Cập nhật đề mới ngay" : "🔄 Kiểm tra cập nhật"}</button>
          <button class="btn btn-outline" id="btnBankNewItem">+ Thêm đề thủ công</button>
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn ${bankTab === "sync" ? "active" : ""}" data-bank-tab="sync">🔄 Đồng bộ & Feed</button>
        <button class="tab-btn ${bankTab === "manage" ? "active" : ""}" data-bank-tab="manage">🗂️ Quản lý CMS (${st.items.length})</button>
        <button class="tab-btn ${bankTab === "contribute" ? "active" : ""}" data-bank-tab="contribute">📝 Đóng góp đề thi thật</button>
        <button class="tab-btn ${bankTab === "generate" ? "active" : ""}" data-bank-tab="generate">✨ Tạo đề bằng AI</button>
      </div>

      <div id="bankTabContent"></div>
    `;

    $$("[data-bank-tab]").forEach(btn => {
      btn.onclick = () => { bankTab = btn.dataset.bankTab; renderBankView(root); };
    });
    $("#btnBankSyncTop").onclick = (e) => handleQuickSync(e.currentTarget);
    $("#btnBankNewItem").onclick = () => openItemEditor(null);

    const content = $("#bankTabContent");
    if (bankTab === "sync") renderBankSyncTab(content);
    else if (bankTab === "manage") renderBankManageTab(content);
    else if (bankTab === "contribute") renderBankContributeTab(content);
    else renderBankGenerateTab(content);
  }

  function renderBankSyncTab(el) {
    const st = Store.getState();
    const nextPack = Store.getNextAvailableDemoPack();

    el.innerHTML = `
      <div class="grid grid-2 mb-3">
        <div class="card">
          <h3 class="card-title">Trạng thái đồng bộ trực tiếp</h3>
          <p class="text-muted" style="font-size:13.5px;margin:0 0 12px">
            Phiên bản hiện tại: <strong>v${esc(st.bankVersion)}</strong> · Lần đồng bộ cuối: <strong>${formatDate(st.lastSyncAt)}</strong>
          </p>
          ${nextPack ? `
            <div class="explanation-box mb-2">
              <strong>🔔 Phát hiện gói đề mới v${esc(nextPack.version)}:</strong> ${esc(nextPack.changelog)}
            </div>
          ` : `
            <div class="badge badge-success mb-2" style="padding:7px 12px">✅ Đã áp dụng toàn bộ gói đề demo mới nhất</div>
          `}
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary" id="btnSyncRunNow">${nextPack ? `Tải & gộp gói v${esc(nextPack.version)}` : "Kiểm tra lại"}</button>
            <button class="btn btn-outline" id="btnExportJson">⬇ Xuất JSON ngân hàng</button>
            <label class="btn btn-outline" style="cursor:pointer">
              ⬆ Nhập JSON đề
              <input type="file" id="inputImportJson" accept=".json,application/json" hidden />
            </label>
          </div>
        </div>

        <div class="card">
          <h3 class="card-title">Kết nối Remote Feed URL (Tùy chọn)</h3>
          <p class="text-muted" style="font-size:13px;margin:0 0 10px">
            Dán đường dẫn JSON công khai (GitHub Raw, Cloudflare R2, API CMS của bạn). Ứng dụng sẽ đồng bộ tăng dần theo <code>id</code> và <code>version</code>.
          </p>
          <label class="field">
            <span>Feed JSON URL</span>
            <input type="url" id="feedUrlInput" placeholder="https://example.com/vstep-bank-feed.json" value="${esc(st.feedUrl)}" />
          </label>
          <button class="btn btn-primary-soft btn-sm" id="btnSaveFeedUrl">Lưu URL feed</button>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Lịch sử cập nhật & Báo lỗi gần đây</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Phiên bản</th><th>Thay đổi</th><th>Ghi chú</th><th>Thời gian</th></tr></thead>
            <tbody>
              ${st.syncLogs.map(l => `
                <tr>
                  <td><span class="badge badge-primary">v${esc(l.version)}</span></td>
                  <td>+${l.added} mới · ${l.updated} sửa</td>
                  <td>${esc(l.note)}</td>
                  <td class="text-muted">${formatDate(l.at)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    $("#btnSyncRunNow").onclick = (e) => handleQuickSync(e.currentTarget);
    $("#btnSaveFeedUrl").onclick = () => {
      Store.setFeedUrl($("#feedUrlInput").value);
      toast("Đã lưu đường dẫn Remote Feed!", "success");
    };
    $("#btnExportJson").onclick = () => {
      const blob = new Blob([Store.exportBankJson()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `vstep-bank-v${st.bankVersion}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast("Đã xuất file JSON ngân hàng đề!", "success");
    };
    $("#inputImportJson").onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const json = JSON.parse(text);
        const items = Array.isArray(json) ? json : (json.items || []);
        const res = Store.mergePack(items, json.version || `import-${new Date().toISOString().slice(0, 10)}`, `Nhập từ file: ${file.name}`);
        toast(`Đã nhập thành công: +${res.added} mới, ${res.updated} cập nhật.`, "success");
        render();
      } catch (err) {
        toast("File JSON không hợp lệ: " + err.message, "error");
      }
    };
  }

  function renderBankManageTab(el) {
    const st = Store.getState();
    const list = st.items.filter(i => {
      if (cmsFilter.skill !== "all" && i.skill !== cmsFilter.skill) return false;
      if (cmsFilter.status !== "all" && i.status !== cmsFilter.status) return false;
      if (cmsFilter.search) {
        const q = cmsFilter.search.toLowerCase();
        const hit = (i.title || "").toLowerCase().includes(q) || (i.topic || "").toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    el.innerHTML = `
      <div class="toolbar">
        <input type="text" id="cmsSearch" placeholder="Tìm tiêu đề, chủ đề..." value="${esc(cmsFilter.search)}" />
        <select id="cmsSkill">
          <option value="all" ${cmsFilter.skill === "all" ? "selected" : ""}>Mọi kỹ năng</option>
          <option value="listening" ${cmsFilter.skill === "listening" ? "selected" : ""}>Listening</option>
          <option value="reading" ${cmsFilter.skill === "reading" ? "selected" : ""}>Reading</option>
          <option value="writing" ${cmsFilter.skill === "writing" ? "selected" : ""}>Writing</option>
          <option value="speaking" ${cmsFilter.skill === "speaking" ? "selected" : ""}>Speaking</option>
        </select>
        <select id="cmsStatus">
          <option value="all" ${cmsFilter.status === "all" ? "selected" : ""}>Mọi trạng thái</option>
          <option value="published" ${cmsFilter.status === "published" ? "selected" : ""}>Đã xuất bản</option>
          <option value="review" ${cmsFilter.status === "review" ? "selected" : ""}>Chờ duyệt</option>
          <option value="draft" ${cmsFilter.status === "draft" ? "selected" : ""}>Bản nháp</option>
        </select>
      </div>

      <div class="card table-wrap">
        <table>
          <thead><tr><th>Tiêu đề</th><th>Kỹ năng</th><th>Bậc</th><th>Trạng thái</th><th>Phiên bản</th><th>Thao tác</th></tr></thead>
          <tbody>
            ${list.map(it => `
              <tr>
                <td>
                  <strong>${esc(it.title)}</strong>
                  <div class="text-muted" style="font-size:12px">${esc(it.topic || "")}${it.reportFlag ? ` · <span class="text-danger">🚩 ${esc(it.reportFlag)}</span>` : ""}</div>
                </td>
                <td>${skillIcon(it.skill)} ${skillLabel(it.skill)} · ${esc(it.part || "")}</td>
                <td><span class="badge ${levelBadgeClass(it.level)}">${esc(it.level)}</span></td>
                <td>${statusBadge(it.status)}</td>
                <td>v${it.version || 1}</td>
                <td style="white-space:nowrap">
                  ${it.status !== "published" ? `<button class="btn btn-success btn-sm" data-approve="${esc(it.id)}">Duyệt</button>` : `<button class="btn btn-outline btn-sm" data-unpublish="${esc(it.id)}">Ẩn</button>`}
                  <button class="btn btn-ghost btn-sm" data-edit="${esc(it.id)}">Sửa</button>
                  <button class="btn btn-danger-soft btn-sm" data-del="${esc(it.id)}">Xóa</button>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

    $("#cmsSearch").oninput = (e) => { cmsFilter.search = e.target.value; renderBankManageTab(el); };
    $("#cmsSkill").onchange = (e) => { cmsFilter.skill = e.target.value; renderBankManageTab(el); };
    $("#cmsStatus").onchange = (e) => { cmsFilter.status = e.target.value; renderBankManageTab(el); };
    $$("[data-approve]").forEach(b => b.onclick = () => {
      Store.setItemStatus(b.dataset.approve, "published");
      toast("Đã duyệt & xuất bản đề vào phòng thi!", "success");
      render();
    });
    $$("[data-unpublish]").forEach(b => b.onclick = () => {
      Store.setItemStatus(b.dataset.unpublish, "draft");
      toast("Đã chuyển về bản nháp.", "info");
      render();
    });
    $$("[data-edit]").forEach(b => b.onclick = () => openItemEditor(b.dataset.edit));
    $$("[data-del]").forEach(b => b.onclick = () => {
      if (confirm("Xóa đề này khỏi ngân hàng?")) {
        Store.deleteItem(b.dataset.del);
        toast("Đã xóa đề.", "info");
        render();
      }
    });
  }

  function renderBankContributeTab(el) {
    el.innerHTML = `
      <div class="card" style="max-width:720px">
        <h3 class="card-title">📝 Gửi review đề thi thật (Cộng đồng đóng góp)</h3>
        <p class="text-muted" style="font-size:13.5px;margin:0 0 14px">
          Đề đóng góp sẽ được đưa vào trạng thái <strong>Chờ duyệt</strong> trong tab Quản lý CMS để biên tập viên kiểm tra trước khi xuất bản.
        </p>
        <form id="formContribute">
          <div class="grid grid-3">
            <label class="field">
              <span>Kỹ năng</span>
              <select id="conSkill">
                <option value="writing">Writing</option>
                <option value="speaking">Speaking</option>
                <option value="reading">Reading</option>
                <option value="listening">Listening</option>
              </select>
            </label>
            <label class="field">
              <span>Phần (Part/Task)</span>
              <input type="text" id="conPart" value="Task 2" required />
            </label>
            <label class="field">
              <span>Độ khó ước tính</span>
              <select id="conLevel">
                <option value="B1">B1</option>
                <option value="B2" selected>B2</option>
                <option value="C1">C1</option>
              </select>
            </label>
          </div>
          <label class="field">
            <span>Tiêu đề ngắn gọn</span>
            <input type="text" id="conTitle" placeholder="VD: Đề thi Writing Task 2 ngày 15/12 — Du lịch vũ trụ" required />
          </label>
          <label class="field">
            <span>Chủ đề</span>
            <input type="text" id="conTopic" placeholder="VD: Science, Education, Environment..." required />
          </label>
          <label class="field">
            <span>Nội dung đề bài / gợi ý nhớ lại</span>
            <textarea id="conPrompt" rows="5" placeholder="Nhập nội dung đề thi hoặc các ý chính bạn nhớ được..." required></textarea>
          </label>
          <button type="submit" class="btn btn-primary">Gửi vào hàng chờ duyệt</button>
        </form>
      </div>
    `;

    $("#formContribute").onsubmit = (e) => {
      e.preventDefault();
      const skill = $("#conSkill").value;
      const part = $("#conPart").value.trim();
      const level = $("#conLevel").value;
      const title = $("#conTitle").value.trim();
      const topic = $("#conTopic").value.trim();
      const prompt = $("#conPrompt").value.trim();

      const item = { skill, part, level, title, topic, status: "review", source: "community" };
      if (skill === "writing") {
        item.prompt = prompt;
        item.minWords = part.toLowerCase().includes("1") ? 120 : 250;
        item.checklist = ["Hoàn thành đủ yêu cầu đề bài", "Chia đoạn rõ ràng & đúng văn phong"];
      } else if (skill === "speaking") {
        item.situation = prompt;
        item.topicMain = title;
        item.branches = ["Lý do 1", "Lý do 2", "Lý do 3", "(Ý riêng)"];
        item.prompts = [prompt];
        item.prepSec = 60;
        item.speakSec = 180;
      } else if (skill === "reading") {
        item.passage = prompt.split(/\n\s*\n/);
        item.questions = [{
          id: Store.uid("q"),
          stem: "What is the main idea of the passage?",
          options: ["Option A", "Option B", "Option C", "Option D"],
          answer: 0,
          explanation: "Cần biên tập viên bổ sung câu hỏi chi tiết trước khi duyệt."
        }];
      } else {
        item.script = prompt;
        item.accent = "en-US";
        item.questions = [{
          id: Store.uid("q"),
          stem: "What is the announcement mainly about?",
          options: ["Option A", "Option B", "Option C", "Option D"],
          answer: 0,
          explanation: "Cần biên tập viên bổ sung đáp án trước khi duyệt."
        }];
      }

      Store.upsertItem(item);
      toast("Cảm ơn! Đề đóng góp đã được đưa vào hàng chờ duyệt.", "success");
      bankTab = "manage";
      cmsFilter.status = "review";
      render();
    };
  }

  function renderBankGenerateTab(el) {
    const hasKey = !!Store.getState().settings.geminiApiKey;
    el.innerHTML = `
      <div class="card" style="max-width:720px">
        <h3 class="card-title">✨ Tạo đề mới bằng AI (đưa vào hàng chờ duyệt)</h3>
        <p class="text-muted" style="font-size:13.5px;margin:0 0 12px">
          ${hasKey
            ? "Đã phát hiện Gemini API Key. Hệ thống sẽ sinh đề mới chuẩn định dạng VSTEP và đưa thẳng vào hàng chờ duyệt CMS."
            : "Chưa nhập Gemini API Key (trong Cài đặt). Bạn vẫn có thể bấm tạo để sinh khung đề mẫu offline nhanh."}
        </p>
        <form id="formAiGen">
          <div class="grid grid-3">
            <label class="field">
              <span>Kỹ năng</span>
              <select id="genSkill">
                <option value="writing">Writing</option>
                <option value="speaking">Speaking</option>
                <option value="reading">Reading</option>
                <option value="listening">Listening</option>
              </select>
            </label>
            <label class="field">
              <span>Phần</span>
              <select id="genPart">
                <option value="Task 2">Task 2 / Part 2</option>
                <option value="Task 1">Task 1 / Part 1</option>
                <option value="Part 3">Part 3 / Passage 3</option>
              </select>
            </label>
            <label class="field">
              <span>Trình độ</span>
              <select id="genLevel">
                <option value="B1">B1</option>
                <option value="B2" selected>B2</option>
                <option value="C1">C1</option>
              </select>
            </label>
          </div>
          <label class="field">
            <span>Chủ đề muốn sinh đề</span>
            <input type="text" id="genTopic" value="Digital detox and youth mental health" required />
          </label>
          <button type="submit" class="btn btn-primary" id="btnGenSubmit">
            ${hasKey ? "✨ Sinh đề bằng Gemini AI" : "Tạo khung đề mẫu nhanh"}
          </button>
        </form>
      </div>
    `;

    $("#formAiGen").onsubmit = async (e) => {
      e.preventDefault();
      const skill = $("#genSkill").value;
      const part = $("#genPart").value;
      const level = $("#genLevel").value;
      const topic = $("#genTopic").value.trim();
      const btn = $("#btnGenSubmit");
      btn.disabled = true;
      btn.textContent = "Đang tạo đề...";

      try {
        const key = Store.getState().settings.geminiApiKey;
        if (key) {
          const generated = await Scoring.generateQuestionWithGemini(
            skill, part, level, topic, key, Store.getState().settings.geminiModel
          );
          if (Array.isArray(generated.questions)) {
            generated.questions = generated.questions.map(q => ({ ...q, id: Store.uid("q") }));
          }
          Store.upsertItem({
            ...generated,
            skill, part, level,
            topic: generated.topic || topic,
            title: generated.title || `Đề ${skillLabel(skill)}: ${topic}`,
            status: "review",
            source: "gemini-ai"
          });
          toast("Đã sinh đề mới bằng Gemini AI → Hàng chờ duyệt!", "success");
        } else {
          // Offline structured template
          const tpl = {
            skill, part, level, topic,
            title: `[Mẫu] ${skillLabel(skill)} (${level}): ${topic}`,
            status: "review",
            source: "template-generator"
          };
          if (skill === "writing") {
            tpl.minWords = part === "Task 1" ? 120 : 250;
            tpl.prompt = `Write a ${part === "Task 1" ? "letter/email" : "well-structured essay"} discussing "${topic}". Include clear arguments and relevant examples. Write at least ${tpl.minWords} words.`;
            tpl.checklist = ["Trả lời đúng trọng tâm chủ đề", "Chia đoạn mạch lạc", `Đủ tối thiểu ${tpl.minWords} từ`];
          } else if (skill === "speaking") {
            tpl.prepSec = 60;
            tpl.speakSec = 180;
            tpl.topicMain = topic;
            tpl.branches = ["Social impact", "Personal benefit", "Long-term challenge", "(Your own idea)"];
            tpl.situation = `Discuss the following topic: ${topic}.`;
          } else if (skill === "reading") {
            tpl.passage = [`Draft passage about ${topic}. Please replace or expand with full academic text before publishing.`];
            tpl.questions = [{ id: Store.uid("q"), stem: `What is the main focus of the text about ${topic}?`, options: ["Main benefit", "Unrelated history", "Minor statistic", "Fiction story"], answer: 0, explanation: "Cần rà soát trước khi duyệt." }];
          } else {
            tpl.script = `Short announcement about ${topic}. Please expand the spoken script before publishing.`;
            tpl.accent = "en-US";
            tpl.questions = [{ id: Store.uid("q"), stem: `What topic is the speaker discussing?`, options: [topic, "Weather", "Sports", "Travel"], answer: 0, explanation: "Cần rà soát trước khi duyệt." }];
          }
          Store.upsertItem(tpl);
          toast("Đã tạo khung đề mẫu vào hàng chờ duyệt CMS!", "success");
        }
        bankTab = "manage";
        cmsFilter.status = "review";
        render();
      } catch (err) {
        toast("Không sinh được đề: " + err.message, "error");
        btn.disabled = false;
        btn.textContent = "Thử lại";
      }
    };
  }

  /* ==========================================================================
   * 5. NOTEBOOK & SPACED REPETITION FLASHCARDS
   * ========================================================================== */
  function renderNotebookView(root) {
    const nb = Store.getState().notebook;
    const due = nb.filter(n => !n.nextReviewAt || new Date(n.nextReviewAt) <= new Date());
    const card = due.length ? due[flashcardIdx % due.length] : null;

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Sổ tay lỗi sai & Từ vựng</h1>
          <p class="page-subtitle">Ôn tập theo phương pháp lặp lại ngắt quãng (Spaced Repetition) — còn <strong>${due.length}</strong> thẻ đến hạn hôm nay.</p>
        </div>
      </div>

      <div class="grid grid-2 mb-3">
        <div class="card">
          <h3 class="card-title">Lật thẻ ôn tập hôm nay</h3>
          ${card ? `
            <div class="flashcard" id="flashcardBox" title="Nhấn để lật thẻ">
              <span class="badge ${levelBadgeClass(card.level || "B2")}" style="align-self:center">${esc(card.level || "B2")}</span>
              <div style="font-size:20px;font-weight:750">${esc(card.word)}</div>
              ${flashcardFlipped ? `
                <div style="border-top:1px solid var(--border);padding-top:12px">
                  <div style="font-size:15px;color:var(--primary-text);font-weight:600">${esc(card.meaning)}</div>
                  <div class="text-muted mt-1" style="font-size:13px">${esc(card.example || "")}</div>
                </div>
              ` : `<div class="text-muted" style="font-size:13px">Nhấn vào thẻ để xem đáp án / nghĩa</div>`}
            </div>
            <div style="display:flex;gap:8px;justify-content:center;margin-top:12px">
              <button class="btn btn-danger-soft btn-sm" data-sr="hard">Khó (Ôn lại sớm)</button>
              <button class="btn btn-primary-soft btn-sm" data-sr="good">Nhớ vừa</button>
              <button class="btn btn-success btn-sm" data-sr="easy">Rất nhớ</button>
            </div>
          ` : `<div class="empty-state">🎉 Tuyệt vời! Bạn đã ôn xong tất cả thẻ đến hạn hôm nay.</div>`}
        </div>

        <div class="card">
          <h3 class="card-title">Thêm từ vựng / cấu trúc mới</h3>
          <form id="formAddNb">
            <label class="field"><span>Từ vựng / Câu hỏi sai</span><input type="text" id="nbWord" required placeholder="VD: sustainable (adj)" /></label>
            <label class="field"><span>Nghĩa / Đáp án đúng</span><input type="text" id="nbMeaning" required placeholder="VD: bền vững, có thể duy trì lâu dài" /></label>
            <label class="field"><span>Ví dụ / Ghi chú</span><input type="text" id="nbExample" placeholder="VD: Sustainable tourism protects local culture." /></label>
            <label class="field">
              <span>Trình độ</span>
              <select id="nbLevel"><option value="B1">B1</option><option value="B2" selected>B2</option><option value="C1">C1</option></select>
            </label>
            <button type="submit" class="btn btn-primary w-full">+ Lưu vào sổ tay</button>
          </form>
        </div>
      </div>

      <div class="card table-wrap">
        <h3 class="card-title">Tất cả mục đã lưu (${nb.length})</h3>
        <table>
          <thead><tr><th>Từ / Câu hỏi</th><th>Nghĩa / Đáp án</th><th>Bậc</th><th>Ôn lại</th><th></th></tr></thead>
          <tbody>
            ${nb.map(n => `
              <tr>
                <td><strong>${esc(n.word)}</strong><div class="text-muted" style="font-size:12px">${esc(n.example || "")}</div></td>
                <td>${esc(n.meaning)}</td>
                <td><span class="badge ${levelBadgeClass(n.level || "B2")}">${esc(n.level || "B2")}</span></td>
                <td class="text-muted">${formatDate(n.nextReviewAt)}</td>
                <td><button class="btn btn-ghost btn-sm" data-del-nb="${esc(n.id)}">✕</button></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;

    if ($("#flashcardBox")) {
      $("#flashcardBox").onclick = () => { flashcardFlipped = !flashcardFlipped; renderNotebookView(root); };
    }
    $$("[data-sr]").forEach(btn => {
      btn.onclick = () => {
        if (!card) return;
        Store.reviewNotebookEntry(card.id, btn.dataset.sr);
        flashcardFlipped = false;
        flashcardIdx++;
        render();
      };
    });
    $("#formAddNb").onsubmit = (e) => {
      e.preventDefault();
      Store.addNotebookEntry({
        word: $("#nbWord").value.trim(),
        meaning: $("#nbMeaning").value.trim(),
        example: $("#nbExample").value.trim(),
        level: $("#nbLevel").value
      });
      toast("Đã thêm vào sổ tay!", "success");
      render();
    };
    $$("[data-del-nb]").forEach(btn => {
      btn.onclick = () => { Store.deleteNotebookEntry(btn.dataset.delNb); render(); };
    });
  }

  /* ==========================================================================
   * 6. OFFICIAL VSTEP SCORE CALCULATOR
   * ========================================================================== */
  let calcState = { listening: 6.0, reading: 6.5, writing: 5.5, speaking: 5.0 };

  function renderCalculatorView(root) {
    const renderScoreSummary = () => {
      const res = Scoring.computeOverall(calcState);
      const gapToB2 = Math.max(0, 5.75 - res.raw);
      const gapToC1 = Math.max(0, 8.25 - res.raw);
      return `
        <div class="score-hero">
          <div class="score-circle">
            <strong>${res.rounded.toFixed(1)}</strong>
            <span>${esc(res.band.level)}</span>
          </div>
          <div>
            <div class="badge ${res.band.badgeClass}" style="font-size:13px;padding:4px 12px">${esc(res.band.level)} · ${esc(res.band.bac)}</div>
            <p class="mt-1" style="margin-bottom:6px">Trung bình gốc: <strong class="mono">${res.raw.toFixed(2)}</strong> → Làm tròn: <strong class="mono">${res.rounded.toFixed(1)}</strong></p>
            <p class="text-muted" style="font-size:13px;margin:0">${esc(res.band.desc)}</p>
          </div>
        </div>

        <div class="explanation-box mt-3">
          <strong>Quy tắc làm tròn chuẩn VSTEP:</strong><br/>
          • Phần thập phân <code>.00 – .24</code> → làm tròn về <code>.0</code><br/>
          • Phần thập phân <code>.25 – .74</code> → làm tròn về <code>.5</code><br/>
          • Phần thập phân <code>.75 – .99</code> → làm tròn lên số nguyên tiếp theo
        </div>

        <div class="mt-2" style="font-size:13.5px">
          ${res.rounded < 6.0 ? `<div>• Cần tăng trung bình thêm <strong class="mono">+${gapToB2.toFixed(2)}</strong> điểm (mốc gốc 5.75) để lên <strong>B2 (6.0)</strong>.</div>` : ""}
          ${res.rounded < 8.5 ? `<div>• Cần tăng trung bình thêm <strong class="mono">+${gapToC1.toFixed(2)}</strong> điểm (mốc gốc 8.25) để lên <strong>C1 (8.5)</strong>.</div>` : `<div class="text-success"><strong>Chúc mừng! Mức điểm này đã đạt bậc cao nhất C1 (Bậc 5).</strong></div>`}
        </div>
      `;
    };

    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Công cụ tính điểm & Quy đổi VSTEP</h1>
          <p class="page-subtitle">Áp dụng chính xác công thức trung bình cộng 4 kỹ năng và quy tắc làm tròn 0,5 của Bộ GD&ĐT.</p>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <h3 class="card-title">Nhập điểm từng kỹ năng (0 – 10)</h3>
          ${["listening", "reading", "writing", "speaking"].map(sk => `
            <div class="field">
              <div class="row-between">
                <span>${skillIcon(sk, 15)} ${skillLabel(sk)}</span>
                <strong class="mono" id="calcVal-${sk}">${calcState[sk].toFixed(1)}</strong>
              </div>
              <input type="range" min="0" max="10" step="0.5" value="${calcState[sk]}" data-calc-sk="${sk}" aria-label="Điểm ${skillLabel(sk)}" />
            </div>
          `).join("")}
        </div>

        <div class="card" id="calcSummaryPanel">
          ${renderScoreSummary()}
        </div>
      </div>
    `;

    $$("[data-calc-sk]", root).forEach(inp => {
      inp.oninput = (e) => {
        const sk = e.target.dataset.calcSk;
        const val = Number(e.target.value);
        calcState[sk] = val;
        const valEl = $(`#calcVal-${sk}`, root);
        if (valEl) valEl.textContent = val.toFixed(1);
        const panel = $("#calcSummaryPanel", root);
        if (panel) panel.innerHTML = renderScoreSummary();
      };
    });
  }

  /* ==========================================================================
   * 7. SETTINGS VIEW
   * ========================================================================== */
  /* GitHub Releases APK Auto-Update Checker */
  function compareSemver(a, b) {
    const pa = String(a || "0").replace(/^v/i, "").split(".").map(n => parseInt(n, 10) || 0);
    const pb = String(b || "0").replace(/^v/i, "").split(".").map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] || 0) > (pb[i] || 0)) return 1;
      if ((pa[i] || 0) < (pb[i] || 0)) return -1;
    }
    return 0;
  }

  async function checkGithubApkUpdate(silent = false) {
    const s = Store.getState().settings;
    const repo = (s.githubRepo || "").trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, "");
    if (!repo || !repo.includes("/")) {
      if (!silent) toast("Hãy nhập tên repo GitHub (dạng user/repo) trong Cài đặt trước.", "warning");
      return null;
    }
    try {
      const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const latestTag = data.tag_name || "";
      const curVer = s.appVersion || "4.0.0";
      const apkAsset = (data.assets || []).find(a => /\.apk$/i.test(a.name || ""));
      if (latestTag && compareSemver(latestTag, curVer) > 0) {
        const dlUrl = apkAsset ? apkAsset.browser_download_url : (data.html_url || `https://github.com/${repo}/releases/latest`);
        toast(`🚀 Có bản APK mới ${latestTag}! Mở Cài đặt để tải về cập nhật.`, "success");
        return { hasUpdate: true, version: latestTag, downloadUrl: dlUrl, notes: data.body || "" };
      }
      if (!silent) toast(`Ứng dụng đang ở phiên bản mới nhất (v${curVer}).`, "info");
      return { hasUpdate: false, version: latestTag || curVer };
    } catch (err) {
      if (!silent) toast(`Không kiểm tra được bản cập nhật GitHub (${err.message}).`, "error");
      return null;
    }
  }

  function renderSettingsView(root) {
    const s = Store.getState().settings;
    root.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Cài đặt hệ thống</h1>
          <p class="page-subtitle">Cấu hình giao diện, âm thanh Listening, cập nhật tự động qua GitHub và kết nối Gemini API tùy chọn.</p>
        </div>
      </div>

      <div class="grid grid-2">
        <div class="card">
          <h3 class="card-title">Trải nghiệm thi & Âm thanh</h3>
          <label class="field">
            <span>Giao diện</span>
            <select id="setTheme">
              <option value="light" ${s.theme === "light" ? "selected" : ""}>Sáng (Light)</option>
              <option value="dark" ${s.theme === "dark" ? "selected" : ""}>Tối (Dark)</option>
            </select>
          </label>
          <label class="field">
            <span>Tốc độ đọc Audio Listening (mặc định phòng thi: 0.90)</span>
            <input type="number" step="0.05" min="0.7" max="1.25" id="setTtsRate" value="${s.ttsRate}" />
          </label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <button type="button" class="btn btn-outline btn-sm" id="btnTestVoiceUs">🔊 Thử giọng Anh – Mỹ (en-US)</button>
            <button type="button" class="btn btn-outline btn-sm" id="btnTestVoiceGb">🔊 Thử giọng Anh – Anh (en-GB)</button>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;margin-top:4px;cursor:pointer">
            <input type="checkbox" id="setExamMode" ${s.examMode ? "checked" : ""} />
            Mặc định bật Chế độ Thi thật (khóa tua lại Audio)
          </label>
        </div>

        <div class="card">
          <h3 class="card-title">🚀 Cập nhật tự động Online qua GitHub (APK & Feed)</h3>
          <p class="text-muted" style="font-size:12.5px;margin:0 0 10px">
            Phiên bản hiện tại: <strong>v${esc(s.appVersion || "4.2.0")}</strong> · Đã kết nối sẵn repo <strong>${esc(s.githubRepo || "vithanhdong196/vstep-master")}</strong> (không cần nhập tay).
          </p>
          <label class="field">
            <span>GitHub Repo</span>
            <input type="text" id="setGithubRepo" placeholder="vithanhdong196/vstep-master" value="${esc(s.githubRepo || "vithanhdong196/vstep-master")}" />
          </label>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-primary btn-sm" id="btnCheckApkNow">🔍 Kiểm tra & Cập nhật APK</button>
            <button type="button" class="btn btn-outline btn-sm" id="btnUseGithubFeed">🔄 Đồng bộ đề online ngay</button>
          </div>
          <div id="apkUpdateStatus" class="mt-2" style="font-size:13px"></div>
        </div>

        <div class="card">
          <h3 class="card-title">Gemini API (Tùy chọn)</h3>
          <p class="text-muted" style="font-size:12.5px;margin:0 0 10px">
            Key chỉ lưu cục bộ trong trình duyệt của bạn (<code>localStorage</code>) để gọi trực tiếp chấm Writing sâu & sinh đề mới bằng AI. Để trống nếu chỉ muốn dùng chế độ offline.
          </p>
          <label class="field">
            <span>Gemini API Key</span>
            <input type="password" id="setGeminiKey" placeholder="AIza..." value="${esc(s.geminiApiKey)}" />
          </label>
          <label class="field">
            <span>Model</span>
            <input type="text" id="setGeminiModel" value="${esc(s.geminiModel || "gemini-2.5-flash")}" />
          </label>
        </div>
      </div>

      <div class="mt-3 row-between">
        <button class="btn btn-primary" id="btnSaveSettings">Lưu cài đặt</button>
        <button class="btn btn-danger-soft" id="btnResetDemo">Khôi phục dữ liệu mặc định</button>
      </div>
    `;

    $("#btnTestVoiceUs").onclick = () => {
      const rate = Number($("#setTtsRate").value) || 0.90;
      window.VstepTTS.speak("Attention all passengers. Flight V N two one four to Da Nang is now boarding at Gate twelve.", "en-US", rate);
      toast("Đang phát thử giọng Anh – Mỹ (en-US)...", "info");
    };
    $("#btnTestVoiceGb").onclick = () => {
      const rate = Number($("#setTtsRate").value) || 0.90;
      window.VstepTTS.speak("Good morning, students. The central library will stay open until eleven P M during the final examination period.", "en-GB", rate);
      toast("Đang phát thử giọng Anh – Anh (en-GB)...", "info");
    };

    $("#btnCheckApkNow").onclick = async () => {
      const repoVal = ($("#setGithubRepo").value || "vithanhdong196/vstep-master").trim();
      Store.updateSettings({ githubRepo: repoVal });
      const statusEl = $("#apkUpdateStatus");
      statusEl.textContent = "Đang kiểm tra GitHub Releases...";
      const info = await checkGithubApkUpdate(false);
      if (!info) {
        statusEl.textContent = "Chưa kiểm tra được. Vui lòng kiểm tra kết nối Internet.";
      } else if (info.hasUpdate) {
        statusEl.innerHTML = `<div class="explanation-box"><strong>Có bản mới ${esc(info.version)}!</strong> Đang mở tải APK tự động... <a href="${esc(info.downloadUrl)}" target="_blank" rel="noopener noreferrer" style="font-weight:700;margin-left:6px">⬇ Bấm nếu chưa tự tải</a></div>`;
        // Trigger direct APK download so Android prompts install/update immediately
        try {
          const a = document.createElement("a");
          a.href = info.downloadUrl;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          document.body.appendChild(a);
          a.click();
          a.remove();
        } catch (_) {}
      } else {
        statusEl.innerHTML = `<span class="badge badge-success">✅ Đang ở phiên bản mới nhất (v${esc(s.appVersion || "4.6.0")})</span>`;
      }
    };
    $("#btnUseGithubFeed").onclick = async (e) => {
      const repo = ($("#setGithubRepo").value || "vithanhdong196/vstep-master").trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, "");
      Store.updateSettings({ githubRepo: repo });
      Store.setFeedUrl(`https://raw.githubusercontent.com/${repo}/main/feed.json`);
      await handleQuickSync(e.currentTarget);
    };
    $("#btnSaveSettings").onclick = () => {
      Store.updateSettings({
        theme: $("#setTheme").value,
        ttsRate: Number($("#setTtsRate").value) || 0.90,
        examMode: $("#setExamMode").checked,
        githubRepo: $("#setGithubRepo").value.trim(),
        geminiApiKey: $("#setGeminiKey").value.trim(),
        geminiModel: $("#setGeminiModel").value.trim() || "gemini-2.5-flash"
      });
      applyTheme();
      toast("Đã lưu cài đặt!", "success");
    };
    $("#btnResetDemo").onclick = () => {
      if (confirm("Khôi phục toàn bộ ngân hàng đề, lịch sử và sổ tay về mặc định ban đầu?")) {
        Store.resetAll();
        applyTheme();
        toast("Đã khôi phục dữ liệu mặc định.", "info");
        render();
      }
    };
  }

  /* ==========================================================================
   * MODALS: REPORT QUESTION & ITEM EDITOR
   * ========================================================================== */
  function bindReportButtons(scope) {
    $$("[data-report-id]", scope).forEach(btn => {
      btn.onclick = () => {
        $("#reportItemId").value = btn.dataset.reportId;
        $("#reportTargetLabel").textContent = btn.dataset.reportTitle || btn.dataset.reportId;
        $("#reportNote").value = "";
        $("#modalReport").showModal();
      };
    });
  }

  let editingItemId = null;
  function openItemEditor(itemId) {
    editingItemId = itemId;
    const item = itemId ? Store.getState().items.find(x => x.id === itemId) : null;
    $("#editorModalTitle").textContent = item ? "Chỉnh sửa đề / bài thi" : "Thêm đề / bài thi mới";

    const skill = item ? item.skill : "writing";
    const bodyText = item
      ? (item.skill === "reading" ? (Array.isArray(item.passage) ? item.passage.join("\n\n") : item.passage || "")
        : item.skill === "listening" ? (item.script || "")
        : item.skill === "writing" ? (item.prompt || "")
        : (item.situation || item.topicMain || (item.prompts || []).join("\n")))
      : "";

    $("#editorModalBody").innerHTML = `
      <div class="grid grid-3">
        <label class="field">
          <span>Kỹ năng</span>
          <select id="edSkill">
            <option value="writing" ${skill === "writing" ? "selected" : ""}>Writing</option>
            <option value="speaking" ${skill === "speaking" ? "selected" : ""}>Speaking</option>
            <option value="reading" ${skill === "reading" ? "selected" : ""}>Reading</option>
            <option value="listening" ${skill === "listening" ? "selected" : ""}>Listening</option>
          </select>
        </label>
        <label class="field">
          <span>Phần (Part/Task)</span>
          <input type="text" id="edPart" value="${esc(item ? item.part : "Task 2")}" required />
        </label>
        <label class="field">
          <span>Bậc</span>
          <select id="edLevel">
            <option value="B1" ${item?.level === "B1" ? "selected" : ""}>B1</option>
            <option value="B2" ${(!item || item?.level === "B2") ? "selected" : ""}>B2</option>
            <option value="C1" ${item?.level === "C1" ? "selected" : ""}>C1</option>
          </select>
        </label>
      </div>
      <div class="grid grid-2">
        <label class="field">
          <span>Tiêu đề</span>
          <input type="text" id="edTitle" value="${esc(item ? item.title : "")}" required />
        </label>
        <label class="field">
          <span>Chủ đề</span>
          <input type="text" id="edTopic" value="${esc(item ? item.topic : "General")}" required />
        </label>
      </div>
      <label class="field">
        <span>Trạng thái</span>
        <select id="edStatus">
          <option value="published" ${item?.status === "published" ? "selected" : ""}>Đã xuất bản</option>
          <option value="review" ${(!item || item?.status === "review") ? "selected" : ""}>Chờ duyệt</option>
          <option value="draft" ${item?.status === "draft" ? "selected" : ""}>Bản nháp</option>
        </select>
      </label>
      <label class="field">
        <span>Nội dung chính (Prompt / Script / Passage)</span>
        <textarea id="edContent" rows="5" required>${esc(bodyText)}</textarea>
      </label>
    `;
    $("#modalItemEditor").showModal();
  }

  /* ==========================================================================
   * INIT
   * ========================================================================== */
  function init() {
    applyTheme();

    $$(".nav-item").forEach(btn => {
      btn.onclick = () => navigate(btn.dataset.view);
    });
    $$(".bnav-item[data-view]").forEach(btn => {
      btn.onclick = () => navigate(btn.dataset.view);
    });
    if ($("#btnBottomMore")) {
      $("#btnBottomMore").onclick = openMobileSidebar;
    }
    $("#btnQuickSync").onclick = (e) => handleQuickSync(e.currentTarget);
    $("#btnThemeToggle").onclick = toggleTheme;
    $("#btnMobileTheme").onclick = toggleTheme;
    $("#btnMobileMenu").onclick = openMobileSidebar;
    $("#sidebarBackdrop").onclick = closeMobileSidebar;

    $$("[data-close-modal]").forEach(btn => {
      btn.onclick = () => btn.closest("dialog")?.close();
    });

    // Fallback light-dismiss for browsers without native <dialog closedby="any">
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      $$("dialog.modal").forEach(dialog => {
        dialog.addEventListener("click", (event) => {
          if (event.target !== dialog) return;
          const rect = dialog.getBoundingClientRect();
          const inside = (
            rect.top <= event.clientY &&
            event.clientY <= rect.top + rect.height &&
            rect.left <= event.clientX &&
            event.clientX <= rect.left + rect.width
          );
          if (!inside) dialog.close();
        });
      });
    }

    $("#btnConfirmSubmitAction").onclick = () => {
      $("#modalConfirmSubmit").close();
      submitSession();
    };

    $("#formReportQuestion").onsubmit = (e) => {
      e.preventDefault();
      Store.reportItem($("#reportItemId").value, $("#reportReason").value, $("#reportNote").value.trim());
      $("#modalReport").close();
      toast("Đã gửi báo lỗi! Câu hỏi đã được chuyển về hàng chờ duyệt CMS.", "warning");
      updateSidebarMeta();
    };

    $("#formItemEditor").onsubmit = (e) => {
      e.preventDefault();
      const skill = $("#edSkill").value;
      const content = $("#edContent").value.trim();
      const payload = {
        id: editingItemId || Store.uid(skill.slice(0, 2)),
        skill,
        part: $("#edPart").value.trim(),
        level: $("#edLevel").value,
        title: $("#edTitle").value.trim(),
        topic: $("#edTopic").value.trim(),
        status: $("#edStatus").value
      };
      if (skill === "writing") {
        payload.prompt = content;
        payload.minWords = payload.part.toLowerCase().includes("1") ? 120 : 250;
      } else if (skill === "listening") {
        payload.script = content;
        payload.accent = "en-US";
      } else if (skill === "reading") {
        payload.passage = content.split(/\n\s*\n/);
      } else {
        payload.situation = content;
        payload.topicMain = payload.title;
        payload.branches = ["Ý 1", "Ý 2", "Ý 3", "(Ý riêng)"];
        payload.prepSec = 60;
        payload.speakSec = 180;
      }
      const existing = editingItemId ? Store.getState().items.find(x => x.id === editingItemId) : null;
      if (existing) {
        if (existing.questions) payload.questions = existing.questions;
        if (existing.sample) payload.sample = existing.sample;
      } else if (skill === "reading" || skill === "listening") {
        payload.questions = [{
          id: Store.uid("q"),
          stem: "What is the main idea of this item?",
          options: ["Option A", "Option B", "Option C", "Option D"],
          answer: 0,
          explanation: "Chỉnh sửa chi tiết câu hỏi qua Import JSON hoặc biên tập."
        }];
      }
      Store.upsertItem(payload);
      $("#modalItemEditor").close();
      toast(editingItemId ? "Đã cập nhật & nâng phiên bản đề!" : "Đã thêm đề mới vào ngân hàng!", "success");
      render();
    };

    render();

    // Pre-load clearest native Android TTS voices so first playback is instant
    if (window.VstepTTS && window.VstepTTS.ensureNativeVoices) {
      window.VstepTTS.ensureNativeVoices();
    }

    // Silently check GitHub Releases for newer APK if repo is configured
    if ((Store.getState().settings.githubRepo || "").includes("/")) {
      checkGithubApkUpdate(true);
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
