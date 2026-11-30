// Emberfall Vale — paints the world on a canvas: the vale, its day-night light,
// the campfires' glow, and a HUD drawn in the same art as the world.
import { NIGHT_END, NIGHT_START, PLAYER, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  const lightCtx = lightCanvas.getContext('2d');
  let camera = { x: 0, y: 0 };

  function resize() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = Math.floor(VIEW.width * scale);
    canvas.height = Math.floor(VIEW.height * scale);
    lightCanvas.width = canvas.width;
    lightCanvas.height = canvas.height;
  }
  window.addEventListener('resize', resize);
  resize();

  function toScreen(x, y) {
    const s = canvas.width / VIEW.width;
    return { x: (x - camera.x) * s, y: (y - camera.y) * s, s };
  }

  function drawGround(state) {
    const { s } = toScreen(0, 0);
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#5d8a46');
    grad.addColorStop(1, '#476b36');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Grass tufts, flowers and pebbles, seeded with the vale.
    for (const d of state.decor) {
      const p = toScreen(d.x, d.y);
      if (p.x < -20 || p.x > canvas.width + 20 || p.y < -20 || p.y > canvas.height + 20) continue;
      if (d.kind === 'tuft') {
        ctx.strokeStyle = d.hue > 0.5 ? '#6fa055' : '#557f3e';
        ctx.lineWidth = 1.4 * s;
        ctx.beginPath();
        ctx.moveTo(p.x - 4 * s, p.y);
        ctx.lineTo(p.x - 5 * s, p.y - 7 * s);
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.y - 8 * s);
        ctx.moveTo(p.x + 4 * s, p.y);
        ctx.lineTo(p.x + 5 * s, p.y - 7 * s);
        ctx.stroke();
      } else if (d.kind === 'flower') {
        ctx.fillStyle = d.hue > 0.5 ? '#e8a7c3' : '#f2d06b';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.6 * s, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#8b8f7a';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // The pond.
    const pond = toScreen(state.pond.x, state.pond.y);
    ctx.fillStyle = '#4a90b8';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, state.pond.rx * s, state.pond.ry * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6db3d6';
    ctx.beginPath();
    ctx.ellipse(pond.x - 18 * s, pond.y - 12 * s, state.pond.rx * 0.62 * s, state.pond.ry * 0.55 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawNode(node) {
    const p = toScreen(node.x, node.y);
    const { s } = p;
    if (p.x < -80 || p.x > canvas.width + 80 || p.y < -80 || p.y > canvas.height + 80) return;
    if (node.regrow > 0) {
      // A stump or a sapling while the node regrows.
      ctx.fillStyle = node.kind === 'tree' ? '#8a6b45' : '#7d8390';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 7 * s, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (node.kind === 'tree') {
      const sway = Math.sin(Date.now() / 900 + node.x) * 2 * s;
      ctx.fillStyle = '#6d4a2f';
      ctx.fillRect(p.x - 4 * s, p.y - 6 * s, 8 * s, 18 * s);
      ctx.fillStyle = node.hits < node.maxHits ? '#4e7d33' : '#3f7a2e';
      ctx.beginPath();
      ctx.arc(p.x + sway, p.y - 22 * s, 20 * s, 0, Math.PI * 2);
      ctx.arc(p.x - 12 * s + sway, p.y - 10 * s, 13 * s, 0, Math.PI * 2);
      ctx.arc(p.x + 12 * s + sway, p.y - 10 * s, 13 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5da244';
      ctx.beginPath();
      ctx.arc(p.x - 6 * s + sway, p.y - 28 * s, 9 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === 'rock') {
      ctx.fillStyle = '#8d929e';
      ctx.beginPath();
      ctx.moveTo(p.x - 18 * s, p.y + 8 * s);
      ctx.lineTo(p.x - 10 * s, p.y - 14 * s);
      ctx.lineTo(p.x + 8 * s, p.y - 16 * s);
      ctx.lineTo(p.x + 18 * s, p.y + 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#a9adb8';
      ctx.beginPath();
      ctx.moveTo(p.x - 10 * s, p.y - 14 * s);
      ctx.lineTo(p.x + 8 * s, p.y - 16 * s);
      ctx.lineTo(p.x + 2 * s, p.y - 2 * s);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#2f6b2a';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 4 * s, 15 * s, 0, Math.PI * 2);
      ctx.arc(p.x - 11 * s, p.y + 3 * s, 10 * s, 0, Math.PI * 2);
      ctx.arc(p.x + 11 * s, p.y + 3 * s, 10 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e26d8d';
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + node.x;
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * 10 * s, p.y - 2 * s + Math.sin(a) * 7 * s, 3.2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawFire(fire) {
    const p = toScreen(fire.x, fire.y);
    const { s } = p;
    ctx.fillStyle = '#6d4a2f';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 12 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a3520';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 9 * s, 0, Math.PI * 2);
    ctx.fill();
    const flick = Math.sin(fire.flame) * 3;
    ctx.fillStyle = '#ff7b24';
    ctx.beginPath();
    ctx.moveTo(p.x - 8 * s, p.y);
    ctx.quadraticCurveTo(p.x - 4 * s, p.y - 22 * s - flick * s, p.x, p.y - 26 * s - flick * s);
    ctx.quadraticCurveTo(p.x + 4 * s, p.y - 22 * s - flick * s, p.x + 8 * s, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(p.x - 4 * s, p.y);
    ctx.quadraticCurveTo(p.x, p.y - 14 * s - flick * s, p.x + 4 * s, p.y);
    ctx.closePath();
    ctx.fill();
  }

  function drawFence(fence) {
    const p = toScreen(fence.x, fence.y);
    const { s } = p;
    ctx.fillStyle = '#8a6b45';
    ctx.fillRect(p.x - 16 * s, p.y - 14 * s, 5 * s, 26 * s);
    ctx.fillRect(p.x + 11 * s, p.y - 14 * s, 5 * s, 26 * s);
    ctx.fillStyle = '#a5825a';
    ctx.fillRect(p.x - 18 * s, p.y - 10 * s, 36 * s, 5 * s);
    ctx.fillRect(p.x - 18 * s, p.y + 2 * s, 36 * s, 5 * s);
  }

  function drawWolf(wolf) {
    const p = toScreen(wolf.x, wolf.y);
    const { s } = p;
    const bob = Math.sin(Date.now() / 240 + wolf.x) * 1.5 * s;
    ctx.fillStyle = '#3a3f4a';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + bob, 18 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x + 14 * s, p.y - 6 * s + bob, 8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(p.x + 10 * s, p.y - 12 * s + bob);
    ctx.lineTo(p.x + 12 * s, p.y - 20 * s + bob);
    ctx.lineTo(p.x + 16 * s, p.y - 12 * s + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(p.x - 16 * s, p.y + bob);
    ctx.lineTo(p.x - 28 * s, p.y - 8 * s + bob);
    ctx.lineTo(p.x - 24 * s, p.y + 4 * s + bob);
    ctx.closePath();
    ctx.fill();
    // Eyes that glow in the dark.
    ctx.fillStyle = '#ff5340';
    ctx.beginPath();
    ctx.arc(p.x + 16 * s, p.y - 8 * s + bob, 1.8 * s, 0, Math.PI * 2);
    ctx.arc(p.x + 11 * s, p.y - 8 * s + bob, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
    // Health pips above a wounded wolf.
    if (wolf.hp < 30) {
      ctx.fillStyle = '#20242e';
      ctx.fillRect(p.x - 14 * s, p.y - 30 * s, 28 * s, 4 * s);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(p.x - 14 * s, p.y - 30 * s, 28 * s * (wolf.hp / 30), 4 * s);
    }
  }

  function drawPlayer(player, night) {
    const p = toScreen(player.x, player.y);
    const { s } = p;
    const walk = player.moving ? Math.sin(Date.now() / 110) * 3 * s : 0;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 12 * s, 13 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hooded keeper: cloak, hood, face, lantern glow at night.
    ctx.fillStyle = player.hurtTimer > 0 && Math.floor(Date.now() / 90) % 2 === 0 ? '#c96a5a' : '#7a4a2b';
    ctx.beginPath();
    ctx.moveTo(p.x - 11 * s, p.y + 12 * s);
    ctx.quadraticCurveTo(p.x - 13 * s, p.y - 8 * s, p.x, p.y - 12 * s);
    ctx.quadraticCurveTo(p.x + 13 * s, p.y - 8 * s, p.x + 11 * s, p.y + 12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d3820';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 10 * s, 8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(p.x + player.faceX * 2 * s, p.y - 10 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.fill();
    // Feet.
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(p.x - 9 * s, p.y + 10 * s + walk, 6 * s, 4 * s);
    ctx.fillRect(p.x + 3 * s, p.y + 10 * s - walk, 6 * s, 4 * s);
    if (night) {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(p.x + player.faceX * 12 * s, p.y - 2 * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      const p = toScreen(particle.x, particle.y);
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, particle.size * p.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloats(state) {
    ctx.textAlign = 'center';
    for (const float of state.floats) {
      const p = toScreen(float.x, float.y);
      ctx.globalAlpha = Math.min(1, float.life);
      ctx.font = `bold ${Math.round(13 * p.s)}px system-ui, sans-serif`;
      ctx.fillStyle = float.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 3;
      ctx.strokeText(float.text, p.x, p.y);
      ctx.fillText(float.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawNight(state) {
    const t = state.timeOfDay;
    let darkness = 0;
    if (t >= NIGHT_START && t < NIGHT_END) darkness = 0.78;
    else if (t >= NIGHT_END) darkness = 0.78 * (1 - (t - NIGHT_END) / (1 - NIGHT_END));
    else if (t > NIGHT_START - 0.12) darkness = 0.78 * ((t - (NIGHT_START - 0.12)) / 0.12);
    if (darkness <= 0.01) return;
    const s = canvas.width / VIEW.width;
    lightCtx.clearRect(0, 0, lightCanvas.width, lightCanvas.height);
    lightCtx.fillStyle = `rgba(6, 10, 34, ${darkness})`;
    lightCtx.fillRect(0, 0, lightCanvas.width, lightCanvas.height);
    lightCtx.globalCompositeOperation = 'destination-out';
    const holes = [];
    const pp = toScreen(state.player.x, state.player.y);
    holes.push({ x: pp.x, y: pp.y, r: 150 * s });
    for (const fire of state.fires) {
      const fp = toScreen(fire.x, fire.y);
      holes.push({ x: fp.x, y: fp.y, r: 190 * s });
    }
    for (const hole of holes) {
      const g = lightCtx.createRadialGradient(hole.x, hole.y, 10, hole.x, hole.y, hole.r);
      g.addColorStop(0, 'rgba(0,0,0,0.95)');
      g.addColorStop(0.7, 'rgba(0,0,0,0.55)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = g;
      lightCtx.beginPath();
      lightCtx.arc(hole.x, hole.y, hole.r, 0, Math.PI * 2);
      lightCtx.fill();
    }
    lightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
    // Fireflies drift in the dark.
    ctx.fillStyle = '#d8f79a';
    for (let i = 0; i < 14; i += 1) {
      const fx = ((i * 173 + Date.now() / 40) % canvas.width);
      const fy = 60 + ((i * 97) % 300) + Math.sin(Date.now() / 700 + i) * 12;
      ctx.globalAlpha = 0.4 + 0.4 * Math.sin(Date.now() / 300 + i * 2);
      ctx.beginPath();
      ctx.arc(fx, fy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawThreatIndicators(state) {
    // Wolves beyond the camera's edge get a red chevron on the screen's rim, so the
    // player sees the danger before it arrives.
    const s = canvas.width / VIEW.width;
    const margin = 26 * s;
    for (const wolf of state.wolves) {
      const p = toScreen(wolf.x, wolf.y);
      if (p.x >= -10 && p.x <= canvas.width + 10 && p.y >= -10 && p.y <= canvas.height + 10) continue;
      const cx = clamp(p.x, margin, canvas.width - margin);
      const cy = clamp(p.y, margin + 70 * s, canvas.height - margin - 50 * s);
      const angle = Math.atan2(p.y - cy, p.x - cx);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillStyle = '#ff5340';
      ctx.beginPath();
      ctx.moveTo(12 * s, 0);
      ctx.lineTo(-8 * s, -8 * s);
      ctx.lineTo(-8 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // A low-health vignette: the screen's edges close in as the keeper weakens.
    const hpFrac = state.player.hp / PLAYER.maxHp;
    if (hpFrac < 0.35) {
      const strength = (0.35 - hpFrac) / 0.35;
      const pulse = 0.25 + 0.12 * Math.sin(Date.now() / 300);
      const g = ctx.createRadialGradient(
        canvas.width / 2, canvas.height / 2, canvas.height * 0.32,
        canvas.width / 2, canvas.height / 2, canvas.height * 0.72,
      );
      g.addColorStop(0, 'rgba(180, 20, 20, 0)');
      g.addColorStop(1, `rgba(180, 20, 20, ${(pulse * strength).toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  function drawRain(state) {
    if (state.rain <= 0) return;
    const s = canvas.width / VIEW.width;
    ctx.strokeStyle = 'rgba(180, 200, 230, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 60; i += 1) {
      const x = (i * 151 + Date.now() / 8) % (canvas.width + 40) - 20;
      const y = (i * 89 + Date.now() / 5) % canvas.height;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4 * s, y + 14 * s);
    }
    ctx.stroke();
  }

  function bar(x, y, w, h, frac, fill, label) {
    ctx.fillStyle = 'rgba(10, 16, 26, 0.72)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * clamp(frac, 0, 1)), h - 4, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(h * 0.62)}px system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 8, y + h / 2 + 0.5);
    ctx.textBaseline = 'alphabetic';
  }

  function drawHud(state, best) {
    const s = canvas.width / VIEW.width;
    const p = state.player;
    // Health and hunger, top left.
    bar(14 * s, 12 * s, 210 * s, 20 * s, p.hp / PLAYER.maxHp, p.hp < 30 ? '#ff5340' : '#e5484d', `HP ${Math.ceil(p.hp)}`);
    bar(14 * s, 38 * s, 210 * s, 20 * s, p.hunger / PLAYER.maxHunger, p.hunger < 25 ? '#ff9f2e' : '#f2b544', `FOOD ${Math.ceil(p.hunger)}`);
    // Day and clock, top right.
    const cx = canvas.width - 58 * s;
    const cy = 40 * s;
    ctx.fillStyle = 'rgba(10, 16, 26, 0.72)';
    ctx.beginPath();
    ctx.arc(cx, cy, 30 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.arc(cx, cy, 24 * s, 0, Math.PI * 2);
    ctx.stroke();
    const angle = -Math.PI / 2 + state.timeOfDay * Math.PI * 2;
    ctx.strokeStyle = state.timeOfDay >= NIGHT_START && state.timeOfDay < NIGHT_END ? '#8fa8ff' : '#ffd166';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * 20 * s, cy + Math.sin(angle) * 20 * s);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(cx, cy, 3 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(16 * s)}px system-ui, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(`Day ${state.day}`, canvas.width - 100 * s, 24 * s);
    ctx.font = `${Math.round(12 * s)}px system-ui, sans-serif`;
    ctx.fillStyle = '#d8e2f0';
    ctx.fillText(state.timeOfDay >= NIGHT_START && state.timeOfDay < NIGHT_END ? 'Night' : 'Daytime', canvas.width - 100 * s, 44 * s);
    // Score, top centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(15 * s)}px system-ui, sans-serif`;
    ctx.fillText(`Score ${state.score}   ·   Best ${best} days`, canvas.width / 2, 26 * s);
    // Inventory, bottom centre: wood, stone, berries, meat, cooked.
    const items = [
      ['WOOD', state.inv.wood, '#e8b34b'],
      ['STONE', state.inv.stone, '#c9ccd4'],
      ['BERRY', state.inv.berry, '#e26d8d'],
      ['MEAT', state.inv.meat, '#d98a5f'],
      ['COOKED', state.inv.cooked, '#ffb347'],
    ];
    const slotW = 92 * s;
    const slotH = 34 * s;
    const totalW = slotW * items.length + 8 * s * (items.length - 1);
    let x = (canvas.width - totalW) / 2;
    const y = canvas.height - slotH - 12 * s;
    ctx.font = `bold ${Math.round(13 * s)}px system-ui, sans-serif`;
    items.forEach(([name, count, color], i) => {
      ctx.fillStyle = 'rgba(10, 16, 26, 0.72)';
      ctx.beginPath();
      ctx.roundRect(x, y, slotW, slotH, 7);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + 13 * s, y + slotH / 2, 6 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText(`${name} ${count}`, x + 24 * s, y + slotH / 2 + 4.5 * s);
      if (i === 2) {
        ctx.fillStyle = '#9fb4d8';
        ctx.font = `${Math.round(10 * s)}px system-ui, sans-serif`;
        ctx.fillText('[1] eat', x + 24 * s, y - 4 * s);
        ctx.font = `bold ${Math.round(13 * s)}px system-ui, sans-serif`;
      }
      x += slotW + 8 * s;
    });
    // Build hints, bottom right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#d8e2f0';
    ctx.font = `${Math.round(12 * s)}px system-ui, sans-serif`;
    ctx.fillText('[3] campfire 3 wood 2 stone   [4] fence 3 wood   [C] cook at fire', canvas.width - 14 * s, canvas.height - 58 * s);
    ctx.fillText('WASD move · click gather / attack · Space attack · P pause', canvas.width - 14 * s, canvas.height - 76 * s);
    // A centred message (night falls, dawn breaks).
    if (state.messageTimer > 0 && state.message) {
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.min(1, state.messageTimer);
      ctx.font = `bold ${Math.round(22 * s)}px system-ui, sans-serif`;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 5;
      ctx.strokeText(state.message, canvas.width / 2, 92 * s);
      ctx.fillStyle = '#ffe9b0';
      ctx.fillText(state.message, canvas.width / 2, 92 * s);
      ctx.globalAlpha = 1;
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(8, 14, 26, 0.62)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const s = canvas.width / VIEW.width;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = `bold ${Math.round(52 * s)}px Georgia, serif`;
    ctx.fillText('Emberfall Vale', canvas.width / 2, canvas.height * 0.3);
    ctx.fillStyle = '#f2e6c9';
    ctx.font = `${Math.round(18 * s)}px system-ui, sans-serif`;
    ctx.fillText('Survive the vale. Gather by day, build a fire, and hold off the wolves by night.', canvas.width / 2, canvas.height * 0.3 + 34 * s);
    ctx.fillStyle = '#d8e2f0';
    ctx.font = `${Math.round(15 * s)}px system-ui, sans-serif`;
    const lines = [
      'WASD / arrows — move      Click — gather wood, stone, berries · attack wolves',
      '1 — eat a berry      2 — eat cooked meat      3 — build campfire      4 — build fence',
      'C — cook meat at a campfire      P — pause      M — mute',
      'Raw meat is risky food. A campfire keeps wolves at bay and cooks your hunt.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, canvas.width / 2, canvas.height * 0.44 + i * 26 * s));
    ctx.fillStyle = '#ffe9b0';
    ctx.font = `bold ${Math.round(19 * s)}px system-ui, sans-serif`;
    ctx.fillText('Click or press Space to begin', canvas.width / 2, canvas.height * 0.44 + 4 * 26 * s + 18 * s);
    if (best > 0) {
      ctx.fillStyle = '#9fb4d8';
      ctx.font = `${Math.round(14 * s)}px system-ui, sans-serif`;
      ctx.fillText(`Best so far: ${best} days`, canvas.width / 2, canvas.height * 0.44 + 4 * 26 * s + 48 * s);
    }
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(8, 10, 20, 0.66)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const s = canvas.width / VIEW.width;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b6b';
    ctx.font = `bold ${Math.round(44 * s)}px Georgia, serif`;
    ctx.fillText('The vale claims you', canvas.width / 2, canvas.height * 0.34);
    ctx.fillStyle = '#f2e6c9';
    ctx.font = `${Math.round(18 * s)}px system-ui, sans-serif`;
    ctx.fillText(`You survived ${state.day} day${state.day === 1 ? '' : 's'} — score ${state.score}`, canvas.width / 2, canvas.height * 0.34 + 36 * s);
    ctx.fillText(`${state.kills} wolves driven off · ${state.gathered} gathered · ${state.built} built`, canvas.width / 2, canvas.height * 0.34 + 66 * s);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = `bold ${Math.round(19 * s)}px system-ui, sans-serif`;
    ctx.fillText('Click or press Space to try again', canvas.width / 2, canvas.height * 0.34 + 116 * s);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(8, 14, 26, 0.6)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(34 * (canvas.width / VIEW.width))}px Georgia, serif`;
    ctx.fillText('Paused', canvas.width / 2, canvas.height / 2);
  }

  function draw(state, screen, best) {
    const p = state.player;
    camera.x = clamp(p.x - VIEW.width / 2, 0, WORLD.width - VIEW.width);
    camera.y = clamp(p.y - VIEW.height / 2, 0, WORLD.height - VIEW.height);
    drawGround(state);
    const sorted = [
      ...state.nodes,
      ...state.fences,
      ...state.fires,
      ...state.wolves,
      { ...p, kind: 'player' },
    ].sort((a, b) => a.y - b.y);
    for (const entity of sorted) {
      if (entity.kind === 'player') drawPlayer(p, state.timeOfDay >= NIGHT_START && state.timeOfDay < NIGHT_END);
      else if (entity.kind === 'wolf') drawWolf(entity);
      else if (entity.kind === 'fire') drawFire(entity);
      else if (entity.kind === 'fence') drawFence(entity);
      else drawNode(entity);
    }
    drawParticles(state);
    drawFloats(state);
    drawNight(state);
    drawRain(state);
    drawThreatIndicators(state);
    if (screen === SCREEN_TITLE) {
      drawHud(state, best);
      drawTitle(state, best);
    } else if (screen === SCREEN_OVER) {
      drawHud(state, best);
      drawOver(state, best);
    } else if (screen === SCREEN_PAUSED) {
      drawHud(state, best);
      drawPaused();
    } else {
      drawHud(state, best);
    }
  }

  return { draw, resize };
}
