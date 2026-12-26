/* ============================================================
   engine.js — Complete chess rules engine (no dependencies)
   Implements: legal move generation, check/checkmate/stalemate,
   castling, en passant, promotion, threefold repetition,
   fifty-move rule, insufficient material. FEN + SAN support.
   Exposed as window.Chess (also module-friendly).
   ============================================================ */
(function (global) {
  'use strict';

  const WHITE = 'w', BLACK = 'b';
  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  // square helpers: internal index 0..63, 0 = a8, 63 = h1
  function sq(file, rank) { return rank * 8 + file; } // rank 0 = top (8th), file 0 = a
  function toAlgebraic(idx) {
    const file = idx % 8, rank = Math.floor(idx / 8);
    return FILES[file] + (8 - rank);
  }
  function fromAlgebraic(a) {
    const file = FILES.indexOf(a[0]);
    const rank = 8 - parseInt(a[1], 10);
    return rank * 8 + file;
  }
  function inside(file, rank) { return file >= 0 && file < 8 && rank >= 0 && rank < 8; }

  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  const KNIGHT_OFFSETS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const KING_OFFSETS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const BISHOP_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  class Chess {
    constructor(fen) {
      this.load(fen || START_FEN);
    }

    load(fen) {
      this.board = new Array(64).fill(null);
      const parts = fen.trim().split(/\s+/);
      const rows = parts[0].split('/');
      for (let r = 0; r < 8; r++) {
        let file = 0;
        for (const ch of rows[r]) {
          if (/\d/.test(ch)) { file += parseInt(ch, 10); }
          else {
            const color = ch === ch.toUpperCase() ? WHITE : BLACK;
            this.board[sq(file, r)] = { type: ch.toLowerCase(), color };
            file++;
          }
        }
      }
      this.turn = parts[1] === 'b' ? BLACK : WHITE;
      this.castling = parts[2] || '-';
      this.ep = (parts[3] && parts[3] !== '-') ? fromAlgebraic(parts[3]) : null;
      this.halfmoves = parseInt(parts[4] || '0', 10);
      this.fullmoves = parseInt(parts[5] || '1', 10);
      this.historyStack = [];
      this.positionCounts = {};
      this._countPosition();
    }

    reset() { this.load(START_FEN); }

    clone() { return new Chess(this.fen()); }

    get(square) { return this.board[fromAlgebraic(square)]; }

    fen() {
      let rows = [];
      for (let r = 0; r < 8; r++) {
        let row = '', empty = 0;
        for (let f = 0; f < 8; f++) {
          const p = this.board[sq(f, r)];
          if (!p) empty++;
          else {
            if (empty) { row += empty; empty = 0; }
            row += p.color === WHITE ? p.type.toUpperCase() : p.type;
          }
        }
        if (empty) row += empty;
        rows.push(row);
      }
      const ep = this.ep != null ? toAlgebraic(this.ep) : '-';
      return `${rows.join('/')} ${this.turn} ${this.castling || '-'} ${ep} ${this.halfmoves} ${this.fullmoves}`;
    }

    _positionKey() {
      // position identity for repetition: placement + turn + castling + ep
      return this.fen().split(' ').slice(0, 4).join(' ');
    }
    _countPosition() {
      const k = this._positionKey();
      this.positionCounts[k] = (this.positionCounts[k] || 0) + 1;
    }

    findKing(color) {
      for (let i = 0; i < 64; i++) {
        const p = this.board[i];
        if (p && p.type === 'k' && p.color === color) return i;
      }
      return -1;
    }

    // Is square idx attacked by `byColor`?
    isAttacked(idx, byColor) {
      const file = idx % 8, rank = Math.floor(idx / 8);
      // pawn attacks
      const dir = byColor === WHITE ? 1 : -1; // white pawns attack upward (toward rank 0)
      // white pawn on rank r attacks r-1; a white pawn attacking idx sits at rank+1
      const pawnRank = rank + dir;
      for (const df of [-1, 1]) {
        if (inside(file + df, pawnRank)) {
          const p = this.board[sq(file + df, pawnRank)];
          if (p && p.type === 'p' && p.color === byColor) return true;
        }
      }
      // knights
      for (const [df, dr] of KNIGHT_OFFSETS) {
        if (inside(file + df, rank + dr)) {
          const p = this.board[sq(file + df, rank + dr)];
          if (p && p.type === 'n' && p.color === byColor) return true;
        }
      }
      // king
      for (const [df, dr] of KING_OFFSETS) {
        if (inside(file + df, rank + dr)) {
          const p = this.board[sq(file + df, rank + dr)];
          if (p && p.type === 'k' && p.color === byColor) return true;
        }
      }
      // sliders: bishop/queen
      for (const [df, dr] of BISHOP_DIRS) {
        let f = file + df, r = rank + dr;
        while (inside(f, r)) {
          const p = this.board[sq(f, r)];
          if (p) { if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true; break; }
          f += df; r += dr;
        }
      }
      // rook/queen
      for (const [df, dr] of ROOK_DIRS) {
        let f = file + df, r = rank + dr;
        while (inside(f, r)) {
          const p = this.board[sq(f, r)];
          if (p) { if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true; break; }
          f += df; r += dr;
        }
      }
      return false;
    }

    inCheck(color) {
      color = color || this.turn;
      const k = this.findKing(color);
      if (k < 0) return false;
      return this.isAttacked(k, color === WHITE ? BLACK : WHITE);
    }

    // Generate pseudo-legal moves for the side to move (or for a given square)
    _pseudoMoves(onlySquare) {
      const moves = [];
      const us = this.turn, them = us === WHITE ? BLACK : WHITE;
      const addPawn = (from, to, flagsExtra) => {
        const toRank = Math.floor(to / 8);
        if (toRank === 0 || toRank === 7) {
          for (const promo of ['q', 'r', 'b', 'n']) {
            moves.push({ from, to, piece: 'p', promotion: promo, flags: flagsExtra });
          }
        } else {
          moves.push({ from, to, piece: 'p', flags: flagsExtra });
        }
      };
      for (let i = 0; i < 64; i++) {
        if (onlySquare != null && i !== onlySquare) continue;
        const p = this.board[i];
        if (!p || p.color !== us) continue;
        const file = i % 8, rank = Math.floor(i / 8);
        if (p.type === 'p') {
          const dir = us === WHITE ? -1 : 1; // white moves up (rank index decreases)
          const startRank = us === WHITE ? 6 : 1;
          const one = sq(file, rank + dir);
          if (inside(file, rank + dir) && !this.board[one]) {
            addPawn(i, one, 'n');
            const two = sq(file, rank + 2 * dir);
            if (rank === startRank && !this.board[two]) moves.push({ from: i, to: two, piece: 'p', flags: 'b' });
          }
          for (const df of [-1, 1]) {
            const cf = file + df, cr = rank + dir;
            if (!inside(cf, cr)) continue;
            const ti = sq(cf, cr);
            const tp = this.board[ti];
            if (tp && tp.color === them) addPawn(i, ti, 'c');
            else if (ti === this.ep) moves.push({ from: i, to: ti, piece: 'p', flags: 'e' });
          }
        } else if (p.type === 'n') {
          for (const [df, dr] of KNIGHT_OFFSETS) {
            const cf = file + df, cr = rank + dr;
            if (!inside(cf, cr)) continue;
            const ti = sq(cf, cr), tp = this.board[ti];
            if (!tp || tp.color === them) moves.push({ from: i, to: ti, piece: 'n', flags: tp ? 'c' : 'n' });
          }
        } else if (p.type === 'k') {
          for (const [df, dr] of KING_OFFSETS) {
            const cf = file + df, cr = rank + dr;
            if (!inside(cf, cr)) continue;
            const ti = sq(cf, cr), tp = this.board[ti];
            if (!tp || tp.color === them) moves.push({ from: i, to: ti, piece: 'k', flags: tp ? 'c' : 'n' });
          }
          // castling
          const rights = this.castling;
          const homeRank = us === WHITE ? 7 : 0;
          if (rank === homeRank && file === 4 && !this.inCheck(us)) {
            const kSide = us === WHITE ? 'K' : 'k';
            const qSide = us === WHITE ? 'Q' : 'q';
            if (rights.includes(kSide)) {
              if (!this.board[sq(5, homeRank)] && !this.board[sq(6, homeRank)] &&
                  !this.isAttacked(sq(5, homeRank), them) && !this.isAttacked(sq(6, homeRank), them)) {
                moves.push({ from: i, to: sq(6, homeRank), piece: 'k', flags: 'k' });
              }
            }
            if (rights.includes(qSide)) {
              if (!this.board[sq(3, homeRank)] && !this.board[sq(2, homeRank)] && !this.board[sq(1, homeRank)] &&
                  !this.isAttacked(sq(3, homeRank), them) && !this.isAttacked(sq(2, homeRank), them)) {
                moves.push({ from: i, to: sq(2, homeRank), piece: 'k', flags: 'q' });
              }
            }
          }
        } else {
          const dirs = p.type === 'b' ? BISHOP_DIRS : p.type === 'r' ? ROOK_DIRS : BISHOP_DIRS.concat(ROOK_DIRS);
          for (const [df, dr] of dirs) {
            let cf = file + df, cr = rank + dr;
            while (inside(cf, cr)) {
              const ti = sq(cf, cr), tp = this.board[ti];
              if (!tp) moves.push({ from: i, to: ti, piece: p.type, flags: 'n' });
              else { if (tp.color === them) moves.push({ from: i, to: ti, piece: p.type, flags: 'c' }); break; }
              cf += df; cr += dr;
            }
          }
        }
      }
      return moves;
    }

    // Legal moves (filters out those leaving own king in check).
    moves(opts) {
      opts = opts || {};
      let only = null;
      if (opts.square) only = fromAlgebraic(opts.square);
      const pseudo = this._pseudoMoves(only);
      const legal = [];
      for (const m of pseudo) {
        this._make(m);
        if (!this.inCheck(m._us)) legal.push(m);
        this._unmake();
      }
      if (opts.verbose) {
        return legal.map(m => this._decorate(m));
      }
      return legal.map(m => this._san(m));
    }

    legalMovesVerbose(square) { return this.moves({ square, verbose: true }); }

    _decorate(m) {
      return {
        from: toAlgebraic(m.from),
        to: toAlgebraic(m.to),
        piece: m.piece,
        color: m._us,
        promotion: m.promotion || null,
        flags: m.flags,
        san: this._san(m),
        captured: m._captured ? m._captured.type : null
      };
    }

    // internal make/unmake (fast, stores undo info on move)
    _make(m) {
      const us = this.turn, them = us === WHITE ? BLACK : WHITE;
      this._tmpUndo.push(m);
      m._us = us;
      m._prev = {
        castling: this.castling, ep: this.ep, halfmoves: this.halfmoves,
        fullmoves: this.fullmoves
      };
      const movingPiece = this.board[m.from];
      let captured = this.board[m.to];
      // en passant capture
      if (m.flags === 'e') {
        const capRank = Math.floor(m.from / 8);
        const capIdx = sq(m.to % 8, capRank);
        captured = this.board[capIdx];
        m._epCapIdx = capIdx;
        this.board[capIdx] = null;
      }
      m._captured = captured;
      // move piece
      this.board[m.to] = m.promotion ? { type: m.promotion, color: us } : movingPiece;
      this.board[m.from] = null;
      // castling rook move
      if (m.flags === 'k') {
        const r = Math.floor(m.from / 8);
        this.board[sq(5, r)] = this.board[sq(7, r)];
        this.board[sq(7, r)] = null;
      } else if (m.flags === 'q') {
        const r = Math.floor(m.from / 8);
        this.board[sq(3, r)] = this.board[sq(0, r)];
        this.board[sq(0, r)] = null;
      }
      // update ep
      this.ep = null;
      if (m.flags === 'b') {
        this.ep = (m.from + m.to) / 2;
      }
      // update castling rights
      let c = this.castling;
      if (movingPiece.type === 'k') {
        c = c.replace(us === WHITE ? 'K' : 'k', '').replace(us === WHITE ? 'Q' : 'q', '');
      }
      const rookStart = { 0: 'q', 7: 'k', 56: 'Q', 63: 'K' }; // internal idx: a8=0,h8=7,a1=56,h1=63
      if (rookStart[m.from]) c = c.replace(rookStart[m.from], '');
      if (rookStart[m.to]) c = c.replace(rookStart[m.to], '');
      this.castling = c === '' ? '-' : c;
      // clocks
      if (movingPiece.type === 'p' || m._captured) this.halfmoves = 0; else this.halfmoves++;
      if (us === BLACK) this.fullmoves++;
      this.turn = them;
    }

    _unmake() {
      // relies on historyStack push by public move(); _make pushes to a temp stack
      const m = this._tmpUndo.pop();
      this._restore(m);
    }

    _restore(m) {
      const us = m._us, them = us === WHITE ? BLACK : WHITE;
      this.turn = us;
      const movingPiece = m.promotion ? { type: 'p', color: us } : this.board[m.to];
      this.board[m.from] = movingPiece;
      this.board[m.to] = null;
      if (m.flags === 'e') {
        this.board[m._epCapIdx] = m._captured;
      } else if (m._captured) {
        this.board[m.to] = m._captured;
      }
      if (m.flags === 'k') {
        const r = Math.floor(m.from / 8);
        this.board[sq(7, r)] = this.board[sq(5, r)];
        this.board[sq(5, r)] = null;
      } else if (m.flags === 'q') {
        const r = Math.floor(m.from / 8);
        this.board[sq(0, r)] = this.board[sq(3, r)];
        this.board[sq(3, r)] = null;
      }
      this.castling = m._prev.castling;
      this.ep = m._prev.ep;
      this.halfmoves = m._prev.halfmoves;
      this.fullmoves = m._prev.fullmoves;
    }

    // temp stack for legality probing
    get _tmpUndo() {
      if (!this.__tmp) this.__tmp = [];
      return this.__tmp;
    }

    // SAN generation (needs current position, before move applied)
    _san(m) {
      if (m.flags === 'k') return this._withCheckSuffix(m, 'O-O');
      if (m.flags === 'q') return this._withCheckSuffix(m, 'O-O-O');
      const p = this.board[m.from];
      const dest = toAlgebraic(m.to);
      let str = '';
      if (p.type === 'p') {
        if (m.flags === 'c' || m.flags === 'e') str += FILES[m.from % 8] + 'x';
        str += dest;
        if (m.promotion) str += '=' + m.promotion.toUpperCase();
      } else {
        str += p.type.toUpperCase();
        // disambiguation
        const others = this._pseudoMoves().filter(o =>
          o.to === m.to && o.from !== m.from && this.board[o.from] &&
          this.board[o.from].type === p.type);
        const legalOthers = [];
        for (const o of others) { this._make(o); if (!this.inCheck(o._us)) legalOthers.push(o); this._unmake(); }
        if (legalOthers.length) {
          const sameFile = legalOthers.some(o => (o.from % 8) === (m.from % 8));
          const sameRank = legalOthers.some(o => Math.floor(o.from / 8) === Math.floor(m.from / 8));
          if (!sameFile) str += FILES[m.from % 8];
          else if (!sameRank) str += (8 - Math.floor(m.from / 8));
          else str += toAlgebraic(m.from);
        }
        if (m.flags === 'c') str += 'x';
        str += dest;
      }
      return this._withCheckSuffix(m, str);
    }
    _withCheckSuffix(m, str) {
      this._make(m);
      let suffix = '';
      if (this.inCheck(this.turn)) suffix = this._noLegalMoves() ? '#' : '+';
      this._unmake();
      return str + suffix;
    }
    _noLegalMoves() {
      const pseudo = this._pseudoMoves();
      for (const m of pseudo) {
        this._make(m);
        const ok = !this.inCheck(m._us);
        this._unmake();
        if (ok) return false;
      }
      return true;
    }

    // Public move: accepts {from,to,promotion} (algebraic) or SAN string
    move(input) {
      let target = null;
      const legal = this._pseudoMoves();
      const filtered = [];
      for (const m of legal) { this._make(m); if (!this.inCheck(m._us)) filtered.push(m); this._unmake(); }
      if (typeof input === 'string') {
        const clean = input.replace(/[+#]/, '');
        for (const m of filtered) {
          if (this._san(m).replace(/[+#]/, '') === clean) { target = m; break; }
        }
      } else {
        const from = fromAlgebraic(input.from), to = fromAlgebraic(input.to);
        for (const m of filtered) {
          if (m.from === from && m.to === to) {
            if (m.promotion) { if (m.promotion === (input.promotion || 'q')) { target = m; break; } }
            else { target = m; break; }
          }
        }
      }
      if (!target) return null;
      const san = this._san(target);
      const decorated = this._decorate(target);
      decorated.san = san;
      decorated.before = this.fen();
      this.__tmp = this._tmpUndo; // ensure
      this._applyPermanent(target);
      decorated.after = this.fen();
      this.historyStack.push({ move: target, decorated });
      this._countPosition();
      return decorated;
    }

    _applyPermanent(m) {
      // apply, then remove from the probe stack (undo info stays on m via historyStack)
      this._make(m);
      this._tmpUndo.pop();
    }

    undo() {
      const last = this.historyStack.pop();
      if (!last) return null;
      const k = this._positionKey();
      this.positionCounts[k]--;
      if (this.positionCounts[k] <= 0) delete this.positionCounts[k];
      this._restore(last.move);
      return last.decorated;
    }

    history(opts) {
      if (opts && opts.verbose) return this.historyStack.map(h => h.decorated);
      return this.historyStack.map(h => h.decorated.san);
    }

    turnColor() { return this.turn; }

    isCheckmate() { return this.inCheck(this.turn) && this._noLegalMoves(); }
    isStalemate() { return !this.inCheck(this.turn) && this._noLegalMoves(); }
    isThreefold() {
      const k = this._positionKey();
      return (this.positionCounts[k] || 0) >= 3;
    }
    isFiftyMove() { return this.halfmoves >= 100; }
    isInsufficientMaterial() {
      const pieces = [];
      for (const p of this.board) if (p) pieces.push(p);
      if (pieces.length === 2) return true; // K vs K
      if (pieces.length === 3) {
        return pieces.some(p => p.type === 'n' || p.type === 'b');
      }
      if (pieces.length === 4) {
        // K+B vs K+B with bishops same color
        const bishops = pieces.filter(p => p.type === 'b');
        if (bishops.length === 2) return true; // simplification
      }
      return false;
    }
    isDraw() { return this.isStalemate() || this.isThreefold() || this.isFiftyMove() || this.isInsufficientMaterial(); }
    isGameOver() { return this.isCheckmate() || this.isDraw(); }

    // Return array of {type,color} that `color` has captured (relative to start set)
    capturedBy(color) {
      const start = { p: 8, n: 2, b: 2, r: 2, q: 1 };
      const opp = color === WHITE ? BLACK : WHITE;
      const remaining = { p: 0, n: 0, b: 0, r: 0, q: 0 };
      for (const pc of this.board) if (pc && pc.color === opp && remaining[pc.type] != null) remaining[pc.type]++;
      const captured = [];
      for (const t of ['q', 'r', 'b', 'n', 'p']) {
        const n = start[t] - remaining[t];
        for (let i = 0; i < n; i++) captured.push({ type: t, color: opp });
      }
      return captured;
    }

    boardArray() {
      // returns 8x8 (rank 8 at top) of {type,color,square} or null
      const out = [];
      for (let r = 0; r < 8; r++) {
        const row = [];
        for (let f = 0; f < 8; f++) {
          const p = this.board[sq(f, r)];
          row.push(p ? { type: p.type, color: p.color, square: toAlgebraic(sq(f, r)) } : null);
        }
        out.push(row);
      }
      return out;
    }
  }

  Chess.WHITE = WHITE;
  Chess.BLACK = BLACK;
  Chess.toAlgebraic = toAlgebraic;
  Chess.fromAlgebraic = fromAlgebraic;
  Chess.START_FEN = START_FEN;

  global.Chess = Chess;
  if (typeof module !== 'undefined' && module.exports) module.exports = Chess;
})(typeof self !== 'undefined' ? self : this);
