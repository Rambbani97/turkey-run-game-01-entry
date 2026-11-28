// The game's spine: the animation loop, the screen state machine, and the wiring
// between the input, the world, the renderer and the sound. The rules live in
// world.js, the pictures in render.js, the sound in audio.js — this file only
// decides what happens when.

import { createAudio } from './audio.js';
import { createInput, ACTION_CONFIRM, ACTION_DASH, ACTION_HIDE, ACTION_JUMP, ACTION_MUTE, ACTION_PAUSE } from './input.js';
import { createRandom } from './random.js';
import { createRenderer, SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createShots } from './shots.js';
import {
  createWorld,
  EVENT_CORN, EVENT_DASH, EVENT_ESCAPED, EVENT_FEATHER, EVENT_FOUND, EVENT_HIDE,
  EVENT_HIT, EVENT_JUMP, EVENT_LAND, EVENT_LUNGE, EVENT_LUNGE_MISS, EVENT_NEAR_MISS,
  EVENT_OVER, EVENT_SHIELD, EVENT_STAGE, EVENT_STUMBLE,
} from './world.js';

const STEP = 1 / 60;
const BEST_KEY = 'turkey-run-best-metres';

const canvas = document.getElementById('game');
const input = createInput(canvas);
// Screenshot mode (?shot=…) plays from a fixed seed so the four screenshots are
// the same frame every time they are taken; live play seeds from the clock.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const random = createRandom(shot !== null ? 20261128 : (Date.now() ^ 0x9e3779b9) >>> 0);
const world = createWorld(random);
const renderer = createRenderer(canvas);
const audio = createAudio();
const shots = createShots(world);

let screen = SCREEN_TITLE;
let best = 0;
try { best = Number(localStorage.getItem(BEST_KEY) || 0) || 0; } catch (error) { best = 0; }
let accumulator = 0;
let last = performance.now();

/** The run ends with a state change; record the best distance and stop the music. */
function endRun(escaped) {
  best = Math.max(best, world.state.metres);
  try { localStorage.setItem(BEST_KEY, String(Math.floor(best))); } catch (error) { /* private mode */ }
  screen = escaped ? SCREEN_ESCAPED : SCREEN_OVER;
  audio.stopMusic();
  if (escaped) audio.escaped();
  else audio.caught();
}

function playEventSounds(events) {
  if (events & EVENT_JUMP) audio.jump();
  if (events & EVENT_LAND) audio.land();
  if (events & EVENT_DASH) audio.dash();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_STUMBLE) audio.land();
  if (events & EVENT_CORN) audio.corn();
  if (events & EVENT_FEATHER) audio.feather();
  if (events & EVENT_SHIELD) audio.shield();
  if (events & EVENT_HIDE) audio.hide();
  if (events & EVENT_FOUND) audio.found();
  if (events & EVENT_LUNGE) audio.alarm();
  if (events & EVENT_LUNGE_MISS) audio.nearMiss();
  if (events & EVENT_NEAR_MISS) audio.nearMiss();
  if (events & EVENT_STAGE) audio.stage();
}

/** One fixed step of the game, driven by the screen we are on. */
function frameStep(actions) {
  if (screen === SCREEN_TITLE) {
    world.step(STEP, { jump: false, dash: false, hide: false, duckHeld: false }, true);
    if (actions & ACTION_CONFIRM) {
      world.reset();
      screen = SCREEN_PLAY;
      audio.unlock();
      audio.startMusic();
      audio.click();
    }
    return 0;
  }
  if (screen === SCREEN_PLAY) {
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      audio.stopMusic();
      return 0;
    }
    const events = world.step(STEP, {
      jump: (actions & ACTION_JUMP) !== 0,
      dash: (actions & ACTION_DASH) !== 0,
      hide: (actions & ACTION_HIDE) !== 0,
      duckHeld: input.duckHeld(),
    }, false);
    playEventSounds(events);
    if (events & EVENT_OVER) endRun(false);
    else if (events & EVENT_ESCAPED) endRun(true);
    return events;
  }
  if (screen === SCREEN_PAUSED) {
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PLAY;
      audio.startMusic();
    }
    return 0;
  }
  // Caught or escaped: confirm starts a fresh run.
  if (actions & ACTION_CONFIRM) {
    world.reset();
    screen = SCREEN_PLAY;
    audio.startMusic();
    audio.click();
  }
  return 0;
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const actions = input.takeActions();
  if (actions & ACTION_MUTE) audio.toggleMute();
  accumulator += dt;
  let events = 0;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    events |= frameStep(actions);
  }
  renderer.draw(world.state, screen, best, events, dt);
  requestAnimationFrame(frame);
}

// A screenshot mode for the build: ?shot=1-play (or 2-title, 3-kitchen, 4-escaped)
// plays the game to that moment and holds the frame, no input needed.
if (shot !== null) {
  screen = shots.apply(shot);
  renderer.draw(world.state, screen, best, 0, 0.016);
} else {
  requestAnimationFrame(frame);
}
