/* ============================================================
   play.js — Play Chess screen: Human vs Computer, Human vs Human,
   color choice, timers, undo/redo, save & resume, coach assistance,
   evaluation bar, captured pieces, move list, post-match analysis.
   ============================================================ */
(function (global) {
  'use strict';

  function Play(params) {
    params = params || {};
    const root = App.root;
    root.innerHTML = '';

    // If a setup screen is needed (no params), show options first.
    if (!params.started && !params.resume) {
      return setupScreen(params);
    }

    const state = {
      game: new Chess(params.fen || Chess.START_FEN),
      mode: params.mode || 'cpu',          // 'cpu' | 'human'
      level: params.level || 2,
      human: params.human || 'w',          // which color the human plays (cpu mode)
      timed: params.timed || false,
      clock: { w: params.time || 0, b: params.time || 0 },
      redoStack: [],
      over: false,
      assist: Store.settings().assist
    };
    if (params.resume) Object.assign(state, restore(params.resume));

    const ui = buildUI(state);
    root.appendChild(ui.wrap);

    const board = new Board(ui.boardEl, {
      orientation: state.human,
      showDots: Store.settings().showHints,
      onMove: (from, to, promo) => doMove(from, to, promo)
    });
    board.setGame(state.game);
    state.board = board;
    App.currentBoard = board;

    refreshAll();
    maybeCpuMove();

    // ---- timers ----
    let timer = null;
    function startTimer() {
      if (!state.timed || timer) return;
      timer = setInterval(() => {
        if (state.over) return;
        const c = state.game.turnColor();
        state.clock[c] = Math.max(0, state.clock[c] - 1);
        ui.clockW.textContent = fmt(state.clock.w);
        ui.clockB.textContent = fmt(state.clock.b);
        if (state.clock[c] === 0) { endGame(c === 'w' ? 'b' : 'w', 'time'); }
      }, 1000);
    }
    App._cleanup = () => { if (timer) clearInterval(timer); };

    function doMove(from, to, promo) {
      if (state.over) return;
      const mv = state.game.move({ from, to, promotion: promo || 'q' });
      if (!mv) return;
      state.redoStack = [];
      Coach.SFX[mv.captured ? 'capture' : 'move']();
      board.animateMove(from, to);
      board.setGame(state.game);
      afterMove(mv);
      startTimer();
    }

    function afterMove(mv) {
      refreshAll();
      checkEnd();
      if (state.over) return;
      // Coach assistance (kids): warn about hanging pieces / check
      if (state.assist && isHumanTurnNext(mv)) coachWarn();
      else if (state.game.inCheck()) { Coach.SFX.check(); if (Store.settings().coachVoice) Coach.say('inCheck'); }
      maybeCpuMove();
    }

    function isHumanTurnNext(mv) {
      return state.mode === 'cpu' && state.game.turnColor() === state.human;
    }

    function maybeCpuMove() {
      if (state.over) return;
      if (state.mode !== 'cpu') return;
      if (state.game.turnColor() === state.human) return;
      ui.thinking.classList.add('show');
      App.ai.go(state.game.fen(), state.level).then(move => {
        ui.thinking.classList.remove('show');
        if (!move || state.over) return;
        const mv = state.game.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' });
        if (!mv) return;
        Coach.SFX[mv.captured ? 'capture' : 'move']();
        board.animateMove(move.from, move.to);
        board.setGame(state.game);
        refreshAll();
        checkEnd();
        if (!state.over && state.assist) coachWarn();
        else if (!state.over && state.game.inCheck()) { Coach.SFX.check(); if (Store.settings().coachVoice) Coach.say('inCheck'); }
        startTimer();
      });
    }

    function coachWarn() {
      if (state.game.inCheck()) { Coach.SFX.check(); App.coachBubble(Coach.text('inCheck')); if (Store.settings().coachVoice) Coach.say('inCheck'); return; }
      // find a hanging valuable piece of the human
      const hanging = findHangingPiece(state.game, state.human);
      if (hanging) {
        const key = hanging.type === 'q' ? 'queenDanger' : 'pieceDanger';
        App.coachBubble(Coach.text(key));
        if (Store.settings().coachVoice) Coach.say(key);
      }
    }

    function checkEnd() {
      const g = state.game;
      if (g.isCheckmate()) { endGame(g.turnColor() === 'w' ? 'b' : 'w', 'checkmate'); }
      else if (g.isStalemate()) endGame(null, 'stalemate');
      else if (g.isThreefold()) endGame(null, 'repetition');
      else if (g.isFiftyMove()) endGame(null, 'fifty');
      else if (g.isInsufficientMaterial()) endGame(null, 'material');
    }

    function endGame(winner, reason) {
      if (state.over) return;
      state.over = true;
      if (timer) { clearInterval(timer); timer = null; }
      board.opts.interactive = false;
      Store.clearSavedGame();
      // record result relative to human (cpu mode) or just stats
      let resultText, resultKind;
      if (!winner) { resultText = reasonText(reason); resultKind = 'draw'; Coach.SFX.draw(); }
      else {
        const humanWon = state.mode === 'cpu' ? (winner === state.human) : true;
        if (state.mode === 'cpu') {
          resultKind = winner === state.human ? 'win' : 'loss';
          resultText = winner === state.human ? Coach.text('youWin') : Coach.text('youLose');
          Coach.SFX[winner === state.human ? 'win' : 'lose']();
        } else {
          resultKind = 'win';
          resultText = (winner === 'w' ? 'White' : 'Black') + ' wins by ' + reasonText(reason) + '!';
          Coach.SFX.win();
        }
      }
      if (state.mode === 'cpu') Store.recordGame(resultKind);
      if (resultKind === 'win' && state.mode === 'cpu') {
        if (Store.awardBadge('first_win')) App.toast('🏅 Badge: First Victory!');
      }
      Store.pushHistory({
        when: Date.now(), mode: state.mode, level: state.level,
        result: resultKind, pgn: state.game.history().join(' '), fen: state.game.fen()
      });
      if (Store.settings().coachVoice) Coach.speakRaw(resultText);
      showResult(resultText, resultKind);
    }

    function reasonText(r) {
      return { stalemate: 'stalemate (draw)', repetition: 'repetition (draw)', fifty: 'the 50-move rule (draw)', material: 'not enough pieces (draw)', time: 'time', checkmate: 'checkmate' }[r] || r;
    }

    function showResult(text, kind) {
      const ov = document.createElement('div');
      ov.className = 'result-overlay ' + kind;
      ov.innerHTML = `<div class="result-card">
        <div class="result-emoji">${kind === 'win' ? '🎉' : kind === 'loss' ? '💪' : '🤝'}</div>
        <h2>${kind === 'win' ? 'You Win!' : kind === 'loss' ? 'Good Game!' : 'Draw!'}</h2>
        <p>${text}</p>
        <div class="result-actions">
          <button class="btn primary" id="rematch">Play Again</button>
          <button class="btn" id="analyze">Review Moves</button>
          <button class="btn" id="tomenu">Main Menu</button>
        </div></div>`;
      root.appendChild(ov);
      ov.querySelector('#rematch').onclick = () => App.navigate('play', { started: true, mode: state.mode, level: state.level, human: state.human, timed: state.timed, time: params.time });
      ov.querySelector('#tomenu').onclick = () => App.navigate('menu');
      ov.querySelector('#analyze').onclick = () => { root.removeChild(ov); enterReview(); };
    }

    // ---- review / replay ----
    function enterReview() {
      board.opts.interactive = false;
      const hist = state.game.history({ verbose: true });
      let ply = hist.length;
      const positions = [Chess.START_FEN];
      const g2 = new Chess();
      for (const h of hist) { g2.move({ from: h.from, to: h.to, promotion: h.promotion || 'q' }); positions.push(g2.fen()); }
      const bar = document.createElement('div');
      bar.className = 'review-bar';
      bar.innerHTML = `<button class="btn" id="rvStart">⏮</button><button class="btn" id="rvPrev">◀</button>
        <span id="rvLabel">Move ${ply}/${hist.length}</span>
        <button class="btn" id="rvNext">▶</button><button class="btn" id="rvEnd">⏭</button>`;
      ui.wrap.appendChild(bar);
      const show = () => {
        board.setGame(new Chess(positions[ply]));
        if (ply > 0) { const h = hist[ply - 1]; board.setLastMove(h.from, h.to); } else board.setLastMove(null, null);
        board.render();
        bar.querySelector('#rvLabel').textContent = 'Move ' + ply + '/' + hist.length;
      };
      bar.querySelector('#rvStart').onclick = () => { ply = 0; show(); };
      bar.querySelector('#rvEnd').onclick = () => { ply = hist.length; show(); };
      bar.querySelector('#rvPrev').onclick = () => { if (ply > 0) ply--; show(); };
      bar.querySelector('#rvNext').onclick = () => { if (ply < hist.length) ply++; show(); };
      show();
    }

    // ---- controls ----
    ui.undoBtn.onclick = () => {
      if (state.over) return;
      let steps = (state.mode === 'cpu' && state.game.turnColor() === state.human) ? 2 : 1;
      while (steps-- > 0) { const u = state.game.undo(); if (u) state.redoStack.push(u); }
      board.setGame(state.game);
      const h = state.game.history({ verbose: true }); const last = h[h.length - 1];
      board.setLastMove(last ? last.from : null, last ? last.to : null);
      board.render();
      refreshAll();
    };
    ui.redoBtn.onclick = () => {
      if (state.over) return;
      const m = state.redoStack.pop(); if (!m) return;
      state.game.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
      board.setGame(state.game); board.setLastMove(m.from, m.to); refreshAll();
      maybeCpuMove();
    };
    ui.hintBtn.onclick = () => {
      if (state.over) return;
      App.ai.hint(state.game.fen()).then(m => {
        if (!m) return;
        board.setHighlights([{ sq: m.from, cls: 'hint' }, { sq: m.to, cls: 'hint' }]);
        App.coachBubble('Try moving from <b>' + m.from + '</b> to <b>' + m.to + '</b>.');
      });
    };
    ui.flipBtn.onclick = () => board.flip();
    ui.saveBtn.onclick = () => {
      Store.saveGame({
        fen: state.game.fen(), mode: state.mode, level: state.level, human: state.human,
        timed: state.timed, clock: state.clock,
        pgn: state.game.history().join(' ')
      });
      App.toast('💾 Game saved. Resume it from the menu.');
    };
    ui.replayVoice.onclick = () => Coach.replay();

    function refreshAll() {
      ui.movelist.innerHTML = renderMoveList(state.game.history());
      ui.movelist.scrollTop = ui.movelist.scrollHeight;
      renderCaptures(ui.capTop, ui.capBot, state);
      if (state.timed) { ui.clockW.textContent = fmt(state.clock.w); ui.clockB.textContent = fmt(state.clock.b); }
      updateEval(state, ui);
      ui.turnLabel.textContent = state.over ? 'Game over' :
        (state.game.turnColor() === 'w' ? 'White to move' : 'Black to move');
      board.opts.showDots = Store.settings().showHints;
    }

    function restore(s) {
      const g = new Chess(s.fen);
      return { game: g, mode: s.mode, level: s.level, human: s.human, timed: s.timed, clock: s.clock || { w: 0, b: 0 } };
    }
  }

  // ---------- helpers ----------
  function fmt(sec) { const m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }

  function findHangingPiece(game, color) {
    // a piece of `color` attacked by opponent and not adequately defended (simple heuristic)
    const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 };
    const them = color === 'w' ? 'b' : 'w';
    const arr = game.boardArray();
    let worst = null;
    for (const row of arr) for (const p of row) {
      if (!p || p.color !== color || p.type === 'k') continue;
      const idx = Chess.fromAlgebraic(p.square);
      if (game.isAttacked(idx, them) && !game.isAttacked(idx, color)) {
        if (!worst || VAL[p.type] > VAL[worst.type]) worst = p;
      }
    }
    return worst;
  }

  function renderMoveList(sans) {
    let html = '';
    for (let i = 0; i < sans.length; i += 2) {
      const n = i / 2 + 1;
      html += `<div class="ml-row"><span class="ml-num">${n}.</span><span class="ml-mv">${sans[i] || ''}</span><span class="ml-mv">${sans[i + 1] || ''}</span></div>`;
    }
    return html || '<div class="ml-empty">No moves yet</div>';
  }

  function renderCaptures(topEl, botEl, state) {
    const style = Store.settings().mode === 'kids' ? 'kids' : 'classic';
    const human = state.human;
    const capByHuman = state.game.capturedBy(human);        // pieces human captured (opponent color)
    const capByCpu = state.game.capturedBy(human === 'w' ? 'b' : 'w');
    const mini = (list) => list.map(p => `<span class="cap-pc">${Pieces.svg(p.type, p.color, style)}</span>`).join('');
    topEl.innerHTML = mini(capByCpu);
    botEl.innerHTML = mini(capByHuman);
  }

  function updateEval(state, ui) {
    if (!ui.evalFill) return;
    App.ai.evalCp(state.game.fen()).then(cp => {
      const pct = 50 + 50 * (Math.max(-1000, Math.min(1000, cp)) / 1000);
      ui.evalFill.style.height = (100 - pct) + '%'; // white grows from bottom
      ui.evalNum.textContent = (cp >= 0 ? '+' : '') + (cp / 100).toFixed(1);
    });
  }

  function buildUI(state) {
    const wrap = document.createElement('div');
    wrap.className = 'play-wrap';
    const showEval = Store.settings().mode === 'classic';
    wrap.innerHTML = `
      <div class="play-top">
        <button class="icon-btn" id="pBack" aria-label="Back">←</button>
        <span class="turn-label" id="turnLabel">White to move</span>
        <button class="icon-btn" id="pSave" aria-label="Save">💾</button>
      </div>
      <div class="player-strip top">
        <div class="pl-info"><span class="pl-name">${state.mode === 'cpu' ? ('Computer · Lvl ' + state.level) : 'Player 2'}</span>
        <div class="captures" id="capTop"></div></div>
        <span class="clock ${state.timed ? '' : 'hidden'}" id="clockB">0:00</span>
      </div>
      <div class="board-row">
        ${showEval ? '<div class="evalbar"><div class="eval-fill" id="evalFill"></div></div>' : ''}
        <div class="board-host" id="boardHost"></div>
      </div>
      <div class="player-strip bottom">
        <div class="pl-info"><span class="pl-name">You</span><div class="captures" id="capBot"></div></div>
        <span class="clock ${state.timed ? '' : 'hidden'}" id="clockW">0:00</span>
        ${showEval ? '<span class="eval-num" id="evalNum">0.0</span>' : ''}
      </div>
      <div class="thinking" id="thinking">Computer is thinking…</div>
      <div class="controls">
        <button class="btn" id="undoBtn">↶ Undo</button>
        <button class="btn" id="redoBtn">↷ Redo</button>
        <button class="btn" id="hintBtn">💡 Hint</button>
        <button class="btn" id="flipBtn">⇅ Flip</button>
        <button class="btn" id="voiceBtn">🔊 Repeat</button>
      </div>
      <details class="movelist-wrap"><summary>Move history</summary>
        <div class="movelist" id="movelist"></div>
      </details>`;
    const q = (s) => wrap.querySelector(s);
    q('#pBack').onclick = () => App.navigate('menu');
    return {
      wrap, boardEl: q('#boardHost'), movelist: q('#movelist'),
      capTop: q('#capTop'), capBot: q('#capBot'), clockW: q('#clockW'), clockB: q('#clockB'),
      thinking: q('#thinking'), turnLabel: q('#turnLabel'),
      undoBtn: q('#undoBtn'), redoBtn: q('#redoBtn'), hintBtn: q('#hintBtn'),
      flipBtn: q('#flipBtn'), saveBtn: q('#pSave'), replayVoice: q('#voiceBtn'),
      evalFill: q('#evalFill'), evalNum: q('#evalNum')
    };
  }

  // ---------- setup screen ----------
  function setupScreen(params) {
    const root = App.root;
    const levels = ['Baby Beginner', 'Little Learner', 'Beginner', 'Junior Player', 'Intermediate', 'Skilled Player', 'Advanced', 'Expert', 'Master', 'Grandmaster'];
    const el = document.createElement('div');
    el.className = 'setup';
    el.innerHTML = `
      <div class="play-top"><button class="icon-btn" id="sBack">←</button><span class="turn-label">New Game</span><span></span></div>
      <div class="setup-body">
        <div class="setup-card">
          <h3>Who do you want to play?</h3>
          <div class="seg" id="segMode">
            <button data-v="cpu" class="active">🤖 Computer</button>
            <button data-v="human">🧑‍🤝‍🧑 Two Players</button>
          </div>
        </div>
        <div class="setup-card" id="levelCard">
          <h3>Computer difficulty</h3>
          <div class="level-grid" id="levelGrid">
            ${levels.map((n, i) => `<button class="level-btn ${i === 1 ? 'active' : ''}" data-l="${i + 1}"><b>Level ${i + 1}</b><span>${n}</span></button>`).join('')}
          </div>
        </div>
        <div class="setup-card">
          <h3>Your colour</h3>
          <div class="seg" id="segColor">
            <button data-v="w" class="active">♔ White</button>
            <button data-v="b">♚ Black</button>
            <button data-v="r">🎲 Random</button>
          </div>
        </div>
        <div class="setup-card">
          <h3>Time</h3>
          <div class="seg" id="segTime">
            <button data-v="0" class="active">∞ Unlimited</button>
            <button data-v="300">5 min</button>
            <button data-v="600">10 min</button>
          </div>
        </div>
        <button class="btn primary big" id="startGame">▶ Start Game</button>
      </div>`;
    root.appendChild(el);
    const sel = { mode: 'cpu', level: 2, color: 'w', time: 0 };
    const seg = (id, key, cast) => {
      el.querySelector('#' + id).addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        el.querySelectorAll('#' + id + ' button').forEach(x => x.classList.remove('active'));
        b.classList.add('active'); sel[key] = cast ? cast(b.dataset.v) : b.dataset.v;
        if (id === 'segMode') el.querySelector('#levelCard').style.display = sel.mode === 'cpu' ? '' : 'none';
      });
    };
    seg('segMode', 'mode'); seg('segColor', 'color'); seg('segTime', 'time', Number);
    el.querySelector('#levelGrid').addEventListener('click', (e) => {
      const b = e.target.closest('.level-btn'); if (!b) return;
      el.querySelectorAll('.level-btn').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); sel.level = Number(b.dataset.l);
    });
    el.querySelector('#sBack').onclick = () => App.navigate('menu');
    el.querySelector('#startGame').onclick = () => {
      Coach.unlock();
      let human = sel.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : sel.color;
      App.navigate('play', { started: true, mode: sel.mode, level: sel.level, human, timed: sel.time > 0, time: sel.time });
    };
  }

  global.Play = Play;
})(window);
