// The screenshot scenes behind ?shot=day|night|base|end. Each one plays the real
// rules forward from a fresh vale for a fixed number of steps, steered by a simple
// autopilot (walk to the nearest resource and gather it, build a campfire before
// dark, swing at the nearest wolf), so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { NIGHT_START, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;

/** Where the autopilot wants to walk this step, and what it wants to do there. */
function autopilot(world, buildBase) {
  const state = world.state;
  const p = state.player;
  const night = world.isNight();
  // At night the keeper defends the campfire: stand by its light and swing at the
  // wolves that come close, so the frame shows the fire, the keeper and the threat.
  if (night && state.fires.length > 0) {
    const fire = state.fires[0];
    const dx = fire.x - p.x;
    const dy = fire.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    const wolf = world.nearestWolf(420);
    const actions = wolf && Math.hypot(wolf.x - p.x, wolf.y - p.y) < 110 ? 4 : 0;
    if (d > 70) return { move: { x: dx / d, y: dy / d }, actions, click: null };
    return { move: { x: 0, y: 0 }, actions, click: null };
  }
  const wolf = world.nearestWolf(420);
  if (night && wolf) {
    const dx = wolf.x - p.x;
    const dy = wolf.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    return { move: { x: dx / d, y: dy / d }, actions: 4, click: null };
  }
  if (buildBase && state.inv.wood >= 3 && state.inv.stone >= 2 && state.fires.length === 0) {
    return { move: { x: 0, y: 0 }, actions: 32, click: null };
  }
  if (buildBase && state.inv.wood >= 3 && state.fences.length < 3 && state.fires.length > 0) {
    return { move: { x: 0, y: 0 }, actions: 64, click: null };
  }
  const node = world.nearestNode(900);
  if (!node) return { move: { x: 0, y: 0 }, actions: 0, click: null };
  const dx = node.x - p.x;
  const dy = node.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  if (d < 60) return { move: { x: 0, y: 0 }, actions: 0, click: { x: node.x, y: node.y } };
  return { move: { x: dx / d, y: dy / d }, actions: 0, click: null };
}

/** Run the world forward for `seconds`, steered by the autopilot. */
function playFor(world, seconds, buildBase) {
  const steps = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    const pilot = autopilot(world, buildBase);
    const events = world.step(SAMPLE, pilot.move, pilot.actions, pilot.click);
    if (events & 2) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. day: a bright afternoon of gathering. night: the first night, a
 * campfire lit and wolves closing in. base: a built camp at dusk. end: a run that
 * ends, the vale claiming the keeper.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'night') {
    playFor(world, 46, true);
    // Step on until the keeper is back by the campfire with wolves closing in,
    // so the frame shows the fire, the keeper and the threat together.
    for (let i = 0; i < 20 / SAMPLE; i += 1) {
      const pilot = autopilot(world, true);
      world.step(SAMPLE, pilot.move, pilot.actions, pilot.click);
      const fire = world.state.fires[0];
      const nearFire = fire && Math.hypot(world.state.player.x - fire.x, world.state.player.y - fire.y) < 100;
      if (nearFire && world.state.wolves.length > 0) break;
    }
    return { screen: SCREEN_PLAY, best: 1 };
  }
  if (name === 'base') {
    // Stage the camp in the late afternoon, then walk the keeper back to the
    // campfire, so the frame shows the fire, the fences and the gathered stock
    // together instead of a keeper who has wandered off gathering.
    playFor(world, 30, true);
    const fire = world.state.fires[0];
    if (fire) {
      for (let i = 0; i < 15 / SAMPLE; i += 1) {
        const p = world.state.player;
        const dx = fire.x - p.x;
        const dy = fire.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 80) break;
        world.step(SAMPLE, { x: dx / d, y: dy / d }, 0, null);
      }
    }
    return { screen: SCREEN_PLAY, best: 2 };
  }
  if (name === 'end') {
    // The keeper never eats in this run, so hunger empties and the vale claims
    // them: play until the world actually ends the run, never stage a game-over
    // screen over a living keeper.
    playFor(world, 420, false);
    return { screen: SCREEN_OVER, best: 2 };
  }
  if (name === 'title') {
    playFor(world, 6, false);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  playFor(world, 26, false);
  return { screen: SCREEN_PLAY, best: 0 };
}
