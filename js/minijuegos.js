/* =========================================================
   minijuegos - 1. barra controlada con el dedo y pelota rebotando
   ========================================================= */
(function initMinijuegosModule() {
  const containerEl = document.getElementById("intro-minigame");
  const canvasEl = document.getElementById("paddle-canvas");
  const scoreEl = document.getElementById("paddle-score");
  const hintEl = document.getElementById("paddle-hint");

  if (!containerEl || !canvasEl) return;

  const ctx = canvasEl.getContext("2d");

  let rafId = null;
  let lastNow = 0;
  let isRunning = false;
  let isPointerDown = false;
  let wallsCollisionEnabled = true;
  let score = 0;
  let onScoreChangeCallback = null;
  let onBallEscapedCallback = null;
  let ballEscapedNotified = false;

  let width = 200;
  let height = 140;

  const paddle = {
    w: 52,
    h: 9,
    x: 74,
    y: 120
  };

  const ball = {
    x: 100,
    y: 45,
    r: 6,
    vx: 105,
    vy: 115
  };

  function syncCanvasSize() {
    const rect = canvasEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(120, Math.floor(rect.width));
    height = Math.max(90, Math.floor(rect.height));

    canvasEl.width = Math.floor(width * dpr);
    canvasEl.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    paddle.w = Math.max(42, Math.min(68, Math.round(width * 0.28)));
    paddle.h = 9;
    paddle.y = Math.max(paddle.h + 10, height - 16);
    paddle.x = Math.min(Math.max(0, paddle.x), Math.max(0, width - paddle.w));
  }

  function resetGameState() {
    score = 0;
    wallsCollisionEnabled = true;
    ballEscapedNotified = false;
    isPointerDown = false;

    if (scoreEl) scoreEl.textContent = "0";
    if (hintEl) hintEl.textContent = "Mantén el dedo para mover la barra";

    syncCanvasSize();
    paddle.x = (width - paddle.w) / 2;
    ball.x = width * 0.5;
    ball.y = Math.min(34, height * 0.28);

    const dirX = Math.random() < 0.5 ? -1 : 1;
    const baseSpeed = Math.max(110, Math.min(165, Math.min(width, height) * 0.92));
    ball.vx = dirX * baseSpeed * 0.85;
    ball.vy = baseSpeed;
  }

  function setWallsCollisionEnabled(enabled) {
    wallsCollisionEnabled = Boolean(enabled);
  }

  function movePaddleToClientX(clientX) {
    const rect = canvasEl.getBoundingClientRect();
    const localX = clientX - rect.left;
    paddle.x = Math.min(Math.max(0, localX - paddle.w / 2), Math.max(0, width - paddle.w));
  }

  function handlePointerDown(e) {
    e.preventDefault();
    e.stopPropagation();
    isPointerDown = true;
    if (canvasEl.setPointerCapture && e.pointerId !== undefined) {
      try {
        canvasEl.setPointerCapture(e.pointerId);
      } catch (_) {}
    }
    movePaddleToClientX(e.clientX);
  }

  function handlePointerMove(e) {
    if (!isPointerDown || !isRunning) return;
    e.preventDefault();
    e.stopPropagation();
    movePaddleToClientX(e.clientX);
  }

  function handlePointerUp(e) {
    if (!isPointerDown) return;
    e.preventDefault();
    e.stopPropagation();
    isPointerDown = false;
    if (canvasEl.releasePointerCapture && e.pointerId !== undefined) {
      try {
        canvasEl.releasePointerCapture(e.pointerId);
      } catch (_) {}
    }
  }

  function stepPhysics(dt) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    if (wallsCollisionEnabled) {
      if (ball.x - ball.r < 0) {
        ball.x = ball.r;
        ball.vx = Math.abs(ball.vx);
      } else if (ball.x + ball.r > width) {
        ball.x = width - ball.r;
        ball.vx = -Math.abs(ball.vx);
      }

      if (ball.y - ball.r < 0) {
        ball.y = ball.r;
        ball.vy = Math.abs(ball.vy);
      }

      if (ball.y + ball.r > height) {
        ball.y = height - ball.r;
        ball.vy = -Math.abs(ball.vy);
      }
    }

    // Colisión con la barra (solo cuando la pelota va hacia abajo)
    if (
      ball.vy > 0 &&
      ball.y + ball.r >= paddle.y &&
      ball.y - ball.r <= paddle.y + paddle.h &&
      ball.x + ball.r >= paddle.x &&
      ball.x - ball.r <= paddle.x + paddle.w
    ) {
      ball.y = paddle.y - ball.r;
      const hitOffset = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
      const clampedOffset = Math.max(-1, Math.min(1, hitOffset));
      const speed = Math.min(240, Math.hypot(ball.vx, ball.vy) * 1.03);
      const bounceAngle = clampedOffset * 0.85; // radianes desde la vertical

      ball.vx = Math.sin(bounceAngle) * speed;
      ball.vy = -Math.max(70, Math.cos(bounceAngle) * speed);

      score += 1;
      if (scoreEl) scoreEl.textContent = String(score);
      if (onScoreChangeCallback) onScoreChangeCallback(score);
    }

    // Si las paredes están desactivadas y la pelota sale del área, notificar una vez
    if (
      !wallsCollisionEnabled &&
      !ballEscapedNotified &&
      (ball.x + ball.r < -12 ||
        ball.x - ball.r > width + 12 ||
        ball.y + ball.r < -12 ||
        ball.y - ball.r > height + 12)
    ) {
      ballEscapedNotified = true;
      if (onBallEscapedCallback) onBallEscapedCallback();
    }
  }

  function drawScene() {
    ctx.clearRect(0, 0, width, height);

    // Barra controlada por el dedo
    ctx.fillStyle = "#133852";
    ctx.beginPath();
    ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 4);
    ctx.fill();

    // Pelota rebotando
    ctx.fillStyle = "#d93848";
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
  }

  function loop(now) {
    if (!isRunning) return;
    const dt = Math.min((now - lastNow) / 1000, 0.05);
    lastNow = now;

    stepPhysics(dt);
    drawScene();

    rafId = requestAnimationFrame(loop);
  }

  function startPaddleMinigame({ onScoreChange = null, onBallEscaped = null } = {}) {
    stopPaddleMinigame();
    onScoreChangeCallback = onScoreChange;
    onBallEscapedCallback = onBallEscaped;
    containerEl.hidden = false;

    resetGameState();
    isRunning = true;
    lastNow = performance.now();
    drawScene();
    rafId = requestAnimationFrame(loop);
  }

  function stopPaddleMinigame() {
    isRunning = false;
    isPointerDown = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function hidePaddleMinigame() {
    stopPaddleMinigame();
    containerEl.hidden = true;
  }

  canvasEl.addEventListener("pointerdown", handlePointerDown);
  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerup", handlePointerUp);
  window.addEventListener("pointercancel", handlePointerUp);
  containerEl.addEventListener("pointerdown", (e) => e.stopPropagation());

  window.MinijuegosModule = {
    startPaddleMinigame,
    stopPaddleMinigame,
    hidePaddleMinigame,
    setWallsCollisionEnabled,
    syncCanvasSize,
    getScore: () => score
  };
})();