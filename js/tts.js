/* ============================================================================
 * VSTEP Master — Unified Cross-Platform TTS Adapter
 * Uses native Android/iOS Capacitor TextToSpeech inside APK,
 * and falls back seamlessly to Web Speech API on desktop/mobile browsers.
 * ============================================================================ */

window.VstepTTS = (function () {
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

  function stop() {
    const native = getNativePlugin();
    if (native) {
      try { native.stop(); } catch (_) {}
    }
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
  }

  function speak(text, lang, rate, onEnd) {
    const content = String(text || "").trim();
    if (!content) {
      if (onEnd) onEnd();
      return true;
    }
    const targetLang = lang || "en-US";
    const speechRate = Number(rate) || 0.96;

    // 1. Native Android/iOS Capacitor TextToSpeech plugin (works 100% offline in APK!)
    const native = getNativePlugin();
    if (native) {
      Promise.resolve()
        .then(() => native.stop().catch(() => {}))
        .then(() => native.speak({
          text: content,
          lang: targetLang,
          rate: Math.max(0.5, Math.min(2.0, speechRate)),
          pitch: 1.0,
          volume: 1.0,
          category: "ambient"
        }))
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
        const u = new SpeechSynthesisUtterance(content);
        u.lang = targetLang;
        u.rate = speechRate;
        const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
        const match = voices.find(v => v.lang && v.lang.toLowerCase().startsWith(targetLang.toLowerCase()))
          || voices.find(v => v.lang && v.lang.toLowerCase().startsWith("en"));
        if (match) u.voice = match;
        u.onend = () => { if (onEnd) onEnd(); };
        u.onerror = () => { if (onEnd) onEnd(); };
        window.speechSynthesis.speak(u);
      } catch (_) {
        if (onEnd) onEnd();
      }
    }, 80);
    return true;
  }

  return { isSupported, isNative, speak, stop };
})();
