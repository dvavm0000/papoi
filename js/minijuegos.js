/* =========================================================
   minijuegos - 1. barra controlada con el dedo y pelota rebotando
   ========================================================= */
(function initMinijuegosModule() {
  const containerEl = document.getElementById("intro-minigame");
  const canvasEl = document.getElementById("paddle-canvas");
  const scoreEl = document.getElementById("paddle-score");
  const hintEl = document.getElementById("paddle-hint");
  const targetEl = document.getElementById("paddle-target");
  const slotsEl = document.getElementById("minigame-slots");
  const playEl = document.getElementById("minigame-play");
  const playHostEl = document.getElementById("minigame-play-host");
  const slotPaddleBtn = document.getElementById("slot-paddle");
  const backBtn = document.getElementById("minigame-back");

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
  let isGameOver = false;
  let baseSpeed = 130;
  let onGameOverCallback = null;

  // Dificultad: la velocidad sube un 7% por cada toque, hasta 2.6 veces la inicial
  const SPEED_STEP = 0.07;
  const MAX_SPEED_FACTOR = 2.6;
  const speedForScore = (s) => baseSpeed * Math.min(1 + s * SPEED_STEP, MAX_SPEED_FACTOR);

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
    isGameOver = false;
    isPointerDown = false;

    if (scoreEl) scoreEl.textContent = "0";
    if (hintEl) hintEl.textContent = "Mantén el dedo para mover la barra";

    syncCanvasSize();
    paddle.x = (width - paddle.w) / 2;
    ball.x = width * 0.5;
    ball.y = Math.min(34, height * 0.28);

    const dirX = Math.random() < 0.5 ? -1 : 1;
    baseSpeed = Math.max(110, Math.min(165, Math.min(width, height) * 0.92));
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
    if (isGameOver) {
      restartPaddleMinigame();
      return;
    }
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
      const bounceAngle = clampedOffset * 0.85; // radianes desde la vertical

      score += 1;
      const speed = speedForScore(score);

      ball.vx = Math.sin(bounceAngle) * speed;
      ball.vy = -Math.max(baseSpeed * 0.6, Math.cos(bounceAngle) * speed);

      if (scoreEl) scoreEl.textContent = String(score);
      if (onScoreChangeCallback) onScoreChangeCallback(score);
    }

    // Perder: la pelota se escapa por abajo (solo con las paredes activas;
    // con paredes desactivadas se mantiene el "bug" de la intro)
    if (wallsCollisionEnabled && !isGameOver && ball.y - ball.r > height) {
      handleGameOver();
      return;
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
    if (ctx.roundRect) {
      ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 4);
    } else {
      ctx.rect(paddle.x, paddle.y, paddle.w, paddle.h);
    }
    ctx.fill();

    // Pelota rebotando
    ctx.fillStyle = "#d93848";
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();

    if (isGameOver) {
      ctx.fillStyle = "rgba(19, 56, 82, 0.82)";
      ctx.font = "700 18px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("¡Perdiste!", width / 2, height / 2 - 8);
      ctx.font = "600 12px sans-serif";
      ctx.fillText("Toca para reintentar", width / 2, height / 2 + 14);
    }
  }

  function handleGameOver() {
    isGameOver = true;
    isRunning = false;
    isPointerDown = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (hintEl) hintEl.textContent = "¡Perdiste! Toca para reintentar";
    drawScene();
    if (onGameOverCallback) onGameOverCallback(score);
  }

  function loop(now) {
    if (!isRunning) return;
    const dt = Math.min((now - lastNow) / 1000, 0.05);
    lastNow = now;

    stepPhysics(dt);
    if (!isRunning) return; // terminó la partida dentro de stepPhysics
    drawScene();

    rafId = requestAnimationFrame(loop);
  }

  function restartPaddleMinigame() {
    stopPaddleMinigame();
    resetGameState();
    isRunning = true;
    lastNow = performance.now();
    drawScene();
    rafId = requestAnimationFrame(loop);
  }

  function startPaddleMinigame({
    onScoreChange = null,
    onBallEscaped = null,
    onGameOver = null,
    showTarget = true
  } = {}) {
    stopPaddleMinigame();
    onScoreChangeCallback = onScoreChange;
    onBallEscapedCallback = onBallEscaped;
    onGameOverCallback = onGameOver;
    if (targetEl) targetEl.hidden = !showTarget;
    containerEl.hidden = false;

    restartPaddleMinigame();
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

  // --- Integración con el menú de la estatua ---
  function showMenuList() {
    hidePaddleMinigame();
    if (playEl) playEl.hidden = true;
    if (slotsEl) slotsEl.hidden = false;
  }

  function playPaddleFromMenu() {
    if (!playEl || !playHostEl) return;
    if (slotsEl) slotsEl.hidden = true;
    playEl.hidden = false;
    playHostEl.appendChild(containerEl); // el minijuego se muestra dentro del menú
    startPaddleMinigame({ showTarget: false });
  }

  if (slotPaddleBtn) slotPaddleBtn.addEventListener("click", playPaddleFromMenu);
  if (backBtn) backBtn.addEventListener("click", showMenuList);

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
    showMenuList,
    getScore: () => score
  };
})();