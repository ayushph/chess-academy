/* ============================================================
   coach.js — Friendly AI coach: speech (English + Hindi) and
   generated sound effects (no audio files needed, works offline).
   Speech uses the device's built-in text-to-speech (available
   offline on iOS/iPadOS). All phrases are encouraging and never
   critical, as required for young learners.
   ============================================================ */
(function (global) {
  'use strict';

  // ---- Sound effects via Web Audio (generated, offline) ----
  let actx = null;
  function ctx() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
    if (actx && actx.state === 'suspended') actx.resume();
    return actx;
  }
  function tone(freq, dur, type, vol, delay) {
    const a = ctx(); if (!a || !Store.settings().sound) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    const t = a.currentTime + (delay || 0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + (dur || 0.15));
    o.connect(g); g.connect(a.destination);
    o.start(t); o.stop(t + (dur || 0.15) + 0.02);
  }

  const SFX = {
    move() { tone(440, 0.08, 'sine', 0.15); },
    capture() { tone(220, 0.12, 'square', 0.18); tone(160, 0.14, 'square', 0.12, 0.03); },
    check() { tone(660, 0.1, 'triangle', 0.2); tone(880, 0.12, 'triangle', 0.18, 0.08); },
    select() { tone(520, 0.05, 'sine', 0.1); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, i * 0.12)); },
    lose() { [392, 349, 294].forEach((f, i) => tone(f, 0.25, 'sine', 0.15, i * 0.14)); },
    star() { tone(880, 0.1, 'triangle', 0.2); tone(1320, 0.14, 'triangle', 0.18, 0.08); },
    wrong() { tone(200, 0.18, 'sawtooth', 0.12); },
    draw() { tone(440, 0.2, 'sine', 0.15); tone(440, 0.2, 'sine', 0.12, 0.2); }
  };

  // ---- Phrase bank (English + Hindi) ----
  const PHRASES = {
    en: {
      welcome: "Hello! Let's learn chess together. It will be so much fun!",
      yourTurn: "Your turn! Pick a piece to move.",
      greatMove: "Great move! Well done.",
      niceCapture: "Nice capture! You took a piece.",
      knightJump: "Great job! Your horse can jump over other pieces.",
      queenDanger: "Oh no! Your queen is in danger. Can you save her?",
      pieceDanger: "Careful! One of your pieces can be taken. Can you keep it safe?",
      protectedKing: "Well done! You protected your king.",
      inCheck: "Watch out! Your king is in check. You must save the king!",
      youWin: "Hooray! You won the game! You are a chess star!",
      youLose: "Good game! You tried hard. Let's play again and have fun!",
      draw: "It's a draw! Nobody wins this time. Great effort!",
      checkmate: "Checkmate! The game is over.",
      tryAgain: "Almost! Try again, you can do it!",
      correct: "Yes! That's exactly right. Amazing!",
      pickSquare: "Now move the piece to the glowing square.",
      lessonDone: "You finished the lesson! You earned stars!",
      startPos: "Every chess game starts with the pieces in their home squares."
    },
    hi: {
      welcome: "नमस्ते! चलो साथ में शतरंज सीखें। यह बहुत मज़ेदार होगा!",
      yourTurn: "तुम्हारी बारी! एक मोहरा चुनो और चलाओ।",
      greatMove: "बहुत बढ़िया चाल! शाबाश।",
      niceCapture: "वाह! तुमने एक मोहरा पकड़ लिया।",
      knightJump: "शाबाश! तुम्हारा घोड़ा दूसरे मोहरों के ऊपर से कूद सकता है।",
      queenDanger: "अरे! तुम्हारी रानी खतरे में है। क्या तुम उसे बचा सकते हो?",
      pieceDanger: "ध्यान दो! तुम्हारा एक मोहरा पकड़ा जा सकता है। उसे बचाओ।",
      protectedKing: "शाबाश! तुमने अपने राजा को बचा लिया।",
      inCheck: "सावधान! तुम्हारा राजा शह में है। राजा को बचाओ!",
      youWin: "वाह! तुम जीत गए! तुम शतरंज के सितारे हो!",
      youLose: "अच्छा खेल! तुमने बहुत कोशिश की। चलो फिर से खेलें!",
      draw: "यह बराबरी है! इस बार कोई नहीं जीता। बढ़िया कोशिश!",
      checkmate: "शह और मात! खेल खत्म।",
      tryAgain: "लगभग सही! फिर से कोशिश करो, तुम कर सकते हो!",
      correct: "हाँ! बिल्कुल सही। शानदार!",
      pickSquare: "अब मोहरे को चमकते हुए खाने पर ले जाओ।",
      lessonDone: "तुमने पाठ पूरा कर लिया! तुम्हें सितारे मिले!",
      startPos: "हर शतरंज का खेल मोहरों के अपने घर के खानों से शुरू होता है।"
    }
  };

  let voices = [];
  function loadVoices() { voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : []; }
  if (window.speechSynthesis) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  function pickVoice(lang) {
    if (!voices.length) loadVoices();
    const want = lang === 'hi' ? 'hi' : 'en';
    return voices.find(v => v.lang && v.lang.toLowerCase().startsWith(want)) ||
           voices.find(v => v.lang && v.lang.toLowerCase().startsWith('en')) || null;
  }

  let lastUtterance = null;
  const Coach = {
    SFX,
    speakRaw(text, opts) {
      opts = opts || {};
      if (!window.speechSynthesis || !Store.settings().coachVoice) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        const lang = opts.lang || Store.settings().lang;
        const v = pickVoice(lang);
        if (v) u.voice = v;
        u.lang = lang === 'hi' ? 'hi-IN' : 'en-US';
        u.rate = opts.rate || 0.95;
        u.pitch = opts.pitch || 1.1; // slightly higher = friendlier for kids
        lastUtterance = { text, opts };
        window.speechSynthesis.speak(u);
      } catch (e) {}
    },
    say(key, opts) {
      const lang = (opts && opts.lang) || Store.settings().lang;
      const bank = PHRASES[lang] || PHRASES.en;
      const text = bank[key] || PHRASES.en[key] || key;
      this.speakRaw(text, opts);
      return text;
    },
    text(key, lang) {
      lang = lang || Store.settings().lang;
      return (PHRASES[lang] && PHRASES[lang][key]) || PHRASES.en[key] || key;
    },
    replay() { if (lastUtterance) this.speakRaw(lastUtterance.text, lastUtterance.opts); },
    stop() { if (window.speechSynthesis) window.speechSynthesis.cancel(); },
    // unlock audio on first user gesture (iOS requirement)
    unlock() { ctx(); if (window.speechSynthesis) { try { window.speechSynthesis.resume(); } catch (e) {} } }
  };

  global.Coach = Coach;
})(window);
