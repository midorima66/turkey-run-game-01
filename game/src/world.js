// The simulation: a side-view escape run. The turkey stays near a fixed x while the world
// scrolls left; the farmer chases from behind, and ovens, fences and carving knives must be
// jumped or ducked. Hay bales hide the turkey; corn is worth points. The run ends caught
// (the farmer closes the gap, or the last life is lost) or escaped (the forest, 2000 m on).

import {
  BEST_KEY,
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  LIVES,
  OBSTACLE,
  PX_PER_METRE,
  SCORE,
  SCROLL,
  SPAWN,
  STAGES,
  STEP,
  TURKEY,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_PICKUP = 4;
export const EVENT_SPOTTED = 8;
export const EVENT_ESCAPED = 16;
export const EVENT_HIDE = 32;

export const KIND_OVEN = 'oven';
export const KIND_FENCE = 'fence';
export const KIND_KNIFE = 'knife';
export const KIND_HAY = 'hay';
export const KIND_CORN = 'corn';

/** Obstacle patterns each stage can throw, in rough order of difficulty. */
const PATTERNS = [
  ['fence'],
  ['hay'],
  ['corn'],
  ['oven'],
  ['knife'],
  ['fence', 'corn'],
  ['oven', 'corn'],
  ['fence', 'knife'],
  ['oven', 'knife'],
  ['knife', 'knife'],
];

export function createWorld(random) {
  const state = freshState();
  // Latest arrival time (seconds, at the turkey) of a low obstacle and of a knife.
  // Knives and low obstacles must never arrive within 1.1 s of each other: jumping
  // the oven means landing in the blade, ducking the blade means running into the
  // oven. And no two hazards may arrive within 1.05 s of each other at all: a jump
  // lasts 0.91 s, so the turkey must be back on the ground before the next one needs
  // jumping. The spawner pushes an item further off-screen until it fits.
  let lastLowArrival = -Infinity;
  let lastKnifeArrival = -Infinity;
  let lastHazardArrival = -Infinity;

  function freshState() {
    return {
      time: 0,
      distance: 0,
      score: 0,
      lives: LIVES,
      stageIndex: 0,
      scrollX: 0,
      scrollSpeed: SCROLL.base,
      spawnTimer: SPAWN.first,
      obstacles: [],
      turkey: {
        air: 0,
        velocityY: 0,
        ducking: false,
        hidden: false,
        hiddenHay: null,
        invulnerable: 0,
        stumble: 0,
        runPhase: 0,
      },
      farmerGap: FARMER.startGap,
      farmerStride: 0,
      over: null,
      metresBanked: 0,
      spottedFlash: 0,
    };
  }

  function stageFor(distance) {
    for (let index = 0; index < STAGES.length; index += 1) {
      if (distance < STAGES[index].until) return index;
    }
    return STAGES.length - 1;
  }

  function spawnPattern() {
    const stage = state.stageIndex;
    const pool = stage === 0 ? PATTERNS.slice(0, 3)
      : stage === 1 ? PATTERNS.slice(0, 7)
      : stage === 2 ? PATTERNS.slice(3, 10)
      : PATTERNS.slice(0, 3);
    const pattern = random.pick(pool);
    let x = FIELD.width + 60;
    for (const kind of pattern) {
      // Arrival time of this item at the turkey, at the current scroll speed.
      let arrival = state.time + (x - (TURKEY.x + TURKEY.width)) / state.scrollSpeed;
      if (kind === KIND_KNIFE || kind === KIND_OVEN || kind === KIND_FENCE) {
        const crossKind = kind === KIND_KNIFE ? lastLowArrival + 1.1 : lastKnifeArrival + 1.1;
        const earliest = Math.max(crossKind, lastHazardArrival + 1.05);
        if (arrival < earliest) {
          x += (earliest - arrival) * state.scrollSpeed;
          arrival = earliest;
        }
        if (kind === KIND_KNIFE) lastKnifeArrival = arrival;
        else lastLowArrival = arrival;
        lastHazardArrival = arrival;
      }
      spawnObstacle(kind, x);
      const mixed = pattern.includes(KIND_KNIFE) && (pattern.includes(KIND_OVEN) || pattern.includes(KIND_FENCE));
      x += kind === KIND_CORN ? 0 : mixed ? random.range(420, 480) : random.range(150, 240);
    }
    state.spawnTimer = Math.max(
      SPAWN.min,
      SPAWN.base + SPAWN.perStage * stage + random.range(-SPAWN.jitter, SPAWN.jitter),
    );
  }

  function spawnObstacle(kind, x) {
    const groundY = FIELD.groundY;
    if (kind === KIND_OVEN) {
      state.obstacles.push({ kind, x, y: groundY - OBSTACLE.oven.height, width: OBSTACLE.oven.width, height: OBSTACLE.oven.height, passed: false, active: true });
    } else if (kind === KIND_FENCE) {
      state.obstacles.push({ kind, x, y: groundY - OBSTACLE.fence.height, width: OBSTACLE.fence.width, height: OBSTACLE.fence.height, passed: false, active: true });
    } else if (kind === KIND_KNIFE) {
      state.obstacles.push({ kind, x, y: groundY - 104, width: OBSTACLE.knife.width, height: OBSTACLE.knife.height, passed: false, active: true, spin: random.range(0, Math.PI * 2) });
    } else if (kind === KIND_HAY) {
      state.obstacles.push({ kind, x, y: groundY - OBSTACLE.hay.height, width: OBSTACLE.hay.width, height: OBSTACLE.hay.height, passed: false, active: true });
    } else if (kind === KIND_CORN) {
      const high = random.next() < 0.4;
      state.obstacles.push({ kind, x, y: high ? groundY - 168 : groundY - 62, width: OBSTACLE.corn.size, height: OBSTACLE.corn.size, passed: false, active: true });
    }
  }

  function turkeyRect() {
    const turkey = state.turkey;
    const height = turkey.ducking ? TURKEY.duckHeight : TURKEY.standHeight;
    return {
      x: TURKEY.x,
      y: FIELD.groundY - turkey.air - height,
      width: TURKEY.width,
      height,
    };
  }

  function hitObstacle(obstacle) {
    obstacle.active = false;
    obstacle.passed = true;
    state.lives -= 1;
    state.turkey.invulnerable = 1.5;
    state.turkey.stumble = 0.8;
    state.farmerGap -= FARMER.catchUpPerStumble;
    if (state.lives <= 0 || state.farmerGap <= 0) {
      state.over = 'caught';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function step(dt, input, ambient) {
    if (state.over) return EVENT_OVER;
    state.time += dt;
    const turkey = state.turkey;
    const speed = ambient ? 60 : state.scrollSpeed * (turkey.stumble > 0 ? 0.55 : 1);
    state.scrollX += speed * dt;
    if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
    if (turkey.stumble > 0) turkey.stumble -= dt;
    if (state.spottedFlash > 0) state.spottedFlash -= dt;
    turkey.runPhase += (speed / 60) * dt;

    if (ambient) {
      // Title screen: the turkey jogs in place, nothing spawns, nobody is caught.
      return 0;
    }

    let events = 0;

    // --- Vertical motion: jump, gravity, landing. One jump per airtime; the spawner
    // keeps obstacles far enough apart that the turkey is always back on the ground
    // before the next one needs jumping.
    if (input.jump && turkey.air === 0 && !turkey.hidden) {
      turkey.velocityY = TURKEY.jumpVelocity;
      turkey.ducking = false;
    }
    if (turkey.air > 0 || turkey.velocityY !== 0) {
      turkey.velocityY -= TURKEY.gravity * dt;
      turkey.air += turkey.velocityY * dt;
      if (turkey.air <= 0) {
        turkey.air = 0;
        turkey.velocityY = 0;
      }
    }
    turkey.ducking = input.duckHeld && turkey.air === 0 && !turkey.hidden;

    // --- The farmer: closes in on every stumble, falls back on clean running. ---
    if (turkey.hidden) {
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.hideGainPerSecond * dt);
    } else if (turkey.stumble > 0) {
      state.farmerGap -= 30 * dt;
    } else {
      state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.recoverPerSecond * dt);
    }
    state.farmerStride += dt * (turkey.stumble > 0 ? 9 : 7);
    if (state.farmerGap <= 0) {
      state.over = 'caught';
      return EVENT_OVER;
    }

    // --- Distance, stage and speed. ---
    const metres = (speed * dt) / PX_PER_METRE;
    state.distance += metres;
    state.metresBanked += metres;
    while (state.metresBanked >= 1) {
      state.metresBanked -= 1;
      state.score += SCORE.perMetre;
    }
    const stage = stageFor(state.distance);
    if (stage !== state.stageIndex) state.stageIndex = stage;
    state.scrollSpeed = SCROLL.base + SCROLL.perStage * stage;
    if (state.distance >= ESCAPE_DISTANCE) {
      state.over = 'escaped';
      state.score += SCORE.escapeBonus;
      return EVENT_ESCAPED | EVENT_OVER;
    }

    // --- Spawning. ---
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) spawnPattern();

    // --- Obstacles move, pass, collide. ---
    const rect = turkeyRect();
    for (let index = state.obstacles.length - 1; index >= 0; index -= 1) {
      const obstacle = state.obstacles[index];
      const move = speed + (obstacle.kind === KIND_KNIFE ? OBSTACLE.knife.extraSpeed : 0);
      obstacle.x -= move * dt;
      if (obstacle.kind === KIND_KNIFE) obstacle.spin += dt * 9;
      if (obstacle.x < -140) {
        state.obstacles.splice(index, 1);
        continue;
      }
      if (turkey.hidden && turkey.hiddenHay === obstacle) {
        // Ride the hay bale while hidden.
        continue;
      }
      if (!obstacle.passed && obstacle.x + obstacle.width < TURKEY.x) {
        obstacle.passed = true;
        if (obstacle.kind !== KIND_CORN && obstacle.kind !== KIND_HAY) state.score += SCORE.dodge;
      }
      if (!obstacle.active) continue;
      const overlaps = obstacle.x < rect.x + rect.width && obstacle.x + obstacle.width > rect.x
        && obstacle.y < rect.y + rect.height && obstacle.y + obstacle.height > rect.y;
      if (!overlaps) continue;
      // Inside a hay bale the turkey is out of reach of everything.
      if (turkey.hidden) continue;

      if (obstacle.kind === KIND_CORN) {
        obstacle.active = false;
        state.score += SCORE.corn;
        events |= EVENT_PICKUP;
      } else if (obstacle.kind === KIND_HAY) {
        if (turkey.ducking) {
          if (state.farmerGap > FARMER.spotRange) {
            turkey.hidden = true;
            turkey.hiddenHay = obstacle;
            events |= EVENT_HIDE;
          } else if (state.spottedFlash <= 0) {
            // The farmer is too close: he sees the turkey dive for cover.
            state.spottedFlash = 1.2;
            state.farmerGap = Math.max(10, state.farmerGap - 40);
            events |= EVENT_SPOTTED;
          }
        }
        // Hay itself never hurts.
      } else if (obstacle.kind === KIND_KNIFE) {
        if (turkey.ducking) continue; // Ducked under the blade.
        if (turkey.invulnerable > 0) continue;
        events |= hitObstacle(obstacle);
      } else {
        // Oven or fence: cleared only when the turkey's feet are above the top.
        const feetY = FIELD.groundY - turkey.air;
        if (feetY <= obstacle.y + 4) continue;
        if (turkey.invulnerable > 0) continue;
        events |= hitObstacle(obstacle);
      }
      if (state.over) return events | EVENT_OVER;
    }

    // --- Hiding: ride the bale, hop out when the player lets go. ---
    if (turkey.hidden) {
      const hay = turkey.hiddenHay;
      if (!hay || !hay.active || hay.x < -140) {
        turkey.hidden = false;
        turkey.hiddenHay = null;
      } else {
        turkey.air = 0;
        if (!input.duckHeld) {
          turkey.hidden = false;
          turkey.hiddenHay = null;
          turkey.velocityY = 320;
          turkey.invulnerable = Math.max(turkey.invulnerable, 0.6);
        }
      }
    } else if (turkey.hiddenHay) {
      turkey.hiddenHay = null;
    }

    return events;
  }

  function reset() {
    const fresh = freshState();
    for (const key of Object.keys(fresh)) state[key] = fresh[key];
    lastLowArrival = -Infinity;
    lastKnifeArrival = -Infinity;
    lastHazardArrival = -Infinity;
  }

  return {
    state,
    step,
    reset,
    /** Best score kept in this browser (0 when storage is off). */
    readBest() {
      try {
        return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
      } catch {
        return 0;
      }
    },
    saveBest(value) {
      try {
        window.localStorage.setItem(BEST_KEY, String(value));
      } catch {
        // Storage can be off: the best score then lasts this visit only.
      }
    },
  };
}
