/* ============================================================
   ai-worker.js — Chess AI running in a Web Worker so the UI
   never freezes. 10 difficulty levels, from a gentle opponent
   that makes child-friendly mistakes up to a strong searcher.

   NOTE ON STOCKFISH: This ships a self-contained JS engine so the
   app works 100% offline with no large binary download. The worker
   message protocol ({cmd:'go', fen, level}) mirrors a UCI-style
   wrapper, so a Stockfish WASM build can be dropped in later by
   replacing the search below and mapping level -> Skill Level.
   ============================================================ */
importScripts('engine.js');

const PIECE_VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

// Piece-square tables (from white's perspective, index 0=a8..63=h1)
const PST = {
  p: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10,
      5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5,
      5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
  n: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40,
      -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30,
      -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30,
      -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
  b: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10,
      -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10,
      -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10,
      -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
  r: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5,
      -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5,
      -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
  q: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10,
      -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10,
      -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
  k: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30,
      -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10,
      20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
};

function idxFromAlg(a) { return Chess.fromAlgebraic(a); }

function evaluate(chess) {
  // from the perspective of side-to-move (negamax)
  let score = 0;
  const board = chess.board;
  for (let i = 0; i < 64; i++) {
    const p = board[i];
    if (!p) continue;
    const val = PIECE_VALUE[p.type];
    const pst = PST[p.type];
    if (p.color === 'w') { score += val + pst[i]; }
    else { score -= val + pst[63 - i]; }
  }
  return chess.turn === 'w' ? score : -score;
}

function orderMoves(chess, moves) {
  // MVV-LVA-ish: captures and promotions first
  return moves.map(m => {
    let s = 0;
    const victim = chess.board[idxFromAlg(m.to)];
    if (victim) s += 10 * PIECE_VALUE[victim.type] - PIECE_VALUE[chess.board[idxFromAlg(m.from)].type];
    if (m.promotion) s += 800;
    return { m, s };
  }).sort((a, b) => b.s - a.s).map(x => x.m);
}

function quiesce(chess, alpha, beta, depthLeft) {
  let stand = evaluate(chess);
  if (stand >= beta) return beta;
  if (alpha < stand) alpha = stand;
  if (depthLeft <= 0) return alpha;
  const caps = chess.moves({ verbose: true }).filter(m => m.captured || m.promotion);
  for (const m of orderMoves(chess, caps)) {
    chess.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
    const sc = -quiesce(chess, -beta, -alpha, depthLeft - 1);
    chess.undo();
    if (sc >= beta) return beta;
    if (sc > alpha) alpha = sc;
  }
  return alpha;
}

function negamax(chess, depth, alpha, beta) {
  if (chess.isCheckmate()) return -100000 - depth;
  if (chess.isStalemate() || chess.isInsufficientMaterial()) return 0;
  if (depth === 0) return quiesce(chess, alpha, beta, 4);
  const moves = orderMoves(chess, chess.moves({ verbose: true }));
  let best = -Infinity;
  for (const m of moves) {
    chess.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
    const sc = -negamax(chess, depth - 1, -beta, -alpha);
    chess.undo();
    if (sc > best) best = sc;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

// Difficulty configuration per level 1..10.
// depth: search depth. blunder: chance to pick a weaker move.
// randomTop: pick randomly among top-N moves. hangCheck: if false,
// the engine won't bother avoiding giving away pieces (very low levels).
const LEVELS = {
  1:  { depth: 1, blunder: 0.80, randomTop: 100, noCapturePref: 0.5 },
  2:  { depth: 1, blunder: 0.60, randomTop: 100, noCapturePref: 0.35 },
  3:  { depth: 1, blunder: 0.45, randomTop: 6,   noCapturePref: 0.2 },
  4:  { depth: 2, blunder: 0.35, randomTop: 5,   noCapturePref: 0.1 },
  5:  { depth: 2, blunder: 0.25, randomTop: 4,   noCapturePref: 0.05 },
  6:  { depth: 2, blunder: 0.15, randomTop: 3,   noCapturePref: 0 },
  7:  { depth: 3, blunder: 0.08, randomTop: 2,   noCapturePref: 0 },
  8:  { depth: 3, blunder: 0.03, randomTop: 2,   noCapturePref: 0 },
  9:  { depth: 4, blunder: 0.0,  randomTop: 1,   noCapturePref: 0 },
  10: { depth: 4, blunder: 0.0,  randomTop: 1,   noCapturePref: 0 }
};

function chooseMove(fen, level) {
  const chess = new Chess(fen);
  const legal = chess.moves({ verbose: true });
  if (!legal.length) return null;
  const cfg = LEVELS[level] || LEVELS[5];

  // Score each root move.
  const scored = [];
  for (const m of legal) {
    chess.move({ from: m.from, to: m.to, promotion: m.promotion || 'q' });
    let sc = -negamax(chess, cfg.depth - 1, -Infinity, Infinity);
    chess.undo();
    scored.push({ m, sc });
  }
  scored.sort((a, b) => b.sc - a.sc);

  // Very low levels: sometimes make a child-friendly, realistic mistake
  // (overlook a capture, or play a random reasonable move) so a beginner
  // can enjoy the game and win. Never resign; never deliberately illegal.
  if (Math.random() < cfg.blunder) {
    // prefer a non-capturing, "simple" move sometimes
    let pool = scored;
    if (Math.random() < cfg.noCapturePref) {
      const quiet = scored.filter(s => !s.m.captured);
      if (quiet.length) pool = quiet;
    }
    const pick = pool[Math.floor(Math.random() * Math.min(pool.length, Math.max(4, cfg.randomTop)))];
    return decorate(pick ? pick.m : scored[0].m);
  }

  // Otherwise pick among the top-N near-best moves for variety.
  const bestScore = scored[0].sc;
  const near = scored.filter(s => bestScore - s.sc <= 15).slice(0, cfg.randomTop);
  const choice = near[Math.floor(Math.random() * near.length)] || scored[0];
  return decorate(choice.m);
}

function decorate(m) {
  return { from: m.from, to: m.to, promotion: m.promotion || null, san: m.san };
}

self.onmessage = function (e) {
  const data = e.data || {};
  if (data.cmd === 'go') {
    const move = chooseMove(data.fen, data.level || 5);
    self.postMessage({ cmd: 'bestmove', move, id: data.id });
  } else if (data.cmd === 'eval') {
    // evaluation bar support: centipawns from white's view, plus best line hint
    const chess = new Chess(data.fen);
    let cp = evaluate(chess);
    if (chess.turn === 'b') cp = -cp;
    self.postMessage({ cmd: 'eval', cp, id: data.id });
  } else if (data.cmd === 'hint') {
    // Always return the strongest move (for the coach's "best move" help)
    const move = chooseMove(data.fen, 9);
    self.postMessage({ cmd: 'hint', move, id: data.id });
  }
};
