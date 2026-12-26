/* ============================================================
   app.js — Application shell: routing, AI worker, main menu,
   settings, progress & parent dashboard, profiles, themes.
   ============================================================ */
(function (global) {
  'use strict';

  const BOARD_THEMES = [
    { id: 'wood', name: 'Wooden', emoji: '🪵' },
    { id: 'marble', name: 'Marble', emoji: '🏛️' },
    { id: 'royal', name: 'Royal', emoji: '👑' },
    { id: 'cartoon', name: 'Cartoon', emoji: '🎨' },
    { id: 'jungle', name: 'Jungle', emoji: '🌴' },
    { id: 'dark', name: 'Modern Dark', emoji: '🌙' },
    { id: 'classic', name: 'Classic Green', emoji: '♟️' }
  ];
  const AVATARS = ['🦁', '🐯', '🐼', '🦊', '🐸', '🦄', '🐙', '🐶', '🐱', '🐵'];

  const App = {
    root: null,
    _cleanup: null,
    currentBoard: null,

    init() {
      this.root = document.getElementById('screen');
      this.applySettings();
      this.setupAI();
      // unlock audio + speech on first interaction (iOS)
      const unlock = () => { Coach.unlock(); document.removeEventListener('pointerdown', unlock); };
      document.addEventListener('pointerdown', unlock);
      this.start();
    },

    // ---- startup: who's playing? ----
    start() {
      if (this._cleanup) { try { this._cleanup(); } catch (e) {} this._cleanup = null; }
      Coach.stop();
      if (!Store.hasProfiles()) return this.nameEntry(true);
      const data = Store.all();
      const el = document.createElement('div'); el.className = 'start-screen';
      el.innerHTML = `
        <div class="start-hero">
          <div class="logo">♞</div>
          <h1>Chess Academy</h1>
          <p class="tag">Who's playing today?</p>
        </div>
        <div class="who-grid">
          ${data.profiles.map(pr => `<div class="who-wrap">
            <button class="who-card" data-id="${pr.id}">
              <span class="who-av">${pr.avatar}</span>
              <span class="who-name">${escapeHtml(pr.name)}</span>
              <span class="who-stars">⭐ ${pr.stars}</span></button>
            <button class="who-edit" data-edit="${pr.id}" aria-label="Edit ${escapeHtml(pr.name)}">✏️</button>
          </div>`).join('')}
          <button class="who-card add" id="whoAdd"><span class="who-av">＋</span><span class="who-name">New Player</span></button>
        </div>`;
      this.root.innerHTML = ''; this.root.appendChild(el);
      el.querySelectorAll('.who-card[data-id]').forEach(b => b.onclick = () => {
        Coach.unlock(); Store.setActive(b.dataset.id); this._welcomed = false; this.navigate('menu');
      });
      el.querySelectorAll('.who-edit').forEach(b => b.onclick = (e) => { e.stopPropagation(); this.editProfile(b.dataset.edit); });
      el.querySelector('#whoAdd').onclick = () => { Coach.unlock(); this.nameEntry(false); };
    },

    editProfile(id) {
      const pr = Store.profiles().find(p => p.id === id);
      if (!pr) return this.start();
      const el = document.createElement('div'); el.className = 'modal';
      el.innerHTML = `<div class="modal-card">
        <h3>Edit Player</h3>
        <input id="editName" class="name-input" type="text" maxlength="16" value="${escapeHtml(pr.name)}" autocomplete="off" autocapitalize="words" />
        <p class="pick-label">Choose a buddy</p>
        <div class="avatar-grid" id="editAvatars">
          ${AVATARS.map(a => `<button class="avatar-opt ${a === pr.avatar ? 'active' : ''}" data-av="${a}">${a}</button>`).join('')}
        </div>
        <button class="btn primary" id="saveEdit">Save</button>
        <button class="btn" id="cancelEdit">Cancel</button>
        <button class="btn danger small" id="deleteEdit">🗑️ Delete ${escapeHtml(pr.name)}</button>
      </div>`;
      document.body.appendChild(el);
      let avatar = pr.avatar;
      el.querySelector('#editAvatars').addEventListener('click', e => {
        const b = e.target.closest('.avatar-opt'); if (!b) return;
        el.querySelectorAll('#editAvatars .avatar-opt').forEach(x => x.classList.remove('active'));
        b.classList.add('active'); avatar = b.dataset.av;
      });
      const close = () => document.body.removeChild(el);
      el.querySelector('#cancelEdit').onclick = close;
      el.querySelector('#saveEdit').onclick = () => {
        const name = (el.querySelector('#editName').value || '').trim() || pr.name;
        Store.updateProfile(id, { name: name.slice(0, 16), avatar });
        close(); this.start();
      };
      el.querySelector('#deleteEdit').onclick = () => {
        if (confirm('Delete ' + pr.name + ' and all their progress? This cannot be undone.')) {
          Store.deleteProfile(id); close(); this.start();
        }
      };
    },

    nameEntry(isFirst) {
      const el = document.createElement('div'); el.className = 'start-screen name-entry';
      el.innerHTML = `
        <div class="start-hero">
          <div class="logo">♞</div>
          <h1>${isFirst ? 'Welcome!' : 'New Player'}</h1>
          <p class="tag">What's your name?</p>
        </div>
        <div class="name-card">
          <input id="nameInput" class="name-input" type="text" maxlength="16" placeholder="Type your name"
            autocomplete="off" autocapitalize="words" />
          <p class="pick-label">Pick your buddy</p>
          <div class="avatar-grid" id="avatarGrid">
            ${AVATARS.map((a, i) => `<button class="avatar-opt ${i === 0 ? 'active' : ''}" data-av="${a}">${a}</button>`).join('')}
          </div>
          <button class="btn primary big" id="createBtn">Let's Play! ▶</button>
          ${isFirst ? '' : '<button class="btn" id="backBtn">← Back</button>'}
        </div>`;
      this.root.innerHTML = ''; this.root.appendChild(el);
      let avatar = AVATARS[0];
      el.querySelector('#avatarGrid').addEventListener('click', e => {
        const b = e.target.closest('.avatar-opt'); if (!b) return;
        el.querySelectorAll('.avatar-opt').forEach(x => x.classList.remove('active'));
        b.classList.add('active'); avatar = b.dataset.av;
      });
      const input = el.querySelector('#nameInput');
      setTimeout(() => input.focus(), 150);
      const create = () => {
        Coach.unlock();
        const name = (input.value || '').trim() || 'Player';
        Store.addProfile(name.slice(0, 16), avatar);
        this._welcomed = false;
        this.navigate('menu');
      };
      el.querySelector('#createBtn').onclick = create;
      input.addEventListener('keydown', e => { if (e.key === 'Enter') create(); });
      const back = el.querySelector('#backBtn');
      if (back) back.onclick = () => this.start();
    },

    applySettings() {
      const s = Store.settings();
      document.body.classList.toggle('mode-kids', s.mode === 'kids');
      document.body.classList.toggle('mode-classic', s.mode === 'classic');
      document.body.setAttribute('data-board', s.boardTheme || 'wood');
    },

    // ---- AI worker ----
    setupAI() {
      const worker = new Worker('js/ai-worker.js');
      const pending = {};
      let seq = 0;
      worker.onmessage = (e) => {
        const d = e.data;
        if (pending[d.id]) { pending[d.id](d.move !== undefined ? d.move : d.cp); delete pending[d.id]; }
      };
      const send = (cmd, extra) => new Promise(res => {
        const id = ++seq; pending[id] = res;
        worker.postMessage(Object.assign({ cmd, id }, extra));
      });
      this.ai = {
        go: (fen, level) => send('go', { fen, level }),
        hint: (fen) => send('hint', { fen }),
        evalCp: (fen) => send('eval', { fen })
      };
      this._worker = worker;
    },

    // ---- routing ----
    navigate(name, params) {
      if (this._cleanup) { try { this._cleanup(); } catch (e) {} this._cleanup = null; }
      Coach.stop();
      this.currentBoard = null;
      this._route = { name, params };
      window.scrollTo(0, 0);
      switch (name) {
        case 'menu': return this.menu();
        case 'play': return Play(params);
        case 'learn': return Learn(params);
        case 'puzzles': return Puzzles(params);
        case 'mini': return MiniGames(params);
        case 'progress': return this.progress(params);
        case 'settings': return this.settings();
        default: return this.menu();
      }
    },

    // ---- main menu ----
    menu() {
      const p = Store.active();
      const resume = Store.loadGame();
      const el = document.createElement('div'); el.className = 'menu';
      el.innerHTML = `
        <header class="menu-head">
          <button class="profile-chip" id="profileChip"><span class="av">${p.avatar}</span>
            <span class="pn">${escapeHtml(p.name)}</span><span class="st">⭐ ${p.stars}</span></button>
          <button class="icon-btn" id="setBtn" aria-label="Settings">⚙️</button>
        </header>
        <div class="title-wrap">
          <div class="logo">♞</div>
          <h1>Chess Academy</h1>
          <p class="tag">Play • Learn • Grow</p>
        </div>
        ${resume ? `<button class="resume-banner" id="resumeBtn">▶ Resume your saved game</button>` : ''}
        <div class="menu-grid">
          <button class="menu-card play" data-go="play"><span class="mc-emoji">♟️</span><h2>Play Chess</h2><p>vs Computer or a friend</p></button>
          <button class="menu-card learn" data-go="learn"><span class="mc-emoji">🎓</span><h2>Learn Chess</h2><p>Step-by-step academy</p></button>
          <button class="menu-card puzzle" data-go="puzzles"><span class="mc-emoji">🧩</span><h2>Puzzles</h2><p>Fun brain challenges</p></button>
          <button class="menu-card mini" data-go="mini"><span class="mc-emoji">🎮</span><h2>Mini-Games</h2><p>Play and learn</p></button>
        </div>
        <button class="menu-wide" data-go="progress"><span>🏆 My Progress & Rewards</span><span>›</span></button>`;
      this.root.innerHTML = '';
      this.root.appendChild(el);
      el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { Coach.unlock(); this.navigate(b.dataset.go, {}); });
      el.querySelector('#setBtn').onclick = () => this.navigate('settings');
      el.querySelector('#profileChip').onclick = () => this.start();
      if (resume) el.querySelector('#resumeBtn').onclick = () => this.navigate('play', { resume: resume, started: true });
      if (!this._welcomed && Store.settings().coachVoice) {
        this._welcomed = true;
        const greet = (Store.settings().lang === 'hi' ? 'नमस्ते, ' : 'Hi, ') + p.name + '! ';
        setTimeout(() => Coach.speakRaw(greet + Coach.text('welcome')), 400);
      }
    },

    // ---- settings ----
    settings() {
      const s = Store.settings();
      const el = document.createElement('div'); el.className = 'settings-screen';
      el.innerHTML = `
        <div class="play-top"><button class="icon-btn" id="bk">←</button><span class="turn-label">Settings</span><span></span></div>
        <div class="settings-body">
          <div class="set-group"><h3>Interface Style</h3>
            <div class="seg" id="mode"><button data-v="kids" class="${s.mode === 'kids' ? 'active' : ''}">🧸 Kids Mode</button>
              <button data-v="classic" class="${s.mode === 'classic' ? 'active' : ''}">♟️ Classic Mode</button></div></div>
          <div class="set-group"><h3>Coach Language</h3>
            <div class="seg" id="lang"><button data-v="en" class="${s.lang === 'en' ? 'active' : ''}">🇬🇧 English</button>
              <button data-v="hi" class="${s.lang === 'hi' ? 'active' : ''}">🇮🇳 हिंदी</button></div></div>
          <div class="set-group"><h3>Board Theme</h3>
            <div class="theme-grid" id="themes">
              ${BOARD_THEMES.map(t => `<button class="theme-opt ${s.boardTheme === t.id ? 'active' : ''}" data-v="${t.id}"><span class="theme-swatch tsw-${t.id}"></span>${t.emoji} ${t.name}</button>`).join('')}
            </div></div>
          <div class="set-group toggles">
            ${toggle('sound', '🔊 Sound effects', s.sound)}
            ${toggle('coachVoice', '🗣️ Coach voice', s.coachVoice)}
            ${toggle('showHints', '💡 Show legal-move dots', s.showHints)}
            ${toggle('assist', '🛟 Coach warnings in matches', s.assist)}
          </div>
          <p class="hint-note">Tip: turn off “Coach warnings” for a normal, no-help match.</p>
        </div>`;
      this.root.innerHTML = ''; this.root.appendChild(el);
      el.querySelector('#bk').onclick = () => this.navigate('menu');
      seg(el, '#mode', v => { Store.setSetting('mode', v); this.applySettings(); if (this.currentBoard) this.currentBoard.render(); });
      seg(el, '#lang', v => Store.setSetting('lang', v));
      el.querySelector('#themes').addEventListener('click', e => {
        const b = e.target.closest('.theme-opt'); if (!b) return;
        el.querySelectorAll('.theme-opt').forEach(x => x.classList.remove('active'));
        b.classList.add('active'); Store.setSetting('boardTheme', b.dataset.v); this.applySettings();
      });
      el.querySelectorAll('.toggle').forEach(t => t.addEventListener('click', () => {
        const k = t.dataset.k; const on = !t.classList.contains('on');
        t.classList.toggle('on', on); Store.setSetting(k, on);
      }));
    },

    // ---- progress / parent dashboard ----
    progress() {
      const p = Store.active();
      const totalLessons = CHAPTERS.reduce((a, c) => a + c.lessons.length, 0);
      const doneLessons = Object.values(p.lessons).filter(l => l.completed).length;
      const solvedPuzzles = Object.values(p.puzzles).filter(x => x.solved).length;
      const winRate = p.games.played ? Math.round(p.games.won / p.games.played * 100) : 0;
      const el = document.createElement('div'); el.className = 'progress-screen';
      el.innerHTML = `
        <div class="play-top"><button class="icon-btn" id="bk">←</button><span class="turn-label">My Progress</span><span></span></div>
        <div class="prog-body">
          <div class="stat-row">
            <div class="stat"><b>${p.stars}</b><span>⭐ Stars</span></div>
            <div class="stat"><b>${doneLessons}/${totalLessons}</b><span>📘 Lessons</span></div>
            <div class="stat"><b>${solvedPuzzles}</b><span>🧩 Puzzles</span></div>
            <div class="stat"><b>${p.games.won}</b><span>🏆 Wins</span></div>
          </div>

          <h3>🏅 Badges & Trophies</h3>
          <div class="badges">${renderBadges(p)}</div>

          <h3>📚 Chapter Progress</h3>
          <div class="chapter-progress">${CHAPTERS.map((c, i) => {
            const done = c.lessons.filter(l => (p.lessons[l.id] || {}).completed).length;
            return `<div class="cp-row"><span>${c.emoji} Ch.${i + 1}</span>
              <div class="progress-bar"><span style="width:${done / c.lessons.length * 100}%"></span></div>
              <small>${done}/${c.lessons.length}</small></div>`;
          }).join('')}</div>

          <h3>🎨 Board Themes</h3>
          <div class="theme-unlock">${BOARD_THEMES.map(t => `<span class="theme-badge ${true ? 'unlocked' : ''}">${t.emoji} ${t.name}</span>`).join('')}</div>

          <details class="parent-dash"><summary>👨‍👩‍👧 Parent Dashboard</summary>
            <div class="pd-body">
              <p><b>Play record:</b> ${p.games.played} games · ${p.games.won} won · ${p.games.lost} lost · ${p.games.drawn} drawn (win rate ${winRate}%).</p>
              <p><b>Strengths:</b> ${strengths(p)}</p>
              <p><b>To practise next:</b> ${weaknesses(p)}</p>
              <p><b>Recommended lesson:</b> ${recommend(p)}</p>
            </div>
          </details>

          <h3>🕑 Recent Games</h3>
          <div class="history">${renderHistory(p)}</div>

          <button class="btn danger small" id="resetProg">Reset this child's progress</button>
        </div>`;
      this.root.innerHTML = ''; this.root.appendChild(el);
      el.querySelector('#bk').onclick = () => this.navigate('menu');
      el.querySelector('#resetProg').onclick = () => {
        if (confirm('Reset all stars, lessons and games for ' + p.name + '? This cannot be undone.')) {
          Store.updateActive(pr => {
            pr.stars = 0; pr.lessons = {}; pr.puzzles = {}; pr.badges = [];
            pr.games = { played: 0, won: 0, lost: 0, drawn: 0 }; pr.history = [];
          });
          this.progress();
        }
      };
      el.querySelectorAll('.replay-btn').forEach(b => b.onclick = () => replayGame(b.dataset.fen, JSON.parse(b.dataset.pgn || '[]')));
    },

    profilePicker() {
      const data = Store.all();
      const el = document.createElement('div'); el.className = 'modal';
      el.innerHTML = `<div class="modal-card">
        <h3>Who is playing?</h3>
        <div class="profile-grid">
          ${data.profiles.map(pr => `<button class="profile-pick ${pr.id === data.activeId ? 'active' : ''}" data-id="${pr.id}">
            <span class="av">${pr.avatar}</span><span>${escapeHtml(pr.name)}</span><small>⭐ ${pr.stars}</small></button>`).join('')}
          <button class="profile-pick add" id="addProfile"><span class="av">＋</span><span>New</span></button>
        </div>
        <button class="btn" id="closeModal">Close</button>
      </div>`;
      document.body.appendChild(el);
      el.querySelector('#closeModal').onclick = () => document.body.removeChild(el);
      el.querySelectorAll('.profile-pick[data-id]').forEach(b => b.onclick = () => {
        Store.setActive(b.dataset.id); document.body.removeChild(el); this._welcomed = false; this.menu();
      });
      el.querySelector('#addProfile').onclick = () => {
        const name = prompt('Child\'s name?'); if (!name) return;
        const av = AVATARS[Math.floor(Math.random() * AVATARS.length)];
        Store.addProfile(name.slice(0, 16), av); document.body.removeChild(el); this._welcomed = false; this.menu();
      };
    },

    // ---- transient UI ----
    coachBubble(html) {
      let b = document.getElementById('floatCoach');
      if (!b) { b = document.createElement('div'); b.id = 'floatCoach'; b.className = 'float-coach'; document.body.appendChild(b); }
      b.innerHTML = '<span class="fc-av">🦉</span><span class="fc-txt">' + html + '</span>';
      b.classList.add('show');
      clearTimeout(this._cbT); this._cbT = setTimeout(() => b.classList.remove('show'), 3500);
    },
    toast(msg) {
      let t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
      document.body.appendChild(t);
      requestAnimationFrame(() => t.classList.add('show'));
      setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2600);
    }
  };

  // ---------- helpers ----------
  function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function toggle(key, label, on) {
    return `<button class="toggle ${on ? 'on' : ''}" data-k="${key}"><span>${label}</span><span class="tg-switch"></span></button>`;
  }
  function seg(el, sel, cb) {
    el.querySelector(sel).addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      el.querySelectorAll(sel + ' button').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); cb(b.dataset.v);
    });
  }
  const BADGES = {
    first_win: { e: '🏅', n: 'First Victory' },
    c_c1: { e: '👋', n: 'Met the Family' }, c_c2: { e: '🏃', n: 'Mover' }, c_c3: { e: '⚔️', n: 'Capturer' },
    c_c4: { e: '🛡️', n: 'King Protector' }, c_c5: { e: '✨', n: 'Special Moves' }, c_c6: { e: '🎮', n: 'First Match' },
    c_c7: { e: '🚀', n: 'Rising Star' }
  };
  function renderBadges(p) {
    const all = Object.keys(BADGES);
    return all.map(id => {
      const got = p.badges.includes(id);
      const b = BADGES[id];
      return `<div class="badge ${got ? 'got' : 'locked'}"><span class="b-emoji">${got ? b.e : '🔒'}</span><small>${b.n}</small></div>`;
    }).join('');
  }
  function strengths(p) {
    const done = [];
    CHAPTERS.forEach(c => { if (c.lessons.every(l => (p.lessons[l.id] || {}).stars >= 2)) done.push(c.title); });
    return done.length ? done.join(', ') : 'Just getting started — keep going!';
  }
  function weaknesses(p) {
    for (const c of CHAPTERS) {
      for (const l of c.lessons) {
        const st = p.lessons[l.id];
        if (!st || !st.completed) return c.title + ' → ' + l.title;
      }
    }
    return 'All lessons completed — try harder puzzles!';
  }
  function recommend(p) {
    for (const c of CHAPTERS) for (const l of c.lessons) {
      if (!(p.lessons[l.id] || {}).completed) return c.title + ': ' + l.title;
    }
    return 'Play a game at a higher level!';
  }
  function renderHistory(p) {
    const h = Store.getHistory();
    if (!h.length) return '<p class="muted">No games yet. Play one!</p>';
    return h.slice(0, 8).map(r => `<div class="hist-row">
      <span>${r.result === 'win' ? '🏆' : r.result === 'loss' ? '💪' : '🤝'}</span>
      <span>${r.mode === 'cpu' ? 'vs Lvl ' + r.level : '2-player'}</span>
      <span class="muted">${new Date(r.when).toLocaleDateString()}</span>
      <button class="btn tiny replay-btn" data-fen="${r.fen}" data-pgn='${JSON.stringify((r.pgn || '').split(' ').filter(Boolean))}'>Replay</button>
    </div>`).join('');
  }
  function replayGame(fen, sans) {
    // reconstruct and open a simple replay overlay
    const g = new Chess(); const positions = [Chess.START_FEN]; const moves = [];
    for (const san of sans) { const m = g.move(san); if (m) { positions.push(g.fen()); moves.push(m); } }
    let ply = 0;
    const ov = document.createElement('div'); ov.className = 'modal';
    ov.innerHTML = `<div class="modal-card replay">
      <h3>Game Replay</h3><div class="board-host replay-board" id="rb"></div>
      <div class="review-bar"><button class="btn" id="s">⏮</button><button class="btn" id="pv">◀</button>
      <span id="lab">0/${moves.length}</span><button class="btn" id="nx">▶</button><button class="btn" id="e">⏭</button></div>
      <button class="btn" id="cl">Close</button></div>`;
    document.body.appendChild(ov);
    const board = new Board(ov.querySelector('#rb'), { interactive: false });
    const show = () => { board.setGame(new Chess(positions[ply])); if (ply > 0) { const m = moves[ply - 1]; board.setLastMove(m.from, m.to); } board.render(); ov.querySelector('#lab').textContent = ply + '/' + moves.length; };
    ov.querySelector('#s').onclick = () => { ply = 0; show(); };
    ov.querySelector('#e').onclick = () => { ply = moves.length; show(); };
    ov.querySelector('#pv').onclick = () => { if (ply > 0) ply--; show(); };
    ov.querySelector('#nx').onclick = () => { if (ply < moves.length) ply++; show(); };
    ov.querySelector('#cl').onclick = () => document.body.removeChild(ov);
    show();
  }

  global.App = App;
  window.addEventListener('DOMContentLoaded', () => App.init());
})(window);
