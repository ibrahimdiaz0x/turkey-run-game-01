// The screenshot scenes behind ?shot=title|play|caught|escaped. Each one
// plays the real rules forward from a fresh farm, steered by a simple pilot
// (jump the ground things, slide under the knives, dash when Hank is close),
// so the frame is what a real run looks like and the same seed always gives
// the same frame. The escape scene skips to 30 m short of the forest gate
// and plays the final stretch for real.
import { TICK } from './tuning.js';
import { EV_CAUGHT, EV_ESCAPED, OB_KNIFE, OB_PUDDLE } from './farm.js';
import { SCR_CAUGHT, SCR_ESCAPED, SCR_PLAY, SCR_TITLE } from './painter.js';

const TITLE_SECONDS = 4;
const PLAY_SECONDS = 16;
const LIMIT_SECONDS = 600;

/** The careful pilot: reads the nearest thing ahead and reacts in time. */
function carefulPilot(state) {
  const bird = state.bird;
  let acts = 0;
  if (!bird.grounded) return acts;
  let nearest = null;
  for (const o of state.obstacles) {
    if (!o.on) continue;
    const gap = o.x - (bird.x + bird.w);
    if (gap < -20 || gap > 460) continue;
    if (nearest === null || gap < nearest.gap) nearest = { gap, kind: o.kind };
  }
  if (nearest !== null) {
    if (nearest.kind === OB_KNIFE) {
      if (nearest.gap < 220) acts |= 2;
    } else if (nearest.gap < 200) {
      acts |= 1;
    }
  }
  if (state.farmerGap < 160 && bird.dashReady <= 0) acts |= 4;
  return acts;
}

/** The careless pilot: reacts far too late and never slides or dashes. */
function carelessPilot(state) {
  const bird = state.bird;
  if (!bird.grounded) return 0;
  for (const o of state.obstacles) {
    if (!o.on) continue;
    const gap = o.x - (bird.x + bird.w);
    if (gap > 0 && gap < 80 && o.kind !== OB_KNIFE && o.kind !== OB_PUDDLE) return 1;
  }
  return 0;
}

export function stageShot(name, farm) {
  farm.reset();
  if (name !== 'play' && name !== 'caught' && name !== 'escaped') {
    for (let i = 0; i < TITLE_SECONDS / TICK; i += 1) farm.step(TICK, carefulPilot(farm.state));
    return { screen: SCR_TITLE, best: 1250 };
  }
  if (name === 'escaped') {
    farm.skipTo(1470);
    for (let i = 0; i < 40 / TICK; i += 1) {
      const events = farm.step(TICK, carefulPilot(farm.state));
      if (events & EV_ESCAPED) break;
      if (events & EV_CAUGHT) { farm.skipTo(1492); }
    }
    return { screen: farm.state.escaped ? SCR_ESCAPED : SCR_PLAY, best: Math.floor(farm.state.score) };
  }
  const pilot = name === 'caught' ? carelessPilot : carefulPilot;
  const limit = name === 'caught' ? LIMIT_SECONDS : PLAY_SECONDS;
  for (let i = 0; i < limit / TICK; i += 1) {
    const events = farm.step(TICK, pilot(farm.state));
    if (events & EV_CAUGHT) break;
  }
  const caught = farm.state.caught;
  return { screen: caught ? SCR_CAUGHT : SCR_PLAY, best: Math.floor(farm.state.score) };
}
