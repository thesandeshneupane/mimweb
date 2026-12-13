(() => {
  const descriptions = {
    'tictactoe.html': 'Play classic turns against another player or the bot.',
    'pong.html': 'Race the ball and defend your side.',
    'airhockey.html': 'Share the screen, defend your goal, and score three goals before your opponent.',
    'connect.html': 'Drop four discs in a row horizontally, vertically, or diagonally.',
    'dotsandboxes.html': 'Take turns drawing lines, claim boxes, and win the most points.',
    'mancala.html': "Sow seeds, capture your opponent's pieces, and claim the most.",
    'ninemensmorris.html': "Place nine pieces, form mills, and capture your opponent's pieces.",
    'backgammon.html': 'Race your checkers home, hit blots, and bear off first.',
    'checkers.html': 'Jump pieces, crown kings, and capture the opponent.',
    'chess.html': 'Play classic chess against a friend or a bot with three difficulty levels.',
    'battleship.html': "Place your fleet, call coordinates, and sink your opponent's ships.",
    'reversi.html': "Trap your rival's discs, flip whole lines, and control the board.",
    'gomoku.html': 'Place five stones in a row before your opponent can stop you.',
    'ludo.html': 'Race your pieces home with friends or bots in a classic dice game.',
    'snakesandladders.html': 'Climb ladders, dodge snakes, and race a friend or bot to square 100.',
    'numberguess.html': 'Play solo against a hidden number or challenge a friend to a guessing duel.',
    'wordguess.html': 'Guess letters to uncover the hidden word, solo or pass-and-play.',
    'memorymatch.html': 'Find matching pairs solo or compete with a friend in pass-and-play.',
    'minesweeper.html': 'Reveal safe squares, flag hidden mines, and clear the board.',
    'sudoku.html': 'Fill the grid so every row, column, and 3 x 3 box has each number.',
    'snake.html': 'Eat the food, grow longer, and avoid the walls and your tail.',
    'arrowahead.html': 'Rotate arrows to guide your trail from the start to the exit.',
    'retro.html': 'Steer through traffic, avoid crashes, and build the highest score.',
    '2048.html': 'Slide matching numbered tiles together and try to reach 2048.'
  };

  const fileName = window.location.pathname.split('/').pop();
  const description = descriptions[fileName];
  if (!description) return;

  const setup = document.querySelector(
    '.setup-panel, .pong-setup, .wordguess-stage, .ludo-setup, .snl-setup, .arrowahead-start-form, .retro-start-panel'
  );
  if (!setup) return;

  let descriptionElement = setup.querySelector('.game-description');
  if (!descriptionElement) {
    const existingParagraph = setup.querySelector(':scope > p');
    if (existingParagraph) {
      descriptionElement = existingParagraph;
    } else {
      descriptionElement = document.createElement('p');
      const heading = setup.querySelector('h2');
      if (heading) heading.insertAdjacentElement('afterend', descriptionElement);
      else setup.prepend(descriptionElement);
    }
  }
  descriptionElement.classList.add('game-description');
  descriptionElement.textContent = description;

  const hideDescription = () => {
    descriptionElement.hidden = setup.classList.contains('hidden');
  };
  hideDescription();

  setup.querySelectorAll('form').forEach((form) => {
    form.addEventListener('submit', () => {
      descriptionElement.hidden = true;
    });
  });
  setup.querySelectorAll('button').forEach((button) => {
    if (/^(start|play|begin)/i.test(button.textContent.trim())) {
      button.addEventListener('click', () => {
        descriptionElement.hidden = true;
      });
    }
  });
  new MutationObserver(hideDescription).observe(setup, {
    attributes: true,
    attributeFilter: ['class']
  });
})();
