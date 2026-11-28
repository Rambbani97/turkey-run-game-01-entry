// The game's rules and state, with no drawing and no browser in it: the turkey, the
// farmer chasing it, the obstacles and pickups of two stages, hiding in haystacks,
// scoring, lives and distance. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing about
// screens or sound. Nothing here allocates after createWorld returns.

import { FIELD, JET, OBSTACLE, FARMER, PICKUP, PX_PER_METRE, RUN, TURKEY } from './config.js';
import { pick, range } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_STUMBLE = 2;
export const EVENT_CORN = 4;
export const EVENT_FEATHER = 8;
export const EVENT_SHIELD = 16;
export const EVENT_HIDE = 32;
export const EVENT_FOUND = 64;
export const EVENT_LUNGE = 128;
export const EVENT_LUNGE_MISS = 256;
export const EVENT_OVER = 512;
export const EVENT_ESCAPED = 1024;
export const EVENT_STAGE = 2048;
export const EVENT_NEAR_MISS = 4096;
export const EVENT_LAND = 8192;
export const EVENT_JUMP = 16384;
export const EVENT_DASH = 32768;

/** What each obstacle kind is: how wide and tall, and how the turkey clears it. */
const KINDS = {
  fence: { w: 26, h: 64, clear: 'jump' },
  bale: { w: 70, h: 58, clear: 'jump' },
  mud: { w: 92, h: 18, clear: 'jump', soft: true },
  scarecrow: { w: 42, h: 112, clear: 'duck' },
  pumpkin: { w: 56, h: 44, clear: 'jump' },
  oven: { w: 92, h: 96, clear: 'jump' },
  knife: { w: 30, h: 72, clear: 'jump' },
  pot: { w: 64, h: 52, clear: 'jump' },
  pin: { w: 82, h: 26, clear: 'jump' },
  pan: { w: 52, h: 62, clear: 'duck' },
  jet: { w: JET.width, h: JET.flameHeight, clear: 'jet' },
};

const FARM_KINDS = ['fence', 'bale', 'mud', 'scarecrow', 'pumpkin'];
const KITCHEN_KINDS = ['oven', 'knife', 'pot', 'pin', 'pan', 'jet', 'oven', 'knife'];
const POOL_OBSTACLES = 24;
const POOL_PICKUPS = 16;
const POOL_HAYS = 6;

function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function createWorld(random) {
  const turkey = { y: 0, vy: 0, ducking: false, dashing: false, dashTimer: 0, dashCooldown: 0, invulnerable: 0, shield: false, hidden: false, hiddenTimer: 0, cycle: 0, slowTimer: 0 };
  const farmer = { gap: FARMER.startGap, state: 'chase', timer: 0, cycle: 0, lunged: false };
  const obstacles = [];
  const pickups = [];
  const hays = [];
  for (let i = 0; i < POOL_OBSTACLES; i += 1) obstacles.push({ active: false, kind: 'fence', x: 0, y: 0, w: 0, h: 0, clear: 'jump', soft: false, phase: 0, counted: false });
  for (let i = 0; i < POOL_PICKUPS; i += 1) pickups.push({ active: false, kind: 'corn', x: 0, y: 0, w: 30, h: 30, phase: 0 });
  for (let i = 0; i < POOL_HAYS; i += 1) hays.push({ active: false, x: 0, w: 110 });

  const state = {
    turkey, farmer, obstacles, pickups, hays,
    distance: 0, metres: 0, score: 0, lives: RUN.lives, stage: 1,
    speed: RUN.baseSpeed, elapsed: 0, obstacleTimer: 2.2, pickupTimer: 1.4, hayTimer: 6,
    jetClock: 0, over: false, escaped: false, stageAnnounced: false,
  };

  function reset() {
    turkey.y = 0; turkey.vy = 0; turkey.ducking = false; turkey.dashing = false;
    turkey.dashTimer = 0; turkey.dashCooldown = 0; turkey.invulnerable = 0;
    turkey.shield = false; turkey.hidden = false; turkey.hiddenTimer = 0; turkey.cycle = 0; turkey.slowTimer = 0;
    farmer.gap = FARMER.startGap; farmer.state = 'chase'; farmer.timer = 0; farmer.cycle = 0; farmer.lunged = false;
    for (const item of obstacles) item.active = false;
    for (const item of pickups) item.active = false;
    for (const item of hays) item.active = false;
    state.distance = 0; state.metres = 0; state.score = 0; state.lives = RUN.lives; state.stage = 1;
    state.speed = RUN.baseSpeed; state.elapsed = 0; state.obstacleTimer = 2.2; state.pickupTimer = 1.4;
    state.hayTimer = 6; state.jetClock = 0; state.over = false; state.escaped = false; state.stageAnnounced = false;
  }

  function freeObstacle() {
    for (const item of obstacles) if (!item.active) return item;
    return null;
  }
  function freePickup() {
    for (const item of pickups) if (!item.active) return item;
    return null;
  }
  function freeHay() {
    for (const item of hays) if (!item.active) return item;
    return null;
  }

  function spawnObstacle() {
    const item = freeObstacle();
    if (item === null) return;
    const kind = state.stage === 1 ? pick(random, FARM_KINDS) : pick(random, KITCHEN_KINDS);
    const def = KINDS[kind];
    item.active = true; item.kind = kind; item.w = def.w; item.h = def.h;
    item.clear = def.clear; item.soft = Boolean(def.soft);
    item.x = OBSTACLE.spawnX; item.y = FIELD.groundY - def.h;
    item.phase = random() * Math.PI * 2; item.counted = false;
  }

  function spawnPickup() {
    const item = freePickup();
    if (item === null) return;
    const roll = random();
    const kind = roll < PICKUP.pumpkinChance ? 'pumpkin' : roll < PICKUP.pumpkinChance + PICKUP.featherChance ? 'feather' : 'corn';
    item.active = true; item.kind = kind;
    item.x = OBSTACLE.spawnX + range(random, 0, 160);
    item.y = kind === 'feather' ? FIELD.groundY - 190 : kind === 'pumpkin' ? FIELD.groundY - 34 : FIELD.groundY - 40;
    item.phase = random() * Math.PI * 2;
  }

  function spawnHay() {
    const item = freeHay();
    if (item === null) return;
    item.active = true;
    item.x = OBSTACLE.spawnX + range(random, 0, 120);
  }

  function obstacleInterval() {
    const progress = state.metres / RUN.escapeMetres;
    return Math.max(OBSTACLE.minInterval, OBSTACLE.interval * Math.pow(OBSTACLE.intervalScale, progress * 6));
  }

  function currentSpeed() {
    const progress = state.metres / RUN.escapeMetres;
    let speed = RUN.baseSpeed + (RUN.maxSpeed - RUN.baseSpeed) * progress;
    if (turkey.slowTimer > 0) speed *= 0.55;
    if (turkey.dashing) speed += TURKEY.dashSpeed;
    return speed;
  }

  function turkeyBox() {
    const height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
    return { x: TURKEY.runX, y: FIELD.groundY - height - turkey.y, w: TURKEY.width, h: height };
  }

  function hurt(events) {
    if (turkey.invulnerable > 0 || turkey.dashing || turkey.hidden) return events;
    if (turkey.shield) {
      turkey.shield = false;
      turkey.invulnerable = TURKEY.invulnerable;
      farmer.gap = Math.max(30, farmer.gap - 40);
      return events | EVENT_SHIELD;
    }
    state.lives -= 1;
    turkey.invulnerable = TURKEY.invulnerable;
    farmer.gap = Math.max(10, farmer.gap - (FARMER.stumbleCost + FARMER.hitCost));
    events |= EVENT_HIT;
    if (state.lives <= 0) {
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  /**
   * One fixed step. `input` carries the frame's edges: jump, dash, hide (pressed this
   * frame) and duckHeld (held now). With `harmless` set (the title screen's backdrop)
   * the world scrolls but nothing touches the turkey and nothing scores.
   */
  function step(dt, input, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.jetClock += dt;
    const jetCycle = JET.onTime + JET.offTime;
    const jetOn = (state.jetClock % jetCycle) < JET.onTime;
    const jetWarn = !jetOn && (state.jetClock % jetCycle) > JET.offTime - JET.warnTime;

    if (turkey.hidden) {
      // Hiding freezes the run: the farmer searches while the world holds its breath.
      turkey.hiddenTimer -= dt;
      farmer.timer -= dt;
      if (turkey.hiddenTimer <= 0 || input.jump) {
        turkey.hidden = false;
        farmer.state = 'chase';
        farmer.gap = FARMER.safeGap;
        events |= EVENT_FOUND;
      }
      return events;
    }

    if (harmless) {
      // Title backdrop: the farm scrolls by, nothing scores, nothing can hurt the turkey.
      state.obstacleTimer -= dt;
      if (state.obstacleTimer <= 0) {
        spawnObstacle();
        state.obstacleTimer += obstacleInterval() * range(random, 0.85, 1.25);
      }
      for (const item of obstacles) {
        if (!item.active) continue;
        item.x -= RUN.baseSpeed * dt;
        if (item.x + item.w < -60) item.active = false;
      }
      for (const item of pickups) {
        if (!item.active) continue;
        item.x -= RUN.baseSpeed * dt;
        if (item.x + item.w < -40) item.active = false;
      }
      return 0;
    }

    const speed = currentSpeed();
    state.speed = speed;
    state.distance += speed * dt;
    state.metres = state.distance / PX_PER_METRE;

    if (!state.stageAnnounced && state.stage === 1 && state.metres >= RUN.stageTwoMetres) {
      state.stage = 2;
      state.stageAnnounced = true;
      state.score += PICKUP.stageBonus;
      events |= EVENT_STAGE;
    }

    if (state.metres >= RUN.escapeMetres && !state.escaped) {
      state.escaped = true;
      state.score += PICKUP.escapeBonus;
      return events | EVENT_ESCAPED;
    }

    // --- the turkey: jump, duck, dash, gravity, landing ---
    const wasAirborne = turkey.y > 0;
    if (input.jump && turkey.y === 0 && !turkey.ducking) {
      turkey.vy = TURKEY.jumpSpeed;
      events |= EVENT_JUMP;
    }
    if (input.dash && turkey.dashCooldown <= 0 && !turkey.dashing) {
      turkey.dashing = true;
      turkey.dashTimer = TURKEY.dashTime;
      turkey.dashCooldown = TURKEY.dashCooldown;
      farmer.gap = Math.min(FARMER.startGap + 60, farmer.gap + 45);
      events |= EVENT_DASH;
    }
    turkey.ducking = Boolean(input.duckHeld) && turkey.y === 0;
    if (turkey.vy !== 0 || turkey.y > 0) {
      turkey.vy -= TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y <= 0) {
        turkey.y = 0;
        turkey.vy = 0;
        if (wasAirborne) events |= EVENT_LAND;
      }
    }
    if (turkey.dashTimer > 0) {
      turkey.dashTimer -= dt;
      if (turkey.dashTimer <= 0) turkey.dashing = false;
    }
    if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    if (turkey.slowTimer > 0) turkey.slowTimer -= dt;
    turkey.cycle += dt * (speed / 34);

    // --- the farmer: chase, search, lunge, stumble ---
    farmer.cycle += dt * 9;
    if (farmer.state === 'chase') {
      farmer.gap = Math.min(FARMER.startGap + 60, farmer.gap + FARMER.recover * dt);
      if (farmer.gap <= FARMER.lungeGap) {
        farmer.state = 'lunge';
        farmer.timer = FARMER.lungeWindup;
        events |= EVENT_LUNGE;
      }
    } else if (farmer.state === 'lunge') {
      farmer.timer -= dt;
      if (farmer.timer <= 0) {
        if (turkey.y > 0 || turkey.dashing) {
          farmer.state = 'stumble';
          farmer.timer = 0.9;
          farmer.gap = FARMER.safeGap;
          events |= EVENT_LUNGE_MISS;
        } else {
          state.over = true;
          return events | EVENT_OVER;
        }
      }
    } else if (farmer.state === 'stumble') {
      farmer.timer -= dt;
      farmer.gap = Math.min(FARMER.startGap + 60, farmer.gap + 90 * dt);
      if (farmer.timer <= 0) farmer.state = 'chase';
    }

    // --- spawns ---
    state.obstacleTimer -= dt;
    if (state.obstacleTimer <= 0) {
      spawnObstacle();
      state.obstacleTimer += obstacleInterval() * range(random, 0.85, 1.25);
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup();
      state.pickupTimer += PICKUP.cornInterval * range(random, 0.8, 1.3);
    }
    if (state.stage === 1) {
      state.hayTimer -= dt;
      if (state.hayTimer <= 0) {
        spawnHay();
        state.hayTimer += range(random, 8, 12);
      }
    }

    const box = turkeyBox();

    // --- haystacks: press hide inside one to vanish from the farmer ---
    for (const hay of hays) {
      if (!hay.active) continue;
      hay.x -= speed * dt;
      if (hay.x + hay.w < -40) { hay.active = false; continue; }
      if (input.hide && !harmless && overlaps(box.x, box.y, box.w, box.h, hay.x, FIELD.groundY - 84, hay.w, 84)) {
        hay.active = false;
        turkey.hidden = true;
        turkey.hiddenTimer = 1.3;
        farmer.state = 'search';
        farmer.timer = FARMER.searchTime;
        events |= EVENT_HIDE;
      }
    }

    // --- obstacles: move, collide, near-miss ---
    for (const item of obstacles) {
      if (!item.active) continue;
      item.x -= speed * dt;
      if (item.x + item.w < -60) { item.active = false; continue; }
      if (harmless) continue;
      const hit = overlaps(box.x, box.y, box.w, box.h, item.x, item.y, item.w, item.h);
      if (item.clear === 'jet') {
        if (hit) {
          if (!jetOn) {
            item.active = false;
            if (!item.counted) { item.counted = true; state.score += PICKUP.nearMissPoints; events |= EVENT_NEAR_MISS; }
          } else if (box.y + box.h <= item.y + 6) {
            // Feet above the flame's top: a clean jump over a lit jet.
            item.active = false;
            if (!item.counted) { item.counted = true; state.score += PICKUP.nearMissPoints; events |= EVENT_NEAR_MISS; }
          } else {
            item.active = false;
            events = hurt(events);
            if (state.over) return events;
          }
        }
        continue;
      }
      if (!hit) {
        // Cleared it: a jump obstacle passed with the turkey's feet just above its top.
        if (!item.counted && item.clear === 'jump' && item.x + item.w < box.x && box.y + box.h <= item.y + 30 && box.y + box.h > item.y - 4) {
          item.counted = true;
          state.score += PICKUP.nearMissPoints;
          events |= EVENT_NEAR_MISS;
        }
        continue;
      }
      if (item.clear === 'jump') {
        if (box.y + box.h <= item.y + 8) {
          item.active = false;
          if (!item.counted) { item.counted = true; state.score += PICKUP.nearMissPoints; events |= EVENT_NEAR_MISS; }
          continue;
        }
        item.active = false;
        if (item.soft) {
          turkey.slowTimer = 0.8;
          farmer.gap = Math.max(10, farmer.gap - 70);
          events |= EVENT_STUMBLE;
        } else {
          events = hurt(events);
          if (state.over) return events;
        }
      } else {
        // Duck obstacle: ducking slides under it; standing into it hurts.
        if (turkey.ducking) {
          item.active = false;
          if (!item.counted) { item.counted = true; state.score += PICKUP.nearMissPoints; events |= EVENT_NEAR_MISS; }
        } else {
          item.active = false;
          events = hurt(events);
          if (state.over) return events;
        }
      }
    }

    // --- pickups ---
    for (const item of pickups) {
      if (!item.active) continue;
      item.x -= speed * dt;
      item.phase += dt * 4;
      if (item.x + item.w < -40) { item.active = false; continue; }
      if (harmless) continue;
      const itemBox = { x: item.x, y: item.y + Math.sin(item.phase) * 4, w: item.w, h: item.h };
      if (overlaps(box.x, box.y, box.w, box.h, itemBox.x, itemBox.y, itemBox.w, itemBox.h)) {
        item.active = false;
        if (item.kind === 'corn') { state.score += PICKUP.cornPoints; events |= EVENT_CORN; }
        else if (item.kind === 'feather') { state.score += PICKUP.featherPoints; events |= EVENT_FEATHER; }
        else { turkey.shield = true; events |= EVENT_SHIELD; }
      }
    }

    // Distance itself is worth points: one per metre, counted as it is run.
    state.score += speed * dt / PX_PER_METRE;
    return events;
  }

  reset();
  return { state, reset, step };
}
