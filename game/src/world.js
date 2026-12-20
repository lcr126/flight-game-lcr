// The valley, the Kestrel and the sortie: physics, rings, fuel, landing and crash.
// The plane flies +z down a valley. Heading 0 is straight down the valley;
// banking turns it, pitch climbs or dives, throttle sets the speed.
import {
  BANK_MAX, COURSE_START_Z, COURSE_STEP_Z, EVENT_CRASH, EVENT_FUEL_LOW, EVENT_LAND,
  EVENT_NONE, EVENT_OVER, EVENT_RING, FUEL_DRAIN, FUEL_START, LANDING_POINTS, PITCH_MAX,
  RING_COUNT, RING_POINTS, RING_RADIUS, RUNWAY_HALF_WIDTH, RUNWAY_LENGTH, RUNWAY_Z,
  SPEED_MAX, SPEED_MIN, TIME_LIMIT, TURN_RATE, VALLEY_HALF_WIDTH,
} from './config.js';

import { createRandom } from './random.js';

const FIELD_COLORS = ['#7da34a', '#8fae4e', '#6b8f3e', '#a3b354', '#5d8142', '#c2a95e'];
const TREE_COLORS = ['#2f5d33', '#3a6b35', '#274d2b'];

/** Rolling hills inside the valley, steep mountains beyond it, flat on the strip. */
export function terrainHeight(x, z) {
  // The strip and its approach clearing are flat meadow; everywhere else the
  // valley rolls, and steep mountains rise beyond the corridor.
  const onStrip = Math.abs(x) < RUNWAY_HALF_WIDTH + 16 && z > RUNWAY_Z - 500 && z < RUNWAY_Z + RUNWAY_LENGTH / 2 + 40;
  if (onStrip) return 0;
  let h = 14 * Math.sin(x * 0.021 + z * 0.011) + 9 * Math.sin(x * 0.047 - z * 0.019 + 1.7) + 6 * Math.sin(z * 0.031 + 0.6);
  const beyond = Math.max(0, Math.abs(x) - VALLEY_HALF_WIDTH);
  h += beyond * beyond * 0.012;
  return Math.max(0, h);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function createWorld(seed) {
  // The valley is rebuilt from the seed on every reset, so one seed always
  // means the same rings, fields and mountains — restarts included.
  let random = createRandom(seed);
  const state = {
    x: 0, y: 0, z: 0, heading: 0, speed: 0, pitch: 0, bank: 0,
    throttle: 0.55, fuel: FUEL_START, score: 0, rings: 0, time: 0,
    over: false, landed: false, crashed: false, message: '', fuelWarned: false,
    verticalSpeed: 0, ringList: [], fields: [], trees: [], clouds: [], peaks: [],
  };

  function buildValley() {
    state.ringList = [];
    // A flyable course: each hoop sits near the last, so the climb and the
    // turn between two rings are always within the Kestrel's envelope.
    let rx = 0;
    let ry = 90;
    for (let i = 0; i < RING_COUNT; i += 1) {
      rx = Math.max(-120, Math.min(120, rx + random.range(-55, 55)));
      ry = Math.max(60, Math.min(200, ry + random.range(-45, 45)));
      state.ringList.push({
        x: rx,
        y: ry,
        z: COURSE_START_Z + i * COURSE_STEP_Z,
        passed: false,
      });
    }
    state.fields = [];
    for (let i = 0; i < 90; i += 1) {
      const z = random.range(150, RUNWAY_Z + 400);
      state.fields.push({
        x: random.range(-260, 260), z, w: random.range(30, 90), d: random.range(40, 110),
        color: random.pick(FIELD_COLORS),
      });
    }
    state.trees = [];
    for (let i = 0; i < 260; i += 1) {
      const z = random.range(100, RUNWAY_Z + 300);
      state.trees.push({
        x: random.range(-280, 280), z,
        h: random.range(6, 14), color: random.pick(TREE_COLORS),
      });
    }
    state.clouds = [];
    for (let i = 0; i < 26; i += 1) {
      state.clouds.push({
        x: random.range(-600, 600), y: random.range(240, 420), z: random.range(200, 4200),
        s: random.range(50, 130),
      });
    }
    state.peaks = [];
    for (let i = 0; i < 14; i += 1) {
      // Wide, overlapping bumps so the ridge reads as one range, not spikes.
      state.peaks.push({ x: random.range(-1, 1), h: random.range(0.05, 0.17), w: random.range(0.18, 0.42) });
    }
  }

  function reset() {
    random = createRandom(seed);
    buildValley();
    state.x = 0;
    state.y = terrainHeight(0, 0);
    state.z = 0;
    state.heading = 0;
    state.speed = 0;
    state.pitch = 0;
    state.bank = 0;
    state.throttle = 0.55;
    state.fuel = FUEL_START;
    state.score = 0;
    state.rings = 0;
    state.time = 0;
    state.over = false;
    state.landed = false;
    state.crashed = false;
    state.message = '';
    state.fuelWarned = false;
    state.verticalSpeed = 0;
  }

  function nextRing() {
    return state.ringList.find((r) => !r.passed) ?? null;
  }

  function step(dt, controls, attract) {
    if (state.over) return EVENT_OVER;
    let events = EVENT_NONE;
    state.time += dt;

    if (attract) {
      // Title screen: the Kestrel idles on the strip, engine warm, waiting.
      state.y = terrainHeight(state.x, state.z);
      state.speed = 0;
      state.throttle = 0.25;
      return EVENT_NONE;
    }

    // Takeoff roll: the Kestrel builds speed on the grass. Once she is fast
    // enough she lifts and the flight model below takes over in the same step.
    const groundNow = terrainHeight(state.x, state.z);
    if (state.y <= groundNow + 0.01 && state.speed < 46 && state.z < RUNWAY_Z - RUNWAY_LENGTH / 2) {
      state.throttle = clamp(controls.throttle, 0, 1);
      state.speed = clamp(state.speed + (20 + state.throttle * 70 - state.speed) * dt * 0.5, 0, SPEED_MAX);
      state.z += Math.cos(state.heading) * state.speed * dt;
      state.x += Math.sin(state.heading) * state.speed * dt;
      state.y = groundNow;
      if (state.speed < 46) {
        state.pitch = 0;
        state.bank = 0;
        return EVENT_NONE;
      }
      state.y = groundNow + 2;
    }

    state.throttle = state.fuel > 0 ? clamp(controls.throttle, 0, 1) : 0;
    const targetSpeed = 20 + state.throttle * 72;
    state.speed += (targetSpeed - state.speed) * dt * 0.55;
    if (state.speed < SPEED_MIN) state.speed = Math.max(8, state.speed - 6 * dt);

    const wantBank = clamp(controls.roll, -1, 1) * BANK_MAX;
    state.bank += (wantBank - state.bank) * Math.min(1, dt * 4);
    state.heading += state.bank * state.speed * TURN_RATE * dt;

    const wantPitch = clamp(controls.pitch, -1, 1) * PITCH_MAX;
    state.pitch += (wantPitch - state.pitch) * Math.min(1, dt * 3.5);

    const climb = Math.sin(state.pitch) * state.speed;
    const sink = state.speed < SPEED_MIN ? (SPEED_MIN - state.speed) * 0.9 : 0;
    state.verticalSpeed = climb - sink;
    state.y += state.verticalSpeed * dt;
    state.x += Math.sin(state.heading) * state.speed * dt;
    state.z += Math.cos(state.heading) * state.speed * dt;

    state.fuel = Math.max(0, state.fuel - FUEL_DRAIN * state.throttle * dt);
    if (state.fuel < 20 && !state.fuelWarned) {
      state.fuelWarned = true;
      events |= EVENT_FUEL_LOW;
    }

    // Rings: flying through the hoop scores.
    for (const ring of state.ringList) {
      if (ring.passed) continue;
      const dx = state.x - ring.x;
      const dy = state.y - ring.y;
      const dz = state.z - ring.z;
      if (Math.abs(dz) < 14 && Math.hypot(dx, dy) < RING_RADIUS) {
        ring.passed = true;
        state.rings += 1;
        state.score += RING_POINTS;
        events |= EVENT_RING;
      }
    }

    const ground = terrainHeight(state.x, state.z);
    if (state.y <= ground) {
      state.y = ground;
      const onStrip = Math.abs(state.x) < RUNWAY_HALF_WIDTH && Math.abs(state.z - RUNWAY_Z) < RUNWAY_LENGTH / 2;
      const gentle = state.verticalSpeed > -6 && Math.abs(state.bank) < 0.25 && state.speed < 55;
      if (onStrip && gentle) {
        state.landed = true;
        state.over = true;
        state.score += LANDING_POINTS + Math.round(state.fuel * 2);
        state.message = 'Landed safe on the strip — mail delivered.';
        events |= EVENT_LAND | EVENT_OVER;
      } else {
        state.crashed = true;
        state.over = true;
        state.message = onStrip ? 'Too fast on touchdown — the Kestrel ground-looped.' : 'Into the hillside — the sortie ends here.';
        events |= EVENT_CRASH | EVENT_OVER;
      }
      state.speed = 0;
      return events;
    }

    if (state.time > TIME_LIMIT || state.fuel <= 0 && state.y < 30 && state.speed < 25) {
      state.crashed = true;
      state.over = true;
      state.message = state.time > TIME_LIMIT ? 'Out of daylight — the mail never arrived.' : 'Out of fuel over the valley.';
      events |= EVENT_CRASH | EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, nextRing, terrainHeight };
}
