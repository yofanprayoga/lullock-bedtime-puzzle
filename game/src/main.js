// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// session moves between four screens: title, play, breathing cue and good night. The hum
// starts on the first gesture and quiets as stars are settled.
//
// ?seed=N fixes the sky. ?shot=start|play|dim|breath (with &seed=N) stages that scene instead
// of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BREATH_DONE, EVENT_NOT_YET, EVENT_SETTLED, SCREEN_BREATH, SCREEN_NIGHT, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld();
const renderer = createRenderer(canvas, createRandom(seed));
const sound = createSound();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, (steps) => {
    if (world.state.screen === SCREEN_PLAY) {
      for (let index = 0; index < Math.abs(steps); index += 1) world.turn(Math.sign(steps));
    }
  });
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startSession() {
    world.reset();
    world.begin();
    screen = SCREEN_PLAY;
    sound.start();
    sound.setQuiet(world.state.dim);
    announce('Lullock. Turn the ring slowly and rest three stars in the cradle.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART) {
      startSession();
      return;
    }
    if (!(actions & ACTION_CONFIRM)) return;
    sound.start();
    if (screen === SCREEN_TITLE || screen === SCREEN_NIGHT) startSession();
    else if (screen === SCREEN_PLAY) {
      const events = world.settle();
      if (events & EVENT_SETTLED) {
        sound.chime(true);
        sound.setQuiet(world.state.dim);
        announce(
          world.state.litStars >= 3
            ? 'Three stars resting. Breathe in… and out…'
            : `Star ${world.state.litStars} of 3 is resting. The night grows quieter.`,
        );
      } else if (events & EVENT_NOT_YET) {
        sound.chime(false);
        announce('Not yet — that petal holds no star.');
      }
    }
  }

  function step() {
    const events = world.step(STEP, input.direction());
    if (world.state.screen === SCREEN_BREATH) screen = SCREEN_BREATH;
    if (events & EVENT_BREATH_DONE) {
      screen = SCREEN_NIGHT;
      announce('Good night. Three breaths are done.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP && screen !== SCREEN_NIGHT) {
      step();
      accumulator -= STEP;
      if (world.state.screen === SCREEN_BREATH) screen = SCREEN_BREATH;
    }
    if (screen === SCREEN_NIGHT) accumulator = 0;
    renderer.draw(world.state, screen);
  }

  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
