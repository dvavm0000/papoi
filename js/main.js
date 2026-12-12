/* =========================================================
   punto de entrada principal
   ========================================================= */
(function initApp() {
  const cascada = window.CascadaModule;
  const escenario = window.EscenarioModule;
  const intro = window.IntroModule;
  const personaje = window.PersonajeModule;

  personaje.setCanActPredicate(() => intro && intro.isDone());
  personaje.setControlsVisible(Boolean(intro && intro.isDone()));
  personaje.preloadAllAssets();

  cascada.buildWaterfall();
  escenario.computeBoardMetrics();
  escenario.renderRoom("sala0", false);

  const initialSpawn = escenario.ROOMS.sala0.spawn;
  personaje.placeAtCell(initialSpawn.col, initialSpawn.row);
  personaje.setIdlePose();
  personaje.bindControls();

  if (intro) {
    intro.onFinish(() => {
      const roomId = escenario.getCurrentRoomId();
      const spawn = escenario.ROOMS[roomId].spawn;
      personaje.setControlsVisible(true);
      escenario.renderRoom(roomId, true);
      personaje.placeAtCell(spawn.col, spawn.row);
      personaje.setIdlePose();
      personaje.updateNearbyInteraction();
    });
  }

  let lastWidth = window.innerWidth;
  let resizeTimer;

  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      escenario.computeBoardMetrics();
      const roomId = escenario.getCurrentRoomId();
      const spawn = escenario.ROOMS[roomId].spawn;

      escenario.renderRoom(roomId, intro && intro.isDone());
      personaje.placeAtCell(spawn.col, spawn.row);

      if (window.innerWidth !== lastWidth) {
        lastWidth = window.innerWidth;
        cascada.buildWaterfall();
      }
    }, 200);
  });

  personaje.startLoop();
})();