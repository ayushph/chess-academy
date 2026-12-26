/* ============================================================
   board.js — Interactive chessboard renderer.
   Tap-to-move + drag-and-drop, legal-move dots, last-move and
   check highlights, smooth animation, promotion picker.
   Reused by Play, Learn, Puzzles and Mini-games.
   ============================================================ */
(function (global) {
  'use strict';
  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  class Board {
    constructor(container, opts) {
      this.el = typeof container === 'string' ? document.querySelector(container) : container;
      this.opts = Object.assign({
        orientation: 'w',
        showCoords: true,
        showDots: true,
        interactive: true
      }, opts || {});
      this.game = null;            // a Chess instance (position source)
      this.selected = null;
      this.lastMove = null;        // {from,to}
      this.dragging = null;
      this.el.classList.add('board');
      this._build();
    }

    setGame(game) { this.game = game; this.render(); return this; }
    flip() { this.opts.orientation = this.opts.orientation === 'w' ? 'b' : 'w'; this.render(); }
    setOrientation(o) { this.opts.orientation = o; this.render(); }

    _orderedSquares() {
      const sqs = [];
      const ranks = this.opts.orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
      const files = this.opts.orientation === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
      for (const r of ranks) for (const f of files) sqs.push(FILES[f] + (8 - r));
      return sqs;
    }

    _build() {
      this.el.innerHTML = '';
      this.squares = {};
      const frag = document.createDocumentFragment();
      for (const s of this._orderedSquares()) {
        const d = document.createElement('div');
        const file = FILES.indexOf(s[0]), rank = 8 - parseInt(s[1], 10);
        d.className = 'sq ' + ((file + rank) % 2 === 0 ? 'lt' : 'dk');
        d.dataset.sq = s;
        frag.appendChild(d);
        this.squares[s] = d;
      }
      this.el.appendChild(frag);
      this._bind();
    }

    _rebuildOrder() {
      // reorder DOM when orientation changes
      for (const s of this._orderedSquares()) this.el.appendChild(this.squares[s]);
    }

    render() {
      if (this._lastOrientation !== this.opts.orientation) {
        this._rebuildOrder();
        this._lastOrientation = this.opts.orientation;
      }
      const arr = this.game ? this.game.boardArray() : null;
      for (const s in this.squares) {
        const sq = this.squares[s];
        sq.className = sq.className.replace(/\s*(sel|dot|cap|last|chk|hl-[a-z]+)/g, '');
        sq.innerHTML = '';
        // coordinate labels
        if (this.opts.showCoords) {
          const file = s[0], rank = s[1];
          const isBottom = this.opts.orientation === 'w' ? rank === '1' : rank === '8';
          const isLeft = this.opts.orientation === 'w' ? file === 'a' : file === 'h';
          if (isBottom) { const c = document.createElement('span'); c.className = 'coord file'; c.textContent = file; sq.appendChild(c); }
          if (isLeft) { const c = document.createElement('span'); c.className = 'coord rank'; c.textContent = rank; sq.appendChild(c); }
        }
      }
      if (arr) {
        for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
          const p = arr[r][f];
          if (!p) continue;
          const sq = this.squares[p.square];
          const span = document.createElement('div');
          span.className = 'pc';
          span.dataset.sq = p.square;
          span.innerHTML = Pieces.svg(p.type, p.color, (Store.settings().mode === 'kids') ? 'kids' : 'classic');
          sq.appendChild(span);
        }
      }
      if (this.lastMove) {
        if (this.squares[this.lastMove.from]) this.squares[this.lastMove.from].classList.add('last');
        if (this.squares[this.lastMove.to]) this.squares[this.lastMove.to].classList.add('last');
      }
      // check highlight
      if (this.game && this.game.inCheck && this.game.inCheck()) {
        const k = this.game.findKing(this.game.turnColor());
        if (k >= 0) this.squares[Chess.toAlgebraic(k)].classList.add('chk');
      }
      if (this.selected) this._showSelection(this.selected);
      if (this._extraHighlights) for (const h of this._extraHighlights) {
        if (this.squares[h.sq]) this.squares[h.sq].classList.add('hl-' + h.cls);
      }
      // smooth slide for the piece that just moved (FLIP)
      if (this._animNext) {
        const { from, to } = this._animNext; this._animNext = null;
        const fromEl = this.squares[from], toEl = this.squares[to];
        const pcEl = toEl && toEl.querySelector('.pc');
        if (pcEl && fromEl && toEl) {
          const a = fromEl.getBoundingClientRect(), b = toEl.getBoundingClientRect();
          const dx = a.left - b.left, dy = a.top - b.top;
          pcEl.style.transition = 'none';
          pcEl.style.transform = `translate(${dx}px,${dy}px)`;
          pcEl.style.zIndex = '30';
          requestAnimationFrame(() => {
            pcEl.style.transition = 'transform .22s cubic-bezier(.2,.8,.3,1)';
            pcEl.style.transform = '';
            setTimeout(() => { pcEl.style.zIndex = ''; }, 240);
          });
        }
      }
    }

    setHighlights(list) { this._extraHighlights = list || []; this.render(); }
    setLastMove(from, to) { this.lastMove = (from && to) ? { from, to } : null; }
    animateMove(from, to) { this.lastMove = { from, to }; this._animNext = { from, to }; }

    _legalFor(square) {
      if (this.opts.legalProvider) return this.opts.legalProvider(square) || [];
      if (!this.game) return [];
      return this.game.legalMovesVerbose(square).map(m => m.to);
    }

    _canSelect(square) {
      if (!this.opts.interactive) return false;
      if (this.opts.canSelect) return this.opts.canSelect(square);
      if (!this.game) return false;
      const p = this.game.get(square);
      return !!(p && p.color === this.game.turnColor());
    }

    _showSelection(square) {
      const sqEl = this.squares[square];
      if (sqEl) sqEl.classList.add('sel');
      if (!this.opts.showDots) return;
      for (const t of this._legalFor(square)) {
        const te = this.squares[t];
        if (!te) continue;
        te.classList.add(this.game && this.game.get(t) ? 'cap' : 'dot');
      }
    }

    select(square) {
      this.selected = square;
      this.render();
      Coach.SFX.select();
    }
    clearSelection() { this.selected = null; this.render(); }

    _attempt(from, to) {
      if (from === to) { this.clearSelection(); return; }
      const legal = this._legalFor(from);
      if (!legal.includes(to)) {
        // maybe reselecting another own piece
        if (this._canSelect(to)) { this.select(to); return; }
        this.clearSelection();
        return;
      }
      // promotion?
      const p = this.game ? this.game.get(from) : null;
      const toRank = to[1];
      if (p && p.type === 'p' && (toRank === '8' || toRank === '1')) {
        this._promote(from, to, p.color);
        return;
      }
      this._commit(from, to, null);
    }

    _commit(from, to, promotion) {
      this.selected = null;
      if (this.opts.onMove) this.opts.onMove(from, to, promotion);
    }

    _promote(from, to, color) {
      const picker = document.createElement('div');
      picker.className = 'promo-overlay';
      const box = document.createElement('div');
      box.className = 'promo-box';
      ['q', 'r', 'b', 'n'].forEach(t => {
        const b = document.createElement('button');
        b.className = 'promo-choice';
        b.innerHTML = Pieces.svg(t, color, Store.settings().mode === 'kids' ? 'kids' : 'classic');
        b.onclick = () => { document.body.removeChild(picker); this._commit(from, to, t); };
        box.appendChild(b);
      });
      picker.appendChild(box);
      document.body.appendChild(picker);
    }

    _bind() {
      let pointerDownSq = null;
      const getSq = (target) => {
        const el = target.closest ? target.closest('.sq') : null;
        return el ? el.dataset.sq : null;
      };

      this.el.addEventListener('pointerdown', (e) => {
        if (!this.opts.interactive) return;
        const sq = getSq(e.target);
        if (!sq) return;
        pointerDownSq = sq;
        if (this._canSelect(sq)) {
          this.select(sq);
          // start drag
          const pcEl = this.squares[sq].querySelector('.pc');
          if (pcEl) {
            this.dragging = { from: sq, el: pcEl, startX: e.clientX, startY: e.clientY, moved: false };
            pcEl.setPointerCapture && pcEl.setPointerCapture(e.pointerId);
          }
        } else if (this.selected) {
          this._attempt(this.selected, sq);
        }
      });

      this.el.addEventListener('pointermove', (e) => {
        if (!this.dragging) return;
        const dx = e.clientX - this.dragging.startX, dy = e.clientY - this.dragging.startY;
        if (Math.abs(dx) + Math.abs(dy) > 4) this.dragging.moved = true;
        if (this.dragging.moved) {
          this.dragging.el.classList.add('dragging');
          this.dragging.el.style.transform = `translate(${dx}px,${dy}px) scale(1.12)`;
        }
      });

      const endDrag = (e) => {
        if (this.dragging) {
          const d = this.dragging;
          d.el.classList.remove('dragging');
          d.el.style.transform = '';
          if (d.moved) {
            const target = document.elementFromPoint(e.clientX, e.clientY);
            const sq = target ? getSq(target) : null;
            if (sq) this._attempt(d.from, sq);
            else this.clearSelection();
          }
          this.dragging = null;
        }
      };
      this.el.addEventListener('pointerup', endDrag);
      this.el.addEventListener('pointercancel', () => { if (this.dragging) { this.dragging.el.classList.remove('dragging'); this.dragging.el.style.transform = ''; this.dragging = null; } });

      // tap on empty/enemy square while something selected but not dragging
      this.el.addEventListener('click', (e) => {
        const tapped = getSq(e.target);
        if (this.opts.onSquareTap && tapped) { this.opts.onSquareTap(tapped); return; }
        if (!this.opts.interactive) return;
        if (this.dragging) return;
        const sq = tapped;
        if (!sq) return;
        if (this.selected && this.selected !== sq && !this._justSelected) {
          this._attempt(this.selected, sq);
        }
        this._justSelected = false;
      });
    }
  }

  global.Board = Board;
})(window);
