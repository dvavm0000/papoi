/* =========================================================
   cascada de fondo
   ========================================================= */
const IMAGES = Array.from({ length: 11 }, (_, i) => `menu/menu${i}.png`);

const SIZE = 56;        // ancho de cada png (px)
const SPEED = 40;       // velocidad de caída (px por segundo), igual para todos
const MIN_LANE = 90;    // ancho mínimo de cada columna (px)
const MIN_GAP = 240;    // separación vertical mínima entre pngs de una columna (px)
const MARGIN = 120;     // cuánto sale la imagen por arriba antes de entrar

const waterfallContainer = document.getElementById("waterfall-bg");
const inUse = new Set();

const rand = (a, b) => a + Math.random() * (b - a);

function pickImage() {
  const free = IMAGES.filter((s) => !inUse.has(s));
  const pool = free.length ? free : IMAGES;
  return pool[Math.floor(Math.random() * pool.length)];
}

function randomizeWaterfallItem(img, laneLeft, laneWidth) {
  if (img.dataset.src) inUse.delete(img.dataset.src);
  const src = pickImage();
  img.dataset.src = src;
  img.src = src;
  inUse.add(src);

  const slack = Math.max(laneWidth - SIZE, 0);
  const r0 = rand(-15, 15);
  img.style.setProperty("--x", `${laneLeft + rand(0, slack)}px`);
  img.style.setProperty("--r0", `${r0}deg`);
  img.style.setProperty("--r1", `${r0 + rand(8, 20)}deg`);
}

function buildWaterfall() {
  if (!waterfallContainer) return;
  waterfallContainer.innerHTML = "";
  inUse.clear();

  const w = window.innerWidth;
  const h = window.innerHeight;
  const lanes = Math.max(4, Math.floor(w / MIN_LANE));
  const laneWidth = w / lanes;

  const y0 = -MARGIN;
  const y1 = h + 20;
  const distance = y1 - y0;
  const duration = distance / SPEED;
  const perLane = Math.max(2, Math.floor(distance / MIN_GAP));

  waterfallContainer.style.setProperty("--y0", `${y0}px`);
  waterfallContainer.style.setProperty("--y1", `${y1}px`);

  for (let l = 0; l < lanes; l++) {
    const offset = (l * 0.618) % 1;

    for (let k = 0; k < perLane; k++) {
      const img = document.createElement("img");
      img.alt = "";
      img.className = "waterfall-item";
      img.style.width = `${SIZE}px`;

      const laneLeft = l * laneWidth;
      randomizeWaterfallItem(img, laneLeft, laneWidth);

      img.style.animationDuration = `${duration}s`;
      img.style.animationDelay = `${-duration * ((k + offset) / perLane)}s`;

      img.addEventListener("animationiteration", () =>
        randomizeWaterfallItem(img, laneLeft, laneWidth)
      );

      waterfallContainer.appendChild(img);
    }
  }
}

window.CascadaModule = {
  buildWaterfall
};