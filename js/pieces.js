/* ============================================================
   pieces.js — Original SVG chess pieces, two styles:
   'classic' (clean silhouettes) and 'kids' (same shapes with
   friendly cartoon faces). viewBox 45x45. Returns an <svg> string.
   ============================================================ */
(function (global) {
  'use strict';

  // Core silhouette paths (white = light fill, black = dark fill).
  // Simplified, original shapes — recognizable Staunton-inspired.
  const SHAPES = {
    p: '<circle cx="22.5" cy="14" r="6"/><path d="M16 20 q6.5 5 13 0 l2 10 q-8.5 4 -17 0 z"/><path d="M13 40 q9.5 4 19 0 l-2 -6 q-7.5 3 -15 0 z"/>',
    r: '<path d="M12 12 h4 v3 h4 v-3 h5 v3 h4 v-3 h4 v8 l-3 3 v10 l3 3 v4 q-11 3 -22 0 v-4 l3 -3 v-10 l-3 -3 z"/>',
    n: '<path d="M14 40 q8 3 17 0 q1 -12 -3 -18 q-2 -3 -6 -4 l1 -4 q-1 -3 -4 -2 q1 2 0 4 q-5 2 -7 7 q-1 3 1 4 l4 -3 q2 0 2 2 q-6 3 -7 9 q-1 4 2 8 z"/>',
    b: '<circle cx="22.5" cy="11" r="3.5"/><path d="M16 18 q6.5 6 13 0 q2 7 -2 13 h-9 q-4 -6 -2 -13 z"/><path d="M14 40 q9 3 17 0 l-2 -6 q-6.5 2 -13 0 z"/><line x1="22.5" y1="8" x2="22.5" y2="14" stroke-width="1.6"/>',
    q: '<circle cx="22.5" cy="9" r="3"/><path d="M10 16 l4 12 h17 l4 -12 l-6 8 l-2 -9 l-4 9 l-4 -9 l-2 9 z"/><path d="M13 30 q9.5 3 19 0 v6 q-9.5 3 -19 0 z"/><path d="M12 40 q10.5 3 21 0 l-1 -4 q-9.5 3 -19 0 z"/>',
    k: '<line x1="22.5" y1="6" x2="22.5" y2="14" stroke-width="2"/><line x1="19" y1="9" x2="26" y2="9" stroke-width="2"/><path d="M22.5 14 q-9 6 -8 16 q8 3 16 0 q1 -10 -8 -16z"/><path d="M13 40 q9.5 3 19 0 l-1 -6 q-8.5 3 -17 0 z"/>'
  };

  const NAMES = { p: 'Pawn', r: 'Rook', n: 'Knight', b: 'Bishop', q: 'Queen', k: 'King' };
  // Child-friendly nicknames used in Kids mode and the coach.
  const NICK = { p: 'Pawn', r: 'Castle', n: 'Horse', b: 'Bishop', q: 'Queen', k: 'King' };

  function face(color) {
    const eye = color === 'w' ? '#333' : '#fff';
    return `<g class="pc-face">
      <circle cx="19.5" cy="20" r="1.5" fill="${eye}"/>
      <circle cx="25.5" cy="20" r="1.5" fill="${eye}"/>
      <path d="M20 24 q2.5 2 5 0" fill="none" stroke="${eye}" stroke-width="1.1" stroke-linecap="round"/>
    </g>`;
  }

  function svg(type, color, style) {
    const light = '#f7f3e9', dark = '#3a3330';
    const fill = color === 'w' ? light : dark;
    const stroke = color === 'w' ? '#5b534a' : '#161210';
    const shape = SHAPES[type] || SHAPES.p;
    const faceEl = (style === 'kids') ? face(color) : '';
    return `<svg viewBox="0 0 45 45" class="piece-svg" aria-label="${color === 'w' ? 'White' : 'Black'} ${NAMES[type]}" role="img" xmlns="http://www.w3.org/2000/svg">
      <g fill="${fill}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round">${shape}</g>${faceEl}
    </svg>`;
  }

  global.Pieces = {
    svg,
    name: (t) => NAMES[t],
    nick: (t) => NICK[t],
    NAMES, NICK
  };
})(window);
