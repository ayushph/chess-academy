/* ============================================================
   puzzles.js — Chess puzzles (brain challenges).
   Each puzzle: a position + a solution line. The child plays the
   starred moves; the opponent's forced replies auto-play.
   Categories: mate in 1, mate in 2, win a piece.
   ============================================================ */
(function (global) {
  'use strict';

  // from/to pairs. The side to move in `fen` is the solver.
  // Every line below is verified by the engine (see tests/).
  const PUZZLES = [
    // ---- Mate in one ----
    { id: 'm1a', cat: 'Mate in 1', fen: '6k1/5ppp/8/8/8/8/8/R6K w - - 0 1', line: [['a1', 'a8']] },
    { id: 'm1b', cat: 'Mate in 1', fen: '7k/6Q1/6K1/8/8/8/8/8 w - - 0 1', line: [['g7', 'h7']] },
    { id: 'm1c', cat: 'Mate in 1', fen: '1k6/8/1K6/8/8/8/8/7Q w - - 0 1', line: [['h1', 'h8']] },
    { id: 'm1d', cat: 'Mate in 1', fen: 'k7/6R1/8/8/8/8/8/7R w - - 0 1', line: [['h1', 'h8']] },
    { id: 'm1e', cat: 'Mate in 1', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', line: [['d1', 'd8']] },

    // ---- Win a piece (free capture of the biggest piece) ----
    { id: 'wp1', cat: 'Win a Piece', fen: '3k4/8/8/3q4/8/8/8/3RK3 w - - 0 1', line: [['d1', 'd5']] },
    { id: 'wp2', cat: 'Win a Piece', fen: 'k7/8/8/8/4n3/8/8/4Q1K1 w - - 0 1', line: [['e1', 'e4']] },

    // ---- Mate in two (opponent reply auto-plays) ----
    { id: 'm2a', cat: 'Mate in 2', fen: 'k7/8/1K6/8/8/8/8/Q7 w - - 0 1', line: [['a1', 'h1'], ['h1', 'b7']], replies: [['a8', 'b8']] },
    { id: 'm2b', cat: 'Mate in 2', fen: '8/8/8/8/8/5Q2/6K1/7k w - - 0 1', line: [['g2', 'f1'], ['f3', 'g2']], replies: [['h1', 'h2']] }
  ];

  global.PUZZLES = PUZZLES;

  // ---- Runner ----
  function Puzzles(params) {
    params = params || {};
    const root = App.root; root.innerHTML = '';
    if (params.id) return runPuzzle(params.id);
    return listScreen();
  }

  function listScreen() {
    const root = App.root;
    const el = document.createElement('div'); el.className = 'puzzle-list-screen';
    el.innerHTML = `<div class="play-top"><button class="icon-btn" id="bk">←</button><span class="turn-label">Chess Puzzles</span><span></span></div>`;
    const cats = {};
    global.PUZZLES.forEach(p => { (cats[p.cat] = cats[p.cat] || []).push(p); });
    const wrap = document.createElement('div'); wrap.className = 'puzzle-cats';
    Object.keys(cats).forEach(cat => {
      const sec = document.createElement('div'); sec.className = 'puzzle-cat';
      sec.innerHTML = `<h3>${catEmoji(cat)} ${cat}</h3>`;
      const grid = document.createElement('div'); grid.className = 'puzzle-grid';
      cats[cat].forEach((p, i) => {
        const solved = (Store.active().puzzles[p.id] || {}).solved;
        const b = document.createElement('button'); b.className = 'puzzle-btn' + (solved ? ' solved' : '');
        b.innerHTML = `<span>#${i + 1}</span>${solved ? '<small>✓</small>' : ''}`;
        b.onclick = () => App.navigate('puzzles', { id: p.id });
        grid.appendChild(b);
      });
      sec.appendChild(grid); wrap.appendChild(sec);
    });
    el.appendChild(wrap);
    el.querySelector('#bk').onclick = () => App.navigate('menu');
    root.appendChild(el);
  }
  function catEmoji(c) { return c.indexOf('Mate') === 0 ? '♚' : '💎'; }

  function runPuzzle(id) {
    const root = App.root;
    const p = global.PUZZLES.find(x => x.id === id);
    const el = document.createElement('div'); el.className = 'lesson-run';
    const solverColor = new Chess(p.fen).turnColor();
    el.innerHTML = `
      <div class="play-top"><button class="icon-btn" id="bk">←</button>
        <span class="turn-label">${p.cat}</span><button class="icon-btn" id="rep">🔊</button></div>
      <div class="coach-row"><div class="coach-avatar">🦉</div>
        <div class="coach-bubble" id="bubble">${goal(p)} — ${solverColor === 'w' ? 'White' : 'Black'} to move.</div></div>
      <div class="board-host lesson-board" id="boardHost"></div>
      <div class="lesson-foot"><button class="btn" id="hintBtn">💡 Hint</button>
        <button class="btn" id="resetBtn">↺ Restart</button></div>`;
    root.appendChild(el);
    el.querySelector('#bk').onclick = () => App.navigate('puzzles', {});
    el.querySelector('#rep').onclick = () => Coach.replay();

    let game, board, step, mistakes;
    function start() {
      game = new Chess(p.fen); step = 0; mistakes = 0;
      board = new Board(el.querySelector('#boardHost'), {
        orientation: solverColor, showDots: Store.settings().showHints,
        onMove: (from, to, promo) => attempt(from, to, promo)
      });
      board.setGame(game);
      App.currentBoard = board;
    }
    start();
    el.querySelector('#resetBtn').onclick = () => { el.querySelector('#boardHost').innerHTML = ''; start(); };
    el.querySelector('#hintBtn').onclick = () => {
      const want = p.line[step];
      board.setHighlights([{ sq: want[0], cls: 'hint' }]);
      mistakes++;
    };

    function attempt(from, to, promo) {
      const want = p.line[step];
      if (from === want[0] && to === want[1]) {
        game.move({ from, to, promotion: promo || 'q' });
        Coach.SFX.move(); board.setLastMove(from, to); board.setGame(game);
        step++;
        if (step >= p.line.length) return solved();
        // auto-play opponent reply if encoded as a 'reply' on the step
        const reply = p.replies && p.replies[step - 1];
        if (reply) {
          setTimeout(() => {
            game.move({ from: reply[0], to: reply[1], promotion: 'q' });
            board.setLastMove(reply[0], reply[1]); board.setGame(game);
          }, 450);
        }
      } else {
        mistakes++;
        Coach.SFX.wrong();
        App.coachBubble(Coach.text('tryAgain'));
        if (Store.settings().coachVoice) Coach.say('tryAgain');
        game.undo(); board.setGame(game);
      }
    }
    function solved() {
      const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
      Store.recordPuzzle(p.id, stars);
      Coach.SFX.win();
      if (Store.settings().coachVoice) Coach.say('correct');
      const ov = document.createElement('div'); ov.className = 'result-overlay win';
      ov.innerHTML = `<div class="result-card"><div class="result-emoji">🧩</div><h2>Solved!</h2>
        <div class="stars big">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
        <div class="result-actions"><button class="btn primary" id="nx">Next Puzzle</button>
        <button class="btn" id="bk2">All Puzzles</button></div></div>`;
      root.appendChild(ov);
      ov.querySelector('#bk2').onclick = () => App.navigate('puzzles', {});
      ov.querySelector('#nx').onclick = () => {
        const i = global.PUZZLES.findIndex(x => x.id === p.id);
        const nx = global.PUZZLES[i + 1];
        App.navigate('puzzles', nx ? { id: nx.id } : {});
      };
    }
  }
  function goal(p) { return p.cat === 'Win a Piece' ? 'Win the biggest piece!' : 'Find the checkmate!'; }

  global.Puzzles = Puzzles;
})(window);
