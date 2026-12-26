/* ============================================================
   minigames.js — Fun educational mini-games for children.
   Collect stars, capture treasure, find pieces, find all moves,
   capture the free piece, mate-in-one / mate-in-two.
   ============================================================ */
(function (global) {
  'use strict';
  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const rnd = (n) => Math.floor(Math.random() * n);
  const randSq = () => FILES[rnd(8)] + (rnd(8) + 1);

  const GAMES = [
    { id: 'knight_stars', title: 'Knight Star Hunt', emoji: '⭐', desc: 'Collect all the stars with the horse!' },
    { id: 'rook_treasure', title: 'Rook Treasure', emoji: '💰', desc: 'Grab the treasure with the castle!' },
    { id: 'find_piece', title: 'Find the Piece', emoji: '🔎', desc: 'Tap the piece I ask for.' },
    { id: 'find_moves', title: 'Find All Moves', emoji: '🎯', desc: 'Tap every square the piece can go to.' },
    { id: 'free_piece', title: 'Free Piece!', emoji: '🆓', desc: 'Capture the unguarded enemy piece.' },
    { id: 'mate1', title: 'Checkmate in One', emoji: '♚', desc: 'Find the winning move!' },
    { id: 'mate2', title: 'Checkmate in Two', emoji: '🪜', desc: 'A harder two-move puzzle.' }
  ];

  function MiniGames(params) {
    params = params || {};
    const root = App.root; root.innerHTML = '';
    if (params.game) return runGame(params.game);
    return menu();
  }

  function menu() {
    const root = App.root;
    const el = document.createElement('div'); el.className = 'learn-map';
    el.innerHTML = `<div class="play-top"><button class="icon-btn" id="bk">←</button><span class="turn-label">Mini-Games</span><span></span></div>`;
    const list = document.createElement('div'); list.className = 'chapter-list';
    GAMES.forEach(g => {
      const b = document.createElement('button'); b.className = 'chapter-card';
      b.innerHTML = `<div class="ch-emoji">${g.emoji}</div><div class="ch-body"><h3>${g.title}</h3><p>${g.desc}</p></div><div class="ch-arrow">▶</div>`;
      b.onclick = () => App.navigate('mini', { game: g.id });
      list.appendChild(b);
    });
    el.appendChild(list);
    el.querySelector('#bk').onclick = () => App.navigate('menu');
    root.appendChild(el);
  }

  function shell(title) {
    const el = document.createElement('div'); el.className = 'lesson-run';
    el.innerHTML = `<div class="play-top"><button class="icon-btn" id="bk">←</button>
      <span class="turn-label">${title}</span><span class="mini-score" id="score">⭐ 0</span></div>
      <div class="coach-row"><div class="coach-avatar">🦉</div><div class="coach-bubble" id="bubble"></div></div>
      <div class="board-host lesson-board" id="boardHost"></div>
      <div class="lesson-foot"><span class="mini-info" id="info"></span><button class="btn" id="again">↺ New</button></div>`;
    App.root.appendChild(el);
    el.querySelector('#bk').onclick = () => App.navigate('mini', {});
    return el;
  }
  function bubble(el, t) { el.querySelector('#bubble').innerHTML = t; }

  // ---------- collectors (knight / rook) ----------
  function collector(piece, title, emoji) {
    const el = shell(title);
    let level = 1, score = 0;
    function round() {
      const start = randSq();
      const stars = [];
      while (stars.length < level + 1) { const s = randSq(); if (s !== start && !stars.includes(s)) stars.push(s); }
      const fen = buildFen({ [start]: { t: piece, c: 'w' } });
      const game = new Chess(fen);
      bubble(el, `${emoji} Move the piece to collect <b>${stars.length}</b> stars!`);
      el.querySelector('#info').textContent = 'Level ' + level;
      const host = el.querySelector('#boardHost'); host.innerHTML = '';
      const remaining = stars.slice();
      const board = new Board(host, {
        showDots: true,
        canSelect: (sq) => { const p = game.get(sq); return p && p.color === 'w'; },
        legalProvider: (sq) => game.legalMovesVerbose(sq).map(m => m.to),
        onMove: (from, to) => {
          game.move({ from, to, promotion: 'q' });
          board.setLastMove(from, to); board.setGame(game);
          const hit = remaining.indexOf(to);
          if (hit >= 0) { remaining.splice(hit, 1); score++; Coach.SFX.star(); el.querySelector('#score').textContent = '⭐ ' + score; }
          else Coach.SFX.move();
          if (remaining.length === 0) { Coach.SFX.win(); level++; Store.updateActive(p => { p.stars += 0; }); setTimeout(round, 700); }
          else board.setHighlights(remaining.map(sq => ({ sq, cls: 'target' })));
        }
      });
      board.setGame(game);
      board.setHighlights(remaining.map(sq => ({ sq, cls: 'target' })));
      App.currentBoard = board;
    }
    el.querySelector('#again').onclick = round;
    round();
  }

  // ---------- find the piece ----------
  function findPiece() {
    const el = shell('Find the Piece');
    let score = 0, rounds = 0;
    const game = new Chess();
    const names = { p: 'Pawn', n: 'Horse (Knight)', b: 'Bishop', r: 'Castle (Rook)', q: 'Queen', k: 'King' };
    const board = new Board(el.querySelector('#boardHost'), { interactive: false });
    board.setGame(game); App.currentBoard = board;
    let answers = [];
    function ask() {
      const arr = game.boardArray(); const all = [];
      arr.forEach(r => r.forEach(p => { if (p) all.push(p); }));
      const pick = all[rnd(all.length)];
      answers = all.filter(p => p.type === pick.type && p.color === pick.color).map(p => p.square);
      bubble(el, `Tap a <b>${pick.color === 'w' ? 'White' : 'Black'} ${names[pick.type]}</b>!`);
      if (Store.settings().coachVoice) Coach.speakRaw('Tap a ' + (pick.color === 'w' ? 'white ' : 'black ') + names[pick.type]);
    }
    board.opts.onSquareTap = (sq) => {
      if (answers.includes(sq)) {
        score++; rounds++; Coach.SFX.star(); el.querySelector('#score').textContent = '⭐ ' + score;
        board.setHighlights([{ sq, cls: 'good' }]);
        setTimeout(() => { board.setHighlights([]); if (rounds >= 8) finish(el, score, 8, ask); else ask(); }, 600);
      } else { Coach.SFX.wrong(); board.setHighlights([{ sq, cls: 'bad' }]); setTimeout(() => board.setHighlights([]), 400); }
    };
    el.querySelector('#again').onclick = () => { score = 0; rounds = 0; el.querySelector('#score').textContent = '⭐ 0'; ask(); };
    ask();
  }

  // ---------- find all moves ----------
  function findMoves() {
    const el = shell('Find All Moves');
    const pieces = ['n', 'b', 'r', 'q', 'k'];
    const board = new Board(el.querySelector('#boardHost'), { interactive: false });
    App.currentBoard = board;
    let game, targets, found;
    function round() {
      const pt = pieces[rnd(pieces.length)]; const sq = randSq();
      game = new Chess(buildFen({ [sq]: { t: pt, c: 'w' } }));
      targets = game.legalMovesVerbose(sq).map(m => m.to); found = [];
      board.setGame(game);
      board.setHighlights([{ sq, cls: 'good' }]);
      bubble(el, `Tap every square the <b>${Pieces.name(pt)}</b> can move to! (${targets.length})`);
      el.querySelector('#info').textContent = '0/' + targets.length;
    }
    board.opts.onSquareTap = (sq) => {
      if (targets.includes(sq) && !found.includes(sq)) {
        found.push(sq); Coach.SFX.select();
        board.setHighlights(found.map(s => ({ sq: s, cls: 'target' })).concat([{ sq: Object.keys(pieceSquare(game))[0], cls: 'good' }]));
        el.querySelector('#info').textContent = found.length + '/' + targets.length;
        if (found.length === targets.length) { Coach.SFX.win(); bubble(el, '🎉 You found them all!'); setTimeout(round, 900); }
      } else if (!targets.includes(sq)) { Coach.SFX.wrong(); }
    };
    el.querySelector('#again').onclick = round;
    round();
  }
  function pieceSquare(game) { const a = game.boardArray(); const o = {}; a.forEach(r => r.forEach(p => { if (p) o[p.square] = 1; })); return o; }

  // ---------- capture the free piece ----------
  function freePiece() {
    const el = shell('Free Piece!');
    let score = 0;
    function round() {
      // one white attacker, one hanging black piece
      const attackers = ['q', 'r', 'b', 'n'];
      let fen, game, target, from;
      for (let tries = 0; tries < 200; tries++) {
        const at = attackers[rnd(attackers.length)];
        from = randSq(); const tsq = randSq();
        if (from === tsq) continue;
        const victimT = ['q', 'r', 'b', 'n', 'p'][rnd(5)];
        game = new Chess(buildFen({ [from]: { t: at, c: 'w' }, [tsq]: { t: victimT, c: 'b' } }));
        const caps = game.legalMovesVerbose(from).filter(m => m.to === tsq && m.captured);
        if (caps.length) { target = tsq; break; }
      }
      bubble(el, '🆓 Capture the free black piece!');
      const host = el.querySelector('#boardHost'); host.innerHTML = '';
      const board = new Board(host, {
        showDots: true,
        canSelect: (sq) => sq === from,
        legalProvider: (sq) => game.legalMovesVerbose(sq).map(m => m.to),
        onMove: (f, t) => {
          if (t === target) { game.move({ from: f, to: t }); board.setGame(game); score++; el.querySelector('#score').textContent = '⭐ ' + score; Coach.SFX.capture(); Coach.SFX.star(); setTimeout(round, 700); }
          else { Coach.SFX.wrong(); App.coachBubble(Coach.text('tryAgain')); }
        }
      });
      board.setGame(game); board.setHighlights([{ sq: target, cls: 'target' }]);
      App.currentBoard = board;
    }
    el.querySelector('#again').onclick = round;
    round();
  }

  // ---------- mate puzzles from the puzzle bank ----------
  function matePuzzle(n) {
    const bank = global.PUZZLES.filter(p => p.cat === (n === 1 ? 'Mate in 1' : 'Mate in 2'));
    const p = bank[rnd(bank.length)];
    App.navigate('puzzles', { id: p.id });
  }

  function finish(el, score, total, restart) {
    Coach.SFX.win();
    Store.updateActive(pr => { pr.stars += score; });
    const ov = document.createElement('div'); ov.className = 'result-overlay win';
    ov.innerHTML = `<div class="result-card"><div class="result-emoji">🎉</div><h2>Great Job!</h2>
      <p>You scored ${score} out of ${total}!</p>
      <div class="result-actions"><button class="btn primary" id="pg">Play Again</button>
      <button class="btn" id="mn">Mini-Games</button></div></div>`;
    App.root.appendChild(ov);
    ov.querySelector('#pg').onclick = () => { App.root.removeChild(ov); restart(); };
    ov.querySelector('#mn').onclick = () => App.navigate('mini', {});
  }

  function buildFen(map) {
    // map: { 'e4': {t:'n', c:'w'} , ... } -> FEN with white to move
    const rows = [];
    for (let r = 8; r >= 1; r--) {
      let row = '', empty = 0;
      for (let f = 0; f < 8; f++) {
        const sq = FILES[f] + r; const p = map[sq];
        if (!p) empty++;
        else { if (empty) { row += empty; empty = 0; } row += p.c === 'w' ? p.t.toUpperCase() : p.t; }
      }
      if (empty) row += empty; rows.push(row);
    }
    return rows.join('/') + ' w - - 0 1';
  }

  function runGame(id) {
    switch (id) {
      case 'knight_stars': return collector('n', 'Knight Star Hunt', '🐴');
      case 'rook_treasure': return collector('r', 'Rook Treasure', '🏰');
      case 'find_piece': return findPiece();
      case 'find_moves': return findMoves();
      case 'free_piece': return freePiece();
      case 'mate1': return matePuzzle(1);
      case 'mate2': return matePuzzle(2);
      default: return menu();
    }
  }

  global.MiniGames = MiniGames;
})(window);
