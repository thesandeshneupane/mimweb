(() => {
  const fileName = window.location.pathname.split('/').pop();
  const themeStorageKey = 'mim-theme';
  const themeButton = fileName === 'menu.html' ? document.createElement('button') : null;
  if (themeButton) {
    themeButton.type = 'button';
    themeButton.className = 'theme-toggle';
    themeButton.id = 'themeToggle';
    document.body.append(themeButton);
  }

  function applyTheme(theme) {
    const selectedTheme = theme === 'light' ? 'light' : 'dark';
    document.body.dataset.theme = selectedTheme;
    if (!themeButton) return;
    const nextTheme = selectedTheme === 'dark' ? 'light' : 'dark';
    themeButton.textContent = selectedTheme === 'dark' ? '☼ Light' : '☾ Dark';
    themeButton.setAttribute('aria-label', `Switch to ${nextTheme} theme`);
    themeButton.title = `Switch to ${nextTheme} theme`;
    themeButton.setAttribute('aria-pressed', String(selectedTheme === 'light'));
  }

  let savedTheme = 'dark';
  try {
    savedTheme = localStorage.getItem(themeStorageKey) || 'dark';
  } catch (error) {
    console.warn('Could not read the saved theme preference.', error);
  }
  applyTheme(savedTheme);
  if (themeButton) {
    themeButton.addEventListener('click', () => {
      const nextTheme = document.body.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      try {
        localStorage.setItem(themeStorageKey, nextTheme);
      } catch (error) {
        console.warn('Could not save the theme preference.', error);
      }
    });
  }

  const startScreens = {
    '2048.html': '.game-experience-intro',
    'arrowahead.html': '#arrowStartForm',
    'airhockey.html': '#airHockeyForm',
    'backgammon.html': '#backgammonSetup',
    'battleship.html': '#battleshipSetupPanel',
    'breakthebrick.html': '#breakBrickStartBtn',
    'brickbreaker.html': '#brickOverlay',
    'checkers.html': '#checkersSetupPanel',
    'chess.html': '#chessSetup',
    'connect.html': '#connectSetupPanel',
    'dotsandboxes.html': '#dotsSetup',
    'flappy.html': '#flappyStartBtn',
    'gomoku.html': '#gomokuSetupPanel',
    'ludo.html': '#ludoSetup',
    'mancala.html': '#mancalaSetup',
    'memorymatch.html': '#memorySetupPanel',
    'minesweeper.html': '#minesweeperSetup',
    'multiball.html': '#multiballOverlay',
    'ninemensmorris.html': '#morrisSetup',
    'numberguess.html': '#guessSetupPanel',
    'pong.html': '#pongSetup',
    'retro.html': '#retroStartOverlay',
    'reversi.html': '#reversiSetupPanel',
    'snake.html': '#snakeSetup',
    'snakesandladders.html': '#snlSetup',
    'stackit.html': '#stackOverlay',
    'sudoku.html': '#sudokuSetup',
    'tetris.html': '#tetrisOverlay',
    'tictactoe.html': '#setupPanel',
    'wordle.html': '#wordleIntro',
    'wordguess.html': '#wordSetupStage'
  };
  const controlInstructions = {
    '2048.html': 'Keyboard: arrow keys. Touch: swipe in the direction you want the tiles to move.',
    'arrowahead.html': 'Touch: tap arrow tiles to rotate them and guide the trail to the exit.',
    'airhockey.html': 'Player 1 uses W/A/S/D; Player 2 uses the arrow keys. In bot mode, Player 1 uses W/A/S/D. Touch: drag your paddle on your half of the table.',
    'backgammon.html': 'Touch: tap the die to roll, then tap a checker and its destination.',
    'battleship.html': 'Touch: tap the board to place ships and target coordinates; use Rotate to change ship direction.',
    'breakthebrick.html': 'Touch: drag to aim, then tap to launch. Keyboard: use the arrow keys to aim.',
    'brickbreaker.html': 'Touch: drag to move the paddle and tap to launch the ball.',
    'checkers.html': 'Touch: tap a piece, then tap its destination.',
    'chess.html': 'Touch: tap a piece, then tap its destination square.',
    'connect.html': 'Touch: tap any space in a column to drop a disc there.',
    'dotsandboxes.html': 'Touch: tap an open edge to draw a line and claim boxes.',
    'flappy.html': 'Keyboard: press Space or Up to flap. Touch: tap the game area to flap.',
    'gomoku.html': 'Touch: tap an empty intersection to place a stone.',
    'ludo.html': 'Touch: tap Roll, then tap the piece you want to move.',
    'mancala.html': 'Touch: tap one of your pits to sow its seeds.',
    'memorymatch.html': 'Touch: tap two cards to reveal and match them.',
    'minesweeper.html': 'Touch: tap a square to reveal it; enable Flag Mode before tapping to flag a mine.',
    'multiball.html': 'Touch: drag to aim and tap to launch. Keyboard: use the arrow keys to aim and Space to launch.',
    'ninemensmorris.html': 'Touch: tap an empty point to place a piece, then tap a piece and its destination.',
    'numberguess.html': 'Touch: enter numbers with the on-screen keyboard, then tap Submit.',
    'pong.html': 'Keyboard: W/S move the left paddle; Up/Down move the right. Touch: drag vertically on your side of the court; multiplayer uses the left and right halves for each paddle.',
    'retro.html': 'Keyboard: Left/Right steer and Up boosts. Touch: swipe left or right to steer; swipe up to boost.',
    'reversi.html': 'Touch: tap an open square to place a disc and flip the captured line.',
    'snake.html': 'Keyboard: use the arrow keys or WASD. Touch: swipe on the board to steer.',
    'snakesandladders.html': 'Touch: tap Roll to move your token.',
    'stackit.html': 'Touch: tap the tower to drop the moving block.',
    'sudoku.html': 'Touch: tap a cell, then tap a number on the number pad.',
    'tetris.html': 'Keyboard: Left/Right move, Down soft-drops, Up/X rotates, Z reverse-rotates, Space hard-drops, C holds, and P pauses. Touch: tap the board to rotate; swipe left/right to move, down to soft-drop, or up to hard-drop.',
    'tictactoe.html': 'Touch: tap an empty square to place your mark.',
    'wordle.html': 'Keyboard: type a five-letter word, press Enter to submit, and Backspace to erase. Touch: tap the letters and Enter key on the on-screen keyboard.',
    'wordguess.html': 'Touch: tap letters on the on-screen keyboard to guess the word.'
  };
  const winExplanations = {
    '2048.html': 'The game ends when 2048 is reached or no valid moves remain.',
    'arrowahead.html': 'The trail was guided safely from the start to the exit.',
    'airhockey.html': 'The first player to score five goals wins the match.',
    'backgammon.html': 'The winner bore off all 15 of their checkers first.',
    'battleship.html': 'Every ship in the opposing fleet was sunk.',
    'breakthebrick.html': 'The run ended after the player cleared the brick field or used all lives.',
    'brickbreaker.html': 'The run ended after the player cleared the bricks or lost the ball.',
    'checkers.html': 'The opponent was left with no legal moves or no remaining pieces.',
    'chess.html': 'The opposing king was checkmated and had no legal escape.',
    'connect.html': 'Four same-colour discs connected in a row, column, or diagonal; the winning discs are highlighted.',
    'dotsandboxes.html': 'The winner claimed more boxes than the opponent.',
    'flappy.html': 'The run ended after the bird hit an obstacle or the edge of the course.',
    'gomoku.html': 'Five same-colour stones connected in a straight line.',
    'ludo.html': 'The winner moved all four of their pieces home.',
    'mancala.html': 'The winner finished with more seeds in their store.',
    'memorymatch.html': 'The winner found more matching pairs.',
    'minesweeper.html': 'Every safe square was revealed without triggering a mine.',
    'multiball.html': 'The score reflects the targets hit before the player ran out of lives.',
    'ninemensmorris.html': 'The opponent was reduced below three pieces or left with no legal move.',
    'numberguess.html': 'The winner guessed both secret numbers in fewer attempts.',
    'pong.html': 'The winner reached the match target score first.',
    'retro.html': 'The final score reflects the distance driven and obstacles avoided.',
    'reversi.html': 'The winner finished with more discs on the board.',
    'snake.html': 'The run ended when the snake hit a wall or its own tail; the score reflects food eaten.',
    'snakesandladders.html': 'The winner reached square 100 first.',
    'stackit.html': 'The run ended when the tower became too unstable to continue.',
    'sudoku.html': 'The puzzle was completed with every row, column, and box valid.',
    'tetris.html': 'The stack reached the top; the score and cleared lines show how far the player got.',
    'tictactoe.html': "Three of the winner's marks form a row, column, or diagonal; the winning line is highlighted.",
    'wordle.html': 'The hidden five-letter answer was guessed in six attempts or fewer.',
    'wordguess.html': 'The winner revealed the hidden word or kept it hidden until the guesses ran out.'
  };
  const startScreenSelector = startScreens[fileName];
  if (!startScreenSelector) return;

  const page = document.querySelector('.game-screen') || document.body;
  const is2048 = fileName === '2048.html';
  let introOverlay = null;
  let hasStarted = false;

  if (is2048) {
    introOverlay = document.createElement('section');
    introOverlay.className = 'game-experience-intro';
    introOverlay.setAttribute('role', 'dialog');
    introOverlay.setAttribute('aria-labelledby', 'gameExperienceIntroTitle');

    const title = document.createElement('h2');
    title.id = 'gameExperienceIntroTitle';
    title.textContent = 'How to play 2048';

    const description = document.createElement('p');
    description.textContent = 'Slide the tiles in any direction. Matching numbers merge; keep combining them to reach 2048.';

    const startButton = document.createElement('button');
    startButton.type = 'button';
    startButton.className = 'game-experience-intro-start';
    startButton.textContent = 'Start Game';

    introOverlay.append(title, description);
    document.body.append(introOverlay);
    introOverlay.append(startButton);
  }

  const startScreen = document.querySelector(startScreenSelector);
  const instructions = controlInstructions[fileName];
  if (instructions && startScreen) {
    const instructionsElement = document.createElement('p');
    instructionsElement.className = 'game-controls-description';
    instructionsElement.textContent = instructions;
    if (is2048) {
      introOverlay.insertBefore(instructionsElement, introOverlay.querySelector('.game-experience-intro-start'));
    } else {
      const host = startScreen.matches('button') ? startScreen.parentElement : startScreen;
      const startButton = startScreen.matches('button')
        ? startScreen
        : host.querySelector('button[type="submit"], .start-btn, [id$="StartBtn"]');
      if (startButton?.parentElement === host) host.insertBefore(instructionsElement, startButton);
      else host.append(instructionsElement);
    }
  }

  const endOnlyActions = [...page.querySelectorAll('.game-actions.hidden')];
  const endSelectors = {
    'arrowahead.html': ['#arrowNext:not([hidden])'],
    'flappy.html': ['#flappyGameOver'],
    'pong.html': ['#pongEndActions:not(.hidden)'],
    'retro.html': ['#retro-gameover-screen.active'],
    '2048.html': ['#tile2048Overlay:not(.hidden)'],
    'wordle.html': ['#wordleResult:not([hidden])']
  }[fileName] || [];
  let announcementElement = null;
  let announcementTimer = null;
  let announcementPending = false;
  let announcementComplete = false;

  function isVisible(element) {
    return Boolean(
      element
      && !element.hidden
      && !element.classList.contains('hidden')
      && getComputedStyle(element).display !== 'none'
      && getComputedStyle(element).visibility !== 'hidden'
    );
  }

  function isShownByGame(element) {
    let current = element;
    while (current && current !== document.body) {
      if (current.hidden || current.classList.contains('hidden') || current.style.display === 'none') return false;
      current = current.parentElement;
    }
    return Boolean(element);
  }

  function isGameResultVisible() {
    const hasResultClass = [...page.querySelectorAll('[class]')].some((element) => (
      [...element.classList].some((className) => /(?:^|-)result$/i.test(className))
      && isVisible(element)
    ));
    const terminalStatus = /\b(?:game over|wins!|wins the match|wins the game|winner:|tie!|draw!?|run over|trail complete|challenge complete|minefield is clear|puzzle solved|solved the puzzle|all four pieces are home)(?=$|[\s.!?])/i;
    const hasTerminalStatus = [...page.querySelectorAll('[role="status"], .status, [class*="status"], [id$="Status"], [id$="status"]')]
      .some((element) => isVisible(element) && terminalStatus.test(element.textContent || ''));
    if (hasResultClass || hasTerminalStatus || endOnlyActions.some(isShownByGame)) return true;
    if (endSelectors.some((selector) => {
      const element = document.querySelector(selector);
      return isVisible(element);
    })) return true;

    const overlaySelector = {
      'breakthebrick.html': '#breakBrickOverlay',
      'brickbreaker.html': '#brickOverlay',
      'multiball.html': '#multiballOverlay',
      'stackit.html': '#stackOverlay',
      'tetris.html': '#tetrisOverlay'
    }[fileName];
    if (!overlaySelector) return false;

    const overlay = document.querySelector(overlaySelector);
    if (!isVisible(overlay)) return false;
    const title = overlay.querySelector('h2')?.textContent || '';
    return /game over|run over|tower fell/i.test(title);
  }

  function getResultStatusText() {
    const statusElements = page.querySelectorAll('[role="status"], .status, [class*="status"], [id$="Status"], [id$="status"]');
    return [...statusElements]
      .filter(isVisible)
      .map((element) => (element.textContent || '').trim())
      .find((text) => text && /\b(?:wins!?|winner:|draw!?|tie!?|game over)(?=$|[\s.!?])/i.test(text)) || '';
  }

  function getWinnerName(statusText) {
    const explicitWinner = statusText.match(/\bwinner:\s*(.+?)(?:\s+guessed\b|[.!?]|$)/i);
    if (explicitWinner) return explicitWinner[1].trim();
    const winMessage = statusText
      .split(/[.!?—]/)
      .map((message) => message.match(/^\s*(.+?)\s+wins\b/i))
      .find(Boolean);
    return winMessage?.[1].trim() || '';
  }

  function showResultExplanation() {
    const statusText = getResultStatusText();
    const isDraw = /\b(?:draw|tie)\b/i.test(statusText);
    const winner = getWinnerName(statusText);
    const heading = document.createElement('h2');
    heading.textContent = isDraw ? 'Why it was a draw' : winner ? `How ${winner} won` : 'How the game ended';

    const explanation = document.createElement('p');
    explanation.textContent = isDraw
      ? 'Neither player met the win condition this time.'
      : winExplanations[fileName] || 'The game ended according to its win condition.';

    const announcementCard = document.createElement('div');
    announcementCard.className = 'game-experience-announcement-card';
    announcementCard.append(heading, explanation);

    announcementElement = document.createElement('section');
    announcementElement.className = 'game-experience-announcement';
    announcementElement.setAttribute('role', 'status');
    announcementElement.setAttribute('aria-live', 'assertive');
    announcementElement.append(announcementCard);
    document.body.append(announcementElement);
    announcementPending = true;

    announcementTimer = window.setTimeout(() => {
      announcementElement?.remove();
      announcementElement = null;
      announcementPending = false;
      announcementComplete = true;
      document.body.classList.remove('game-experience-announcing');
      updateExperienceState();
    }, 2800);
  }

  function updateExperienceState() {
    const startScreen = document.querySelector(startScreenSelector);
    const tetrisOverlayTitle = document.querySelector('#tetrisOverlayTitle')?.textContent || '';
    const tetrisPaused = fileName === 'tetris.html' && tetrisOverlayTitle === 'Game Paused' && isVisible(startScreen);
    const startScreenVisible = isVisible(startScreen) && !tetrisPaused;

    if (!startScreenVisible) hasStarted = true;
    const hasResult = hasStarted && isGameResultVisible();
    if (startScreenVisible && !hasResult) hasStarted = false;

    if (!hasResult && announcementPending) {
      window.clearTimeout(announcementTimer);
      announcementElement?.remove();
      announcementElement = null;
      announcementPending = false;
      announcementComplete = false;
    } else if (!hasResult) {
      announcementComplete = false;
    } else if (!announcementPending && !announcementComplete) {
      showResultExplanation();
    }

    document.body.classList.toggle('game-experience-active', hasStarted);
    document.body.classList.toggle('game-experience-playing', hasStarted && !announcementComplete);
    document.body.classList.toggle('game-experience-ended', announcementComplete);
    document.body.classList.toggle('game-experience-announcing', announcementPending);
    document.body.classList.toggle('game-experience-paused', tetrisPaused && hasStarted && !announcementComplete);
  }

  const utilityLabels = /^(new game|pause|restart|play again|main menu|back to menu|change players|change setup|game setup|change difficulty|change settings|reset(?: this level)?)$/i;
  page.querySelectorAll('button, a').forEach((control) => {
    const label = (control.getAttribute('aria-label') || control.textContent || '')
      .replace(/[↻⟳]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (utilityLabels.test(label)) control.setAttribute('data-game-experience-utility', '');
  });

  const observer = new MutationObserver(updateExperienceState);
  observer.observe(page, {
    attributes: true,
    attributeFilter: ['class', 'hidden', 'style'],
    childList: true,
    subtree: true
  });
  updateExperienceState();

  if (is2048 && introOverlay) {
    function allowIntroStart(event) {
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('.theme-toggle')) return;
      if (target?.closest('.game-experience-intro-start')) {
        if (event.type === 'click') {
          introOverlay.remove();
          updateExperienceState();
        }
        return;
      }

      if (event.type === 'keydown' && event.key === 'Tab') return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }

    ['click', 'pointerdown', 'pointerup', 'keydown'].forEach((eventName) => {
      document.addEventListener(eventName, allowIntroStart, true);
    });
  }
})();
