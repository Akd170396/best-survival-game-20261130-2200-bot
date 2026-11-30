// Emberfall Vale — the world: one player, a vale of trees, rocks and berry bushes,
// wolves that hunt at night, and the campfires and fences the player builds to live
// through it. Pure logic, no DOM: the renderer draws this state, the loop steps it.
import {
  BUSH, COSTS, DAY_LENGTH, FIRE_HEAL_PER_SECOND, FOOD, HUNGER_DRAIN_PER_SECOND, FED_REGEN_PER_SECOND,
  NIGHT_END, NIGHT_START, PLAYER, ROCK, STARVE_DAMAGE_PER_SECOND, STEP, TREE, WOLF, WORLD,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_NIGHT = 4;
export const EVENT_DAWN = 8;
export const EVENT_GATHER = 16;
export const EVENT_CRAFT = 32;
export const EVENT_WOLF_DIE = 64;
export const EVENT_DENIED = 128;

const KIND_TREE = 'tree';
const KIND_ROCK = 'rock';
const KIND_BUSH = 'bush';
const KIND_WOLF = 'wolf';
const KIND_FIRE = 'fire';
const KIND_FENCE = 'fence';

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** A fresh vale from a seeded random source. */
export function createWorld(random) {
  const state = freshState();

  function freshState() {
    return {
      player: {
        x: WORLD.width / 2, y: WORLD.height / 2, hp: PLAYER.maxHp, hunger: PLAYER.maxHunger,
        attackTimer: 0, gatherTimer: 0, hurtTimer: 0, moving: false, faceX: 1,
      },
      inv: { wood: 0, stone: 0, berry: 0, meat: 0, cooked: 0 },
      day: 1,
      timeOfDay: 0.08,
      nodes: [],
      wolves: [],
      fires: [],
      fences: [],
      particles: [],
      floats: [],
      decor: [],
      rain: 0,
      rainTimer: 18,
      score: 0,
      kills: 0,
      gathered: 0,
      built: 0,
      over: false,
      nightSpawned: 0,
      message: '',
      messageTimer: 0,
    };
  }

  function scatter(count, minGap, make) {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard < count * 40) {
      guard += 1;
      const x = random.range(60, WORLD.width - 60);
      const y = random.range(60, WORLD.height - 60);
      if (dist(x, y, WORLD.width / 2, WORLD.height / 2) < 120) continue;
      if (placed.some((p) => dist(x, y, p.x, p.y) < minGap)) continue;
      const node = make(x, y);
      placed.push(node);
      state.nodes.push(node);
    }
    return placed;
  }

  function plantVale() {
    state.nodes = [];
    state.decor = [];
    scatter(26, 90, (x, y) => ({ kind: KIND_TREE, x, y, hits: TREE.hits, maxHits: TREE.hits, regrow: 0 }));
    scatter(14, 110, (x, y) => ({ kind: KIND_ROCK, x, y, hits: ROCK.hits, maxHits: ROCK.hits, regrow: 0 }));
    scatter(12, 100, (x, y) => ({ kind: KIND_BUSH, x, y, hits: BUSH.hits, maxHits: BUSH.hits, regrow: 0 }));
    for (let i = 0; i < 90; i += 1) {
      state.decor.push({
        x: random.range(20, WORLD.width - 20), y: random.range(20, WORLD.height - 20),
        kind: random.pick(['tuft', 'tuft', 'flower', 'pebble']), hue: random.range(0, 1),
      });
    }
    // The still pond in the north-west, where nothing grows.
    state.pond = { x: 260, y: 230, rx: 150, ry: 95 };
  }

  function isNight() {
    return state.timeOfDay >= NIGHT_START && state.timeOfDay < NIGHT_END;
  }

  function daylight() {
    const t = state.timeOfDay;
    if (t < NIGHT_START) return 1 - (t / NIGHT_START) * 0.25;
    if (t < NIGHT_END) return 0.16;
    return 0.16 + ((t - NIGHT_END) / (1 - NIGHT_END)) * 0.84;
  }

  function addFloat(x, y, text, color) {
    state.floats.push({ x, y, text, color, life: 1.1 });
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y, vx: random.range(-60, 60), vy: random.range(-90, -10),
        life: random.range(0.4, 0.9), maxLife: 0.9, color, size: random.range(2, 4),
      });
    }
  }

  function nearestNode(maxRange) {
    const p = state.player;
    let best = null;
    let bestD = maxRange;
    for (const node of state.nodes) {
      if (node.regrow > 0) continue;
      const d = dist(p.x, p.y, node.x, node.y);
      if (d < bestD) { bestD = d; best = node; }
    }
    return best;
  }

  function nearestWolf(maxRange) {
    const p = state.player;
    let best = null;
    let bestD = maxRange;
    for (const wolf of state.wolves) {
      const d = dist(p.x, p.y, wolf.x, wolf.y);
      if (d < bestD) { bestD = d; best = wolf; }
    }
    return best;
  }

  function nearFire(maxRange) {
    const p = state.player;
    return state.fires.some((f) => dist(p.x, p.y, f.x, f.y) < maxRange);
  }

  function gather(node) {
    const p = state.player;
    if (p.gatherTimer > 0) return 0;
    p.gatherTimer = PLAYER.gatherCooldown;
    node.hits -= 1;
    if (node.kind === KIND_TREE) {
      state.inv.wood += TREE.woodPerHit;
      state.gathered += TREE.woodPerHit;
      addFloat(node.x, node.y - 30, `+${TREE.woodPerHit} wood`, '#e8b34b');
      burst(node.x, node.y - 10, '#7fae4c', 8);
      if (node.hits <= 0) { node.regrow = TREE.regrowSeconds; addFloat(node.x, node.y - 48, 'tree felled', '#cfe3a8'); }
      return EVENT_GATHER;
    }
    if (node.kind === KIND_ROCK) {
      state.inv.stone += ROCK.stonePerHit;
      state.gathered += ROCK.stonePerHit;
      addFloat(node.x, node.y - 26, `+${ROCK.stonePerHit} stone`, '#c9ccd4');
      burst(node.x, node.y - 6, '#9aa0ad', 8);
      if (node.hits <= 0) { node.regrow = ROCK.regrowSeconds; }
      return EVENT_GATHER;
    }
    state.inv.berry += BUSH.berriesPerHit;
    state.gathered += BUSH.berriesPerHit;
    addFloat(node.x, node.y - 24, `+${BUSH.berriesPerHit} berries`, '#e26d8d');
    burst(node.x, node.y - 6, '#e26d8d', 8);
    node.regrow = BUSH.regrowSeconds;
    return EVENT_GATHER;
  }

  function attack() {
    const p = state.player;
    if (p.attackTimer > 0) return 0;
    p.attackTimer = PLAYER.attackCooldown;
    const wolf = nearestWolf(PLAYER.attackRange + WOLF.radius);
    if (!wolf) return 0;
    wolf.hp -= PLAYER.attackDamage;
    burst(wolf.x, wolf.y, '#ffd166', 6);
    addFloat(wolf.x, wolf.y - 22, `-${PLAYER.attackDamage}`, '#ffd166');
    if (wolf.hp <= 0) {
      state.wolves.splice(state.wolves.indexOf(wolf), 1);
      state.kills += 1;
      state.inv.meat += 1;
      addFloat(wolf.x, wolf.y - 34, '+1 meat', '#d98a5f');
      return EVENT_WOLF_DIE;
    }
    return EVENT_HIT;
  }

  function tryBuild(kind) {
    const p = state.player;
    const cost = COSTS[kind];
    for (const [key, amount] of Object.entries(cost)) {
      if (state.inv[key] < amount) return EVENT_DENIED;
    }
    for (const [key, amount] of Object.entries(cost)) state.inv[key] -= amount;
    const angle = random.range(0, Math.PI * 2);
    const x = Math.min(WORLD.width - 40, Math.max(40, p.x + Math.cos(angle) * 56));
    const y = Math.min(WORLD.height - 40, Math.max(40, p.y + Math.sin(angle) * 56));
    if (kind === 'campfire') state.fires.push({ kind: KIND_FIRE, x, y, flame: random.range(0, 6) });
    else state.fences.push({ kind: KIND_FENCE, x, y, hp: 40 });
    state.built += 1;
    addFloat(x, y - 30, kind === 'campfire' ? 'campfire built' : 'fence built', '#ffd166');
    burst(x, y, '#ffb347', 10);
    return EVENT_CRAFT;
  }

  function eat(kind) {
    const p = state.player;
    if (state.inv[kind] <= 0) return EVENT_DENIED;
    if (kind === 'berry' && p.hunger >= PLAYER.maxHunger && p.hp >= PLAYER.maxHp) return EVENT_DENIED;
    state.inv[kind] -= 1;
    const food = FOOD[kind];
    p.hunger = Math.min(PLAYER.maxHunger, p.hunger + food.hunger);
    p.hp = Math.min(PLAYER.maxHp, Math.max(0, p.hp + food.hp));
    addFloat(p.x, p.y - 34, kind === 'berry' ? '+berry' : kind === 'cooked' ? '+cooked meat' : '+raw meat', '#a8e063');
    return EVENT_GATHER;
  }

  function cook() {
    if (!nearFire(130)) return EVENT_DENIED;
    if (state.inv.meat <= 0) return EVENT_DENIED;
    const amount = state.inv.meat;
    state.inv.meat = 0;
    state.inv.cooked += amount;
    addFloat(state.player.x, state.player.y - 34, `cooked ${amount} meat`, '#ffb347');
    return EVENT_CRAFT;
  }

  function spawnWolves() {
    const want = Math.min(2 + state.day, 8);
    while (state.wolves.length < want) {
      const side = random.int(0, 3);
      const x = side === 0 ? 40 : side === 1 ? WORLD.width - 40 : random.range(40, WORLD.width - 40);
      const y = side === 2 ? 40 : side === 3 ? WORLD.height - 40 : random.range(40, WORLD.height - 40);
      state.wolves.push({ kind: KIND_WOLF, x, y, hp: WOLF.hp, attackTimer: 0, wander: random.range(0, Math.PI * 2) });
    }
    state.nightSpawned = want;
  }

  function stepWolves(dt) {
    const p = state.player;
    const night = isNight();
    for (const wolf of [...state.wolves]) {
      wolf.attackTimer -= dt;
      const d = dist(wolf.x, wolf.y, p.x, p.y);
      const fireNear = state.fires.some((f) => dist(wolf.x, wolf.y, f.x, f.y) < 110);
      let tx;
      let ty;
      let speed = night ? WOLF.speedNight : WOLF.speedDay;
      if (night && d < WOLF.senseRange && !fireNear) {
        tx = p.x; ty = p.y;
      } else if (fireNear) {
        // Wolves circle a campfire's light, afraid to come closer.
        const f = state.fires.find((fire) => dist(wolf.x, wolf.y, fire.x, fire.y) < 130);
        const a = Math.atan2(wolf.y - f.y, wolf.x - f.x) + dt * 0.7;
        tx = f.x + Math.cos(a) * 130;
        ty = f.y + Math.sin(a) * 130;
        speed = WOLF.speedDay;
      } else {
        wolf.wander += random.range(-1.2, 1.2) * dt;
        tx = wolf.x + Math.cos(wolf.wander) * 100;
        ty = wolf.y + Math.sin(wolf.wander) * 100;
      }
      const dx = tx - wolf.x;
      const dy = ty - wolf.y;
      const len = Math.hypot(dx, dy) || 1;
      let nx = wolf.x + (dx / len) * speed * dt;
      let ny = wolf.y + (dy / len) * speed * dt;
      // Fences hold: a wolf cannot cross one, and gnaws it instead.
      for (const fence of state.fences) {
        if (dist(nx, ny, fence.x, fence.y) < 34) {
          if (wolf.attackTimer <= 0) {
            fence.hp -= 6;
            wolf.attackTimer = WOLF.attackCooldown;
            burst(fence.x, fence.y - 8, '#d8c49a', 4);
            if (fence.hp <= 0) state.fences.splice(state.fences.indexOf(fence), 1);
          }
          nx = wolf.x;
          ny = wolf.y;
          break;
        }
      }
      wolf.x = Math.min(WORLD.width - 20, Math.max(20, nx));
      wolf.y = Math.min(WORLD.height - 20, Math.max(20, ny));
      if (d < WOLF.radius + PLAYER.radius + 4 && wolf.attackTimer <= 0) {
        wolf.attackTimer = WOLF.attackCooldown;
        p.hp -= WOLF.damage;
        p.hurtTimer = 0.35;
        addFloat(p.x, p.y - 30, `-${WOLF.damage}`, '#ff6b6b');
        burst(p.x, p.y, '#ff6b6b', 6);
      }
    }
  }

  function step(dt, move, actions, clickWorld) {
    if (state.over) return 0;
    let events = 0;
    const p = state.player;
    const wasNight = isNight();

    // The clock: one day per DAY_LENGTH seconds; a new day begins at dawn.
    state.timeOfDay += dt / DAY_LENGTH;
    if (state.timeOfDay >= 1) {
      state.timeOfDay -= 1;
      state.day += 1;
      state.nightSpawned = 0;
      events |= EVENT_DAWN;
      state.message = `Day ${state.day} — the vale wakes`;
      state.messageTimer = 3;
    }
    const night = isNight();
    if (night && !wasNight) {
      events |= EVENT_NIGHT;
      state.message = 'Night falls — the wolves are coming';
      state.messageTimer = 3.5;
      spawnWolves();
    }
    if (!night && wasNight) {
      state.wolves.length = 0;
      state.message = 'Dawn breaks — you survived the night';
      state.messageTimer = 3;
    }

    // Weather: short rain showers drift through the vale.
    state.rainTimer -= dt;
    if (state.rainTimer <= 0) {
      state.rain = state.rain > 0 ? 0 : random.range(6, 14);
      state.rainTimer = state.rain > 0 ? state.rain : random.range(20, 40);
    }
    if (state.rain > 0) state.rain -= dt;

    // Movement, clamped to the vale and around solid nodes.
    const len = Math.hypot(move.x, move.y);
    p.moving = len > 0;
    if (len > 0) {
      const nx = p.x + (move.x / len) * PLAYER.speed * dt;
      const ny = p.y + (move.y / len) * PLAYER.speed * dt;
      p.faceX = move.x === 0 ? p.faceX : Math.sign(move.x);
      let blocked = false;
      for (const node of state.nodes) {
        if (node.regrow > 0) continue;
        const r = node.kind === KIND_TREE ? 26 : node.kind === KIND_ROCK ? 24 : 20;
        if (dist(nx, ny, node.x, node.y) < r + PLAYER.radius - 4) { blocked = true; break; }
      }
      if (!blocked) {
        p.x = Math.min(WORLD.width - 20, Math.max(20, nx));
        p.y = Math.min(WORLD.height - 20, Math.max(20, ny));
      }
    }

    // Hunger, starvation and slow recovery while well fed. Resting by a campfire
    // warms the keeper back up: the fire is a place to recover, not just light.
    p.hunger -= HUNGER_DRAIN_PER_SECOND * dt;
    if (p.hunger <= 0) {
      p.hunger = 0;
      p.hp -= STARVE_DAMAGE_PER_SECOND * dt;
    } else if (p.hunger > 60) {
      p.hp = Math.min(PLAYER.maxHp, p.hp + FED_REGEN_PER_SECOND * dt);
    }
    if (nearFire(120) && p.hp < PLAYER.maxHp) {
      p.hp = Math.min(PLAYER.maxHp, p.hp + FIRE_HEAL_PER_SECOND * dt);
    }
    p.attackTimer -= dt;
    p.gatherTimer -= dt;
    p.hurtTimer -= dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;

    // A click gathers the nearest node in reach, or swings at a wolf.
    if (clickWorld) {
      const node = nearestNode(PLAYER.gatherRange + 30);
      const wolf = nearestWolf(PLAYER.attackRange + WOLF.radius + 20);
      const dNode = node ? dist(p.x, p.y, node.x, node.y) : Infinity;
      const dWolf = wolf ? dist(p.x, p.y, wolf.x, wolf.y) : Infinity;
      if (wolf && dWolf < dNode) events |= attack();
      else if (node && dNode <= PLAYER.gatherRange + 30) events |= gather(node);
    }
    if (actions) {
      if (actions & 4) events |= attack();
      if (actions & 8) events |= eat('berry');
      if (actions & 16) events |= eat('cooked');
      if (actions & 32) events |= tryBuild('campfire');
      if (actions & 64) events |= tryBuild('fence');
      if (actions & 128) events |= cook();
    }

    // Regrowth: felled trees, mined rocks and picked bushes come back.
    for (const node of state.nodes) {
      if (node.regrow > 0) {
        node.regrow -= dt;
        if (node.regrow <= 0) node.hits = node.maxHits;
      }
    }

    stepWolves(dt);

    // Campfire light flickers; embers drift up.
    for (const fire of state.fires) {
      fire.flame += dt * 9;
      if (random.next() < dt * 6) {
        state.particles.push({
          x: fire.x + random.range(-8, 8), y: fire.y - 6, vx: random.range(-6, 6),
          vy: random.range(-50, -25), life: random.range(0.5, 1), maxLife: 1,
          color: '#ffb347', size: random.range(1.5, 3),
        });
      }
    }

    for (const particle of [...state.particles]) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.life <= 0) state.particles.splice(state.particles.indexOf(particle), 1);
    }
    for (const float of [...state.floats]) {
      float.life -= dt;
      float.y -= 22 * dt;
      if (float.life <= 0) state.floats.splice(state.floats.indexOf(float), 1);
    }

    state.score = (state.day - 1) * 100 + state.gathered * 2 + state.kills * 25 + state.built * 15;
    if (p.hp <= 0) {
      p.hp = 0;
      state.over = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  function reset() {
    const fresh = freshState();
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, fresh);
    plantVale();
  }

  plantVale();
  return { state, step, reset, isNight, daylight, nearestNode, nearestWolf, nearFire, tryBuild, eat, cook, gather, attack };
}
