// The screenshot scenes behind ?shot=start|play|approach|end. Each one flies the real
// rules forward from a fresh valley with a simple autopilot (bank toward the next ring,
// pitch toward its height, throttle back near the strip), so every frame is what a real
// sortie looks like and the same seed always gives the same frame.
import { EVENT_OVER, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = 1 / 30;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/** Steer toward the next ring, or toward the strip once the rings are done. */
function autopilot(state, world) {
  const s = state;
  const ring = world.nextRing();
  let tx;
  let ty;
  let tz;
  let targetY;
  let pitchLimit = 0.8;
  let pitchGain = 120;
  let throttle = 0.72;
  if (ring) {
    tx = ring.x;
    ty = ring.y;
    tz = ring.z;
    targetY = ty;
    // Gentle climb toward the hoop: a hard pull after takeoff overshoots
    // the first ring's height and the plane sails over it.
    pitchLimit = 0.6;
    pitchGain = 140;
  } else {
    // Rings done: keep flying straight down the valley over the strip. The
    // target point stays ahead of the plane, never behind it, so the pilot
    // never banks hard at touchdown.
    tx = 0;
    tz = s.z + 300;
    const toStrip = 3600 - s.z;
    // Final approach: stay up until the clearing, then come down firmly onto
    // the strip — a shallow glide would float past the far end. Over the
    // strip itself, aim just under the grass so the wheels actually touch
    // instead of floating a metre above it forever.
    targetY = toStrip < 150 ? -2 : 8 + (Math.max(0, toStrip - 100) / 800) * 60;
    pitchLimit = toStrip < 300 ? 0.3 : 0.5;
    pitchGain = 40;
    throttle = toStrip < 500 ? 0.32 : 0.55;
  }
  const dx = tx - s.x;
  const dz = Math.max(1, tz - s.z);
  const wantHeading = Math.atan2(dx, dz);
  let dh = wantHeading - s.heading;
  while (dh > Math.PI) dh -= Math.PI * 2;
  while (dh < -Math.PI) dh += Math.PI * 2;
  // Bank into the turn, more when the target is far to the side. The bank
  // term damps the swing: without it the pilot banks hard, overshoots the
  // heading and weaves across the valley instead of tracking the hoops.
  const roll = clamp(dh * 1.6 - s.bank * 1.0, -1, 1);
  // Pitch toward the target height, gently.
  const pitch = clamp((targetY - s.y) / pitchGain, -pitchLimit, pitchLimit);
  return { roll, pitch, throttle };
}

function flyFor(world, seconds, until) {
  const limit = Math.floor(seconds / STEP);
  for (let i = 0; i < limit; i += 1) {
    const events = world.step(STEP, autopilot(world.state, world), false);
    if (until && until(world.state)) break;
    if (events & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'approach' && name !== 'end') {
    // Start: the Kestrel idles on the strip, title over it.
    for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, { roll: 0, pitch: 0, throttle: 0.25 }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    flyFor(world, 26, (s) => s.rings >= 2);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'approach') {
    flyFor(world, 120, (s) => s.z > 3250);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // End: fly the whole course and land (or crash) like a hurried pilot would.
  flyFor(world, 300, (s) => s.over);
  return { screen: SCREEN_OVER, best: world.state.score };
}
