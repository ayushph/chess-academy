/* ============================================================
   storage.js — Profiles, progress, settings, saved games.
   Uses localStorage (simple, synchronous, offline). All data
   stays on the device; nothing leaves the browser.
   ============================================================ */
(function (global) {
  'use strict';
  const KEY = 'chessAcademy.v1';

  function defaultProfile(name) {
    return {
      id: 'p_' + Math.random().toString(36).slice(2, 9),
      name: name || 'Player',
      avatar: '🦁',
      created: Date.now(),
      stars: 0,
      lessons: {},        // lessonId -> {stars, completed, attempts}
      puzzles: {},        // puzzleId -> {solved, stars}
      games: { played: 0, won: 0, lost: 0, drawn: 0 },
      badges: [],         // array of badge ids
      themesUnlocked: ['classic', 'wood'],
      currentChapter: 1
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    // No auto-created child: the app asks for a name on first launch.
    const data = { profiles: [], activeId: null, settings: defaultSettings() };
    save(data);
    return data;
  }

  function defaultSettings() {
    return {
      mode: 'kids',          // 'kids' | 'classic'
      boardTheme: 'wood',
      sound: true,
      coachVoice: true,
      lang: 'en',            // 'en' | 'hi'
      showHints: true,       // show legal-move dots
      assist: true           // coach warnings during matches
    };
  }

  let _data;
  function save(d) { if (d) _data = d; localStorage.setItem(KEY, JSON.stringify(_data)); }
  _data = load();

  const Store = {
    all() { return _data; },
    settings() { return _data.settings; },
    setSetting(k, v) { _data.settings[k] = v; save(); },
    profiles() { return _data.profiles; },
    active() { return _data.profiles.find(p => p.id === _data.activeId) || _data.profiles[0] || null; },
    hasProfiles() { return _data.profiles.length > 0; },
    setActive(id) { _data.activeId = id; save(); },
    addProfile(name, avatar) {
      const p = defaultProfile(name);
      if (avatar) p.avatar = avatar;
      _data.profiles.push(p); _data.activeId = p.id; save(); return p;
    },
    deleteProfile(id) {
      _data.profiles = _data.profiles.filter(p => p.id !== id);
      if (_data.activeId === id) _data.activeId = _data.profiles[0] ? _data.profiles[0].id : null;
      save(); return true;
    },
    updateProfile(id, fields) {
      const p = _data.profiles.find(x => x.id === id);
      if (!p) return false;
      if (fields.name != null) p.name = fields.name;
      if (fields.avatar != null) p.avatar = fields.avatar;
      save(); return true;
    },
    updateActive(fn) { const p = this.active(); fn(p); save(); return p; },

    recordLesson(lessonId, stars) {
      const p = this.active();
      const prev = p.lessons[lessonId] || { stars: 0, completed: false, attempts: 0 };
      const gained = Math.max(0, stars - (prev.stars || 0));
      p.lessons[lessonId] = {
        stars: Math.max(prev.stars || 0, stars),
        completed: true,
        attempts: (prev.attempts || 0) + 1
      };
      p.stars += gained;
      save();
      return gained;
    },
    recordPuzzle(puzzleId, stars) {
      const p = this.active();
      const prev = p.puzzles[puzzleId] || { solved: false, stars: 0 };
      const gained = Math.max(0, stars - (prev.stars || 0));
      p.puzzles[puzzleId] = { solved: true, stars: Math.max(prev.stars || 0, stars) };
      p.stars += gained;
      save();
      return gained;
    },
    recordGame(result) { // 'win'|'loss'|'draw'
      const p = this.active();
      p.games.played++;
      if (result === 'win') { p.games.won++; p.stars += 5; }
      else if (result === 'loss') p.games.lost++;
      else p.games.drawn++;
      save();
    },
    awardBadge(id) {
      const p = this.active();
      if (!p.badges.includes(id)) { p.badges.push(id); save(); return true; }
      return false;
    },
    unlockTheme(id) {
      const p = this.active();
      if (!p.themesUnlocked.includes(id)) { p.themesUnlocked.push(id); save(); }
    },

    // Saved / resumable match (one per profile)
    saveGame(state) {
      const p = this.active();
      p.savedGame = state; save();
    },
    loadGame() { return this.active().savedGame || null; },
    clearSavedGame() { const p = this.active(); delete p.savedGame; save(); },

    // Match history (replay)
    pushHistory(record) {
      const p = this.active();
      p.history = p.history || [];
      p.history.unshift(record);
      p.history = p.history.slice(0, 30);
      save();
    },
    getHistory() { return this.active().history || []; }
  };

  global.Store = Store;
})(window);
