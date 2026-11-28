// The screenshot autopilot: drives the game by its own rules until a chosen moment,
// then leaves the world exactly there for the renderer. A shot is a real frame of
// the game, not a picture: the world is stepped with ordinary inputs, and the only
// posing is nudging the farmer's gap to a value the game reaches on its own.

import { JET, TURKEY } from './config.js';
import { EVENT_ESCAPED } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const TURKEY_RIGHT = TURKEY.runX + TURKEY.width;

/** The nearest obstacle still ahead of the turkey, or null. */
function nearestAhead(state) {
  let best = null;
  for (const item of state.obstacles) {
    if (!item.active || item.x + item.w < TURKEY_RIGHT) continue;
    if (best === null || item.x < best.x) best = item;
  }
  return best;
}

/** One frame of competent play: jump the jumpable, duck the low, dash when cornered. */
function autopilotInput(state) {
  const input = { jump: false, dash: false, hide: false, duckHeld: false };
  const item = nearestAhead(state);
  const speed = Math.max(1, state.speed);
  if (item !== null) {
    const ahead = item.x - TURKEY_RIGHT;
    if (item.clear === 'jump') {
      if (ahead < speed * 0.24 && state.turkey.y === 0) input.jump = true;
    } else if (item.clear === 'duck') {
      if (ahead < 130) input.duckHeld = true;
    } else if (item.clear === 'jet') {
      // The flame cycles: jump if it is lit, or if it lights while the turkey
      // is crossing it.
      const cycle = JET.onTime + JET.offTime;
      const phase = state.jetClock % cycle;
      const on = phase < JET.onTime;
      const timeToOn = on ? 0 : cycle - phase;
      const willLight = on || timeToOn < 0.6;
      if (willLight && ahead < speed * 0.24 && state.turkey.y === 0) input.jump = true;
    }
  }
  // A lunge is dodged by being airborne (or dashing) when it lands.
  if (state.farmer.state === 'lunge' && state.turkey.y === 0) input.jump = true;
  if (state.farmer.gap < 110 && state.turkey.dashCooldown <= 0) input.dash = true;
  return input;
}

/**
 * Step the world with the autopilot until `done(state)` is true, or the run ends,
 * or `maxSteps` pass. Returns true when the goal was reached.
 */
function playUntil(world, done, maxSteps) {
  for (let i = 0; i < maxSteps; i += 1) {
    const events = world.step(STEP, autopilotInput(world.state), false);
    if (done(world.state, events)) return true;
    if (world.state.over) return false;
  }
  return false;
}

export function createShots(world) {
  const state = world.state;

  function shotPlay() {
    // Mid-run in the farmyard, a few seconds in, the farmer closing in.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      world.reset();
      if (playUntil(world, (s) => s.metres >= 42, 60 * 12)) {
        state.farmer.gap = 64;
        return SCREEN_PLAY;
      }
    }
    world.reset();
    playUntil(world, (s) => s.metres >= 20, 60 * 12);
    state.farmer.gap = 64;
    return SCREEN_PLAY;
  }

  function shotTitle() {
    // The title screen over a living farmyard backdrop.
    world.reset();
    for (let i = 0; i < 90; i += 1) world.step(STEP, { jump: false, dash: false, hide: false, duckHeld: false }, true);
    return SCREEN_TITLE;
  }

  function shotKitchen() {
    // The kitchen, past the stage banner: a lit oven jet and a carving knife near
    // the turkey, the farmer right behind.
    for (let attempt = 0; attempt < 4; attempt += 1) {
      world.reset();
      if (!playUntil(world, (s) => s.metres >= 430, 60 * 60)) continue;
      // Prefer a frame with the timed oven jet or the carving knife in view;
      // an oven will do if neither shows up in the next few seconds.
      const found = playUntil(world, (s) => {
        for (const item of s.obstacles) {
          if (!item.active) continue;
          if ((item.kind === 'jet' || item.kind === 'knife') && item.x > TURKEY_RIGHT + 30 && item.x < TURKEY_RIGHT + 300) return true;
        }
        return false;
      }, 60 * 8) || playUntil(world, (s) => {
        for (const item of s.obstacles) {
          if (!item.active) continue;
          if (item.kind === 'oven' && item.x > TURKEY_RIGHT + 30 && item.x < TURKEY_RIGHT + 300) return true;
        }
        return false;
      }, 60 * 4);
      if (found || state.metres > 430) {
        state.farmer.gap = 82;
        return SCREEN_PLAY;
      }
    }
    world.reset();
    playUntil(world, (s) => s.metres >= 430, 60 * 60);
    state.farmer.gap = 82;
    return SCREEN_PLAY;
  }

  function shotEscaped() {
    // The whole run, played to the window at 800 m.
    for (let attempt = 0; attempt < 4; attempt += 1) {
      world.reset();
      if (playUntil(world, (s, events) => (events & EVENT_ESCAPED) !== 0, 60 * 90)) return SCREEN_ESCAPED;
    }
    // No escape this time: show the honest end, a caught run, not a fake escape.
    world.reset();
    playUntil(world, (s) => s.metres >= 400, 60 * 90);
    return SCREEN_OVER;
  }

  function apply(name) {
    if (name === '1-play') return shotPlay();
    if (name === '2-title') return shotTitle();
    if (name === '3-kitchen') return shotKitchen();
    if (name === '4-escaped') return shotEscaped();
    return shotTitle();
  }

  return { apply, autopilotInput, playUntil };
}
