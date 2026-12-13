(() => {
  const WORD_LENGTH = 5;
  const MAX_GUESSES = 6;
  const ANSWERS = [
    'APPLE', 'BEACH', 'BRAIN', 'BRAVE', 'BREAD', 'BRICK', 'BRUSH', 'CANDY', 'CHAIR', 'CHARM',
    'CHESS', 'CHIME', 'CLOUD', 'CRANE', 'DANCE', 'DIARY', 'DREAM', 'EARTH', 'FAITH', 'FLAME',
    'FRAME', 'FRESH', 'FRUIT', 'GIANT', 'GRACE', 'GRAPE', 'GREEN', 'HEART', 'HONEY', 'HOUSE',
    'JUICE', 'LIGHT', 'MANGO', 'MARCH', 'MUSIC', 'NIGHT', 'OCEAN', 'PAINT', 'PEACE', 'PIANO',
    'PLANT', 'PRIDE', 'RADIO', 'RIVER', 'ROBOT', 'ROUND', 'SHARE', 'SHEEP', 'SHINE', 'SMILE',
    'SMOKE', 'SNAKE', 'SOUND', 'SPACE', 'SPOON', 'STORM', 'SUGAR', 'TABLE', 'TIGER', 'TOAST',
    'TOUCH', 'TRAIN', 'WATER', 'WORLD', 'WRITE'
  ];
  const board = document.getElementById('wordleBoard');
  const keyboard = document.getElementById('wordleKeyboard');
  const intro = document.getElementById('wordleIntro');
  const game = document.getElementById('wordleGame');
  const status = document.getElementById('wordleStatus');
  const result = document.getElementById('wordleResult');
  const resultTitle = document.getElementById('wordleResultTitle');
  const resultMessage = document.getElementById('wordleResultMessage');
  const startButton = document.getElementById('wordleStart');
  const restartButton = document.getElementById('wordleRestart');
  const letterTiles = [];
  const keyStates = new Map();
  const keyboardRows = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE']
  ];
  const statePriority = { absent: 1, present: 2, correct: 3 };

  let answer = '';
  let guesses = [];
  let currentGuess = '';
  let isPlaying = false;
  let isFinished = false;

  function buildBoard() {
    board.replaceChildren();
    for (let rowIndex = 0; rowIndex < MAX_GUESSES; rowIndex += 1) {
      const row = document.createElement('div');
      row.className = 'wordle-row';
      row.setAttribute('role', 'row');
      const rowTiles = [];
      for (let columnIndex = 0; columnIndex < WORD_LENGTH; columnIndex += 1) {
        const tile = document.createElement('div');
        tile.className = 'wordle-tile';
        tile.setAttribute('role', 'gridcell');
        tile.setAttribute('aria-label', 'Empty');
        row.append(tile);
        rowTiles.push(tile);
      }
      board.append(row);
      letterTiles.push(rowTiles);
    }
  }

  function buildKeyboard() {
    keyboardRows.forEach((letters) => {
      const row = document.createElement('div');
      row.className = 'wordle-keyboard-row';
      letters.forEach((letter) => {
        const key = document.createElement('button');
        key.type = 'button';
        key.className = 'wordle-key';
        key.dataset.key = letter;
        key.textContent = letter === 'BACKSPACE' ? '⌫' : letter;
        key.setAttribute('aria-label', letter === 'BACKSPACE' ? 'Delete letter' : letter === 'ENTER' ? 'Submit guess' : letter);
        if (letter === 'ENTER' || letter === 'BACKSPACE') key.classList.add('wordle-key-action');
        key.addEventListener('click', () => handleKey(letter));
        row.append(key);
      });
      keyboard.append(row);
    });
  }

  function evaluateGuess(guess) {
    const states = Array(WORD_LENGTH).fill('absent');
    const remainingLetters = new Map();
    for (let index = 0; index < WORD_LENGTH; index += 1) {
      if (guess[index] === answer[index]) {
        states[index] = 'correct';
      } else {
        remainingLetters.set(answer[index], (remainingLetters.get(answer[index]) || 0) + 1);
      }
    }
    for (let index = 0; index < WORD_LENGTH; index += 1) {
      if (states[index] === 'correct') continue;
      const remaining = remainingLetters.get(guess[index]) || 0;
      if (remaining > 0) {
        states[index] = 'present';
        remainingLetters.set(guess[index], remaining - 1);
      }
    }
    return states;
  }

  function renderBoard() {
    letterTiles.forEach((rowTiles, rowIndex) => {
      const savedGuess = guesses[rowIndex];
      const rowGuess = savedGuess?.word || (rowIndex === guesses.length ? currentGuess : '');
      const states = savedGuess?.states || [];
      rowTiles.forEach((tile, columnIndex) => {
        const letter = rowGuess[columnIndex] || '';
        const state = states[columnIndex] || '';
        tile.textContent = letter;
        tile.classList.toggle('is-filled', Boolean(letter));
        tile.classList.toggle('is-correct', state === 'correct');
        tile.classList.toggle('is-present', state === 'present');
        tile.classList.toggle('is-absent', state === 'absent');
        tile.setAttribute('aria-label', letter ? `${letter}${state ? `, ${state}` : ''}` : 'Empty');
      });
    });
  }

  function renderKeyboard() {
    keyboard.querySelectorAll('[data-key]').forEach((key) => {
      const state = keyStates.get(key.dataset.key) || '';
      key.classList.toggle('is-correct', state === 'correct');
      key.classList.toggle('is-present', state === 'present');
      key.classList.toggle('is-absent', state === 'absent');
    });
  }

  function recordKeyStates(guess, states) {
    guess.split('').forEach((letter, index) => {
      const previousState = keyStates.get(letter);
      const nextState = states[index];
      if (!previousState || statePriority[nextState] > statePriority[previousState]) {
        keyStates.set(letter, nextState);
      }
    });
  }

  function finishGame(won) {
    isFinished = true;
    resultTitle.textContent = won ? 'You got it!' : 'Puzzle complete';
    if (won) {
      const count = guesses.length;
      resultMessage.textContent = count === 1
        ? 'Winner: You guessed the word in 1 try.'
        : `Winner: You guessed the word in ${count} tries.`;
      status.textContent = resultMessage.textContent;
    } else {
      resultMessage.textContent = `The word was ${answer}. Try another puzzle!`;
      status.textContent = `Game over. The word was ${answer}.`;
    }
    result.hidden = false;
  }

  function submitGuess() {
    if (currentGuess.length !== WORD_LENGTH) {
      status.textContent = 'Enter a five-letter word.';
      return;
    }
    const states = evaluateGuess(currentGuess);
    guesses.push({ word: currentGuess, states });
    recordKeyStates(currentGuess, states);
    const solved = states.every((state) => state === 'correct');
    currentGuess = '';
    renderBoard();
    renderKeyboard();

    if (solved) {
      finishGame(true);
    } else if (guesses.length === MAX_GUESSES) {
      finishGame(false);
    } else {
      const remaining = MAX_GUESSES - guesses.length;
      status.textContent = `Not quite. ${remaining} ${remaining === 1 ? 'guess' : 'guesses'} left.`;
    }
  }

  function handleKey(key) {
    if (!isPlaying || isFinished) return;
    if (key === 'ENTER') {
      submitGuess();
      return;
    }
    if (key === 'BACKSPACE') {
      currentGuess = currentGuess.slice(0, -1);
      renderBoard();
      status.textContent = `${currentGuess.length} of ${WORD_LENGTH} letters.`;
      return;
    }
    if (/^[A-Z]$/.test(key) && currentGuess.length < WORD_LENGTH) {
      currentGuess += key;
      renderBoard();
      status.textContent = `${currentGuess.length} of ${WORD_LENGTH} letters.`;
    }
  }

  function startGame() {
    answer = ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
    guesses = [];
    currentGuess = '';
    isPlaying = true;
    isFinished = false;
    keyStates.clear();
    result.hidden = true;
    game.hidden = false;
    intro.hidden = true;
    status.textContent = 'Guess a five-letter word.';
    renderBoard();
    renderKeyboard();
  }

  startButton.addEventListener('click', startGame);
  restartButton.addEventListener('click', startGame);
  document.addEventListener('keydown', (event) => {
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]')) return;
    if (!isPlaying || isFinished || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'Enter' || event.key === 'Backspace') {
      event.preventDefault();
      handleKey(event.key === 'Enter' ? 'ENTER' : 'BACKSPACE');
    } else if (/^[a-z]$/i.test(event.key)) {
      event.preventDefault();
      handleKey(event.key.toUpperCase());
    }
  });

  buildBoard();
  buildKeyboard();
})();
