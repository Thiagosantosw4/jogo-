(function () {
  'use strict';

  const HIGHSCORE_KEY = 'barrel_run_highscore';
  const LOGICAL_HEIGHT = 480;
  const GROUND_Y = 385;
  const PLAYER_X = 95;
  const PLAYER_W = 36;
  const PLAYER_H = 68;

  const BASE_SPEED = 500;
  const MAX_SPEED = 1150;
  const SPEED_ACCEL = 22;
  const LEVEL_SCORE_STEP = 300;
  const LEVEL_SPEED_BONUS = 42;
  const SURGE_SPEED_BONUS = 135;
  const GRAVITY = 2350;
  const JUMP_VEL = -805;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const highscoreEl = document.getElementById('highscore');
  const startScreen = document.getElementById('start-screen');
  const gameoverScreen = document.getElementById('gameover-screen');
  const startBtn = document.getElementById('start-btn');
  const restartBtn = document.getElementById('restart-btn');
  const finalScoreEl = document.getElementById('final-score');
  const finalHighscoreEl = document.getElementById('final-highscore');

  let viewW = 900;
  let highScore = 0;
  try {
    highScore = Number(localStorage.getItem(HIGHSCORE_KEY) || 0);
  } catch (e) {
    highScore = 0;
  }
  highscoreEl.textContent = String(highScore);

  let gameState = 'ready'; // 'ready' | 'playing' | 'gameover'
  let speed = BASE_SPEED;
  let score = 0;
  let difficultyLevel = 0;
  let surgeTimer = 0;
  let nextSurgeIn = 10;
  let playerY = 0; // offset above ground (<= 0)
  let velocityY = 0;
  let isGrounded = true;
  let runPhase = 0;
  let groundOffset = 0;
  let nextBarrelIn = 420;

  const barrels = [];
  const clouds = [];
  const buildings = [];

  function initScenery() {
    clouds.length = 0;
    for (let i = 0; i < 6; i++) {
      clouds.push({
        x: i * 240 + Math.random() * 120,
        y: 45 + Math.random() * 110,
        scale: 0.75 + Math.random() * 0.55
      });
    }

    buildings.length = 0;
    let bx = 0;
    const palette = ['#64748b', '#475569', '#94a3b8', '#526075'];
    for (let i = 0; i < 20; i++) {
      const w = 52 + Math.floor(Math.random() * 48);
      const h = 85 + Math.floor(Math.random() * 140);
      buildings.push({
        x: bx,
        w: w,
        h: h,
        color: palette[i % palette.length]
      });
      bx += w + 8;
    }
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = window.innerWidth;
    const ch = window.innerHeight;
    viewW = Math.max(460, Math.round(LOGICAL_HEIGHT * (cw / ch)));
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    ctx.setTransform(canvas.width / viewW, 0, 0, canvas.height / LOGICAL_HEIGHT, 0, 0);
  }

  function resetGame() {
    speed = BASE_SPEED;
    score = 0;
    difficultyLevel = 0;
    surgeTimer = 0;
    nextSurgeIn = 10;
    playerY = 0;
    velocityY = 0;
    isGrounded = true;
    runPhase = 0;
    barrels.length = 0;
    nextBarrelIn = viewW * 0.55;
    scoreEl.textContent = '0';
  }

  function startGame() {
    resetGame();
    gameState = 'playing';
    startScreen.classList.add('hidden');
    gameoverScreen.classList.add('hidden');
  }

  function triggerGameOver() {
    gameState = 'gameover';
    const finalScore = Math.floor(score);
    if (finalScore > highScore) {
      highScore = finalScore;
      try {
        localStorage.setItem(HIGHSCORE_KEY, String(highScore));
      } catch (e) {}
      highscoreEl.textContent = String(highScore);
    }
    finalScoreEl.textContent = String(finalScore);
    finalHighscoreEl.textContent = String(highScore);
    gameoverScreen.classList.remove('hidden');
  }

  function jump() {
    if (gameState !== 'playing' || !isGrounded) return;
    velocityY = JUMP_VEL;
    isGrounded = false;
  }

  // Input handlers
  window.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      if (gameState === 'ready' || gameState === 'gameover') {
        startGame();
      } else {
        jump();
      }
    }
  });

  canvas.addEventListener('pointerdown', function (e) {
    if (gameState === 'playing') {
      e.preventDefault();
      jump();
    }
  });

  startBtn.addEventListener('click', startGame);
  restartBtn.addEventListener('click', startGame);
  window.addEventListener('resize', resize);

  // Drawing helpers
  function drawSky() {
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, '#60a5fa');
    grad.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, viewW, GROUND_Y);
  }

  function drawCloud(c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.arc(20, -6, 22, 0, Math.PI * 2);
    ctx.arc(42, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBuildings() {
    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      if (b.x + b.w < -20 || b.x > viewW + 20) continue;
      const top = GROUND_Y - b.h;
      ctx.fillStyle = b.color;
      ctx.fillRect(b.x, top, b.w, b.h);

      ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
      for (let wy = top + 14; wy < GROUND_Y - 18; wy += 22) {
        for (let wx = b.x + 10; wx < b.x + b.w - 14; wx += 16) {
          ctx.fillRect(wx, wy, 7, 10);
        }
      }
    }
  }

  function drawGround() {
    ctx.fillStyle = '#4d7c0f';
    ctx.fillRect(0, GROUND_Y, viewW, 10);

    ctx.fillStyle = '#334155';
    ctx.fillRect(0, GROUND_Y + 10, viewW, LOGICAL_HEIGHT - GROUND_Y - 10);

    ctx.fillStyle = '#cbd5e1';
    const dashStep = 70;
    const offset = groundOffset % dashStep;
    for (let x = -offset; x < viewW; x += dashStep) {
      ctx.fillRect(x, GROUND_Y + 42, 34, 5);
    }
  }

  function drawBarrel(b) {
    const x = b.x;
    const y = GROUND_Y - b.h;
    const w = b.w;
    const h = b.h;

    // Ground shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.5, GROUND_Y + 4, w * 0.48, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Barrel wooden body
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 9);
    ctx.fill();

    // Highlight plank
    ctx.fillStyle = '#b45309';
    ctx.fillRect(x + 6, y + 4, w * 0.34, h - 8);

    // Vertical stave lines
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.35, y + 3);
    ctx.lineTo(x + w * 0.35, y + h - 3);
    ctx.moveTo(x + w * 0.68, y + 3);
    ctx.lineTo(x + w * 0.68, y + h - 3);
    ctx.stroke();

    // Metal hoops
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 1, y + 9, w + 2, 7);
    ctx.fillRect(x - 1, y + h - 16, w + 2, 7);
  }

  function drawPlayer() {
    const footY = GROUND_Y + playerY;
    const cx = PLAYER_X + PLAYER_W * 0.5;

    // Shadow on ground
    const jumpFactor = Math.max(0.35, 1 + playerY / 180);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, GROUND_Y + 4, 18 * jumpFactor, 5 * jumpFactor, 0, 0, Math.PI * 2);
    ctx.fill();

    const legSwing = !isGrounded ? 0.55 : (gameState === 'playing' ? Math.sin(runPhase) * 0.65 : 0);
    const armSwing = !isGrounded ? -0.75 : (gameState === 'playing' ? -Math.sin(runPhase) * 0.65 : 0);
    const bob = isGrounded && gameState === 'playing' ? Math.abs(Math.cos(runPhase)) * 3 : 0;

    ctx.save();
    ctx.translate(cx, footY - bob);

    // Back arm
    ctx.save();
    ctx.translate(0, -44);
    ctx.rotate(-armSwing);
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(-4, 0, 8, 22, 4);
    ctx.fill();
    ctx.restore();

    // Back leg
    ctx.save();
    ctx.translate(0, -24);
    ctx.rotate(-legSwing);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-5, 0, 10, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-5, 19, 13, 5);
    ctx.restore();

    // Torso
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.roundRect(-10, -48, 20, 26, 6);
    ctx.fill();

    // Front leg
    ctx.save();
    ctx.translate(0, -24);
    ctx.rotate(legSwing);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-5, 0, 10, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-5, 19, 13, 5);
    ctx.restore();

    // Front arm
    ctx.save();
    ctx.translate(0, -44);
    ctx.rotate(armSwing);
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.roundRect(-4, 0, 8, 22, 4);
    ctx.fill();
    ctx.restore();

    // Head
    ctx.fillStyle = '#fdba74';
    ctx.beginPath();
    ctx.arc(1, -58, 10, 0, Math.PI * 2);
    ctx.fill();

    // Cap
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(1, -61, 10, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(1, -62, 14, 4);

    // Eye
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(5, -59, 3, 3);

    ctx.restore();
  }

  function createBarrelSpec(allowTall) {
    const roll = Math.random();
    if (allowTall && roll < 0.34) {
      return { w: 40 + Math.floor(Math.random() * 5), h: 66 + Math.floor(Math.random() * 11) };
    }
    if (roll < 0.66) {
      return { w: 38 + Math.floor(Math.random() * 5), h: 50 + Math.floor(Math.random() * 9) };
    }
    return { w: 36 + Math.floor(Math.random() * 5), h: 38 + Math.floor(Math.random() * 7) };
  }

  function update(dt) {
    if (gameState !== 'playing') return;

    const accelMult = score >= 3000 ? 1.65 : (score >= 1000 ? 1.35 : 1);
    speed = Math.min(MAX_SPEED, speed + SPEED_ACCEL * accelMult * dt);
    score += speed * dt * 0.04;

    const newLevel = Math.floor(score / LEVEL_SCORE_STEP);
    if (newLevel > difficultyLevel) {
      speed = Math.min(MAX_SPEED, speed + (newLevel - difficultyLevel) * LEVEL_SPEED_BONUS);
      difficultyLevel = newLevel;
    }

    // Periodic speed surges
    if (surgeTimer > 0) {
      surgeTimer = Math.max(0, surgeTimer - dt);
    } else if (score >= 450) {
      nextSurgeIn -= dt;
      if (nextSurgeIn <= 0) {
        surgeTimer = 3.2 + Math.random() * 1.2;
        const cooldown = score >= 3000 ? 7 : (score >= 1000 ? 9.5 : 12.5);
        nextSurgeIn = cooldown + Math.random() * 4;
      }
    }

    const effectiveSpeed = Math.min(MAX_SPEED, speed + (surgeTimer > 0 ? SURGE_SPEED_BONUS : 0));
    scoreEl.textContent = String(Math.floor(score));

    groundOffset += effectiveSpeed * dt;
    runPhase += dt * effectiveSpeed * 0.032;

    if (!isGrounded) {
      velocityY += GRAVITY * dt;
      playerY += velocityY * dt;
      if (playerY >= 0) {
        playerY = 0;
        velocityY = 0;
        isGrounded = true;
      }
    }

    // Parallax clouds
    for (let i = 0; i < clouds.length; i++) {
      clouds[i].x -= effectiveSpeed * 0.12 * dt;
      if (clouds[i].x < -120) {
        clouds[i].x = viewW + 80 + Math.random() * 140;
        clouds[i].y = 45 + Math.random() * 110;
      }
    }

    // Parallax buildings
    let maxRight = 0;
    for (let i = 0; i < buildings.length; i++) {
      buildings[i].x -= effectiveSpeed * 0.25 * dt;
      const right = buildings[i].x + buildings[i].w;
      if (right > maxRight) maxRight = right;
    }
    for (let i = 0; i < buildings.length; i++) {
      if (buildings[i].x + buildings[i].w < -20) {
        buildings[i].x = maxRight + 8;
        maxRight = buildings[i].x + buildings[i].w;
      }
    }

    // Spawn barrels
    nextBarrelIn -= effectiveSpeed * dt;
    if (nextBarrelIn <= 0) {
      const diff1k = Math.min(1, score / 1000);
      const diff3k = Math.min(1, Math.max(0, score - 1000) / 2000);
      const baseX = viewW + 30;
      let count = 1;

      if (score >= 900 && effectiveSpeed >= 620 && Math.random() < 0.16 + diff3k * 0.22) {
        count = 3;
      } else if (score >= 120 && Math.random() < 0.22 + diff1k * 0.20 + diff3k * 0.12) {
        count = 2;
      }

      let cursorX = baseX;
      let lastWidth = 0;
      const allowTallInCluster = count < 3;
      for (let c = 0; c < count; c++) {
        const spec = createBarrelSpec(allowTallInCluster && (count === 1 || score >= 300));
        barrels.push({ x: cursorX, w: spec.w, h: spec.h });
        lastWidth = spec.w;
        if (c < count - 1) {
          cursorX += spec.w + (count === 3 ? 5 : 7 + Math.floor(Math.random() * 5));
        }
      }

      const clusterSpan = (cursorX + lastWidth) - baseX;
      let reactionTime;
      if (score >= 3000) {
        reactionTime = 0.065 + Math.random() * 0.025;
      } else if (score >= 1000) {
        reactionTime = 0.15 - diff3k * 0.075;
      } else {
        reactionTime = 0.30 - diff1k * 0.15;
      }

      const minGap = effectiveSpeed * (0.70 + reactionTime);
      const maxExtra = score >= 3000 ? 60 : (score >= 1000 ? 110 - diff3k * 45 : 175 - diff1k * 65);
      const isRapidChain = score >= 300 && Math.random() < (score >= 3000 ? 0.55 : 0.25 + diff1k * 0.18 + diff3k * 0.12);
      const gapOffset = isRapidChain ? Math.random() * 28 : Math.random() * maxExtra;

      nextBarrelIn = clusterSpan + minGap + gapOffset;
    }

    // Move barrels & check collisions
    const pLeft = PLAYER_X + 9;
    const pRight = PLAYER_X + PLAYER_W - 9;
    const pBottom = GROUND_Y + playerY - 4;
    const pTop = GROUND_Y + playerY - PLAYER_H + 10;

    for (let i = barrels.length - 1; i >= 0; i--) {
      const b = barrels[i];
      b.x -= effectiveSpeed * dt;
      if (b.x + b.w < -40) {
        barrels.splice(i, 1);
        continue;
      }

      const bLeft = b.x + 6;
      const bRight = b.x + b.w - 6;
      const bTop = GROUND_Y - b.h + 6;
      const bBottom = GROUND_Y;

      if (pRight > bLeft && pLeft < bRight && pBottom > bTop && pTop < bBottom) {
        triggerGameOver();
        break;
      }
    }
  }

  function render() {
    drawSky();
    for (let i = 0; i < clouds.length; i++) {
      drawCloud(clouds[i]);
    }
    drawBuildings();
    drawGround();
    for (let i = 0; i < barrels.length; i++) {
      drawBarrel(barrels[i]);
    }
    drawPlayer();
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  initScenery();
  resize();
  requestAnimationFrame(loop);
})();
