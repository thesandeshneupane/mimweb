(() => {
  'use strict';

  const LANDSCAPE_BREAKPOINT = 900;
  let orientation = window.innerWidth >= LANDSCAPE_BREAKPOINT ? 'landscape' : 'portrait';
  let tableWidth = orientation === 'landscape' ? 800 : 600;
  let tableHeight = orientation === 'landscape' ? 600 : 800;
  const WALL = 24;
  const GOAL_WIDTH = 210;
  const PUCK_RADIUS = 13;
  const PADDLE_RADIUS = 38;
  const WINNING_SCORE = 3;

  const form = document.getElementById('airHockeyForm');
  const setup = form;
  const playerOneInput = document.getElementById('airHockeyPlayerOne');
  const playerTwoInput = document.getElementById('airHockeyPlayerTwo');
  const playerTwoGroup = document.getElementById('airHockeyPlayerTwoGroup');
  const difficultyGroup = document.getElementById('airHockeyDifficultyGroup');
  const modeButtons = document.querySelectorAll('[data-airhockey-mode]');
  const difficultyButtons = document.querySelectorAll('[data-airhockey-difficulty]');
  const gameArea = document.getElementById('airHockeyGameArea');
  const canvas = document.getElementById('airHockeyCanvas');
  const status = document.getElementById('airHockeyStatus');
  const actions = document.getElementById('airHockeyActions');
  const playAgainButton = document.getElementById('airHockeyPlayAgain');
  const playerLabels = [
    document.getElementById('airHockeyPlayerOneLabel'),
    document.getElementById('airHockeyPlayerTwoLabel')
  ];
  const scoreLabels = [
    document.getElementById('airHockeyPlayerOneScore'),
    document.getElementById('airHockeyPlayerTwoScore')
  ];
  const context = canvas.getContext('2d');
  let gameMode = 'multiplayer';
  let botDifficulty = 'easy';
  canvas.dataset.orientation = orientation;

  if (!context) {
    console.error('Air Hockey could not start because 2D canvas is unavailable.');
    status.textContent = 'This browser does not support the Air Hockey game board.';
    form.querySelector('button[type="submit"]').disabled = true;
    return;
  }

  const players = [
    { name: 'Player 1', score: 0, x: 300, y: 160 },
    { name: 'Player 2', score: 0, x: 300, y: 640 }
  ];
  const keysDown = new Set();
  const pointerPlayers = new Map();
  const puck = { x: tableWidth / 2, y: tableHeight / 2, vx: 0, vy: 0 };

  let running = false;
  let serveDelay = 0;
  let serveDirection = 1;
  let previousFrame = 0;
  let animationFrame = 0;

  function sanitizeName(value, fallback) {
    const name = String(value ?? '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/[<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 18);
    return name || fallback;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function moveTowards(current, target, distance) {
    return current + clamp(target - current, -distance, distance);
  }

  function reflectedPosition(position, min, max) {
    const span = max - min;
    if (span <= 0) return min;
    const period = span * 2;
    const offset = ((position - min) % period + period) % period;
    return min + (offset <= span ? offset : period - offset);
  }

  function resetPlayerPositions() {
    if (orientation === 'landscape') {
      players[0].x = 150;
      players[0].y = tableHeight / 2;
      players[1].x = tableWidth - 150;
      players[1].y = tableHeight / 2;
      return;
    }

    players[0].x = tableWidth / 2;
    players[0].y = 160;
    players[1].x = tableWidth / 2;
    players[1].y = tableHeight - 160;
  }

  function syncOrientation() {
    const nextOrientation = window.innerWidth >= LANDSCAPE_BREAKPOINT ? 'landscape' : 'portrait';
    if (nextOrientation !== orientation) {
      orientation = nextOrientation;
      tableWidth = orientation === 'landscape' ? 800 : 600;
      tableHeight = orientation === 'landscape' ? 600 : 800;
      canvas.dataset.orientation = orientation;
      resetPlayerPositions();
      resetServe(serveDirection);
      if (running) status.textContent = 'Table resized. A new serve is coming.';
    }
    resizeCanvas();
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * pixelRatio);
    canvas.height = Math.round(rect.height * pixelRatio);
    context.setTransform(canvas.width / tableWidth, 0, 0, canvas.height / tableHeight, 0, 0);
    draw();
  }

  function updateModeUI() {
    const againstBot = gameMode === 'single';
    playerTwoGroup.classList.toggle('hidden', againstBot);
    difficultyGroup.classList.toggle('hidden', !againstBot);
    modeButtons.forEach((button) => {
      const active = button.dataset.airhockeyMode === gameMode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function updateScoreboard() {
    players.forEach((player, index) => {
      playerLabels[index].textContent = player.name;
      scoreLabels[index].textContent = String(player.score);
    });
  }

  function resetServe(direction) {
    puck.x = tableWidth / 2;
    puck.y = tableHeight / 2;
    puck.vx = 0;
    puck.vy = 0;
    serveDirection = direction;
    serveDelay = 0.8;
  }

  function startMatch() {
    syncOrientation();
    players[0].name = sanitizeName(playerOneInput.value, 'Player 1');
    players[1].name = gameMode === 'single'
      ? 'Bot'
      : sanitizeName(playerTwoInput.value, 'Player 2');
    playerOneInput.value = players[0].name;
    if (gameMode !== 'single') playerTwoInput.value = players[1].name;
    players.forEach((player) => { player.score = 0; });
    resetPlayerPositions();
    keysDown.clear();
    pointerPlayers.clear();
    actions.classList.add('hidden');
    setup.classList.add('hidden');
    gameArea.classList.remove('hidden');
    status.textContent = `First to ${WINNING_SCORE} goals wins.`;
    updateScoreboard();
    resetServe(1);
    running = true;
    previousFrame = 0;
    resizeCanvas();
    canvas.focus();
    animationFrame = requestAnimationFrame(gameLoop);
  }

  function drawCircle(x, y, radius, fill, stroke) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fillStyle = fill;
    context.fill();
    if (stroke) {
      context.lineWidth = 3;
      context.strokeStyle = stroke;
      context.stroke();
    }
  }

  function drawTable() {
    const isLight = document.body.dataset.theme === 'light';
    const outer = isLight ? '#e2e8f0' : '#0b1120';
    const field = isLight ? '#ffffff' : '#172033';
    const line = isLight ? '#94a3b8' : '#64748b';
    const rail = isLight ? '#475569' : '#38bdf8';
    const goal = isLight ? '#cbd5e1' : '#164e63';

    context.clearRect(0, 0, tableWidth, tableHeight);
    context.fillStyle = outer;
    context.fillRect(0, 0, tableWidth, tableHeight);
    context.fillStyle = field;
    context.fillRect(WALL, WALL, tableWidth - WALL * 2, tableHeight - WALL * 2);

    context.fillStyle = goal;
    context.strokeStyle = rail;
    context.lineWidth = 5;
    context.beginPath();
    if (orientation === 'landscape') {
      context.fillRect(0, (tableHeight - GOAL_WIDTH) / 2, WALL, GOAL_WIDTH);
      context.fillRect(tableWidth - WALL, (tableHeight - GOAL_WIDTH) / 2, WALL, GOAL_WIDTH);
      context.moveTo(WALL, WALL);
      context.lineTo(tableWidth - WALL, WALL);
      context.moveTo(WALL, tableHeight - WALL);
      context.lineTo(tableWidth - WALL, tableHeight - WALL);
      context.moveTo(WALL, WALL);
      context.lineTo(WALL, (tableHeight - GOAL_WIDTH) / 2);
      context.moveTo(WALL, (tableHeight + GOAL_WIDTH) / 2);
      context.lineTo(WALL, tableHeight - WALL);
      context.moveTo(tableWidth - WALL, WALL);
      context.lineTo(tableWidth - WALL, (tableHeight - GOAL_WIDTH) / 2);
      context.moveTo(tableWidth - WALL, (tableHeight + GOAL_WIDTH) / 2);
      context.lineTo(tableWidth - WALL, tableHeight - WALL);
    } else {
      context.fillRect((tableWidth - GOAL_WIDTH) / 2, 0, GOAL_WIDTH, WALL);
      context.fillRect((tableWidth - GOAL_WIDTH) / 2, tableHeight - WALL, GOAL_WIDTH, WALL);
      context.moveTo(WALL, WALL);
      context.lineTo(WALL, tableHeight - WALL);
      context.moveTo(tableWidth - WALL, WALL);
      context.lineTo(tableWidth - WALL, tableHeight - WALL);
      context.moveTo(WALL, WALL);
      context.lineTo((tableWidth - GOAL_WIDTH) / 2, WALL);
      context.moveTo((tableWidth + GOAL_WIDTH) / 2, WALL);
      context.lineTo(tableWidth - WALL, WALL);
      context.moveTo(WALL, tableHeight - WALL);
      context.lineTo((tableWidth - GOAL_WIDTH) / 2, tableHeight - WALL);
      context.moveTo((tableWidth + GOAL_WIDTH) / 2, tableHeight - WALL);
      context.lineTo(tableWidth - WALL, tableHeight - WALL);
    }
    context.stroke();

    context.strokeStyle = line;
    context.lineWidth = 2;
    context.setLineDash([10, 12]);
    context.beginPath();
    if (orientation === 'landscape') {
      context.moveTo(tableWidth / 2, WALL);
      context.lineTo(tableWidth / 2, tableHeight - WALL);
    } else {
      context.moveTo(WALL, tableHeight / 2);
      context.lineTo(tableWidth - WALL, tableHeight / 2);
    }
    context.stroke();
    context.setLineDash([]);
    drawCircle(tableWidth / 2, tableHeight / 2, 74, 'transparent', line);
    drawCircle(tableWidth / 2, tableHeight / 2, 5, line);
  }

  function drawPaddle(player, color) {
    context.save();
    context.shadowColor = color;
    context.shadowBlur = 18;
    drawCircle(player.x, player.y, PADDLE_RADIUS, color);
    context.shadowBlur = 0;
    drawCircle(player.x, player.y, PADDLE_RADIUS * 0.58, 'rgba(255,255,255,0.22)');
    context.restore();
  }

  function draw() {
    drawTable();
    drawPaddle(players[0], '#fb7185');
    drawPaddle(players[1], '#60a5fa');
    context.save();
    context.shadowColor = document.body.dataset.theme === 'light' ? '#334155' : '#f8fafc';
    context.shadowBlur = 14;
    drawCircle(puck.x, puck.y, PUCK_RADIUS, document.body.dataset.theme === 'light' ? '#0f172a' : '#f8fafc');
    context.restore();

    if (serveDelay > 0) {
      context.fillStyle = document.body.dataset.theme === 'light' ? '#475569' : '#e2e8f0';
      context.font = '700 19px system-ui, sans-serif';
      context.textAlign = 'center';
      context.fillText('READY', tableWidth / 2, tableHeight / 2 - 28);
    }
  }

  function movePlayers(delta) {
    const mappings = [
      { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS' },
      { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }
    ];

    players.forEach((player, index) => {
      if (gameMode === 'single' && index === 1) {
        moveBot(player, delta);
        return;
      }

      const input = mappings[index];
      let horizontal = Number(keysDown.has(input.right)) - Number(keysDown.has(input.left));
      let vertical = Number(keysDown.has(input.down)) - Number(keysDown.has(input.up));
      const magnitude = Math.hypot(horizontal, vertical) || 1;
      horizontal /= magnitude;
      vertical /= magnitude;
      const step = 380 * delta;

      if (orientation === 'landscape') {
        const leftLimit = index === 0 ? WALL + PADDLE_RADIUS : tableWidth / 2 + PADDLE_RADIUS + 4;
        const rightLimit = index === 0 ? tableWidth / 2 - PADDLE_RADIUS - 4 : tableWidth - WALL - PADDLE_RADIUS;
        player.x = clamp(player.x + horizontal * step, leftLimit, rightLimit);
        player.y = clamp(player.y + vertical * step, WALL + PADDLE_RADIUS, tableHeight - WALL - PADDLE_RADIUS);
      } else {
        player.x = clamp(player.x + horizontal * step, WALL + PADDLE_RADIUS, tableWidth - WALL - PADDLE_RADIUS);
        const topLimit = tableHeight / 2 - PADDLE_RADIUS - 4;
        const bottomLimit = tableHeight / 2 + PADDLE_RADIUS + 4;
        player.y = index === 0
          ? clamp(player.y + vertical * step, WALL + PADDLE_RADIUS, topLimit)
          : clamp(player.y + vertical * step, bottomLimit, tableHeight - WALL - PADDLE_RADIUS);
      }
    });
  }

  function moveBot(bot, delta) {
    const skill = {
      easy: { speed: 190, error: 88 },
      medium: { speed: 330, error: 34 },
      hard: { speed: 520, error: 4 }
    }[botDifficulty];
    const landscape = orientation === 'landscape';
    const puckMovingTowardBot = landscape ? puck.vx > 0 : puck.vy > 0;
    const targetLine = landscape
      ? tableWidth - 150 - PADDLE_RADIUS - PUCK_RADIUS
      : tableHeight - 150 - PADDLE_RADIUS - PUCK_RADIUS;
    let target = landscape ? tableHeight / 2 : tableWidth / 2;

    if (puckMovingTowardBot) {
      if (landscape) {
        const timeToPaddle = (targetLine - puck.x) / puck.vx;
        if (timeToPaddle > 0) {
          target = reflectedPosition(
            puck.y + puck.vy * timeToPaddle,
            WALL + PUCK_RADIUS,
            tableHeight - WALL - PUCK_RADIUS
          );
        }
      } else {
        const timeToPaddle = (targetLine - puck.y) / puck.vy;
        if (timeToPaddle > 0) {
          target = reflectedPosition(
            puck.x + puck.vx * timeToPaddle,
            WALL + PUCK_RADIUS,
            tableWidth - WALL - PUCK_RADIUS
          );
        }
      }
    }

    target += Math.sin(performance.now() / 700) * skill.error;
    const step = skill.speed * delta;
    if (landscape) {
      bot.x = moveTowards(bot.x, tableWidth - 150, step);
      bot.y = moveTowards(
        bot.y,
        clamp(target, WALL + PADDLE_RADIUS, tableHeight - WALL - PADDLE_RADIUS),
        step
      );
    } else {
      bot.y = moveTowards(bot.y, tableHeight - 150, step);
      bot.x = moveTowards(
        bot.x,
        clamp(target, WALL + PADDLE_RADIUS, tableWidth - WALL - PADDLE_RADIUS),
        step
      );
    }
  }

  function collideWithPaddle(player, index) {
    const dx = puck.x - player.x;
    const dy = puck.y - player.y;
    const minimumDistance = PUCK_RADIUS + PADDLE_RADIUS;
    const distance = Math.hypot(dx, dy);
    if (distance >= minimumDistance) return;

    const normalX = distance ? dx / distance : 0;
    const normalY = distance ? dy / distance : (index === 0 ? 1 : -1);
    puck.x = player.x + normalX * minimumDistance;
    puck.y = player.y + normalY * minimumDistance;

    const impact = orientation === 'landscape'
      ? clamp((puck.y - player.y) / minimumDistance, -1, 1)
      : clamp((puck.x - player.x) / minimumDistance, -1, 1);
    const speed = clamp(Math.hypot(puck.vx, puck.vy) + 18, 270, 520);
    const impactVelocity = impact * speed * 0.82;
    const forwardVelocity = Math.sqrt(Math.max(0, speed * speed - impactVelocity * impactVelocity));
    if (orientation === 'landscape') {
      puck.vx = index === 0 ? forwardVelocity : -forwardVelocity;
      puck.vy = impactVelocity;
    } else {
      puck.vx = impactVelocity;
      puck.vy = index === 0 ? forwardVelocity : -forwardVelocity;
    }
  }

  function endMatch(winner) {
    running = false;
    keysDown.clear();
    pointerPlayers.clear();
    status.textContent = `${winner.name} wins!`;
    actions.classList.remove('hidden');
    draw();
  }

  function awardGoal(playerIndex) {
    const scorer = players[playerIndex];
    scorer.score += 1;
    updateScoreboard();
    if (scorer.score >= WINNING_SCORE) {
      endMatch(scorer);
      return;
    }
    status.textContent = `${scorer.name} scores!`;
    resetServe(playerIndex === 0 ? 1 : -1);
  }

  function updatePuck(delta) {
    if (serveDelay > 0) {
      serveDelay = Math.max(0, serveDelay - delta);
      if (serveDelay === 0) {
        const angle = (Math.random() - 0.5) * 0.72;
        const speed = 300;
        puck.vx = orientation === 'landscape'
          ? Math.cos(angle) * speed * serveDirection
          : Math.sin(angle) * speed;
        puck.vy = orientation === 'landscape'
          ? Math.sin(angle) * speed
          : Math.cos(angle) * speed * serveDirection;
        status.textContent = `First to ${WINNING_SCORE} goals wins.`;
      }
      return;
    }

    puck.x += puck.vx * delta;
    puck.y += puck.vy * delta;

    collideWithPaddle(players[0], 0);
    collideWithPaddle(players[1], 1);

    if (orientation === 'landscape') {
      const topRail = WALL + PUCK_RADIUS;
      const bottomRail = tableHeight - WALL - PUCK_RADIUS;
      if (puck.y < topRail) {
        puck.y = topRail;
        puck.vy = Math.abs(puck.vy);
      } else if (puck.y > bottomRail) {
        puck.y = bottomRail;
        puck.vy = -Math.abs(puck.vy);
      }

      const inGoal = Math.abs(puck.y - tableHeight / 2) <= GOAL_WIDTH / 2 - PUCK_RADIUS;
      if (puck.x < WALL + PUCK_RADIUS) {
        if (inGoal) {
          awardGoal(1);
          return;
        }
        puck.x = WALL + PUCK_RADIUS;
        puck.vx = Math.abs(puck.vx);
      } else if (puck.x > tableWidth - WALL - PUCK_RADIUS) {
        if (inGoal) {
          awardGoal(0);
          return;
        }
        puck.x = tableWidth - WALL - PUCK_RADIUS;
        puck.vx = -Math.abs(puck.vx);
      }
    } else {
      const leftRail = WALL + PUCK_RADIUS;
      const rightRail = tableWidth - WALL - PUCK_RADIUS;
      if (puck.x < leftRail) {
        puck.x = leftRail;
        puck.vx = Math.abs(puck.vx);
      } else if (puck.x > rightRail) {
        puck.x = rightRail;
        puck.vx = -Math.abs(puck.vx);
      }

      const inGoal = Math.abs(puck.x - tableWidth / 2) <= GOAL_WIDTH / 2 - PUCK_RADIUS;
      if (puck.y < WALL + PUCK_RADIUS) {
        if (inGoal) {
          awardGoal(1);
          return;
        }
        puck.y = WALL + PUCK_RADIUS;
        puck.vy = Math.abs(puck.vy);
      } else if (puck.y > tableHeight - WALL - PUCK_RADIUS) {
        if (inGoal) {
          awardGoal(0);
          return;
        }
        puck.y = tableHeight - WALL - PUCK_RADIUS;
        puck.vy = -Math.abs(puck.vy);
      }
    }
  }

  function gameLoop(timestamp) {
    if (!running) return;
    const delta = previousFrame ? Math.min((timestamp - previousFrame) / 1000, 0.04) : 0;
    previousFrame = timestamp;
    movePlayers(delta);
    updatePuck(delta);
    draw();
    if (running) animationFrame = requestAnimationFrame(gameLoop);
  }

  function pointOnTable(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * tableWidth,
      y: (event.clientY - rect.top) / rect.height * tableHeight
    };
  }

  function movePaddleTo(index, point) {
    const player = players[index];
    if (orientation === 'landscape') {
      const leftLimit = index === 0 ? WALL + PADDLE_RADIUS : tableWidth / 2 + PADDLE_RADIUS + 4;
      const rightLimit = index === 0 ? tableWidth / 2 - PADDLE_RADIUS - 4 : tableWidth - WALL - PADDLE_RADIUS;
      player.x = clamp(point.x, leftLimit, rightLimit);
      player.y = clamp(point.y, WALL + PADDLE_RADIUS, tableHeight - WALL - PADDLE_RADIUS);
    } else {
      player.x = clamp(point.x, WALL + PADDLE_RADIUS, tableWidth - WALL - PADDLE_RADIUS);
      player.y = index === 0
        ? clamp(point.y, WALL + PADDLE_RADIUS, tableHeight / 2 - PADDLE_RADIUS - 4)
        : clamp(point.y, tableHeight / 2 + PADDLE_RADIUS + 4, tableHeight - WALL - PADDLE_RADIUS);
    }
    draw();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    startMatch();
  });
  playAgainButton.addEventListener('click', startMatch);

  modeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      gameMode = button.dataset.airhockeyMode;
      updateModeUI();
    });
  });

  difficultyButtons.forEach((button) => {
    button.addEventListener('click', () => {
      botDifficulty = button.dataset.airhockeyDifficulty;
      difficultyButtons.forEach((difficultyButton) => {
        const active = difficultyButton === button;
        difficultyButton.classList.toggle('active', active);
        difficultyButton.setAttribute('aria-pressed', String(active));
      });
    });
  });

  window.addEventListener('keydown', (event) => {
    if (!running) return;
    const controls = gameMode === 'single'
      ? ['KeyW', 'KeyA', 'KeyS', 'KeyD']
      : ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    if (!controls.includes(event.code)) return;
    event.preventDefault();
    keysDown.add(event.code);
  });

  window.addEventListener('keyup', (event) => {
    keysDown.delete(event.code);
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (!running) return;
    event.preventDefault();
    const point = pointOnTable(event);
    const playerIndex = orientation === 'landscape'
      ? (point.x < tableWidth / 2 ? 0 : 1)
      : (point.y < tableHeight / 2 ? 0 : 1);
    if (gameMode === 'single' && playerIndex === 1) return;
    pointerPlayers.set(event.pointerId, playerIndex);
    movePaddleTo(playerIndex, point);
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    const playerIndex = pointerPlayers.get(event.pointerId);
    if (playerIndex === undefined) return;
    movePaddleTo(playerIndex, pointOnTable(event));
  });

  function releasePointer(event) {
    pointerPlayers.delete(event.pointerId);
  }
  canvas.addEventListener('pointerup', releasePointer);
  canvas.addEventListener('pointercancel', releasePointer);

  resetPlayerPositions();
  updateModeUI();
  window.addEventListener('resize', syncOrientation);

  const resizeObserver = new ResizeObserver(resizeCanvas);
  resizeObserver.observe(canvas);
  window.addEventListener('pagehide', () => {
    running = false;
    cancelAnimationFrame(animationFrame);
    resizeObserver.disconnect();
  }, { once: true });
})();
