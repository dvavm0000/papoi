/* =========================================================
   habitaciones 9x9, estatua (1x2), arbustos y transiciones
   ========================================================= */
const GRID_SIZE = 9;
const FLOOR_PATH = "sprites/suelo";
const STATUE_SPRITE = "sprites/estatua.png";
const BUSH_SPRITE = `${FLOOR_PATH}/decoracion/arbusto.png`;

const FLOORS = {
  0: `${FLOOR_PATH}/suelo0/0.png`,
  1: `${FLOOR_PATH}/suelo0/1.png`,
  2: `${FLOOR_PATH}/suelo1.png`
};

const DOOR_TILE = 9;

function createFloor01Matrix(doorRow, doorCol) {
  return Array.from({ length: GRID_SIZE }, (_, r) =>
    Array.from({ length: GRID_SIZE }, (__, c) => {
      if (r === doorRow && c === doorCol) return DOOR_TILE;
      return (r + c) % 2 === 0 ? 0 : 1;
    })
  );
}

const ROOMS = {
  sala0: {
    label: "Sala 1 · Suelo 0 y 1 (9×9)",
    defaultFloorId: 0,
    matrix: createFloor01Matrix(0, 4),
    spawn: { col: 4, row: 6 },
    doors: [
      {
        col: 4,
        row: 0,
        arrow: "↑",
        toRoom: "sala1",
        toCol: 4,
        toRow: 7
      }
    ],
    props: [
      {
        id: "estatua-minijuegos",
        col: 4,
        row: 3,
        w: 1,
        h: 2,
        sprite: STATUE_SPRITE,
        solid: true,
        interactType: "minigames"
      },
      { col: 1, row: 2, w: 1, h: 1, sprite: BUSH_SPRITE, solid: true },
      { col: 7, row: 2, w: 1, h: 1, sprite: BUSH_SPRITE, solid: true },
      { col: 1, row: 6, w: 1, h: 1, sprite: BUSH_SPRITE, solid: true },
      { col: 7, row: 6, w: 1, h: 1, sprite: BUSH_SPRITE, solid: true }
    ]
  },
  sala1: {
    label: "Sala 2 · Suelo 1 (9×9)",
    defaultFloorId: 2,
    matrix: Array.from({ length: GRID_SIZE }, (_, r) =>
      Array.from({ length: GRID_SIZE }, (__, c) => (r === 8 && c === 4 ? DOOR_TILE : 2))
    ),
    spawn: { col: 4, row: 7 },
    doors: [
      {
        col: 4,
        row: 8,
        arrow: "↓",
        toRoom: "sala0",
        toCol: 4,
        toRow: 1
      }
    ],
    props: [
      { col: 1, row: 4, w: 1, h: 1, sprite: BUSH_SPRITE, solid: true },
      { col: 7, row: 4, w: 1, h: 1, sprite: BUSH_SPRITE, solid: true }
    ]
  }
};

const roomGrid = document.getElementById("room-grid");
const roomPropsEl = document.getElementById("room-props");
const roomLabel = document.getElementById("room-label");
const doorMarker = document.getElementById("door-marker");
const doorArrowEl = doorMarker.querySelector(".door-arrow");
const roomFade = document.getElementById("room-fade");
const minigameModal = document.getElementById("minigame-modal");
const minigameCloseBtn = document.getElementById("minigame-close");

let currentRoomId = "sala0";
let tileSize = 20;
let actorSize = 28;
let isTransitioning = false;
let isMinigameMenuOpen = false;
let revealTimers = [];
let solidColliders = [];

function clearRevealTimers() {
  revealTimers.forEach((id) => clearTimeout(id));
  revealTimers = [];
}

function computeBoardMetrics() {
  const availW = window.innerWidth - 20;
  const availH = window.innerHeight - 220;
  const rawTile = Math.floor(Math.min(availW, availH) / GRID_SIZE);
  tileSize = Math.max(16, Math.min(36, rawTile));
  actorSize = Math.round(tileSize * 1.25);

  document.documentElement.style.setProperty("--tile-size", `${tileSize}px`);
  document.documentElement.style.setProperty("--actor-size", `${actorSize}px`);
  return { tileSize, actorSize };
}

function renderPropsAndColliders(room) {
  solidColliders = [];
  if (!roomPropsEl) return;
  roomPropsEl.innerHTML = "";

  const props = room.props || [];
  props.forEach((p) => {
    const wCells = p.w || 1;
    const hCells = p.h || 1;

    const el = document.createElement("div");
    el.className = "prop-item";
    el.style.setProperty("--bx", `${p.col * tileSize}px`);
    el.style.setProperty("--by", `${p.row * tileSize}px`);
    el.style.setProperty("--bw", `${wCells}`);
    el.style.setProperty("--bh", `${hCells}`);

    if (p.sprite) {
      el.style.backgroundImage = `url("${p.sprite}")`;
    }
    roomPropsEl.appendChild(el);

    if (p.solid) {
      solidColliders.push({
        x: p.col * tileSize,
        y: p.row * tileSize,
        w: wCells * tileSize,
        h: hCells * tileSize
      });
    }
  });
}

function animateFloorUpByColumn(cells) {
  clearRevealTimers();

  const stepMs = 30;
  const colGapMs = 50;
  const columnSpanMs = GRID_SIZE * stepMs + colGapMs;

  cells.forEach(({ el, r, c }) => {
    el.classList.remove("is-revealed");
    const stepsFromBottom = (GRID_SIZE - 1) - r;
    const delay = c * columnSpanMs + stepsFromBottom * stepMs;

    const timerId = setTimeout(() => {
      el.classList.add("is-revealed");
    }, delay);

    revealTimers.push(timerId);
  });
}

function renderRoom(roomId, shouldAnimate = true) {
  const room = ROOMS[roomId];
  if (!room) return;

  currentRoomId = roomId;
  roomLabel.textContent = room.label;
  roomGrid.innerHTML = "";

  const defaultFloorUrl = FLOORS[room.defaultFloorId] || FLOORS[0];
  const renderedCells = [];

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cellVal = room.matrix[r][c];
      const cell = document.createElement("div");
      cell.className = "room-cell";

      if (cellVal === DOOR_TILE) {
        cell.classList.add("is-door");
        cell.style.backgroundImage = `url("${defaultFloorUrl}")`;
      } else {
        const floorUrl = FLOORS[cellVal] ?? defaultFloorUrl;
        cell.style.backgroundImage = `url("${floorUrl}")`;
      }

      roomGrid.appendChild(cell);
      renderedCells.push({ el: cell, r, c });
    }
  }

  renderPropsAndColliders(room);

  if (shouldAnimate) {
    animateFloorUpByColumn(renderedCells);
  } else {
    clearRevealTimers();
    renderedCells.forEach(({ el }) => el.classList.add("is-revealed"));
  }

  const mainDoor = room.doors[0];
  if (mainDoor) {
    doorArrowEl.textContent = mainDoor.arrow || "↓";
    doorMarker.style.setProperty("--dx", `${mainDoor.col * tileSize}px`);
    doorMarker.style.setProperty("--dy", `${mainDoor.row * tileSize}px`);
    doorMarker.classList.add("is-visible");
  } else {
    doorMarker.classList.remove("is-visible");
  }
}

function collidesWithSolids(nx, ny, currentActorSize) {
  const padX = currentActorSize * 0.22;
  const padTop = currentActorSize * 0.35;
  const boxX = nx + padX;
  const boxY = ny + padTop;
  const boxW = currentActorSize - padX * 2;
  const boxH = currentActorSize - padTop;

  return solidColliders.some(
    (s) =>
      boxX < s.x + s.w &&
      boxX + boxW > s.x &&
      boxY < s.y + s.h &&
      boxY + boxH > s.y
  );
}

function openMinigameMenu(onOpen) {
  if (isMinigameMenuOpen) return;
  isMinigameMenuOpen = true;
  minigameModal.hidden = false;
  if (onOpen) onOpen();
}

function closeMinigameMenu(onClose) {
  if (!isMinigameMenuOpen) return;
  isMinigameMenuOpen = false;
  minigameModal.hidden = true;
  if (onClose) onClose();
}

function enterRoomWithFade(door, onBeforeSwitch, onAfterSwitch) {
  if (!door || isTransitioning) return;
  isTransitioning = true;
  if (onBeforeSwitch) onBeforeSwitch();

  roomFade.classList.add("is-fading");

  setTimeout(() => {
    renderRoom(door.toRoom, true);
    if (onAfterSwitch) onAfterSwitch(door);

    setTimeout(() => {
      roomFade.classList.remove("is-fading");
      isTransitioning = false;
      if (onAfterSwitch) onAfterSwitch(door, true);
    }, 120);
  }, 240);
}

window.EscenarioModule = {
  GRID_SIZE,
  FLOORS,
  STATUE_SPRITE,
  BUSH_SPRITE,
  ROOMS,
  minigameModal,
  minigameCloseBtn,
  getCurrentRoomId: () => currentRoomId,
  getMetrics: () => ({ tileSize, actorSize }),
  isBlocked: () => isTransitioning || isMinigameMenuOpen,
  computeBoardMetrics,
  renderRoom,
  collidesWithSolids,
  openMinigameMenu,
  closeMinigameMenu,
  enterRoomWithFade
};