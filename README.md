# ♞ Chess Academy — Play & Learn (PWA)

A premium, child-friendly chess **game + learning academy** built as an installable
Progressive Web App. Works fully **offline** after the first load, installs to the
iPhone/iPad home screen via Safari's **Add to Home Screen**, and needs **no backend,
account, or payment**.

Built with plain HTML, CSS, JavaScript and SVG — no build step, no frameworks.

---

## ✨ What's inside

**Play Chess**
- Human vs Computer (10 difficulty levels: *Baby Beginner → Grandmaster*) — any level, no unlocking.
- Human vs Human on one device.
- Choose White / Black / Random, unlimited or 5/10-minute clocks.
- Tap-to-move **and** drag-and-drop, legal-move dots, smooth slide animations.
- Undo / Redo, **Hint**, flip board, **Save & Resume**, move history, captured pieces,
  evaluation bar (Classic mode), post-game **Review / Replay**.
- A friendly AI coach that warns when a piece is in danger (can be turned off).

**Learn Chess** — a 7-chapter interactive academy for ages 5+
1. Meet the Chess Family · 2. How Pieces Move · 3. Capturing · 4. Protect Your King
· 5. Special Moves (castling, promotion, en passant) · 6. My First Match (guided)
· 7. Become a Better Player (centre, development, forks, mating patterns).
Voice narration in **English and Hindi**, star rewards, drag/tap exercises.

**Puzzles** — Mate-in-1, Mate-in-2, Win-a-Piece (all engine-verified).

**Mini-Games** — Knight Star Hunt, Rook Treasure, Find the Piece, Find All Moves,
Free Piece, Checkmate in One / Two.

**My Progress** — stars, badges, chapter progress, match history + replay,
multiple child profiles, and a **Parent Dashboard** (strengths / what to practise /
recommended next lesson). No ads, no purchases, no addictive loops.

**Design** — Kids Mode (colourful, cartoon pieces with faces, big buttons, voice) and
Classic Mode (dark, elegant, eval bar). 7 board themes. Fully responsive for iPhone &
iPad, portrait & landscape, with safe-area support and no accidental zoom/scroll.

---

## 🧠 Chess engine & AI

- **Rules engine** (`js/engine.js`): complete and correct — validated with *perft* up to
  depth 4 from the start position and the "Kiwipete" position (castling, en passant,
  promotion, pins, checkmate, stalemate, threefold repetition, 50-move, insufficient
  material).
- **AI** (`js/ai-worker.js`): a self-contained negamax + alpha-beta + quiescence search
  with piece-square tables, running in a **Web Worker** so the board never freezes. The
  lowest levels intentionally make gentle, realistic mistakes so a young child can win.

> **Why not a Stockfish binary?** To guarantee the app works 100% offline with no large
> download, the bundled engine is pure JavaScript. The worker already speaks a
> UCI-style message protocol (`{cmd:'go', fen, level}`), so if you later want
> Stockfish, drop a `stockfish.wasm` build into `js/`, call it from the worker, and map
> each level to a Stockfish *Skill Level*. No other code needs to change.

---

## 📂 Files

```
chess-academy/
├── index.html            app shell
├── manifest.json         PWA manifest
├── sw.js                 service worker (offline cache)
├── css/styles.css
├── js/
│   ├── engine.js         chess rules
│   ├── ai-worker.js      AI (Web Worker)
│   ├── pieces.js         original SVG pieces (classic + kids faces)
│   ├── board.js          interactive board
│   ├── storage.js        profiles / progress (localStorage)
│   ├── coach.js          speech (EN/HI) + generated sound effects
│   ├── lessons-data.js   the curriculum
│   ├── learn.js  play.js  puzzles.js  minigames.js  app.js
└── icons/                app icon, maskable, apple-touch, launch, svg
```

---

## 🚀 Deploy to your hosting (3 steps)

The app is 100% static, so **any** web host works (it must serve over **HTTPS** — a
requirement for PWA install and offline on iOS).

1. **Upload** the entire `chess-academy/` folder to your web space (e.g. via your
   host's File Manager or FTP). You can upload the contents to the site root, or to a
   subfolder like `/chess/`. All paths are relative, so either works.
2. Open the URL in **Safari** on your iPhone/iPad, e.g.
   `https://your-domain.com/` or `https://your-domain.com/chess/`.
3. Confirm the page loads, then install it (below).

### Test locally first (optional)
From inside the folder on a computer:
```bash
python3 -m http.server 8000
```
Then open `http://localhost:8000/`. (Service-worker offline caching only activates on
`https://…` or `http://localhost`.)

---

## 📱 Install on iPhone / iPad (Add to Home Screen)

1. Open the site in **Safari** (not Chrome — iOS only allows Safari to install PWAs).
2. Tap the **Share** button (the square with an up-arrow).
3. Scroll down and tap **Add to Home Screen**.
4. Tap **Add**. The ♞ icon appears on your home screen.
5. Launch it from the icon — it opens **full screen**, with no browser bars.

After the first successful load it works with **no internet** — lessons, puzzles and
the computer opponent all run on the device.

---

## 🔧 Updating the app

When you change any file, bump the cache version in `sw.js`:
```js
const CACHE = 'chess-academy-v2';   // was v1
```
Re-upload. Installed apps pick up the new version on next launch.

---

## 🔒 Privacy

All progress, settings and saved games are stored **only on the device**
(`localStorage`). Nothing is uploaded anywhere. No analytics, accounts, or ads.

---

## ♿ Notes & tips

- **Voice**: narration uses the device's built-in text-to-speech (works offline on iOS).
  Hindi narration needs a Hindi voice installed (Settings → Accessibility → Spoken
  Content → Voices → add Hindi). If a voice is missing, English is used.
- Turn off **Coach warnings** in Settings for a normal, no-help match.
- Add a profile per child from the avatar chip on the home screen.
```
Enjoy — and have fun teaching your little one! ♟️
```
