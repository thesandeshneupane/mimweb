(() => {
  const COLUMNS = 10;
  const ROWS = 20;
  const CELL_SIZE = 30;
  const GAME_KEY = 'tetris';
  const TYPES = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
  const SHAPES = {
    I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    J: [[1, 0, 0, 0], [1, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
    L: [[0, 0, 1, 0], [1, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
    O: [[0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
    S: [[0, 1, 1, 0], [1, 1, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
    T: [[0, 1, 0, 0], [1, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
    Z: [[1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
  };
  const COLORS = {
    I: '#22d3ee',
    J: '#3b82f6',
    L: '#fb923c',
    O: '#facc15',
    S: '#4ade80',
    T: '#c084fc',
    Z: '#f87171'
  };
  const canvas = document.getElementById('tetrisCanvas');
  const context = canvas.getContext('2d');
  const nextCanvas = document.getElementById('tetrisNext');
  const nextContext = nextCanvas.getContext('2d');
  const holdCanvas = document.getElementById('tetrisHold');
  const holdContext = holdCanvas.getContext('2d');
  const overlay = document.getElementById('tetrisOverlay');
  const overlayTitle = document.getElementById('tetrisOverlayTitle');
  const overlayMessage = document.getElementById('tetrisOverlayMessage');
  const nameGroup = document.getElementById('tetrisNameGroup');
  const playerNameInput = document.getElementById('tetrisPlayerName');
  const startButton = document.getElementById('tetrisStart');
  const pauseButton = document.getElementById('tetrisPause');
  const scoreElement = document.getElementById('tetrisScore');
  const linesElement = document.getElementById('tetrisLines');
  const levelElement = document.getElementById('tetrisLevel');
  const bestElement = document.getElementById('tetrisBest');
  const statusElement = document.getElementById('tetrisStatus');
  const recordsElement = document.getElementById('tetrisRecords');
  let board = [];
  let bag = [];
  let currentPiece = null;
  let nextType = null;
  let heldType = null;
  let canHold = true;
  let score = 0;
  let lines = 0;
  let level = 1;
  let highScore = GameScores.getBest(GAME_KEY)?.score || 0;
  let playerName = '';
  let active = false;
  let paused = false;
  let gameOver = false;
  let lastFrameTime = 0;
  let dropElapsed = 0;
  let animationId = 0;
  const visualEffects = [];

  function sanitizePlayerName(value) {
    return String(value ?? '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/[<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 18);
  }

  function shuffled(items) {
    const result = items.slice();
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  }

  function drawFromBag() {
    if (!bag.length) bag = shuffled(TYPES);
    return bag.pop();
  }

  function makePiece(type) {
    return {
      type,
      matrix: SHAPES[type].map((row) => row.slice()),
      x: 3,
      y: -1
    };
  }

  function collides(piece, offsetX = 0, offsetY = 0, matrix = piece.matrix) {
    for (let row = 0; row < matrix.length; row += 1) {
      for (let column = 0; column < matrix[row].length; column += 1) {
        if (!matrix[row][column]) continue;
        const x = piece.x + column + offsetX;
        const y = piece.y + row + offsetY;
        if (x < 0 || x >= COLUMNS || y >= ROWS) return true;
        if (y >= 0 && board[y][x]) return true;
      }
    }
    return false;
  }

  function updateHud() {
    scoreElement.textContent = score.toLocaleString();
    linesElement.textContent = String(lines);
    levelElement.textContent = String(level);
    bestElement.textContent = Math.max(highScore, score).toLocaleString();
  }

  function awardPoints(points, x = canvas.width / 2, y = canvas.height / 2) {
    if (points <= 0) return;
    score += points;
    updateHud();
    const now = performance.now();
    let popup = null;
    for (let index = visualEffects.length - 1; index >= 0; index -= 1) {
      const effect = visualEffects[index];
      if (effect.type === 'score' && now - effect.startedAt < 140) {
        popup = effect;
        break;
      }
    }
    if (popup) {
      popup.value += points;
      popup.startedAt = now;
      popup.x = x;
      popup.y = y;
    } else {
      visualEffects.push({ type: 'score', value: points, x, y, startedAt: now, duration: 850 });
    }
  }

  function showLineClearEffects(rows) {
    const colors = ['#22d3ee', '#facc15', '#c084fc', '#fb923c', '#ffffff'];
    const now = performance.now();
    rows.forEach((row) => {
      const y = row * CELL_SIZE + CELL_SIZE / 2;
      visualEffects.push({ type: 'line', y, startedAt: now, duration: 300 });
      for (let column = 0; column < COLUMNS; column += 1) {
        for (let spark = 0; spark < 4; spark += 1) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 45 + Math.random() * 145;
          visualEffects.push({
            type: 'spark',
            x: column * CELL_SIZE + CELL_SIZE / 2,
            y,
            velocityX: Math.cos(angle) * speed,
            velocityY: Math.sin(angle) * speed - 35,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: 2 + Math.random() * 3,
            startedAt: now,
            duration: 720
          });
        }
      }
    });
  }

  function drawEffects() {
    const now = performance.now();
    for (let index = visualEffects.length - 1; index >= 0; index -= 1) {
      const effect = visualEffects[index];
      const elapsed = now - effect.startedAt;
      if (elapsed >= effect.duration) {
        visualEffects.splice(index, 1);
        continue;
      }
      const progress = elapsed / effect.duration;
      context.save();
      if (effect.type === 'line') {
        context.globalAlpha = (1 - progress) * 0.8;
        context.fillStyle = '#ffffff';
        context.fillRect(0, effect.y - CELL_SIZE / 2, canvas.width, CELL_SIZE);
        context.globalAlpha = (1 - progress) * 0.45;
        context.fillStyle = '#22d3ee';
        context.fillRect(0, effect.y - CELL_SIZE / 2 + 5, canvas.width, CELL_SIZE - 10);
      } else if (effect.type === 'spark') {
        const seconds = elapsed / 1000;
        const x = effect.x + effect.velocityX * seconds;
        const y = effect.y + effect.velocityY * seconds + 180 * seconds * seconds;
        context.globalAlpha = 1 - progress;
        context.fillStyle = effect.color;
        context.shadowColor = effect.color;
        context.shadowBlur = 9;
        context.beginPath();
        context.arc(x, y, effect.size * (1 - progress * 0.45), 0, Math.PI * 2);
        context.fill();
      } else if (effect.type === 'score') {
        context.globalAlpha = 1 - progress;
        context.font = 'bold 22px system-ui, sans-serif';
        context.textAlign = 'center';
        context.lineWidth = 4;
        context.strokeStyle = 'rgba(11, 17, 32, 0.9)';
        context.fillStyle = '#fef08a';
        const y = effect.y - progress * 34;
        const label = `+${effect.value.toLocaleString()}`;
        context.strokeText(label, effect.x, y);
        context.fillText(label, effect.x, y);
      }
      context.restore();
    }
  }

  function dropInterval() {
    return Math.max(90, 850 * Math.pow(0.82, level - 1));
  }

  function drawCell(target, x, y, color, size, alpha = 1) {
    target.save();
    target.globalAlpha = alpha;
    target.fillStyle = color;
    target.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
    target.fillStyle = 'rgba(255,255,255,0.28)';
    target.fillRect(x * size + 3, y * size + 3, size - 6, Math.max(2, size * 0.1));
    target.fillStyle = 'rgba(15,23,42,0.32)';
    target.fillRect(x * size + 3, y * size + size - Math.max(4, size * 0.14), size - 6, Math.max(2, size * 0.1));
    target.restore();
  }

  function drawMatrix(target, matrix, xOffset, yOffset, color, size, alpha = 1) {
    matrix.forEach((row, rowIndex) => {
      row.forEach((value, columnIndex) => {
        if (value) drawCell(target, xOffset + columnIndex, yOffset + rowIndex, color, size, alpha);
      });
    });
  }

  function ghostY() {
    let y = currentPiece.y;
    while (!collides(currentPiece, 0, y - currentPiece.y + 1)) y += 1;
    return y;
  }

  function drawBoard() {
    const isLightTheme = document.body.dataset.theme === 'light';
    context.fillStyle = isLightTheme ? '#ffffff' : '#0b1120';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = isLightTheme ? 'rgba(100,116,139,0.24)' : 'rgba(148,163,184,0.12)';
    context.lineWidth = 1;
    for (let row = 0; row <= ROWS; row += 1) {
      context.beginPath();
      context.moveTo(0, row * CELL_SIZE + 0.5);
      context.lineTo(canvas.width, row * CELL_SIZE + 0.5);
      context.stroke();
    }
    for (let column = 0; column <= COLUMNS; column += 1) {
      context.beginPath();
      context.moveTo(column * CELL_SIZE + 0.5, 0);
      context.lineTo(column * CELL_SIZE + 0.5, canvas.height);
      context.stroke();
    }
    board.forEach((row, rowIndex) => {
      row.forEach((type, columnIndex) => {
        if (type) drawCell(context, columnIndex, rowIndex, COLORS[type], CELL_SIZE);
      });
    });
    if (currentPiece) {
      const landingY = ghostY();
      drawMatrix(context, currentPiece.matrix, currentPiece.x, landingY, COLORS[currentPiece.type], CELL_SIZE, 0.22);
      drawMatrix(context, currentPiece.matrix, currentPiece.x, currentPiece.y, COLORS[currentPiece.type], CELL_SIZE);
    }
    drawEffects();
  }

  function drawPreview(target, type, previewCanvas) {
    target.fillStyle = document.body.dataset.theme === 'light' ? '#ffffff' : '#0b1120';
    target.fillRect(0, 0, previewCanvas.width, previewCanvas.height);
    if (!type) return;
    const matrix = SHAPES[type];
    const occupied = [];
    matrix.forEach((row, rowIndex) => row.forEach((cell, columnIndex) => {
      if (cell) occupied.push({ row: rowIndex, column: columnIndex });
    }));
    const minRow = Math.min(...occupied.map((cell) => cell.row));
    const maxRow = Math.max(...occupied.map((cell) => cell.row));
    const minColumn = Math.min(...occupied.map((cell) => cell.column));
    const maxColumn = Math.max(...occupied.map((cell) => cell.column));
    const size = 22;
    const width = (maxColumn - minColumn + 1) * size;
    const height = (maxRow - minRow + 1) * size;
    const offsetX = (previewCanvas.width - width) / 2 / size - minColumn;
    const offsetY = (previewCanvas.height - height) / 2 / size - minRow;
    drawMatrix(target, matrix, offsetX, offsetY, COLORS[type], size);
  }

  function draw() {
    drawBoard();
    drawPreview(nextContext, nextType, nextCanvas);
    drawPreview(holdContext, heldType, holdCanvas);
  }

  function spawnNextPiece() {
    currentPiece = makePiece(nextType);
    nextType = drawFromBag();
    canHold = true;
    if (collides(currentPiece)) finishGame();
  }

  function movePiece(offsetX, offsetY) {
    if (!currentPiece || collides(currentPiece, offsetX, offsetY)) return false;
    currentPiece.x += offsetX;
    currentPiece.y += offsetY;
    return true;
  }

  function rotateMatrix(matrix, direction) {
    const size = matrix.length;
    const rotated = Array.from({ length: size }, () => Array(size).fill(0));
    for (let row = 0; row < size; row += 1) {
      for (let column = 0; column < size; column += 1) {
        if (direction > 0) rotated[column][size - 1 - row] = matrix[row][column];
        else rotated[size - 1 - column][row] = matrix[row][column];
      }
    }
    return rotated;
  }

  function rotatePiece(direction = 1) {
    if (!active || paused || !currentPiece) return;
    const rotated = rotateMatrix(currentPiece.matrix, direction);
    for (const kick of [0, -1, 1, -2, 2]) {
      if (!collides(currentPiece, kick, 0, rotated)) {
        currentPiece.matrix = rotated;
        currentPiece.x += kick;
        draw();
        return;
      }
    }
  }

  function clearLines() {
    const clearedRows = board.reduce((rows, row, index) => {
      if (row.every(Boolean)) rows.push(index);
      return rows;
    }, []);
    const remaining = board.filter((row) => row.some((cell) => !cell));
    const cleared = clearedRows.length;
    if (!cleared) return 0;
    board = Array.from({ length: cleared }, () => Array(COLUMNS).fill(null)).concat(remaining);
    showLineClearEffects(clearedRows);
    const points = [0, 100, 300, 500, 800][cleared] || 0;
    const scoringLevel = level;
    const earned = points * scoringLevel;
    const popupY = Math.max(28, Math.min(...clearedRows) * CELL_SIZE - 4);
    awardPoints(earned, canvas.width / 2, popupY);
    lines += cleared;
    level = Math.floor(lines / 10) + 1;
    statusElement.textContent = `${cleared} ${cleared === 1 ? 'line' : 'lines'} cleared! +${earned.toLocaleString()} points.`;
    updateHud();
    return cleared;
  }

  function lockPiece() {
    let toppedOut = false;
    currentPiece.matrix.forEach((row, rowIndex) => {
      row.forEach((value, columnIndex) => {
        if (!value) return;
        const x = currentPiece.x + columnIndex;
        const y = currentPiece.y + rowIndex;
        if (y < 0) toppedOut = true;
        else board[y][x] = currentPiece.type;
      });
    });
    if (toppedOut) {
      finishGame();
      return;
    }
    clearLines();
    spawnNextPiece();
    draw();
  }

  function stepDown(softDrop = false) {
    if (!active || paused || !currentPiece) return;
    if (movePiece(0, 1)) {
      if (softDrop) {
        awardPoints(1, (currentPiece.x + 2) * CELL_SIZE, (currentPiece.y + 1) * CELL_SIZE);
      }
    } else {
      lockPiece();
    }
    draw();
  }

  function hardDrop() {
    if (!active || paused || !currentPiece) return;
    let distance = 0;
    while (movePiece(0, 1)) distance += 1;
    const points = distance * 2;
    awardPoints(points, (currentPiece.x + 2) * CELL_SIZE, Math.max(28, (currentPiece.y + 1) * CELL_SIZE));
    lockPiece();
  }

  function holdPiece() {
    if (!active || paused || !currentPiece || !canHold) return;
    const currentType = currentPiece.type;
    if (heldType) {
      currentPiece = makePiece(heldType);
      heldType = currentType;
    } else {
      heldType = currentType;
      currentPiece = makePiece(nextType);
      nextType = drawFromBag();
    }
    canHold = false;
    if (collides(currentPiece)) {
      finishGame();
      return;
    }
    draw();
  }

  function finishGame() {
    if (gameOver) return;
    active = false;
    paused = false;
    gameOver = true;
    cancelAnimationFrame(animationId);
    GameScores.recordRun(GAME_KEY, playerName, score);
    GameScores.render(recordsElement, GAME_KEY);
    highScore = GameScores.getBest(GAME_KEY)?.score || 0;
    updateHud();
    overlayTitle.textContent = `Game Over, ${playerName}`;
    overlayMessage.textContent = `Final score: ${score.toLocaleString()} · ${lines} lines cleared · Level ${level}`;
    nameGroup.hidden = true;
    startButton.textContent = 'Play Again';
    pauseButton.textContent = 'Pause';
    overlay.classList.remove('hidden');
    statusElement.textContent = `${playerName}, the blocks reached the top. Play again to beat your score.`;
  }

  function resetGame() {
    board = Array.from({ length: ROWS }, () => Array(COLUMNS).fill(null));
    bag = [];
    visualEffects.length = 0;
    score = 0;
    lines = 0;
    level = 1;
    heldType = null;
    canHold = true;
    dropElapsed = 0;
    nextType = drawFromBag();
    spawnNextPiece();
    updateHud();
    statusElement.textContent = `${playerName}, clear lines to score points.`;
  }

  function startGame() {
    if (!playerName) {
      playerName = sanitizePlayerName(playerNameInput.value);
      playerNameInput.value = playerName;
      if (!playerName) {
        playerNameInput.setCustomValidity('Enter your name to start.');
        playerNameInput.reportValidity();
        playerNameInput.focus();
        return;
      }
    }
    playerNameInput.setCustomValidity('');
    active = true;
    paused = false;
    gameOver = false;
    nameGroup.hidden = true;
    startButton.textContent = 'Start Game';
    overlay.classList.add('hidden');
    pauseButton.textContent = 'Pause';
    resetGame();
    cancelAnimationFrame(animationId);
    lastFrameTime = performance.now();
    animationId = requestAnimationFrame(frame);
    canvas.focus();
  }

  function showPauseOverlay() {
    overlayTitle.textContent = 'Game Paused';
    overlayMessage.textContent = 'Take a break. Resume when you are ready.';
    nameGroup.hidden = true;
    startButton.textContent = 'Resume';
    pauseButton.textContent = 'Resume';
    overlay.classList.remove('hidden');
  }

  function pauseGame() {
    if (!active || paused) return;
    paused = true;
    cancelAnimationFrame(animationId);
    showPauseOverlay();
    statusElement.textContent = 'Game paused.';
  }

  function resumeGame() {
    if (!active || !paused) return;
    paused = false;
    overlay.classList.add('hidden');
    pauseButton.textContent = 'Pause';
    statusElement.textContent = `${playerName}, game resumed.`;
    lastFrameTime = performance.now();
    animationId = requestAnimationFrame(frame);
    canvas.focus();
  }

  function frame(timestamp) {
    if (!active || paused) return;
    const elapsed = Math.min(timestamp - lastFrameTime, 100);
    lastFrameTime = timestamp;
    dropElapsed += elapsed;
    if (dropElapsed >= dropInterval()) {
      dropElapsed = 0;
      stepDown();
    }
    draw();
    animationId = requestAnimationFrame(frame);
  }

  function performControl(action) {
    if (action === 'pause') {
      if (paused) resumeGame();
      else pauseGame();
      return;
    }
    if (!active || paused) return;
    if (action === 'left') {
      movePiece(-1, 0);
      draw();
    } else if (action === 'right') {
      movePiece(1, 0);
      draw();
    } else if (action === 'down') {
      stepDown(true);
    } else if (action === 'rotate') {
      rotatePiece();
    } else if (action === 'drop') {
      hardDrop();
    } else if (action === 'hold') {
      holdPiece();
    }
  }

  startButton.addEventListener('click', () => {
    if (paused) resumeGame();
    else startGame();
  });
  playerNameInput.addEventListener('input', () => playerNameInput.setCustomValidity(''));
  playerNameInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      startGame();
    }
  });
  document.querySelectorAll('[data-tetris-control]').forEach((button) => {
    button.addEventListener('click', () => performControl(button.dataset.tetrisControl));
  });
  let touchStart = null;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || !active || paused) return;
    event.preventDefault();
    touchStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (event.pointerType !== 'touch' || !touchStart || event.pointerId !== touchStart.pointerId) return;
    event.preventDefault();
    const deltaX = event.clientX - touchStart.x;
    const deltaY = event.clientY - touchStart.y;
    touchStart = null;

    if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 24) {
      performControl('rotate');
    } else if (Math.abs(deltaX) > Math.abs(deltaY)) {
      const moves = Math.min(4, Math.max(1, Math.floor(Math.abs(deltaX) / 60)));
      for (let move = 0; move < moves; move += 1) performControl(deltaX < 0 ? 'left' : 'right');
    } else if (deltaY > 0) {
      const moves = Math.min(4, Math.max(1, Math.floor(deltaY / 70)));
      for (let move = 0; move < moves; move += 1) performControl('down');
    } else {
      performControl('drop');
    }
  });
  canvas.addEventListener('pointercancel', () => {
    touchStart = null;
  });
  document.addEventListener('keydown', (event) => {
    if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]')) return;
    const keyActions = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowDown: 'down',
      ArrowUp: 'rotate',
      x: 'rotate',
      X: 'rotate',
      z: 'rotateReverse',
      Z: 'rotateReverse',
      c: 'hold',
      C: 'hold',
      ' ': 'drop',
      p: 'pause',
      P: 'pause',
      Escape: 'pause'
    };
    const action = keyActions[event.key];
    if (!action) return;
    event.preventDefault();
    if (['drop', 'rotate', 'rotateReverse', 'hold', 'pause'].includes(action) && event.repeat) return;
    if (action === 'rotateReverse') rotatePiece(-1);
    else performControl(action);
  });

  GameScores.render(recordsElement, GAME_KEY);
  updateHud();
  draw();
})();
