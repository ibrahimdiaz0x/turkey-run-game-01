// Pipkin's run: the turkey, Farmer Hank behind him, and everything the farm
// throws in the way. No drawing and no browser in here — step() advances one
// fixed step and returns what happened as bit flags, so the caller can react
// (sounds, announcements) without the world knowing about screens.
import {
  ARENA, ESCAPE_METRES, FARMER, HEARTS, PACE, POINTS, PX_PER_METRE, SPAWN, TURKEY,
} from './tuning.js';

export const OB_HAY = 0;
export const OB_FENCE = 1;
export const OB_OVEN = 2;
export const OB_KNIFE = 3;
export const OB_PUDDLE = 4;

export const PK_CORN = 0;
export const PK_PUMPKIN = 1;
export const PK_FEATHER = 2;

export const EV_PICKUP = 1;
export const EV_HURT = 2;
export const EV_CAUGHT = 4;
export const EV_ESCAPED = 8;
export const EV_SMASH = 16;
export const EV_DASH = 32;
export const EV_SHIELD = 64;

function hits(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function makeFarm(chance) {
  const bird = {
    x: TURKEY.x, y: ARENA.groundY - TURKEY.standH, w: TURKEY.standW, h: TURKEY.standH,
    vy: 0, grounded: true, sliding: 0, dashing: 0, dashReady: 0, hurt: 0, shield: 0,
    stride: 0, airborne: false,
  };
  const obstacles = [];
  const pickups = [];
  for (let i = 0; i < 40; i += 1) obstacles.push({ on: false, kind: OB_HAY, x: 0, y: 0, w: 0, h: 0, speed: 0, bob: 0 });
  for (let i = 0; i < 24; i += 1) pickups.push({ on: false, kind: PK_CORN, x: 0, y: 0, w: 0, h: 0, bob: 0 });

  const state = {
    bird, obstacles, pickups,
    score: 0, hearts: HEARTS, level: 1, metres: 0, scrolled: 0,
    farmerGap: FARMER.startGap, elapsed: 0,
    obstacleTimer: 1.2, pickupTimer: 0.6, speed: PACE.base,
    over: false, escaped: false, caught: false,
  };

  function reset() {
    bird.y = ARENA.groundY - TURKEY.standH;
    bird.w = TURKEY.standW; bird.h = TURKEY.standH;
    bird.vy = 0; bird.grounded = true; bird.sliding = 0; bird.dashing = 0;
    bird.dashReady = 0; bird.hurt = 0; bird.shield = 0; bird.stride = 0; bird.airborne = false;
    for (const o of obstacles) o.on = false;
    for (const p of pickups) p.on = false;
    state.score = 0; state.hearts = HEARTS; state.level = 1;
    state.metres = 0; state.scrolled = 0; state.farmerGap = FARMER.startGap;
    state.elapsed = 0; state.obstacleTimer = 1.2; state.pickupTimer = 0.6;
    state.speed = PACE.base; state.over = false; state.escaped = false; state.caught = false;
  }

  function freeObstacle() {
    for (const o of obstacles) if (!o.on) return o;
    return null;
  }
  function freePickup() {
    for (const p of pickups) if (!p.on) return p;
    return null;
  }

  function levelFor(metres) {
    return Math.min(PACE.maxLevel, 1 + Math.floor(metres / PACE.metresPerLevel));
  }

  function spawnObstacle() {
    const o = freeObstacle();
    if (o === null) return;
    const roll = chance();
    o.on = true; o.bob = chance() * Math.PI * 2;
    o.x = ARENA.width + 40;
    if (roll < 0.3) { // Hay bale: jump it.
      o.kind = OB_HAY; o.w = 66 + chance() * 26; o.h = 52; o.y = ARENA.groundY - o.h;
    } else if (roll < 0.52) { // Fence: jump it.
      o.kind = OB_FENCE; o.w = 30; o.h = 64; o.y = ARENA.groundY - o.h;
    } else if (roll < 0.68) { // The oven, glowing hot: jump it, never touch it.
      o.kind = OB_OVEN; o.w = 74; o.h = 84; o.y = ARENA.groundY - o.h;
    } else if (roll < 0.86) { // A thrown carving knife, spinning at head height: slide under it.
      o.kind = OB_KNIFE; o.w = 58; o.h = 20;
      o.y = ARENA.groundY - TURKEY.standH + 8; o.speed = 150 + chance() * 120;
    } else { // Mud puddle: jump it or wade through and lose ground.
      o.kind = OB_PUDDLE; o.w = 96 + chance() * 50; o.h = 14; o.y = ARENA.groundY - o.h;
    }
    if (o.kind !== OB_KNIFE) o.speed = 0;
  }

  function spawnPickup() {
    const p = freePickup();
    if (p === null) return;
    const roll = chance();
    p.on = true; p.bob = chance() * Math.PI * 2;
    p.x = ARENA.width + 40;
    if (roll < 0.68) {
      p.kind = PK_CORN; p.w = 30; p.h = 34;
      p.y = ARENA.groundY - 96 - chance() * 90;
    } else if (roll < 0.9) {
      p.kind = PK_PUMPKIN; p.w = 40; p.h = 36;
      p.y = ARENA.groundY - 56 - chance() * 130;
    } else {
      p.kind = PK_FEATHER; p.w = 34; p.h = 30;
      p.y = ARENA.groundY - 150 - chance() * 60;
    }
  }

  function hurtBird(events) {
    if (bird.shield > 0) {
      bird.shield = 0;
      return events | EV_SHIELD;
    }
    if (bird.hurt > 0 || state.over) return events;
    state.hearts -= 1;
    bird.hurt = TURKEY.hurtTime;
    state.farmerGap -= FARMER.stumbleCost;
    if (state.hearts <= 0 || state.farmerGap <= 0) {
      state.over = true; state.caught = true;
      return events | EV_HURT | EV_CAUGHT;
    }
    return events | EV_HURT;
  }

  function step(dt, acts) {
    if (state.over) return 0;
    let events = 0;
    state.elapsed += dt;
    state.level = levelFor(state.metres);
    const dashing = bird.dashing > 0;
    const pace = PACE.base + PACE.perLevel * (state.level - 1);
    state.speed = dashing ? pace * TURKEY.dashBoost : pace;

    // Verbs: jump, slide, dash.
    if ((acts & 1) && bird.grounded) {
      bird.vy = -TURKEY.jumpSpeed; bird.grounded = false; bird.airborne = true;
    }
    if ((acts & 2) && bird.grounded && bird.sliding <= 0) bird.sliding = TURKEY.slideTime;
    if ((acts & 4) && bird.dashReady <= 0 && bird.grounded) {
      bird.dashing = TURKEY.dashTime; bird.dashReady = TURKEY.dashCooldown;
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.dashPush);
      events |= EV_DASH;
    }

    if (bird.dashReady > 0) bird.dashReady -= dt;
    if (bird.dashing > 0) bird.dashing -= dt;
    if (bird.sliding > 0) bird.sliding -= dt;
    if (bird.hurt > 0) bird.hurt -= dt;
    if (bird.shield > 0) bird.shield -= dt;

    // Gravity and the ground. y is the top of the bird's box; while airborne
    // the box is always standing height, sliding only ever happens grounded.
    bird.vy += TURKEY.gravity * dt;
    bird.y += bird.vy * dt;
    if (bird.y >= ARENA.groundY - TURKEY.standH) {
      bird.y = ARENA.groundY - TURKEY.standH; bird.vy = 0; bird.grounded = true; bird.airborne = false;
    }
    if (bird.sliding > 0 && bird.grounded) { bird.w = TURKEY.slideW; bird.h = TURKEY.slideH; }
    else { bird.w = TURKEY.standW; bird.h = TURKEY.standH; }
    if (bird.grounded) bird.y = ARENA.groundY - bird.h;
    bird.stride += dt * (bird.grounded ? state.speed / 34 : 4);

    // The world scrolls; the escape meter fills.
    const advance = state.speed * dt;
    state.scrolled += advance;
    state.metres = state.scrolled / PX_PER_METRE;
    state.score += advance * 0.02;
    state.farmerGap -= FARMER.creepPerSecond * dt;
    if (state.farmerGap <= 0) {
      state.over = true; state.caught = true;
      return events | EV_CAUGHT;
    }
    if (state.metres >= ESCAPE_METRES) {
      state.over = true; state.escaped = true;
      state.score += 500;
      return events | EV_ESCAPED;
    }

    // Spawning.
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      const every = Math.max(SPAWN.obstacleMin, SPAWN.obstacleEvery * SPAWN.obstacleEveryScale ** (state.level - 1));
      state.obstacleTimer = every * (0.75 + chance() * 0.5);
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup();
      state.pickupTimer = SPAWN.pickupEvery + chance() * SPAWN.pickupJitter;
    }

    // Pickups: corn, pumpkin, golden feather.
    for (const p of pickups) {
      if (!p.on) continue;
      p.x -= advance; p.bob += dt * 5;
      if (p.x < -60) { p.on = false; continue; }
      const box = { x: p.x, y: p.y + Math.sin(p.bob) * 4, w: p.w, h: p.h };
      if (bird.hurt <= 0 && hits(bird, box)) {
        p.on = false;
        if (p.kind === PK_CORN) { state.score += POINTS.corn; state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.cornPush); }
        else if (p.kind === PK_PUMPKIN) { state.score += POINTS.pumpkin; state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.pumpkinPush); }
        else { state.score += POINTS.feather; bird.shield = TURKEY.shieldTime; state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.featherPush); }
        events |= EV_PICKUP;
      }
    }

    // Obstacles.
    for (const o of obstacles) {
      if (!o.on) continue;
      o.x -= advance + (o.kind === OB_KNIFE ? o.speed * dt : 0);
      o.bob += dt * 9;
      if (o.x < -140) { o.on = false; continue; }
      const box = { x: o.x + 6, y: o.y + 4, w: o.w - 12, h: o.h - 6 };
      if (bird.hurt > 0 || !hits(bird, box)) continue;
      if (o.kind === OB_PUDDLE) {
        // Wading through mud costs ground, not a heart.
        o.on = false;
        state.farmerGap -= FARMER.stumbleCost * 0.6;
        events |= EV_HURT;
        continue;
      }
      if (dashing && (o.kind === OB_HAY || o.kind === OB_FENCE)) {
        o.on = false; state.score += POINTS.smash;
        events |= EV_SMASH;
        continue;
      }
      o.on = false;
      events = hurtBird(events);
      if (state.over) return events;
    }
    return events;
  }

  // Staging helper: place Pipkin near the forest gate so the escape shot can
  // play the final stretch for real instead of faking the win screen.
  // It also revives a bird that was caught on the way, as staging only.
  function skipTo(metres) {
    state.scrolled = metres * PX_PER_METRE;
    state.metres = metres;
    state.farmerGap = FARMER.startGap;
    state.hearts = HEARTS;
    state.over = false; state.escaped = false; state.caught = false;
    bird.hurt = 0; bird.shield = 0;
    for (const o of obstacles) o.on = false;
    for (const p of pickups) p.on = false;
  }

  reset();
  return { state, reset, step, skipTo };
}
