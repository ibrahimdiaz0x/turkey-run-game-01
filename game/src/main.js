// Boot and the one loop: input is read every frame, the farm advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// painter draws what is there. The game moves between five screens: title,
// play, paused, caught and escaped. On the title screen Pipkin runs on his
// own behind the panel, an attract mode; a run that ends there just restarts.
//
// ?seed=N fixes the run's random pattern. ?shot=title|play|caught|escaped
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { TICK } from './tuning.js';
import { makeChance } from './chance.js';
import { makeFarm, EV_CAUGHT, EV_DASH, EV_ESCAPED, EV_HURT, EV_PICKUP, EV_SHIELD, EV_SMASH } from './farm.js';
import { ACT_CONFIRM, ACT_DASH, ACT_JUMP, ACT_MUTE, ACT_PAUSE, ACT_SLIDE, makeControls } from './controls.js';
import { createPainter, SCR_CAUGHT, SCR_ESCAPED, SCR_PAUSED, SCR_PLAY, SCR_TITLE } from './painter.js';
import { stageShot } from './staging.js';
import { makeSounds } from './sounds.js';

const MAX_FRAME = 0.25;
const BEST_KEY = 'pipkin-escape.best';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const farm = makeFarm(makeChance(seed));
const painter = createPainter(canvas);
const sounds = makeSounds();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, farm);
  let painted = 0;
  function paint() {
    painter.draw(farm.state, scene.screen, scene.best, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const controls = makeControls(canvas);
  let screen = SCR_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startRun() {
    farm.reset();
    accumulator = 0;
    screen = SCR_PLAY;
    sounds.unlock();
    sounds.gobble();
    announce('Running! Jump the hay and the oven, slide under the knives.');
  }

  function endRun(escaped) {
    screen = escaped ? SCR_ESCAPED : SCR_CAUGHT;
    const score = Math.floor(farm.state.score);
    if (score > best) {
      best = score;
      saveBest(best);
    }
    announce(escaped
      ? `Escaped! Score ${score}. Best ${best}.`
      : `Caught. Score ${score}. Best ${best}.`);
  }

  function react(events) {
    if (events & EV_PICKUP) {
      if (farm.state.bird.shield > 0) sounds.feather();
      else sounds.pickup();
    }
    if (events & EV_SMASH) sounds.smash();
    if (events & EV_DASH) sounds.dash();
    if (events & EV_HURT) sounds.hurt();
    if (events & EV_SHIELD) sounds.feather();
    if (events & EV_CAUGHT) { sounds.caught(); endRun(false); }
    else if (events & EV_ESCAPED) { sounds.escaped(); endRun(true); }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    // One read of the queued presses per frame; the verbs go to the first
    // simulation step of this frame, later steps run with no input.
    const acts = controls.take();
    if (acts & ACT_MUTE) {
      announce(sounds.toggleMute() ? 'Sound muted.' : 'Sound on.');
    }
    if (screen === SCR_TITLE || screen === SCR_CAUGHT || screen === SCR_ESCAPED) {
      if (acts & (ACT_CONFIRM | ACT_JUMP)) startRun();
      accumulator = 0;
    } else if (screen === SCR_PAUSED) {
      if (acts & (ACT_PAUSE | ACT_CONFIRM)) { screen = SCR_PLAY; announce('Running.'); }
      accumulator = 0;
    } else if (screen === SCR_PLAY && (acts & ACT_PAUSE)) {
      screen = SCR_PAUSED;
      announce('Paused.');
      accumulator = 0;
    }

    if (screen === SCR_TITLE) {
      while (accumulator >= TICK) {
        farm.step(TICK, 0);
        if (farm.state.over) farm.reset();
        accumulator -= TICK;
      }
    } else if (screen === SCR_PLAY) {
      let first = true;
      while (accumulator >= TICK && screen === SCR_PLAY) {
        const verbs = first ? (acts & (ACT_JUMP | ACT_SLIDE | ACT_DASH)) : 0;
        first = false;
        react(farm.step(TICK, verbs));
        accumulator -= TICK;
      }
    } else {
      accumulator = 0;
    }
    painter.draw(farm.state, screen, best, sounds.muted);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCR_PLAY) {
      screen = SCR_PAUSED;
      announce('Paused.');
    }
  });

  announce("Pipkin's Great Escape. Press Space or click to run.");
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
