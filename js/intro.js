/* =========================================================
   secuencia de introducción, diálogos typewriter y audio
   ========================================================= */
const INTRO_PATH = "sprites/animaciones/intro";
const IMAGES_PATH = "imagenes";
const PEEK_FRAMES = Array.from({ length: 10 }, (_, i) => `${INTRO_PATH}/asomarse${i}.png`);
const WAVE_FRAMES = Array.from({ length: 23 }, (_, i) => `${INTRO_PATH}/saludar${i}.png`);
const TALK_LOOP_FRAMES = WAVE_FRAMES.slice(15); // saludar15..saludar22 para hablar
const ABOVE_TALK_FRAMES = [
  `${INTRO_PATH}/hablarEncima0.png`,
  `${INTRO_PATH}/hablarEncima1.png`
];

const CHOICE_SCENES = {
  1: [
    {
      image: `${IMAGES_PATH}/salida0.png`,
      text: "Waa, es cuando nos conocimos"
    },
    {
      image: `${IMAGES_PATH}/salida1.png`,
      text: "Ñami, papitas. Por qué dabas vueltas alrededor mío?"
    },
    {
      image: `${IMAGES_PATH}/salida2.png`,
      text: "Caballero, nosotros no abrimos la ventana. Ay, que dinorabia"
    }
  ],
  2: [
    {
      image: `${IMAGES_PATH}/cita1_0.png`,
      text: "No mame, ya nos tomamos de la manita, yeii"
    },
    {
      image: `${IMAGES_PATH}/cita1_1.png`,
      text: "ME ROBARON MI HELADO! y el webom de los dibujos se equivocó, esto no era el mut"
    },
    {
      image: `${IMAGES_PATH}/cita1_2.png`,
      text: "A descansar en el pastito. *Lo ataca un bicho"
    }
  ],
  3: [
    {
      image: `${IMAGES_PATH}/cita2_0.png`,
      text: "Primer beso en el terminal, que romantico"
    },
    {
      image: `${IMAGES_PATH}/cita2_1.png`,
      text: "Se armó picnic... y mataste una hormiga"
    },
    {
      image: `${IMAGES_PATH}/cita2_2.png`,
      text: "Waaa, dinosaurios. Dónde estan los Megamierdones?"
    }
  ]
};

const PROPOSAL_LINES = [
  "Bueno, ahora que ya recurrí a tu lado emocional... mi pregunta era",
  "Quieres que noviemos?",
  "Piensalo bien"
];

const YES_ACCEPTED_LINES = [
  "YEIII! sabía que dirías que sí",
  "Ahora ten acceso a un spoiler de algo más",
  "...y reclamale tu insignia al webom de al lado"
];

const PROS_CONS_BY_ANSWER = {
  yes: {
    pros: [
      "primero.... no sé en verdad",
      "Segundo, emmm... te dibujo gatitos si quieres",
      "Por favor"
    ],
    cons: [
      "Como mucho",
      "Soy llorón",
      "Soy rarito",
      "No te dejaré ganar",
      "Tengo mala memoria",
      "Me dan miedo los bichos",
      "No sé qué más"
    ]
  },
  no: {
    pros: [
      "Ahorras comida",
      "Paz mental",
      "No sé qué más",
      "No pensé que dirías que no",
      "pipipi"
    ],
    cons: [
      "No sé",
      "Deja de revisar esta opción",
      "Dí que sí"
    ]
  }
};

const ALL_CHOICE_IMAGES = Array.from(
  new Set(
    Object.values(CHOICE_SCENES)
      .flat()
      .map((item) => item.image)
  )
);

const TALK_AUDIO_SRC = "audio/hablar.mp3";
const talkAudio = new Audio(TALK_AUDIO_SRC);
talkAudio.loop = true;
talkAudio.preload = "auto";

const BG_MUSIC_SRC = "audio/musica.mp3";
const bgMusic = new Audio(BG_MUSIC_SRC);
bgMusic.loop = true;
bgMusic.preload = "auto";

let isTalkAudioPlaying = false;
let isBgMusicStarted = false;

function startBgMusic() {
  if (isBgMusicStarted && !bgMusic.paused) return;
  isBgMusicStarted = true;
  const playPromise = bgMusic.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch(() => {
      isBgMusicStarted = false;
    });
  }
}

function startTalkAudio() {
  if (isTalkAudioPlaying) return;
  isTalkAudioPlaying = true;
  talkAudio.currentTime = 0;
  const playPromise = talkAudio.play();
  if (playPromise && typeof playPromise.catch === "function") {
    playPromise.catch(() => {});
  }
}

function stopTalkAudio() {
  if (!isTalkAudioPlaying && talkAudio.paused) return;
  isTalkAudioPlaying = false;
  talkAudio.pause();
  talkAudio.currentTime = 0;
}

const introStageEl = document.getElementById("intro-stage");
const introSpriteEl = document.getElementById("intro-sprite");
const introPromptEl = document.getElementById("intro-prompt");
const introDialogueEl = document.getElementById("intro-dialogue");
const introDialogueTextEl = document.getElementById("intro-dialogue-text");
const introDialogueNextEl = document.getElementById("intro-dialogue-next");
const introAboveSpriteEl = document.getElementById("intro-above-sprite");
const introChoicesEl = document.getElementById("intro-choices");
const introChoiceButtons = document.querySelectorAll(".intro-choice-btn[data-choice]");
const introDecisionEl = document.getElementById("intro-decision");
const introDecisionButtons = document.querySelectorAll(".intro-decision-btn[data-answer]");
const introProsConsEl = document.getElementById("intro-pros-cons");
const prosListEl = document.getElementById("pros-list");
const consListEl = document.getElementById("cons-list");
const prosConsBackBtn = document.getElementById("pros-cons-back-btn");
const prosConsAcceptBtn = document.getElementById("pros-cons-accept-btn");
const introConfirmEl = document.getElementById("intro-confirm");
const introConfirmActionsEl = document.getElementById("intro-confirm-actions");
const confirmYesBtn = document.getElementById("confirm-yes-btn");
const confirmNoBtn = document.getElementById("confirm-no-btn");
const introBugActionsEl = document.getElementById("intro-bug-actions");
const bugGoYesBtn = document.getElementById("bug-go-yes-btn");
const bugStayStuckBtn = document.getElementById("bug-stay-stuck-btn");
const introRevealEl = document.getElementById("intro-reveal");
const introRevealImgEl = document.getElementById("intro-reveal-img");
const introRevealNoteEl = document.getElementById("intro-reveal-note");

let introState = "idle";
let selectedChoice = null;
let selectedAnswer = null;
const visitedAnswers = new Set();
let choiceStepIndex = 0;
let proposalLineIndex = 0;
let acceptedLineIndex = 0;
let introAnimTimer = null;
let aboveAnimTimer = null;
let typewriterTimer = null;
let bugWaitTimer = null;
let onIntroFinishedCallback = null;

introStageEl.dataset.step = "idle";

function clearBugWaitTimer() {
  clearTimeout(bugWaitTimer);
  bugWaitTimer = null;
}

function clearIntroTimers() {
  clearInterval(introAnimTimer);
  introAnimTimer = null;
  clearInterval(aboveAnimTimer);
  aboveAnimTimer = null;
  clearTimeout(typewriterTimer);
  typewriterTimer = null;
  clearBugWaitTimer();
  stopTalkAudio();
}

function playFrames(frames, frameMs, { loop = false, onFrame = null, onComplete = null } = {}) {
  clearInterval(introAnimTimer);
  if (!frames.length) {
    if (onComplete) onComplete();
    return;
  }

  let idx = 0;
  introSpriteEl.src = frames[0];
  introSpriteEl.classList.add("is-visible");
  if (onFrame) onFrame(0);

  introAnimTimer = setInterval(() => {
    idx += 1;
    if (idx < frames.length) {
      introSpriteEl.src = frames[idx];
      if (onFrame) onFrame(idx);
    } else if (loop) {
      idx = 0;
      introSpriteEl.src = frames[0];
      if (onFrame) onFrame(0);
    } else {
      clearInterval(introAnimTimer);
      introAnimTimer = null;
      if (onComplete) onComplete();
    }
  }, frameMs);
}

function startAboveTalkAnim(frameMs = 130) {
  clearInterval(aboveAnimTimer);
  let idx = 0;
  introAboveSpriteEl.src = ABOVE_TALK_FRAMES[0];
  introAboveSpriteEl.classList.add("is-visible");

  aboveAnimTimer = setInterval(() => {
    idx = (idx + 1) % ABOVE_TALK_FRAMES.length;
    introAboveSpriteEl.src = ABOVE_TALK_FRAMES[idx];
  }, frameMs);
}

function freezeAboveTalkAtZero() {
  clearInterval(aboveAnimTimer);
  aboveAnimTimer = null;
  introAboveSpriteEl.src = ABOVE_TALK_FRAMES[0];
  introAboveSpriteEl.classList.add("is-visible");
}

function typeDialogue(text, charMs = 52, onDone = null) {
  clearTimeout(typewriterTimer);
  introDialogueEl.classList.add("is-visible");
  introDialogueNextEl.classList.remove("is-waiting");
  introDialogueTextEl.textContent = "";

  let i = 0;
  function step() {
    if (i < text.length) {
      introDialogueTextEl.textContent += text.charAt(i);
      i += 1;
      typewriterTimer = setTimeout(step, charMs);
    } else {
      typewriterTimer = null;
      if (onDone) onDone();
    }
  }

  step();
}

function finishIntro() {
  clearIntroTimers();
  if (window.MinijuegosModule) {
    window.MinijuegosModule.hidePaddleMinigame();
  }
  introAboveSpriteEl.classList.remove("is-visible");
  introStageEl.classList.remove("is-tint-yes", "is-tint-no");
  introState = "done";
  introStageEl.dataset.step = "done";
  introStageEl.classList.add("is-hidden");
  if (onIntroFinishedCallback) onIntroFinishedCallback();
}

function startGreetingSequence() {
  introState = "greeting-wave";
  introStageEl.dataset.step = "greeting-wave";
  introPromptEl.classList.add("is-hidden");
  stopTalkAudio();

  let talkSegmentStarted = false;
  let helloFinished = false;
  let waveFinished = false;

  function beginTalkingInHello() {
    if (talkSegmentStarted) return;
    talkSegmentStarted = true;
    startTalkAudio();
    typeDialogue("Oh, hola!", 65, () => {
      helloFinished = true;
      checkWaitAfterHello();
    });
  }

  function checkWaitAfterHello() {
    if (waveFinished && helloFinished && introState === "greeting-wave") {
      stopTalkAudio();
      introState = "wait-after-hello";
      introStageEl.dataset.step = "wait-after-hello";
      introDialogueNextEl.classList.add("is-waiting");
    }
  }

  playFrames(WAVE_FRAMES, 75, {
    loop: false,
    onFrame: (frameIdx) => {
      if (frameIdx === 15) {
        beginTalkingInHello();
      }
    },
    onComplete: () => {
      waveFinished = true;
      if (!talkSegmentStarted) {
        beginTalkingInHello();
      } else {
        checkWaitAfterHello();
      }
    }
  });
}

function runSpeakingDialogue(text, nextState, { charMs = 52, showChoices = false, useAboveAnim = false, onTyped = null } = {}) {
  introDialogueNextEl.classList.remove("is-waiting");
  introChoicesEl.hidden = true;
  introDecisionEl.hidden = true;
  introProsConsEl.hidden = true;
  introConfirmEl.hidden = true;
  if (introConfirmActionsEl) introConfirmActionsEl.hidden = true;
  if (introBugActionsEl) introBugActionsEl.hidden = true;
  startTalkAudio();

  if (useAboveAnim) {
    clearInterval(introAnimTimer);
    introAnimTimer = null;
    introSpriteEl.classList.remove("is-visible");
    startAboveTalkAnim(130);
  } else {
    clearInterval(aboveAnimTimer);
    aboveAnimTimer = null;
    introAboveSpriteEl.classList.remove("is-visible");
    playFrames(TALK_LOOP_FRAMES, 85, { loop: true });
  }

  typeDialogue(text, charMs, () => {
    clearInterval(introAnimTimer);
    introAnimTimer = null;
    stopTalkAudio();
    if (useAboveAnim) {
      freezeAboveTalkAtZero();
    } else if (TALK_LOOP_FRAMES.length) {
      introSpriteEl.src = TALK_LOOP_FRAMES[TALK_LOOP_FRAMES.length - 1];
    }

    introState = nextState;
    introStageEl.dataset.step = nextState;

    if (onTyped) {
      onTyped();
    } else if (showChoices) {
      introChoicesEl.hidden = false;
    } else {
      introDialogueNextEl.classList.add("is-waiting");
    }
  });
}

function startQuestionSequence() {
  introState = "asking-question";
  introStageEl.dataset.step = "asking-question";
  runSpeakingDialogue("quería preguntarte algo", "wait-after-ask", { charMs: 55 });
}

function startBeforeSeeingSequence() {
  introState = "before-seeing";
  introStageEl.dataset.step = "before-seeing";
  runSpeakingDialogue("pero antes, veamos algo", "wait-after-before", { charMs: 55 });
}

function startChooseSequence() {
  introState = "choosing";
  introStageEl.dataset.step = "choosing";
  runSpeakingDialogue("así que, elige", "wait-choice", { charMs: 55, showChoices: true });
}

function handleChoiceSelected(choiceNum) {
  if (introState !== "wait-choice") return;
  selectedChoice = choiceNum;
  choiceStepIndex = 0;
  introChoicesEl.hidden = true;
  introState = "reply-choice";
  introStageEl.dataset.step = "reply-choice";

  runSpeakingDialogue("bueno, vamos a ver que te tocó", "wait-after-reply", { charMs: 52 });
}

function playChoiceSceneStep(stepIdx) {
  const scenes = CHOICE_SCENES[selectedChoice] || [];
  if (stepIdx >= scenes.length) {
    startProposalSequence();
    return;
  }

  const currentScene = scenes[stepIdx];
  introState = "choice-speaking";
  introStageEl.dataset.step = "choice-speaking";
  introDialogueNextEl.classList.remove("is-waiting");

  introSpriteEl.classList.remove("is-visible");
  introRevealEl.hidden = false;
  introRevealImgEl.hidden = false;
  if (introRevealNoteEl) introRevealNoteEl.hidden = true;
  introRevealImgEl.src = currentScene.image;

  runSpeakingDialogue(currentScene.text, "wait-choice-step", {
    charMs: 48,
    useAboveAnim: true
  });
}

function startProposalSequence() {
  introRevealEl.hidden = true;
  proposalLineIndex = 0;
  playProposalLine(proposalLineIndex);
}

function playProposalLine(lineIdx) {
  const line = PROPOSAL_LINES[lineIdx];
  if (!line) {
    showSplitDecision();
    return;
  }

  introState = "proposal-speaking";
  introStageEl.dataset.step = "proposal-speaking";
  runSpeakingDialogue(line, "wait-proposal-line", {
    charMs: 50,
    useAboveAnim: false
  });
}

function playAcceptedYesLine(lineIdx) {
  const line = YES_ACCEPTED_LINES[lineIdx];
  if (!line) {
    finishIntro();
    return;
  }

  introState = "yes-accepted-speaking";
  introStageEl.dataset.step = "yes-accepted-speaking";
  runSpeakingDialogue(line, "wait-yes-accepted-line", {
    charMs: 50,
    useAboveAnim: false
  });
}

function startAcceptedYesSequence() {
  clearIntroTimers();
  if (window.MinijuegosModule) {
    window.MinijuegosModule.hidePaddleMinigame();
  }
  introStageEl.classList.remove("is-tint-yes", "is-tint-no");
  introRevealEl.hidden = true;
  introProsConsEl.hidden = true;
  introConfirmEl.hidden = true;
  if (introConfirmActionsEl) introConfirmActionsEl.hidden = true;
  if (introBugActionsEl) introBugActionsEl.hidden = true;
  acceptedLineIndex = 0;
  playAcceptedYesLine(acceptedLineIndex);
}

function showSplitDecision() {
  clearIntroTimers();
  if (window.MinijuegosModule) {
    window.MinijuegosModule.hidePaddleMinigame();
  }
  introAboveSpriteEl.classList.remove("is-visible");
  introStageEl.classList.remove("is-tint-yes", "is-tint-no");
  introSpriteEl.classList.remove("is-visible");
  introRevealEl.hidden = true;
  introProsConsEl.hidden = true;
  introConfirmEl.hidden = true;
  if (introConfirmActionsEl) introConfirmActionsEl.hidden = true;
  if (introBugActionsEl) introBugActionsEl.hidden = true;
  introDialogueNextEl.classList.remove("is-waiting");
  introState = "wait-decision";
  introStageEl.dataset.step = "wait-decision";
  introDecisionEl.hidden = false;
}

function buildProsConsButtons(answer) {
  const group = PROS_CONS_BY_ANSWER[answer] || PROS_CONS_BY_ANSWER.yes;
  prosListEl.innerHTML = "";
  consListEl.innerHTML = "";

  group.pros.forEach((label) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pros-cons-btn is-pro";
    btn.textContent = label;
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      selectProsConsItem(btn, label);
    });
    btn.addEventListener("click", (e) => e.stopPropagation());
    prosListEl.appendChild(btn);
  });

  group.cons.forEach((label) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pros-cons-btn is-con";
    btn.textContent = label;
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      selectProsConsItem(btn, label);
    });
    btn.addEventListener("click", (e) => e.stopPropagation());
    consListEl.appendChild(btn);
  });
}

function selectProsConsItem(clickedBtn, label) {
  introProsConsEl.querySelectorAll(".pros-cons-btn.is-active").forEach((el) => {
    el.classList.remove("is-active");
  });
  clickedBtn.classList.add("is-active");

  clearTimeout(typewriterTimer);
  introDialogueNextEl.classList.remove("is-waiting");
  startTalkAudio();
  startAboveTalkAnim(130);

  typeDialogue(label, 42, () => {
    stopTalkAudio();
    freezeAboveTalkAtZero();
  });
}

function applyAnswerTint(answer) {
  introStageEl.classList.remove("is-tint-yes", "is-tint-no");
  if (answer === "yes") {
    introStageEl.classList.add("is-tint-yes");
  } else if (answer === "no") {
    introStageEl.classList.add("is-tint-no");
  }
}

function showProsConsPanel(answer) {
  selectedAnswer = answer;
  applyAnswerTint(answer);
  introDecisionEl.hidden = true;
  introConfirmEl.hidden = true;
  if (introConfirmActionsEl) introConfirmActionsEl.hidden = true;
  if (introBugActionsEl) introBugActionsEl.hidden = true;
  introDialogueNextEl.classList.remove("is-waiting");
  buildProsConsButtons(answer);
  introProsConsEl.hidden = false;
  introState = "browsing-pros-cons";
  introStageEl.dataset.step = "browsing-pros-cons";
}

function openAcceptVerification() {
  if (introState !== "browsing-pros-cons") return;
  introProsConsEl.hidden = true;
  introConfirmEl.hidden = false;
  if (introConfirmActionsEl) introConfirmActionsEl.hidden = true;
  introState = "confirming-choice";
  introStageEl.dataset.step = "confirming-choice";

  runSpeakingDialogue("estás segura?", "confirming-choice", {
    charMs: 48,
    useAboveAnim: true,
    onTyped: () => {
      introConfirmEl.hidden = false;
      if (introConfirmActionsEl) introConfirmActionsEl.hidden = false;
    }
  });
}

function startNoChallengeDialogue() {
  applyAnswerTint("no");
  introConfirmEl.hidden = true;
  if (introConfirmActionsEl) introConfirmActionsEl.hidden = true;
  if (introBugActionsEl) introBugActionsEl.hidden = true;
  introState = "no-challenge-speaking";
  introStageEl.dataset.step = "no-challenge-speaking";

  runSpeakingDialogue(
    "bien, si no quieres marca 10 puntos en el minijuego",
    "wait-start-minigame",
    { charMs: 48, useAboveAnim: true }
  );
}

function launchNoMinigame() {
  if (!window.MinijuegosModule) {
    finishIntro();
    return;
  }

  clearBugWaitTimer();
  introDialogueNextEl.classList.remove("is-waiting");
  introConfirmEl.hidden = true;
  if (introConfirmActionsEl) introConfirmActionsEl.hidden = true;
  if (introBugActionsEl) introBugActionsEl.hidden = true;
  introSpriteEl.classList.remove("is-visible");
  introAboveSpriteEl.classList.remove("is-visible");
  introDialogueEl.classList.remove("is-visible");

  introState = "playing-no-minigame";
  introStageEl.dataset.step = "playing-no-minigame";

  requestAnimationFrame(() => {
    if (introState !== "playing-no-minigame" || !window.MinijuegosModule) return;
    window.MinijuegosModule.startPaddleMinigame({
      onScoreChange: (currentScore) => {
        if (currentScore === 9 && introState === "playing-no-minigame") {
          window.MinijuegosModule.setWallsCollisionEnabled(false);
        }
      },
      onBallEscaped: () => {
        if (introState !== "playing-no-minigame") return;
        clearBugWaitTimer();
        bugWaitTimer = setTimeout(() => {
          if (introState !== "playing-no-minigame") return;
          triggerUnexpectedBugDialogue();
        }, 2400);
      }
    });
  });
}

function triggerUnexpectedBugDialogue() {
  if (window.MinijuegosModule) {
    window.MinijuegosModule.hidePaddleMinigame();
  }
  introState = "bug-dialogue";
  introStageEl.dataset.step = "bug-dialogue";

  runSpeakingDialogue(
    "ups, error inesperado, quieres volver atras y decir que si? o prefieres quedar atascada?",
    "wait-bug-choice",
    {
      charMs: 46,
      useAboveAnim: true,
      onTyped: () => {
        if (introBugActionsEl) introBugActionsEl.hidden = false;
      }
    }
  );
}

function handleDecisionAnswer(answer) {
  if (introState !== "wait-decision") return;
  selectedAnswer = answer;
  introDecisionEl.hidden = true;
  applyAnswerTint(answer);

  if (visitedAnswers.has(answer)) {
    showProsConsPanel(answer);
    return;
  }

  visitedAnswers.add(answer);
  introState = "post-decision-talk";
  introStageEl.dataset.step = "post-decision-talk";

  runSpeakingDialogue(
    "estás considerando esta opcion? deberías ver las ventajas y desventajas",
    "wait-after-decision-talk",
    { charMs: 48, useAboveAnim: true }
  );
}

function handleIntroTap() {
  startBgMusic();

  if (introState === "idle") {
    introState = "peeking";
    introStageEl.dataset.step = "peeking";
    introPromptEl.classList.add("is-hidden");

    playFrames(PEEK_FRAMES, 85, {
      loop: false,
      onComplete: () => {
        introState = "wait-second";
        introStageEl.dataset.step = "wait-second";
        introPromptEl.textContent = "¿Quién se asomó? Toca de nuevo para llamarlo";
        introPromptEl.classList.remove("is-hidden");
      }
    });
    return;
  }

  if (introState === "wait-second") {
    startGreetingSequence();
    return;
  }

  if (introState === "wait-after-hello") {
    startQuestionSequence();
    return;
  }

  if (introState === "wait-after-ask") {
    startBeforeSeeingSequence();
    return;
  }

  if (introState === "wait-after-before") {
    startChooseSequence();
    return;
  }

  if (
    introState === "wait-choice" ||
    introState === "wait-decision" ||
    introState === "browsing-pros-cons" ||
    introState === "confirming-choice" ||
    introState === "playing-no-minigame" ||
    introState === "wait-bug-choice"
  ) {
    return;
  }

  if (introState === "wait-after-reply") {
    choiceStepIndex = 0;
    playChoiceSceneStep(choiceStepIndex);
    return;
  }

  if (introState === "wait-choice-step") {
    const scenes = CHOICE_SCENES[selectedChoice] || [];
    choiceStepIndex += 1;
    if (choiceStepIndex < scenes.length) {
      playChoiceSceneStep(choiceStepIndex);
    } else {
      startProposalSequence();
    }
    return;
  }

  if (introState === "wait-proposal-line") {
    proposalLineIndex += 1;
    if (proposalLineIndex < PROPOSAL_LINES.length) {
      playProposalLine(proposalLineIndex);
    } else {
      showSplitDecision();
    }
    return;
  }

  if (introState === "wait-yes-accepted-line") {
    acceptedLineIndex += 1;
    if (acceptedLineIndex < YES_ACCEPTED_LINES.length) {
      playAcceptedYesLine(acceptedLineIndex);
    } else {
      finishIntro();
    }
    return;
  }

  if (introState === "wait-after-decision-talk") {
    showProsConsPanel(selectedAnswer);
    return;
  }

  if (introState === "wait-start-minigame") {
    launchNoMinigame();
  }
}

introChoiceButtons.forEach((btn) => {
  btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    startBgMusic();
    const num = Number(btn.dataset.choice);
    handleChoiceSelected(num);
  });

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
  });
});

introDecisionButtons.forEach((btn) => {
  btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    startBgMusic();
    handleDecisionAnswer(btn.dataset.answer);
  });

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
  });
});

prosConsBackBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  startBgMusic();
  showSplitDecision();
});

prosConsBackBtn.addEventListener("click", (e) => {
  e.stopPropagation();
});

prosConsAcceptBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  startBgMusic();
  openAcceptVerification();
});

prosConsAcceptBtn.addEventListener("click", (e) => {
  e.stopPropagation();
});

confirmYesBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  startBgMusic();
  if (selectedAnswer === "no") {
    startNoChallengeDialogue();
  } else {
    startAcceptedYesSequence();
  }
});

confirmYesBtn.addEventListener("click", (e) => {
  e.stopPropagation();
});

confirmNoBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  e.stopPropagation();
  startBgMusic();
  showProsConsPanel(selectedAnswer);
});

confirmNoBtn.addEventListener("click", (e) => {
  e.stopPropagation();
});

if (bugGoYesBtn) {
  bugGoYesBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    startBgMusic();
    selectedAnswer = "yes";
    if (visitedAnswers.has("yes")) {
      showProsConsPanel("yes");
    } else {
      visitedAnswers.add("yes");
      applyAnswerTint("yes");
      introState = "post-decision-talk";
      introStageEl.dataset.step = "post-decision-talk";
      runSpeakingDialogue(
        "estás considerando esta opcion? deberías ver las ventajas y desventajas",
        "wait-after-decision-talk",
        { charMs: 48, useAboveAnim: true }
      );
    }
  });

  bugGoYesBtn.addEventListener("click", (e) => {
    e.stopPropagation();
  });
}

if (bugStayStuckBtn) {
  bugStayStuckBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    startBgMusic();
    if (introBugActionsEl) introBugActionsEl.hidden = true;
    introState = "stuck-forever";
    introStageEl.dataset.step = "stuck-forever";
    runSpeakingDialogue(
      "bueno... aquí quedamos atascadas para siempre",
      "stuck-forever",
      {
        charMs: 48,
        useAboveAnim: true,
        onTyped: () => {
          introDialogueNextEl.classList.remove("is-waiting");
        }
      }
    );
  });

  bugStayStuckBtn.addEventListener("click", (e) => {
    e.stopPropagation();
  });
}

introStageEl.addEventListener("pointerdown", (e) => {
  if (
    e.target.closest(
      ".intro-choice-btn, .intro-decision-btn, .pros-cons-btn, .pros-cons-back-btn, .pros-cons-accept-btn, .intro-confirm-btn, .intro-minigame, .bug-action-btn"
    )
  ) {
    return;
  }
  e.preventDefault();
  handleIntroTap();
});

introStageEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    handleIntroTap();
  }
});

window.addEventListener("pointerdown", startBgMusic, { once: true });

window.IntroModule = {
  PEEK_FRAMES,
  WAVE_FRAMES,
  ABOVE_TALK_FRAMES,
  ALL_CHOICE_IMAGES,
  startBgMusic,
  isDone: () => introState === "done",
  onFinish: (cb) => {
    onIntroFinishedCallback = cb;
  },
  handleIntroTap
};