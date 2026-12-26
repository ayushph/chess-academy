/* ============================================================
   learn.js — Chess Learning Academy runner.
   Shows the chapter map, the lessons in a chapter, and runs an
   interactive lesson step by step with the speaking coach.
   ============================================================ */
(function (global) {
  'use strict';

  function Learn(params) {
    params = params || {};
    const root = App.root; root.innerHTML = '';
    if (params.lesson) return runLesson(params.chapter, params.lesson);
    if (params.chapter) return chapterScreen(params.chapter);
    return mapScreen();
  }

  function lessonStars(id) { const l = Store.active().lessons[id]; return l ? l.stars : 0; }
  function chapterProgress(ch) {
    const total = ch.lessons.length;
    const done = ch.lessons.filter(l => (Store.active().lessons[l.id] || {}).completed).length;
    return { done, total };
  }

  function mapScreen() {
    const root = App.root;
    const el = document.createElement('div'); el.className = 'learn-map';
    el.innerHTML = `<div class="play-top"><button class="icon-btn" id="bk">←</button><span class="turn-label">Learn Chess</span><span></span></div>`;
    const list = document.createElement('div'); list.className = 'chapter-list';
    CHAPTERS.forEach((ch, i) => {
      const pr = chapterProgress(ch);
      const node = document.createElement('button');
      node.className = 'chapter-card';
      node.innerHTML = `<div class="ch-emoji">${ch.emoji}</div>
        <div class="ch-body"><h3>Chapter ${i + 1}: ${ch.title}</h3><p>${ch.blurb}</p>
        <div class="progress-bar"><span style="width:${pr.total ? (pr.done / pr.total * 100) : 0}%"></span></div>
        <small>${pr.done}/${pr.total} lessons</small></div><div class="ch-arrow">›</div>`;
      node.onclick = () => App.navigate('learn', { chapter: ch.id });
      list.appendChild(node);
    });
    el.appendChild(list);
    el.querySelector('#bk').onclick = () => App.navigate('menu');
    root.appendChild(el);
  }

  function chapterScreen(chId) {
    const root = App.root;
    const ch = CHAPTERS.find(c => c.id === chId);
    const el = document.createElement('div'); el.className = 'learn-chapter';
    el.innerHTML = `<div class="play-top"><button class="icon-btn" id="bk">←</button><span class="turn-label">${ch.title}</span><span></span></div>`;
    const list = document.createElement('div'); list.className = 'lesson-list';
    ch.lessons.forEach((l, i) => {
      const st = lessonStars(l.id);
      const node = document.createElement('button');
      node.className = 'lesson-card';
      node.innerHTML = `<div class="ls-emoji">${l.emoji}</div>
        <div class="ls-body"><h4>${l.title}</h4>
        <div class="stars">${star(st, 3)}</div></div><div class="ch-arrow">▶</div>`;
      node.onclick = () => App.navigate('learn', { chapter: ch.id, lesson: l.id });
      list.appendChild(node);
    });
    el.appendChild(list);
    el.querySelector('#bk').onclick = () => App.navigate('learn', {});
    root.appendChild(el);
  }

  function star(n, total) {
    let s = '';
    for (let i = 0; i < total; i++) s += `<span class="star ${i < n ? 'on' : ''}">★</span>`;
    return s;
  }

  // ---------------- lesson runner ----------------
  function runLesson(chId, lessonId) {
    const root = App.root;
    const ch = CHAPTERS.find(c => c.id === chId);
    const lesson = ch.lessons.find(l => l.id === lessonId);

    if (lesson.guided) return guidedGame(ch, lesson);

    const el = document.createElement('div'); el.className = 'lesson-run';
    el.innerHTML = `
      <div class="play-top"><button class="icon-btn" id="bk">←</button>
        <span class="turn-label">${lesson.title}</span>
        <button class="icon-btn" id="rep">🔊</button></div>
      <div class="coach-row"><div class="coach-avatar">🦉</div>
        <div class="coach-bubble" id="bubble"></div></div>
      <div class="board-host lesson-board" id="boardHost"></div>
      <div class="lesson-foot">
        <div class="step-dots" id="dots"></div>
        <button class="btn primary big" id="nextBtn">Next ▶</button>
      </div>`;
    root.appendChild(el);
    el.querySelector('#bk').onclick = () => App.navigate('learn', { chapter: chId });

    const bubble = el.querySelector('#bubble');
    const nextBtn = el.querySelector('#nextBtn');
    const dots = el.querySelector('#dots');
    const board = new Board(el.querySelector('#boardHost'), { showCoords: true, interactive: false });
    App.currentBoard = board;
    el.querySelector('#rep').onclick = () => Coach.replay();

    let idx = 0;
    let mistakes = 0;
    const steps = lesson.steps;
    dots.innerHTML = steps.map((_, i) => `<span class="sdot" data-i="${i}"></span>`).join('');

    function setBubble(text) { bubble.innerHTML = text; }
    function speak(step) {
      const lang = Store.settings().lang;
      const text = (lang === 'hi' && step.hi) ? step.hi : step.text;
      Coach.speakRaw(text, { lang });
    }
    function updateDots() {
      dots.querySelectorAll('.sdot').forEach((d, i) => {
        d.classList.toggle('done', i < idx);
        d.classList.toggle('active', i === idx);
      });
    }

    function finish() {
      const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
      const gained = Store.recordLesson(lesson.id, stars);
      Coach.SFX.star();
      if (Store.settings().coachVoice) Coach.say('lessonDone');
      // unlock badge for finishing a chapter
      const pr = chapterProgress(ch);
      if (pr.done === pr.total) {
        if (Store.awardBadge('ch_' + ch.id)) App.toast('🏅 Chapter badge unlocked!');
      }
      const ov = document.createElement('div'); ov.className = 'result-overlay win';
      ov.innerHTML = `<div class="result-card">
        <div class="result-emoji">🌟</div><h2>Lesson Complete!</h2>
        <div class="stars big">${star(stars, 3)}</div>
        <p>${Coach.text('lessonDone')}</p>
        <div class="result-actions">
          <button class="btn primary" id="again">Try Again</button>
          <button class="btn" id="nextL">Next Lesson</button>
          <button class="btn" id="back">Back to Chapter</button>
        </div></div>`;
      root.appendChild(ov);
      ov.querySelector('#again').onclick = () => App.navigate('learn', { chapter: chId, lesson: lessonId });
      ov.querySelector('#back').onclick = () => App.navigate('learn', { chapter: chId });
      ov.querySelector('#nextL').onclick = () => {
        const i = ch.lessons.findIndex(l => l.id === lessonId);
        const nx = ch.lessons[i + 1];
        if (nx) App.navigate('learn', { chapter: chId, lesson: nx.id });
        else App.navigate('learn', { chapter: chId });
      };
    }

    function celebrate(key) {
      Coach.SFX.star();
      if (Store.settings().coachVoice) Coach.say(key || 'correct');
      App.coachBubble(Coach.text(key || 'correct'));
    }

    function render() {
      if (idx >= steps.length) return finish();
      updateDots();
      const step = steps[idx];
      setBubble((Store.settings().lang === 'hi' && step.hi) ? step.hi : step.text);
      speak(step);
      const game = new Chess(step.fen || Chess.START_FEN);
      board.opts.interactive = false;
      board.opts.onSquareTap = null;
      board.opts.onMove = null;
      board.opts.canSelect = null;
      board.opts.legalProvider = null;
      board.selected = null;
      board.setLastMove(null, null);
      board.setGame(game);
      board.setHighlights(step.marks || []);

      nextBtn.style.display = 'none';

      if (step.type === 'say' || step.type === 'place') {
        nextBtn.style.display = '';
        nextBtn.onclick = () => { idx++; render(); };
        return;
      }

      if (step.type === 'identify') {
        board.opts.onSquareTap = (sq) => {
          if (step.answers.includes(sq)) {
            board.setHighlights([{ sq, cls: 'good' }]);
            celebrate('correct');
            board.opts.onSquareTap = null;
            setTimeout(() => { idx++; render(); }, 900);
          } else {
            mistakes++;
            Coach.SFX.wrong();
            board.setHighlights([{ sq, cls: 'bad' }]);
            App.coachBubble(Coach.text('tryAgain'));
            if (Store.settings().coachVoice) Coach.say('tryAgain');
            setTimeout(() => board.setHighlights([]), 600);
          }
        };
        board.render();
        return;
      }

      if (step.type === 'moveTo' || step.type === 'capture' || step.type === 'collect') {
        board.opts.interactive = true;
        board.opts.showDots = true;
        // which pieces can be picked
        if (step.piece) board.opts.canSelect = (sq) => sq === step.piece;
        else board.opts.canSelect = (sq) => { const p = game.get(sq); return p && p.color === game.turnColor(); };
        board.opts.legalProvider = (sq) => game.legalMovesVerbose(sq).map(m => m.to);

        // highlight targets / items
        const glow = (step.targets || step.items || []).map(sq => ({ sq, cls: 'target' }));
        board.setHighlights(glow);

        const remaining = (step.items ? step.items.slice() : null);

        board.opts.onMove = (from, to, promo) => {
          const mv = game.move({ from, to, promotion: promo || 'q' });
          if (!mv) return;
          Coach.SFX[mv.captured ? 'capture' : 'move']();
          board.animateMove(from, to);
          board.setGame(game);

          if (step.type === 'collect') {
            const hit = remaining.indexOf(to);
            if (hit >= 0) remaining.splice(hit, 1);
            if (remaining.length === 0) {
              celebrate('correct'); setTimeout(() => { idx++; render(); }, 800);
            } else {
              // continue: refresh glows and keep same piece movable from new square
              board.opts.canSelect = (sq) => sq === to;
              board.setHighlights(remaining.map(sq => ({ sq, cls: 'target' })));
              Coach.SFX.star();
            }
            return;
          }
          // moveTo / capture success
          const tgts = step.targets || [];
          if (tgts.includes(to)) {
            const special = (step.type === 'moveTo' && lesson.id === 'c2l4') ? 'knightJump' :
                            (mv.captured ? 'niceCapture' : 'correct');
            celebrate(special);
            board.opts.interactive = false;
            setTimeout(() => { idx++; render(); }, 900);
          } else {
            mistakes++;
            App.coachBubble(Coach.text('tryAgain'));
            if (Store.settings().coachVoice) Coach.say('tryAgain');
            // revert so the child can try again
            game.undo(); board.setGame(game);
            board.setHighlights(glow);
          }
        };
        board.render();
        return;
      }
      // fallback
      nextBtn.style.display = '';
      nextBtn.onclick = () => { idx++; render(); };
    }

    render();
  }

  // ---------------- guided first game (Chapter 6) ----------------
  function guidedGame(ch, lesson) {
    const root = App.root;
    const el = document.createElement('div'); el.className = 'lesson-run';
    el.innerHTML = `
      <div class="play-top"><button class="icon-btn" id="bk">←</button>
        <span class="turn-label">${lesson.title}</span>
        <button class="icon-btn" id="rep">🔊</button></div>
      <div class="coach-row"><div class="coach-avatar">🦉</div>
        <div class="coach-bubble" id="bubble">${lesson.steps[0].text}</div></div>
      <div class="board-host lesson-board" id="boardHost"></div>
      <div class="lesson-foot">
        <button class="btn" id="hintBtn">💡 Show me a good move</button>
        <button class="btn primary" id="doneBtn">Finish Lesson</button>
      </div>`;
    root.appendChild(el);
    Coach.speakRaw(lesson.steps[0].text, { lang: Store.settings().lang });
    el.querySelector('#bk').onclick = () => App.navigate('learn', { chapter: ch.id });
    el.querySelector('#rep').onclick = () => Coach.replay();

    const game = new Chess();
    const human = 'w';
    const board = new Board(el.querySelector('#boardHost'), {
      orientation: human, showDots: true,
      onMove: (from, to, promo) => doMove(from, to, promo)
    });
    board.setGame(game);
    App.currentBoard = board;

    function warn() {
      if (game.inCheck()) { App.coachBubble(Coach.text('inCheck')); Coach.say('inCheck'); return; }
      // find hanging human piece
      const them = 'b';
      const arr = game.boardArray(); let found = null; const VAL = { q: 9, r: 5, b: 3, n: 3, p: 1 };
      for (const row of arr) for (const p of row) {
        if (p && p.color === human && p.type !== 'k') {
          const i = Chess.fromAlgebraic(p.square);
          if (game.isAttacked(i, them) && !game.isAttacked(i, human)) { if (!found || VAL[p.type] > VAL[found.type]) found = p; }
        }
      }
      if (found) { const k = found.type === 'q' ? 'queenDanger' : 'pieceDanger'; App.coachBubble(Coach.text(k)); Coach.say(k); }
    }

    function doMove(from, to, promo) {
      const mv = game.move({ from, to, promotion: promo || 'q' });
      if (!mv) return;
      Coach.SFX[mv.captured ? 'capture' : 'move']();
      board.animateMove(from, to); board.setGame(game);
      if (checkEnd()) return;
      App.coachBubble(Coach.text('greatMove'));
      // computer replies at the easiest level
      setTimeout(() => {
        App.ai.go(game.fen(), 1).then(m => {
          if (!m) return;
          game.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
          board.animateMove(m.from, m.to); board.setGame(game);
          if (!checkEnd()) warn();
        });
      }, 400);
    }
    function checkEnd() {
      if (game.isCheckmate()) {
        const won = game.turnColor() !== human;
        App.coachBubble(Coach.text(won ? 'youWin' : 'youLose'));
        Coach.SFX[won ? 'win' : 'lose']();
        Store.recordLesson(lesson.id, 3);
        return true;
      }
      if (game.isDraw()) { App.coachBubble(Coach.text('draw')); return true; }
      return false;
    }

    el.querySelector('#hintBtn').onclick = () => {
      App.ai.hint(game.fen()).then(m => {
        if (!m) return;
        board.setHighlights([{ sq: m.from, cls: 'hint' }, { sq: m.to, cls: 'hint' }]);
        App.coachBubble('A good move is <b>' + m.from + '</b> to <b>' + m.to + '</b>.');
      });
    };
    el.querySelector('#doneBtn').onclick = () => {
      Store.recordLesson(lesson.id, 3);
      Coach.SFX.star();
      App.navigate('learn', { chapter: ch.id });
    };
  }

  global.Learn = Learn;
})(window);
