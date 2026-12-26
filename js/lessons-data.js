/* ============================================================
   lessons-data.js — The curriculum. 7 chapters, each with
   interactive lessons made of steps. Step types are handled by
   learn.js. Content is original and designed for ages 5+.
   Step types:
     say      {text, hi}                      — coach talks, Next
     place    {text, hi, fen, marks}          — show a board + narration
     identify {text, hi, fen, answers[]}      — tap the correct square(s)
     moveTo   {text, hi, fen, piece, targets[]} — move the piece to a glowing square
     collect  {text, hi, fen, piece, items[]} — move piece to collect all items
     capture  {text, hi, fen, targets[]}      — capture the marked enemy piece(s)
   ============================================================ */
(function (global) {
  'use strict';

  const CH = [
    // ---------------- Chapter 1 ----------------
    {
      id: 'c1', title: 'Meet the Chess Family', emoji: '👋',
      blurb: 'Say hello to the pieces and the board.',
      lessons: [
        {
          id: 'c1l1', title: 'The Chessboard', emoji: '🏁',
          steps: [
            { type: 'say', text: "Welcome! This is a chessboard. It has 64 squares — some light and some dark.", hi: "स्वागत है! यह शतरंज का बोर्ड है। इसमें 64 खाने हैं — कुछ हल्के और कुछ गहरे।" },
            { type: 'place', text: "The board is 8 squares wide and 8 squares tall. A game is played on these squares.", hi: "बोर्ड 8 खाने चौड़ा और 8 खाने लंबा है।", fen: '8/8/8/8/8/8/8/8 w - - 0 1' },
            { type: 'place', text: "Here is how the pieces stand at the start. White is at the bottom, Black is at the top.", hi: "खेल की शुरुआत में मोहरे ऐसे खड़े होते हैं। सफेद नीचे, काला ऊपर।", fen: Window_START() }
          ]
        },
        {
          id: 'c1l2', title: 'Find the Pieces', emoji: '🔎',
          steps: [
            { type: 'say', text: "Let's meet the family! Tap the pieces I ask for.", hi: "चलो परिवार से मिलें! मैं जो मोहरा कहूँ उस पर टैप करो।" },
            { type: 'identify', text: "Tap the King. He wears a cross on top and is the most important piece.", hi: "राजा पर टैप करो। उसके ऊपर एक क्रॉस होता है।", fen: Window_START(), answers: ['e1', 'e8'] },
            { type: 'identify', text: "Tap a Horse (the Knight). It looks like a horse's head!", hi: "घोड़े पर टैप करो। यह घोड़े के सिर जैसा दिखता है!", fen: Window_START(), answers: ['b1', 'g1', 'b8', 'g8'] },
            { type: 'identify', text: "Tap a Castle (the Rook). It looks like a tower.", hi: "किले (रुक) पर टैप करो। यह मीनार जैसा दिखता है।", fen: Window_START(), answers: ['a1', 'h1', 'a8', 'h8'] },
            { type: 'identify', text: "Tap the Queen. She is the strongest piece and stands next to the King.", hi: "रानी पर टैप करो। वह सबसे ताकतवर है।", fen: Window_START(), answers: ['d1', 'd8'] }
          ]
        }
      ]
    },
    // ---------------- Chapter 2 ----------------
    {
      id: 'c2', title: 'Learn How Pieces Move', emoji: '🏃',
      blurb: 'One piece at a time, with fun games.',
      lessons: [
        {
          id: 'c2l1', title: 'The Pawn', emoji: '♟️',
          steps: [
            { type: 'say', text: "The Pawn walks forward one square at a time. Let's try it!", hi: "प्यादा एक-एक खाना आगे चलता है। चलो कोशिश करें!" },
            { type: 'moveTo', text: "Move the pawn forward onto the glowing square.", hi: "प्यादे को चमकते खाने पर आगे ले जाओ।", fen: '8/8/8/8/8/8/4P3/8 w - - 0 1', piece: 'e2', targets: ['e3', 'e4'] },
            { type: 'say', text: "On its very first move, a pawn may jump two squares. Clever!", hi: "अपनी पहली चाल में प्यादा दो खाने कूद सकता है।" },
            { type: 'collect', text: "Walk the pawn up the board to collect all the stars!", hi: "प्यादे को ऊपर ले जाकर सारे तारे इकट्ठा करो!", fen: '8/8/8/8/8/8/4P3/8 w - - 0 1', piece: 'e2', items: ['e4', 'e5', 'e6'] }
          ]
        },
        {
          id: 'c2l2', title: 'The Rook (Castle)', emoji: '🏰',
          steps: [
            { type: 'say', text: "The Castle moves in straight lines — up, down, left or right. As far as it likes!", hi: "किला सीधी लाइनों में चलता है — ऊपर, नीचे, बाएँ या दाएँ।" },
            { type: 'moveTo', text: "Slide the castle along the row or column to a glowing square.", hi: "किले को चमकते खाने तक ले जाओ।", fen: '8/8/8/8/8/8/8/R7 w - - 0 1', piece: 'a1', targets: ['a8', 'h1', 'a5', 'd1'] },
            { type: 'collect', text: "Move the castle to grab the treasure stars (one move each).", hi: "किले को चलाकर खजाने के तारे पकड़ो।", fen: '8/8/8/8/8/8/8/R7 w - - 0 1', piece: 'a1', items: ['a5', 'f5', 'f1'] }
          ]
        },
        {
          id: 'c2l3', title: 'The Bishop', emoji: '⛪',
          steps: [
            { type: 'say', text: "The Bishop moves diagonally — like a slanted line. It always stays on its own colour.", hi: "बिशप तिरछी लाइन में चलता है और हमेशा अपने ही रंग पर रहता है।" },
            { type: 'moveTo', text: "Move the bishop diagonally to a glowing square.", hi: "बिशप को तिरछे चमकते खाने तक ले जाओ।", fen: '8/8/8/8/8/8/8/2B5 w - - 0 1', piece: 'c1', targets: ['a3', 'h6', 'e3'] },
            { type: 'collect', text: "Collect the diagonal stars with the bishop.", hi: "बिशप से तिरछे तारे इकट्ठा करो।", fen: '8/8/8/8/8/8/8/2B5 w - - 0 1', piece: 'c1', items: ['e3', 'g5', 'd8'] }
          ]
        },
        {
          id: 'c2l4', title: 'The Knight (Horse)', emoji: '🐴',
          steps: [
            { type: 'say', text: "The Horse moves in an 'L' shape and can jump over other pieces. Great job — your horse can jump!", hi: "घोड़ा 'L' आकार में चलता है और दूसरे मोहरों के ऊपर से कूद सकता है!" },
            { type: 'moveTo', text: "Hop the horse to a glowing square (an L-shape).", hi: "घोड़े को चमकते खाने पर ले जाओ।", fen: '8/8/8/8/8/8/8/4N3 w - - 0 1', piece: 'e1', targets: ['d3', 'f3', 'c2', 'g2'] },
            { type: 'collect', text: "Jump the horse to collect every star!", hi: "घोड़े को कुदाकर हर तारा इकट्ठा करो!", fen: '8/8/8/8/8/8/8/4N3 w - - 0 1', piece: 'e1', items: ['f3', 'e5', 'c4'] }
          ]
        },
        {
          id: 'c2l5', title: 'The Queen', emoji: '👑',
          steps: [
            { type: 'say', text: "The Queen is the strongest! She moves straight AND diagonally, as far as she wants.", hi: "रानी सबसे ताकतवर है! वह सीधी और तिरछी, दोनों तरह चलती है।" },
            { type: 'moveTo', text: "Move the queen to a glowing square — any direction!", hi: "रानी को किसी भी दिशा में चमकते खाने तक ले जाओ।", fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1', piece: 'd1', targets: ['d8', 'h5', 'a4', 'a1'] },
            { type: 'collect', text: "Sweep up all the stars with the powerful queen.", hi: "ताकतवर रानी से सारे तारे इकट्ठा करो।", fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1', piece: 'd1', items: ['d4', 'g4', 'g7'] }
          ]
        },
        {
          id: 'c2l6', title: 'The King', emoji: '🤴',
          steps: [
            { type: 'say', text: "The King is slow but very important. He moves just one square in any direction.", hi: "राजा धीमा पर बहुत ज़रूरी है। वह किसी भी दिशा में एक खाना चलता है।" },
            { type: 'moveTo', text: "Move the king one step to a glowing square.", hi: "राजा को एक कदम चमकते खाने पर ले जाओ।", fen: '8/8/8/8/8/8/8/4K3 w - - 0 1', piece: 'e1', targets: ['d1', 'f1', 'd2', 'e2', 'f2'] },
            { type: 'collect', text: "Walk the king, one step each move, to collect the stars.", hi: "राजा को एक-एक कदम चलाकर तारे इकट्ठा करो।", fen: '8/8/8/8/8/8/8/4K3 w - - 0 1', piece: 'e1', items: ['e2', 'e3', 'd4'] }
          ]
        }
      ]
    },
    // ---------------- Chapter 3 ----------------
    {
      id: 'c3', title: 'Capturing Pieces', emoji: '⚔️',
      blurb: 'Take the other side\'s pieces — carefully!',
      lessons: [
        {
          id: 'c3l1', title: 'Your First Capture', emoji: '🎯',
          steps: [
            { type: 'say', text: "To capture, move onto a square where an enemy piece stands. Your piece takes its place!", hi: "पकड़ने के लिए, दुश्मन के मोहरे वाले खाने पर जाओ। तुम्हारा मोहरा उसकी जगह ले लेगा!" },
            { type: 'capture', text: "Capture the black pawn with your rook.", hi: "अपने किले से काले प्यादे को पकड़ो।", fen: '8/8/8/8/8/8/p7/R7 w - - 0 1', targets: ['a2'] },
            { type: 'capture', text: "Use your horse to capture the enemy bishop.", hi: "अपने घोड़े से दुश्मन के बिशप को पकड़ो।", fen: '8/8/8/8/5b2/8/4N3/8 w - - 0 1', targets: ['f4'] }
          ]
        },
        {
          id: 'c3l2', title: 'Who Is Worth More?', emoji: '💎',
          steps: [
            { type: 'say', text: "Pieces have values: Pawn 1, Knight and Bishop 3, Rook 5, Queen 9. Winning a bigger piece is great!", hi: "मोहरों की कीमत: प्यादा 1, घोड़ा और बिशप 3, किला 5, रानी 9।" },
            { type: 'capture', text: "You can take the pawn OR the queen. Capture the Queen — she is worth more!", hi: "रानी को पकड़ो — वह ज़्यादा कीमती है!", fen: '8/8/8/3q4/8/8/8/R2R4 w - - 0 1', targets: ['d5'] }
          ]
        },
        {
          id: 'c3l3', title: 'Take the Free Piece', emoji: '🆓',
          steps: [
            { type: 'say', text: "A piece is 'free' when nobody is guarding it. Grab free pieces when you can!", hi: "जब किसी मोहरे की रक्षा न हो तो वह 'मुफ़्त' होता है। उसे पकड़ लो!" },
            { type: 'capture', text: "Capture the unprotected black knight.", hi: "बिना सुरक्षा वाले काले घोड़े को पकड़ो।", fen: '8/8/8/8/3n4/8/8/3Q4 w - - 0 1', targets: ['d4'] }
          ]
        }
      ]
    },
    // ---------------- Chapter 4 ----------------
    {
      id: 'c4', title: 'Protect Your King', emoji: '🛡️',
      blurb: 'Check, checkmate and staying safe.',
      lessons: [
        {
          id: 'c4l1', title: 'What is Check?', emoji: '⚠️',
          steps: [
            { type: 'say', text: "When the King is attacked, we say 'Check!'. The King must get to safety right away.", hi: "जब राजा पर हमला होता है, हम कहते हैं 'शह!'। राजा को तुरंत बचाना होता है।" },
            { type: 'place', text: "Look — the white rook attacks the black king. That is check!", hi: "देखो — सफेद किला काले राजा पर हमला कर रहा है। यह शह है!", fen: '4k3/8/8/8/8/8/8/4R3 w - - 0 1', marks: [{ sq: 'e8', cls: 'chk' }] },
            { type: 'moveTo', text: "Move the black king OUT of check to a safe glowing square.", hi: "काले राजा को शह से बाहर सुरक्षित खाने पर ले जाओ।", fen: '4k3/8/8/8/8/8/8/4R3 b - - 0 1', piece: 'e8', targets: ['d8', 'f8', 'd7', 'f7'] }
          ]
        },
        {
          id: 'c4l2', title: 'Escaping Check', emoji: '🚪',
          steps: [
            { type: 'say', text: "There are three ways out of check: move the king, block the attack, or capture the attacker.", hi: "शह से बचने के तीन तरीके: राजा हटाओ, हमला रोको, या हमलावर को पकड़ो।" },
            { type: 'capture', text: "Capture the checking rook with the black queen to escape!", hi: "शह देने वाले किले को काली रानी से पकड़ो!", fen: '4k3/8/8/8/8/8/8/q3R3 b - - 0 1', targets: ['e1'] }
          ]
        },
        {
          id: 'c4l3', title: 'Checkmate!', emoji: '👑',
          steps: [
            { type: 'say', text: "Checkmate means the King is in check and cannot escape. That wins the game!", hi: "शह और मात का मतलब राजा शह में है और बच नहीं सकता। यही जीत है!" },
            { type: 'moveTo', text: "Deliver checkmate: move the queen to the glowing square.", hi: "शह और मात दो: रानी को चमकते खाने पर ले जाओ।", fen: '7k/8/6QK/8/8/8/8/8 w - - 0 1', piece: 'g6', targets: ['g7'] },
            { type: 'say', text: "Amazing! The king has no safe square and cannot be saved. Checkmate!", hi: "शानदार! राजा के पास कोई सुरक्षित खाना नहीं। शह और मात!" }
          ]
        },
        {
          id: 'c4l4', title: 'Checkmate or Stalemate?', emoji: '🤔',
          steps: [
            { type: 'say', text: "Stalemate is different! The king is NOT in check, but has no move. That is a draw — nobody wins.", hi: "स्टेलमेट अलग है! राजा शह में नहीं है पर कोई चाल नहीं। यह बराबरी है।" },
            { type: 'place', text: "Here the black king is not in check but cannot move anywhere safe. This is stalemate — a draw.", hi: "यहाँ काला राजा शह में नहीं पर कहीं सुरक्षित नहीं जा सकता। यह स्टेलमेट है।", fen: '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1' }
          ]
        }
      ]
    },
    // ---------------- Chapter 5 ----------------
    {
      id: 'c5', title: 'Special Moves', emoji: '✨',
      blurb: 'Castling, promotion and en passant.',
      lessons: [
        {
          id: 'c5l1', title: 'Castling', emoji: '🏰',
          steps: [
            { type: 'say', text: "Castling keeps your king safe. The king and a castle move together in one special move.", hi: "कैसलिंग राजा को सुरक्षित रखती है। राजा और किला एक साथ चलते हैं।" },
            { type: 'moveTo', text: "Castle! Move the king two squares toward the castle (to the glowing square).", hi: "कैसलिंग करो! राजा को किले की ओर दो खाने ले जाओ।", fen: '8/8/8/8/8/8/8/4K2R w K - 0 1', piece: 'e1', targets: ['g1'] },
            { type: 'say', text: "See how the castle jumped to the other side of the king? That's castling!", hi: "देखा किला राजा के दूसरी ओर कैसे कूदा? यही कैसलिंग है!" }
          ]
        },
        {
          id: 'c5l2', title: 'Pawn Promotion', emoji: '🎓',
          steps: [
            { type: 'say', text: "If a pawn reaches the far end of the board, it becomes a Queen! (or another piece). So powerful!", hi: "अगर प्यादा बोर्ड के आख़िरी छोर पर पहुँचे, तो वह रानी बन जाता है!" },
            { type: 'moveTo', text: "Push the pawn to the last row to promote it. Pick the Queen!", hi: "प्यादे को आख़िरी लाइन पर ले जाकर रानी बनाओ!", fen: '8/4P3/8/8/8/8/8/8 w - - 0 1', piece: 'e7', targets: ['e8'] }
          ]
        },
        {
          id: 'c5l3', title: 'En Passant', emoji: '👻',
          steps: [
            { type: 'say', text: "En passant is a tricky pawn capture. If an enemy pawn jumps two squares past yours, you can still catch it!", hi: "ऑं पासां एक चतुर प्यादा पकड़ है।" },
            { type: 'capture', text: "Capture the black pawn 'in passing' — move your pawn diagonally to the glowing square.", hi: "अपने प्यादे से तिरछे जाकर काले प्यादे को पकड़ो।", fen: '8/8/8/3pP3/8/8/8/8 w - d6 0 1', targets: ['d6'] }
          ]
        }
      ]
    },
    // ---------------- Chapter 6 ----------------
    {
      id: 'c6', title: 'My First Chess Match', emoji: '🎮',
      blurb: 'Play a full game with gentle guidance.',
      lessons: [
        {
          id: 'c6l1', title: 'Guided First Game', emoji: '🤝', guided: true,
          steps: [
            { type: 'say', text: "Now let's play a real game! I will be right here to help you. Take your time and have fun.", hi: "अब चलो असली खेल खेलें! मैं तुम्हारी मदद के लिए यहीं हूँ।" }
          ]
        }
      ]
    },
    // ---------------- Chapter 7 ----------------
    {
      id: 'c7', title: 'Become a Better Player', emoji: '🚀',
      blurb: 'Openings, tactics and endgames.',
      lessons: [
        {
          id: 'c7l1', title: 'Control the Centre', emoji: '🎯',
          steps: [
            { type: 'say', text: "The four middle squares are very important. Put pawns and pieces there to control the board.", hi: "बीच के चार खाने बहुत ज़रूरी हैं। वहाँ अपने मोहरे रखो।" },
            { type: 'moveTo', text: "Play a strong first move: push the pawn to the glowing centre square.", hi: "एक मज़बूत पहली चाल: प्यादे को बीच के खाने पर ले जाओ।", fen: Window_START(), piece: 'e2', targets: ['e4'] }
          ]
        },
        {
          id: 'c7l2', title: 'Develop Your Pieces', emoji: '🐴',
          steps: [
            { type: 'say', text: "In the opening, bring your horses and bishops out early. Knights love the squares in front of the bishops.", hi: "शुरुआत में अपने घोड़े और बिशप जल्दी बाहर लाओ।" },
            { type: 'moveTo', text: "Develop a knight toward the centre (glowing square).", hi: "घोड़े को बीच की ओर विकसित करो।", fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', piece: 'g1', targets: ['f3'] }
          ]
        },
        {
          id: 'c7l3', title: 'The Fork', emoji: '🍴',
          steps: [
            { type: 'say', text: "A fork attacks two pieces at once with one piece. The horse is a famous forker!", hi: "फोर्क एक ही मोहरे से दो पर हमला करता है। घोड़ा मशहूर फोर्कर है!" },
            { type: 'moveTo', text: "Jump the knight to the glowing square to attack the king AND the rook at the same time!", hi: "घोड़े को चमकते खाने पर कुदाओ ताकि वह राजा और किले दोनों पर हमला करे!", fen: '4k2r/8/8/8/4N3/8/8/4K3 w - - 0 1', piece: 'e4', targets: ['f6', 'd6'] }
          ]
        },
        {
          id: 'c7l4', title: 'Checkmate Pattern: Two Rooks', emoji: '🪜',
          steps: [
            { type: 'say', text: "Two castles can walk the enemy king to the edge and checkmate — like climbing a ladder.", hi: "दो किले दुश्मन राजा को किनारे ले जाकर मात देते हैं।" },
            { type: 'moveTo', text: "Give checkmate with the rook on the glowing square!", hi: "किले से चमकते खाने पर मात दो!", fen: 'k7/6R1/8/8/8/8/8/7R w - - 0 1', piece: 'h1', targets: ['h8'] }
          ]
        }
      ]
    }
  ];

  function Window_START() { return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'; }

  global.CHAPTERS = CH;
})(window);
