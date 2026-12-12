/* =========================================================
   personaje, controles táctiles/teclado, interacción y bucle
   ========================================================= */
const SPRITE_PATH = "sprites/movimiento";

const IDLE_SPRITES = {
  down:  `${SPRITE_PATH}/adelante0.png`,
  up:    `${SPRITE_PATH}/atras0.png`,
  left:  `${SPRITE_PATH}/izquierda0.png`,
  right: `${SPRITE_PATH}/izquierda0.png`
};

const WALK_FRAMES = {
  down:  [1, 2, 3, 4].map((n) => `${SPRITE_PATH}/adelante${n}.png`),
  up:    [1, 2, 3, 4].map((n) => `${SPRITE_PATH}/atras${n}.png`),
  left:  [1, 2, 3, 4].map((n) => `${SPRITE_PATH}/izquierda${n}.png`),
  right: [1, 2, 3, 4].map((n) => `${SPRITE_PATH}/izquierda${n}.png`)
};

const actorEl = document.getElementById("character-actor");
const spriteEl = document.getElementById("character-sprite");
const interactBtn = document.getElementById("interact-btn");
const interactIconEl = document.getElementById("interact-icon");
const interactTextEl = document.getElementById("interact-text");
const dpadButtons = document.querySelectorAll(".dpad-btn[data-dir]");

const FRAME_MS = 125;
const DIR_PRIORITY = ["up", "down", "left", "right"];
const activeDirs = new Set();

let currentDir = null;
let lastFacingDir = "down";
let frameIndex = 0;
let lastFrameTime = 0;
let lastTickTime = performance.now();
let activeInteraction = null;
let canActFn = () => true;

let px = 0;
let py = 0;

function preloadAllAssets() {
  const esc = window.EscenarioModule;
  const intro = window.IntroModule;

  const unique = new Set([
    ...(intro ? intro.PEEK_FRAMES : []),
    ...(intro ? intro.WAVE_FRAMES : []),
    ...(intro ? intro.ABOVE_TALK_FRAMES : []),
    ...(intro ? intro.ALL_CHOICE_IMAGES : []),
    ...Object.values(IDLE_SPRITES),
    ...(esc ? Object.values(esc.FLOORS) : []),
    ...(esc ? [esc.STATUE_SPRITE, esc.BUSH_SPRITE] : []),
    ...Object.values(WALK_FRAMES).flat()
  ]);

  unique.forEach((src) => {
    const pre = new Image();
    pre.src = src;
  });
}

function distanceToRect(cx, cy, rx, ry, rw, rh) {
  const clampedX = Math.max(rx, Math.min(cx, rx + rw));
  const clampedY = Math.max(ry, Math.min(cy, ry + rh));
  return Math.hypot(cx - clampedX, cy - clampedY);
}

function updateNearbyInteraction() {
  const esc = window.EscenarioModule;
  const room = esc ? esc.ROOMS[esc.getCurrentRoomId()] : null;
  const { tileSize, actorSize } = esc.getMetrics();

  if (!canActFn() || !room || esc.isBlocked()) {
    activeInteraction = null;
    interactBtn.disabled = true;
    interactBtn.classList.remove("is-active");
    return;
  }

  const charCenterX = px + actorSize / 2;
  const charCenterY = py + actorSize / 2;
  const reach = tileSize * 1.15;

  const nearProp = (room.props || []).find((p) => {
    if (!p.interactType) return false;
    const rx = p.col * tileSize;
    const ry = p.row * tileSize;
    const rw = (p.w || 1) * tileSize;
    const rh = (p.h || 1) * tileSize;
    return distanceToRect(charCenterX, charCenterY, rx, ry, rw, rh) <= reach;
  });

  if (nearProp) {
    activeInteraction = { type: nearProp.interactType, prop: nearProp };
    interactIconEl.textContent = "✦";
    interactTextEl.textContent = "Minijuegos";
    interactBtn.disabled = false;
    interactBtn.classList.add("is-active");
    return;
  }

  const nearDoor = (room.doors || []).find((d) => {
    const rx = d.col * tileSize;
    const ry = d.row * tileSize;
    return distanceToRect(charCenterX, charCenterY, rx, ry, tileSize, tileSize) <= reach;
  });

  if (nearDoor) {
    activeInteraction = { type: "door", door: nearDoor };
    interactIconEl.textContent = "⤢";
    interactTextEl.textContent = "Entrar";
    interactBtn.disabled = false;
    interactBtn.classList.add("is-active");
    return;
  }

  activeInteraction = null;
  interactIconEl.textContent = "⤢";
  interactTextEl.textContent = "Entrar";
  interactBtn.disabled = true;
  interactBtn.classList.remove("is-active");
}

function applyVisualTransform() {
  actorEl.style.setProperty("--px", `${px}px`);
  actorEl.style.setProperty("--py", `${py}px`);
  updateNearbyInteraction();
}

function placeAtCell(col, row) {
  const { tileSize, actorSize } = window.EscenarioModule.getMetrics();
  px = col * tileSize + (tileSize - actorSize) / 2;
  py = row * tileSize + (tileSize - actorSize) / 2;
  applyVisualTransform();
}

function setIdlePose() {
  currentDir = null;
  frameIndex = 0;
  actorEl.dataset.facing = lastFacingDir === "right" ? "right" : "normal";

  const idleSrc = IDLE_SPRITES[lastFacingDir] || IDLE_SPRITES.down;
  if (spriteEl.getAttribute("src") !== idleSrc) {
    spriteEl.src = idleSrc;
  }
}

function setActiveDirection(dir) {
  const esc = window.EscenarioModule;
  if (!dir || !canActFn() || esc.isBlocked()) {
    setIdlePose();
    return;
  }

  const changed = currentDir !== dir;
  currentDir = dir;
  lastFacingDir = dir;
  actorEl.dataset.facing = dir === "right" ? "right" : "normal";

  if (changed) {
    frameIndex = 0;
    lastFrameTime = performance.now();
    spriteEl.src = WALK_FRAMES[dir][0];
  }
}

function refreshDirectionFromInput() {
  const esc = window.EscenarioModule;
  if (!canActFn() || activeDirs.size === 0 || esc.isBlocked()) {
    setIdlePose();
    return;
  }
  const chosen = DIR_PRIORITY.find((d) => activeDirs.has(d)) || null;
  setActiveDirection(chosen);
}

function moveWithCollision(dx, dy) {
  const esc = window.EscenarioModule;
  const { tileSize, actorSize } = esc.getMetrics();
  const boardPx = tileSize * esc.GRID_SIZE;
  const maxX = Math.max(0, boardPx - actorSize);
  const maxY = Math.max(0, boardPx - actorSize);

  const nextX = Math.min(Math.max(0, px + dx), maxX);
  if (!esc.collidesWithSolids(nextX, py, actorSize)) {
    px = nextX;
  }

  const nextY = Math.min(Math.max(0, py + dy), maxY);
  if (!esc.collidesWithSolids(px, nextY, actorSize)) {
    py = nextY;
  }

  applyVisualTransform();
}

function triggerCurrentInteraction() {
  const esc = window.EscenarioModule;
  if (!activeInteraction || !canActFn() || esc.isBlocked()) return;

  if (activeInteraction.type === "minigames") {
    esc.openMinigameMenu(() => {
      activeDirs.clear();
      setIdlePose();
      updateNearbyInteraction();
    });
  } else if (activeInteraction.type === "door") {
    esc.enterRoomWithFade(
      activeInteraction.door,
      () => {
        activeDirs.clear();
        setIdlePose();
        updateNearbyInteraction();
      },
      (door, finishedFade) => {
        if (!finishedFade) {
          placeAtCell(door.toCol, door.toRow);
        } else {
          updateNearbyInteraction();
        }
      }
    );
  }
}

function bindControls() {
  const esc = window.EscenarioModule;

  interactBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    triggerCurrentInteraction();
  });

  esc.minigameCloseBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    esc.closeMinigameMenu(updateNearbyInteraction);
  });

  esc.minigameModal.addEventListener("pointerdown", (e) => {
    if (e.target === esc.minigameModal) {
      esc.closeMinigameMenu(updateNearbyInteraction);
    }
  });

  dpadButtons.forEach((btn) => {
    const dir = btn.dataset.dir;

    const press = (e) => {
      e.preventDefault();
      if (!canActFn() || esc.isBlocked()) return;
      btn.classList.add("is-pressed");
      activeDirs.add(dir);
      refreshDirectionFromInput();
    };

    const release = (e) => {
      e.preventDefault();
      btn.classList.remove("is-pressed");
      activeDirs.delete(dir);
      refreshDirectionFromInput();
    };

    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
    btn.addEventListener("pointerleave", release);
  });

  window.addEventListener("keydown", (e) => {
    if (!canActFn()) {
      if ((e.key === "Enter" || e.key === " ") && window.IntroModule) {
        e.preventDefault();
        window.IntroModule.handleIntroTap();
      }
      return;
    }

    if (esc.minigameModal && !esc.minigameModal.hidden) {
      if (e.key === "Escape") {
        e.preventDefault();
        esc.closeMinigameMenu(updateNearbyInteraction);
      }
      return;
    }

    if (e.key === "e" || e.key === "E" || e.key === "Enter" || e.key === " ") {
      if (activeInteraction && !esc.isBlocked()) {
        e.preventDefault();
        triggerCurrentInteraction();
      }
      return;
    }

    const map = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right"
    };
    const dir = map[e.key];
    if (dir) {
      e.preventDefault();
      activeDirs.add(dir);
      refreshDirectionFromInput();
    }
  });

  window.addEventListener("keyup", (e) => {
    const map = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right"
    };
    const dir = map[e.key];
    if (dir) {
      activeDirs.delete(dir);
      refreshDirectionFromInput();
    }
  });
}

function gameLoop(now) {
  const dt = Math.min((now - lastTickTime) / 1000, 0.05);
  lastTickTime = now;

  const esc = window.EscenarioModule;
  const { tileSize } = esc.getMetrics();

  if (canActFn() && currentDir && !esc.isBlocked()) {
    const walkSpeed = tileSize * 4.5;
    let dx = 0;
    let dy = 0;
    if (currentDir === "up") dy = -walkSpeed * dt;
    if (currentDir === "down") dy = walkSpeed * dt;
    if (currentDir === "left") dx = -walkSpeed * dt;
    if (currentDir === "right") dx = walkSpeed * dt;

    moveWithCollision(dx, dy);

    if (now - lastFrameTime >= FRAME_MS) {
      lastFrameTime = now;
      const frames = WALK_FRAMES[currentDir];
      frameIndex = (frameIndex + 1) % frames.length;
      spriteEl.src = frames[frameIndex];
    }
  }

  requestAnimationFrame(gameLoop);
}

window.PersonajeModule = {
  setCanActPredicate: (fn) => {
    canActFn = fn;
  },
  preloadAllAssets,
  placeAtCell,
  setIdlePose,
  updateNearbyInteraction,
  bindControls,
  startLoop: () => requestAnimationFrame(gameLoop)
};