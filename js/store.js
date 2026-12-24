/* ============================================================================
 * VSTEP Master — Persistent State, Versioned Question Bank & Incremental Sync
 * ============================================================================ */

window.VstepStore = (function () {
  const STORAGE_KEY = "vstep_master_state_v1";

  function defaultState() {
    return {
      bankVersion: window.VSTEP_SEED_BANK.bankVersion,
      appliedPackVersions: [],
      lastSyncAt: null,
      feedUrl: "https://raw.githubusercontent.com/vithanhdong196/vstep-master/main/feed.json",
      syncLogs: [
        {
          id: "log-init",
          at: new Date().toISOString(),
          version: window.VSTEP_SEED_BANK.bankVersion,
          added: window.VSTEP_SEED_BANK.items.length,
          updated: 0,
          note: "Khởi tạo ngân hàng đề lõi VSTEP.3-5 (B1–C1)."
        }
      ],
      items: JSON.parse(JSON.stringify(window.VSTEP_SEED_BANK.items)),
      attempts: [],
      notebook: [
        {
          id: "nb-seed-1",
          word: "mitigate (v)",
          meaning: "giảm thiểu, làm dịu bớt (thường dùng với risk, impact, effect)",
          example: "Green roofs help mitigate the urban heat island effect.",
          level: "C1",
          nextReviewAt: new Date().toISOString(),
          reviews: 0
        },
        {
          id: "nb-seed-2",
          word: "absenteeism (n)",
          meaning: "tình trạng vắng mặt thường xuyên (tại nơi làm việc/trường học)",
          example: "Pilot programs reported noticeable drops in absenteeism.",
          level: "B2",
          nextReviewAt: new Date().toISOString(),
          reviews: 0
        }
      ],
      reports: [],
      studyProgress: { doneVideos: [], doneChecklist: [] },
      settings: {
        theme: "light",
        examMode: false, // true = lock audio replay & strict timer
        defaultAccent: "en-US",
        ttsRate: 0.90,
        geminiApiKey: "",
        geminiModel: "gemini-2.5-flash",
        appVersion: "4.6.0",
        githubRepo: "vithanhdong196/vstep-master"
      }
    };
  }

  let state = load();

  // Always ensure GitHub repo & Raw feed URL are pre-configured (no manual typing needed!)
  if (!state.settings.githubRepo) {
    state.settings.githubRepo = "vithanhdong196/vstep-master";
  }
  if (!state.feedUrl) {
    state.feedUrl = "https://raw.githubusercontent.com/vithanhdong196/vstep-master/main/feed.json";
  }
  // Always display the latest packaged binary version
  state.settings.appVersion = "4.6.0";
  if (!state.studyProgress) {
    state.studyProgress = { doneVideos: [], doneChecklist: [] };
  }

  // Auto-merge the 400-item pack (v3.0.0) & 49 classic Drive key topics (v4.5.0)
  function autoApplyLatestPack() {
    const packs = window.VSTEP_UPDATE_PACKS || [];
    ["3.0.0", "4.5.0"].forEach(ver => {
      const p = packs.find(x => x.version === ver);
      if (p && !state.appliedPackVersions.includes(p.version)) {
        mergePack(p.items, p.version, p.changelog);
      }
    });
  }
  autoApplyLatestPack();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed, {
        settings: Object.assign(defaultState().settings, parsed.settings || {})
      });
    } catch (e) {
      return defaultState();
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Could not persist state:", e);
    }
  }

  function getState() {
    return state;
  }

  function resetAll() {
    state = defaultState();
    autoApplyLatestPack();
    save();
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  /* Incremental versioned merge */
  function mergePack(packItems, packVersion, note) {
    let added = 0;
    let updated = 0;
    const byId = new Map(state.items.map((it, idx) => [it.id, idx]));

    packItems.forEach(incoming => {
      if (!incoming || !incoming.id || !incoming.skill) return;
      const normalized = Object.assign({
        version: 1,
        status: "published",
        updatedAt: new Date().toISOString(),
        source: `sync-${packVersion}`
      }, incoming);

      if (!byId.has(normalized.id)) {
        state.items.unshift(normalized);
        byId.set(normalized.id, 0);
        added++;
      } else {
        const idx = state.items.findIndex(x => x.id === normalized.id);
        const existing = state.items[idx];
        if ((normalized.version || 1) > (existing.version || 1) ||
            (normalized.updatedAt && normalized.updatedAt > (existing.updatedAt || ""))) {
          state.items[idx] = normalized;
          updated++;
        }
      }
    });

    if (packVersion) {
      state.bankVersion = packVersion;
      if (!state.appliedPackVersions.includes(packVersion)) {
        state.appliedPackVersions.push(packVersion);
      }
    }
    state.lastSyncAt = new Date().toISOString();
    state.syncLogs.unshift({
      id: uid("log"),
      at: state.lastSyncAt,
      version: packVersion || state.bankVersion,
      added,
      updated,
      note: note || `Đồng bộ tăng dần (+${added} mới, ${updated} cập nhật).`
    });
    save();
    return { added, updated, version: state.bankVersion };
  }

  function getNextAvailableDemoPack() {
    const packs = window.VSTEP_UPDATE_PACKS || [];
    return packs.find(p => !state.appliedPackVersions.includes(p.version)) || null;
  }

  async function syncNow() {
    // 1. If user configured a real remote JSON feed URL, try fetching it first
    const url = (state.feedUrl || "").trim();
    if (url) {
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        const items = Array.isArray(json) ? json : (json.items || []);
        const ver = json.version || `remote-${new Date().toISOString().slice(0, 10)}`;
        const result = mergePack(items, ver, json.changelog || `Cập nhật từ nguồn feed: ${url}`);
        return { ok: true, mode: "remote", ...result };
      } catch (err) {
        return { ok: false, mode: "remote", error: `Không thể tải feed từ URL (${err.message}).` };
      }
    }

    // 2. Otherwise use built-in simulated continuous feed packs (v1.1.0, v1.2.0)
    const nextPack = getNextAvailableDemoPack();
    if (!nextPack) {
      state.lastSyncAt = new Date().toISOString();
      save();
      return { ok: true, mode: "demo", added: 0, updated: 0, version: state.bankVersion, upToDate: true };
    }
    const result = mergePack(nextPack.items, nextPack.version, nextPack.changelog);
    return { ok: true, mode: "demo", ...result, changelog: nextPack.changelog };
  }

  /* CRUD for CMS */
  function upsertItem(item) {
    const idx = state.items.findIndex(x => x.id === item.id);
    const now = new Date().toISOString();
    if (idx === -1) {
      const created = Object.assign({
        id: uid(item.skill ? item.skill.slice(0, 2) : "it"),
        version: 1,
        status: "review",
        updatedAt: now,
        source: "cms"
      }, item);
      state.items.unshift(created);
      save();
      return created;
    } else {
      const prev = state.items[idx];
      const updated = Object.assign({}, prev, item, {
        version: (prev.version || 1) + 1,
        updatedAt: now
      });
      state.items[idx] = updated;
      save();
      return updated;
    }
  }

  function setItemStatus(id, status) {
    const item = state.items.find(x => x.id === id);
    if (!item) return null;
    item.status = status;
    item.updatedAt = new Date().toISOString();
    save();
    return item;
  }

  function deleteItem(id) {
    state.items = state.items.filter(x => x.id !== id);
    save();
  }

  function reportItem(itemId, reason, note) {
    const item = state.items.find(x => x.id === itemId);
    const entry = {
      id: uid("rep"),
      itemId,
      title: item ? item.title : itemId,
      reason,
      note,
      at: new Date().toISOString()
    };
    state.reports.unshift(entry);
    if (item) {
      item.status = "review";
      item.reportFlag = `${reason}${note ? ": " + note : ""}`;
      item.updatedAt = entry.at;
    }
    save();
    return entry;
  }

  function saveAttempt(attempt) {
    const rec = Object.assign({
      id: uid("att"),
      at: new Date().toISOString()
    }, attempt);
    state.attempts.unshift(rec);
    save();
    return rec;
  }

  function addNotebookEntry(entry) {
    const exists = state.notebook.some(
      n => n.word.toLowerCase() === (entry.word || "").toLowerCase()
    );
    if (exists) return null;
    const item = Object.assign({
      id: uid("nb"),
      reviews: 0,
      nextReviewAt: new Date().toISOString()
    }, entry);
    state.notebook.unshift(item);
    save();
    return item;
  }

  function reviewNotebookEntry(id, quality) {
    const entry = state.notebook.find(x => x.id === id);
    if (!entry) return;
    entry.reviews = (entry.reviews || 0) + 1;
    // Simple SM-2 style interval in days
    const days = quality === "hard" ? 0.5 : quality === "good" ? Math.max(1, entry.reviews * 2) : Math.max(3, entry.reviews * 4);
    entry.nextReviewAt = new Date(Date.now() + days * 86400000).toISOString();
    save();
  }

  function deleteNotebookEntry(id) {
    state.notebook = state.notebook.filter(x => x.id !== id);
    save();
  }

  function updateSettings(partial) {
    state.settings = Object.assign({}, state.settings, partial);
    save();
  }

  function setFeedUrl(url) {
    state.feedUrl = (url || "").trim();
    save();
  }

  function exportBankJson() {
    return JSON.stringify({
      version: state.bankVersion,
      exportedAt: new Date().toISOString(),
      changelog: `Xuất từ VSTEP Master (${state.items.length} đề/bài)`,
      items: state.items
    }, null, 2);
  }

  function getStats() {
    const published = state.items.filter(i => i.status === "published");
    const review = state.items.filter(i => i.status === "review" || i.status === "draft");
    const bySkill = { listening: 0, reading: 0, writing: 0, speaking: 0 };
    published.forEach(i => { if (bySkill[i.skill] !== undefined) bySkill[i.skill]++; });

    const recentScores = state.attempts.slice(0, 8).reverse();
    const skillAvg = { listening: null, reading: null, writing: null, speaking: null };
    ["listening", "reading", "writing", "speaking"].forEach(sk => {
      const vals = [];
      state.attempts.forEach(a => {
        if (a.skill === sk && typeof a.score === "number") {
          vals.push(a.score);
        } else if (a.skill === "full" && a.breakdown && typeof a.breakdown[sk] === "number") {
          vals.push(a.breakdown[sk]);
        }
      });
      if (vals.length) {
        skillAvg[sk] = window.VstepScoring.roundHalf(vals.reduce((s, v) => s + v, 0) / vals.length);
      }
    });

    const overallAvailable = Object.values(skillAvg).filter(v => v !== null);
    const overallEst = overallAvailable.length
      ? window.VstepScoring.roundHalf(overallAvailable.reduce((s, v) => s + v, 0) / overallAvailable.length)
      : null;

    const dueNotebook = state.notebook.filter(n => !n.nextReviewAt || new Date(n.nextReviewAt) <= new Date()).length;

    return {
      totalPublished: published.length,
      totalReview: review.length,
      bySkill,
      attemptsCount: state.attempts.length,
      recentScores,
      skillAvg,
      overallEst,
      overallBand: overallEst !== null ? window.VstepScoring.getBandInfo(overallEst) : null,
      dueNotebook,
      hasDemoUpdate: !!getNextAvailableDemoPack()
    };
  }

  function toggleDoneVideo(videoId) {
    const arr = state.studyProgress.doneVideos;
    const i = arr.indexOf(videoId);
    if (i === -1) arr.push(videoId);
    else arr.splice(i, 1);
    save();
    return i === -1;
  }

  function toggleStudyCheck(key) {
    const arr = state.studyProgress.doneChecklist;
    const i = arr.indexOf(key);
    if (i === -1) arr.push(key);
    else arr.splice(i, 1);
    save();
    return i === -1;
  }

  return {
    getState,
    save,
    resetAll,
    uid,
    mergePack,
    syncNow,
    getNextAvailableDemoPack,
    upsertItem,
    setItemStatus,
    deleteItem,
    reportItem,
    saveAttempt,
    addNotebookEntry,
    reviewNotebookEntry,
    deleteNotebookEntry,
    updateSettings,
    setFeedUrl,
    toggleDoneVideo,
    toggleStudyCheck,
    exportBankJson,
    getStats
  };
})();
