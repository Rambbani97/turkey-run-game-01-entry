// Every pixel the game shows: the farmyard and the kitchen, the turkey and the
// farmer, the obstacles, the pickups, the HUD and the screens. All art is drawn
// with canvas paths from the palette in config.js: no images, no files, no network.

import { FIELD, FARMER, JET, PALETTE, FONT, RUN, TURKEY } from './config.js';
import { createRandom } from './random.js';
import { EVENT_CORN, EVENT_ESCAPED, EVENT_FEATHER, EVENT_HIT, EVENT_STAGE } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_ESCAPED = 4;

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function heart(ctx, x, y, size, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -9, 0, -4);
  ctx.bezierCurveTo(5, -9, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const leaves = [];
  const particles = [];
  let shake = 0;
  let time = 0;
  let stageBanner = 0;
  let stageBannerText = '';

  for (let i = 0; i < 26; i += 1) {
    // Seeded, so the same frame renders the same leaves every time.
    const leafRandom = createRandom(20261128 + i * 97);
    leaves.push({ x: leafRandom() * FIELD.width, y: leafRandom() * FIELD.height, s: 4 + leafRandom() * 6, v: 12 + leafRandom() * 22, sway: leafRandom() * TAU, c: ['#e8821e', '#e8a33c', '#c65a3a', '#d2691e'][i % 4] });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * TAU;
      particles.push({ x, y, vx: Math.cos(a) * speed * (0.4 + Math.random() * 0.6), vy: Math.sin(a) * speed * (0.4 + Math.random() * 0.6) - 40, life: 0.6 + Math.random() * 0.4, max: 1, size: 3 + Math.random() * 5, color });
    }
  }

  function drawSky(state) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low autumn sun.
    ctx.fillStyle = PALETTE.sun;
    ellipse(ctx, 1060, 150, 54, 54);
    ctx.fillStyle = 'rgba(255, 217, 138, 0.25)';
    ellipse(ctx, 1060, 150, 78, 78);
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 236, 210, 0.5)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((time * 12 + i * 480) % (FIELD.width + 320)) - 160;
      ellipse(ctx, cx, 90 + i * 46, 70, 20);
      ellipse(ctx, cx + 44, 96 + i * 46, 52, 16);
    }
  }

  function drawFarmBackground(scroll) {
    // Distant barn and autumn trees, parallaxed.
    const bx = 900 - (scroll * 0.08 % 1600);
    ctx.fillStyle = '#7a2e22';
    ctx.fillRect(bx, 380, 220, 150);
    ctx.fillStyle = '#5a2018';
    ctx.beginPath();
    ctx.moveTo(bx - 16, 384); ctx.lineTo(bx + 110, 300); ctx.lineTo(bx + 236, 384); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4e3c2';
    ctx.fillRect(bx + 92, 440, 36, 90);
    ctx.fillStyle = '#e8c95a';
    ctx.fillRect(bx + 30, 410, 34, 34);
    ctx.fillRect(bx + 156, 410, 34, 34);
    for (let i = 0; i < 4; i += 1) {
      const tx = 160 + i * 320 - (scroll * 0.15 % 1280);
      ctx.fillStyle = '#5a3a1a';
      ctx.fillRect(tx, 430, 16, 110);
      ctx.fillStyle = ['#c65a3a', '#e8821e', '#d2691e', '#a0522d'][i % 4];
      ellipse(ctx, tx + 8, 400, 64, 52);
      ellipse(ctx, tx - 30, 424, 40, 30);
      ellipse(ctx, tx + 46, 424, 40, 30);
    }
    // Fence line along the field.
    ctx.fillStyle = '#6b4a26';
    for (let x = -((scroll * 0.5) % 90); x < FIELD.width; x += 90) {
      ctx.fillRect(x, 560, 8, 60);
    }
    ctx.fillRect(0, 576, FIELD.width, 6);
    ctx.fillRect(0, 600, FIELD.width, 6);
  }

  function drawKitchenBackground() {
    // Cream tiles, a dusk window, hanging pans and a counter.
    ctx.fillStyle = PALETTE.wallKitchen;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    ctx.strokeStyle = 'rgba(201, 111, 74, 0.4)';
    ctx.lineWidth = 2;
    for (let x = 0; x < FIELD.width; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, FIELD.groundY); ctx.stroke(); }
    for (let y = 0; y < FIELD.groundY; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FIELD.width, y); ctx.stroke(); }
    // Window with the dusk outside.
    ctx.fillStyle = '#3a2a4e';
    rr(ctx, 120, 70, 220, 190, 10); ctx.fill();
    const win = ctx.createLinearGradient(0, 70, 0, 260);
    win.addColorStop(0, '#c65a3a'); win.addColorStop(1, '#f2a65a');
    ctx.fillStyle = win;
    ctx.fillRect(132, 82, 196, 166);
    ctx.fillStyle = '#ffd98a';
    ellipse(ctx, 290, 130, 26, 26);
    ctx.fillStyle = '#3a2a4e';
    ctx.fillRect(224, 82, 10, 166); ctx.fillRect(132, 158, 196, 10);
    // Hanging pans and a knife block on the wall.
    ctx.fillStyle = '#5a5d64';
    for (let i = 0; i < 4; i += 1) {
      const px = 480 + i * 90;
      ctx.fillRect(px, 60, 6, 26);
      ellipse(ctx, px + 3, 116, 26, 26);
    }
    ctx.fillStyle = '#8a5230';
    rr(ctx, 900, 190, 130, 60, 8); ctx.fill();
    ctx.fillStyle = PALETTE.knifeBlade;
    for (let i = 0; i < 3; i += 1) {
      ctx.save();
      ctx.translate(922 + i * 36, 186);
      ctx.rotate(-0.12);
      ctx.fillRect(-4, -44, 8, 44);
      ctx.restore();
    }
    // Counter along the bottom of the wall.
    ctx.fillStyle = '#8c5a2e';
    ctx.fillRect(0, 540, FIELD.width, 80);
    ctx.fillStyle = '#a86b35';
    ctx.fillRect(0, 540, FIELD.width, 10);
  }

  function drawGround(state) {
    if (state.stage === 1) {
      ctx.fillStyle = PALETTE.groundFarm;
      ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
      ctx.fillStyle = PALETTE.groundDirt;
      ctx.fillRect(0, FIELD.groundY, FIELD.width, 26);
      // Dirt path speckles scrolling by.
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let i = 0; i < 24; i += 1) {
        const x = ((i * 173 - state.distance * 0.9) % (FIELD.width + 80) + FIELD.width + 80) % (FIELD.width + 80) - 40;
        ellipse(ctx, x, FIELD.groundY + 40 + (i % 5) * 8, 10, 4);
      }
      // Tufts of dry grass.
      ctx.strokeStyle = '#c9a83c';
      ctx.lineWidth = 2;
      for (let i = 0; i < 18; i += 1) {
        const x = ((i * 211 - state.distance) % (FIELD.width + 60) + FIELD.width + 60) % (FIELD.width + 60) - 30;
        ctx.beginPath();
        ctx.moveTo(x, FIELD.groundY); ctx.lineTo(x - 4, FIELD.groundY - 12);
        ctx.moveTo(x + 4, FIELD.groundY); ctx.lineTo(x + 8, FIELD.groundY - 10);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = PALETTE.floorKitchen;
      ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
      ctx.fillStyle = PALETTE.tileKitchen;
      for (let x = 0; x < FIELD.width; x += 64) {
        for (let y = FIELD.groundY; y < FIELD.height; y += 50) {
          if (((x / 64) + ((y - FIELD.groundY) / 50)) % 2 === 0) ctx.fillRect(x, y, 64, 50);
        }
      }
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
    }
  }

  function drawTurkey(state) {
    const t = state.turkey;
    if (t.hidden) return; // tucked inside the haystack; the haystack shows the eyes.
    const x = TURKEY.runX + TURKEY.width / 2;
    const feetY = FIELD.groundY - t.y;
    const duck = t.ducking;
    const h = duck ? TURKEY.duckHeight : TURKEY.height;
    const bob = t.y === 0 && !duck ? Math.sin(t.cycle) * 3 : 0;
    const flash = t.invulnerable > 0 && Math.floor(time * 14) % 2 === 0;
    ctx.save();
    if (flash) ctx.globalAlpha = 0.35;
    ctx.translate(x, feetY - h / 2 + bob * 0.4);
    if (t.dashing) ctx.rotate(-0.12);
    if (duck) ctx.scale(1.15, 0.62);
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.42;
      ctx.save();
      ctx.translate(-26, -6);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = PALETTE.turkeyTail[i];
      ellipse(ctx, 0, -20, 7, 22);
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ellipse(ctx, 0, 0, 30, 22);
    ctx.fillStyle = PALETTE.turkeyDark;
    ellipse(ctx, -6, 8, 20, 12);
    // Wing.
    ctx.fillStyle = PALETTE.turkeyDark;
    ctx.save();
    ctx.translate(-4, -2);
    ctx.rotate(t.y > 0 ? -0.9 : Math.sin(t.cycle) * 0.35);
    ellipse(ctx, 0, 0, 16, 9);
    ctx.restore();
    // Head and beak.
    ctx.fillStyle = PALETTE.turkeyHead;
    ellipse(ctx, 26, -24, 13, 12);
    ctx.fillStyle = PALETTE.turkeyBeak;
    ctx.beginPath(); ctx.moveTo(36, -26); ctx.lineTo(50, -21); ctx.lineTo(36, -18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.turkeyWattle;
    ellipse(ctx, 34, -12, 4, 7);
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, 30, -27, 2.4, 2.4);
    // Legs: running cycle, tucked while jumping.
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    if (t.y > 0) {
      ctx.beginPath(); ctx.moveTo(-8, 18); ctx.lineTo(-14, 26); ctx.moveTo(8, 18); ctx.lineTo(14, 24); ctx.stroke();
    } else {
      const s1 = Math.sin(t.cycle);
      const s2 = Math.sin(t.cycle + Math.PI);
      ctx.beginPath(); ctx.moveTo(-8, 16); ctx.lineTo(-8 + s1 * 12, 26); ctx.moveTo(8, 16); ctx.lineTo(8 + s2 * 12, 26); ctx.stroke();
    }
    ctx.restore();
    // Dash lines and shield ring.
    if (t.dashing) {
      ctx.strokeStyle = 'rgba(255, 243, 224, 0.7)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        const ly = feetY - 14 - i * 16;
        ctx.beginPath(); ctx.moveTo(x - 70 - i * 14, ly); ctx.lineTo(x - 40, ly); ctx.stroke();
      }
    }
    if (t.shield) {
      ctx.strokeStyle = 'rgba(255, 217, 76, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, feetY - h / 2, 46 + Math.sin(time * 6) * 3, 0, TAU);
      ctx.stroke();
    }
  }

  function drawFarmer(state) {
    const f = state.farmer;
    const x = TURKEY.runX - f.gap;
    const feetY = FIELD.groundY;
    const searching = f.state === 'search';
    const lunging = f.state === 'lunge';
    const stumbling = f.state === 'stumble';
    ctx.save();
    ctx.translate(x, feetY);
    if (stumbling) ctx.rotate(-0.18);
    if (lunging) ctx.rotate(0.22);
    // Legs.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const s1 = Math.sin(f.cycle);
    const s2 = Math.sin(f.cycle + Math.PI);
    ctx.beginPath(); ctx.moveTo(-6, -52); ctx.lineTo(-6 + s1 * 16, -4); ctx.moveTo(8, -52); ctx.lineTo(8 + s2 * 16, -4); ctx.stroke();
    // Body: overalls over a plaid shirt.
    ctx.fillStyle = PALETTE.farmerShirt;
    rr(ctx, -24, -104, 52, 56, 12); ctx.fill();
    ctx.fillStyle = PALETTE.farmerOveralls;
    rr(ctx, -20, -84, 44, 40, 8); ctx.fill();
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-24, -104, 52, 10);
    // Arms: pumping while chasing, outstretched while lunging, scratching while searching.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 8;
    if (searching) {
      ctx.beginPath(); ctx.moveTo(20, -96); ctx.lineTo(34, -116); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-22, -96); ctx.lineTo(-30, -70); ctx.stroke();
    } else if (lunging) {
      ctx.beginPath(); ctx.moveTo(22, -96); ctx.lineTo(52, -84); ctx.moveTo(-20, -96); ctx.lineTo(-44, -80); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(22, -96); ctx.lineTo(34 + s1 * 8, -72); ctx.moveTo(-22, -96); ctx.lineTo(-34 + s2 * 8, -72); ctx.stroke();
    }
    // Head, beard, hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ellipse(ctx, 4, -118, 17, 16);
    ctx.fillStyle = PALETTE.farmerBeard;
    ellipse(ctx, 8, -106, 13, 9);
    ctx.fillStyle = '#1a1a1a';
    ellipse(ctx, 12, -121, 2.4, 2.4);
    ctx.fillStyle = PALETTE.farmerHat;
    ellipse(ctx, 2, -132, 24, 7);
    ctx.fillRect(-14, -152, 32, 22);
    ctx.fillStyle = '#c9a83c';
    ctx.fillRect(-14, -132, 32, 5);
    ctx.restore();
    // Searching "?" bubble, lunge warning.
    if (searching) {
      ctx.fillStyle = '#fff3e0';
      ellipse(ctx, x + 44, feetY - 176, 20, 16);
      ctx.fillStyle = '#1a1a1a';
      ctx.font = 'bold 24px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('?', x + 44, feetY - 168);
    }
    if (lunging) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = 'bold 30px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('!', x + 10, feetY - 168);
    }
  }

  function drawObstacle(item, state) {
    const x = item.x;
    const y = item.y;
    const w = item.w;
    const h = item.h;
    if (item.kind === 'fence') {
      ctx.fillStyle = '#6b4a26';
      ctx.fillRect(x, y + 8, 7, h - 8); ctx.fillRect(x + w - 7, y + 8, 7, h - 8);
      ctx.fillRect(x - 4, y + 12, w + 8, 7); ctx.fillRect(x - 4, y + 34, w + 8, 7);
    } else if (item.kind === 'bale') {
      ctx.fillStyle = PALETTE.hay;
      ellipse(ctx, x + w / 2, y + h / 2, w / 2, h / 2);
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 8, h / 2 - 8, 0, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, w / 4, h / 4, 0, 0, TAU); ctx.stroke();
    } else if (item.kind === 'mud') {
      ctx.fillStyle = '#5a3a1a';
      ellipse(ctx, x + w / 2, y + h / 2 + 6, w / 2, h / 2 + 4);
      ctx.fillStyle = '#7a5230';
      ellipse(ctx, x + w / 2 - 12, y + h / 2 + 4, 12, 4);
      ellipse(ctx, x + w / 2 + 16, y + h / 2 + 8, 9, 3);
    } else if (item.kind === 'scarecrow') {
      ctx.strokeStyle = '#5a3a1a';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x + w / 2, y + h); ctx.lineTo(x + w / 2, y + 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y + 44); ctx.lineTo(x + w, y + 44); ctx.stroke();
      ctx.fillStyle = PALETTE.farmerShirt;
      rr(ctx, x + 4, y + 30, w - 8, 44, 8); ctx.fill();
      ctx.fillStyle = PALETTE.farmerSkin;
      ellipse(ctx, x + w / 2, y + 16, 13, 12);
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath(); ctx.moveTo(x + w / 2 - 18, y + 8); ctx.lineTo(x + w / 2 + 18, y + 8); ctx.lineTo(x + w / 2, y - 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1a1a1a';
      ellipse(ctx, x + w / 2 - 5, y + 14, 2, 2);
      ellipse(ctx, x + w / 2 + 5, y + 14, 2, 2);
    } else if (item.kind === 'pumpkin') {
      ctx.fillStyle = PALETTE.pumpkin;
      ellipse(ctx, x + w / 2, y + h / 2 + 4, w / 2, h / 2);
      ctx.strokeStyle = PALETTE.pumpkinDark;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2 + 4, w / 4, h / 2, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#5a8c3a';
      ctx.fillRect(x + w / 2 - 3, y - 8, 6, 12);
      ctx.fillStyle = '#1a1a1a';
      ellipse(ctx, x + w / 2 - 12, y + h / 2 - 2, 3, 4);
      ellipse(ctx, x + w / 2 + 12, y + h / 2 - 2, 3, 4);
    } else if (item.kind === 'oven') {
      ctx.fillStyle = PALETTE.oven;
      rr(ctx, x, y, w, h, 8); ctx.fill();
      ctx.fillStyle = PALETTE.ovenDark;
      rr(ctx, x + 12, y + 16, w - 24, 34, 6); ctx.fill();
      ctx.fillStyle = '#ff9a2e';
      ctx.beginPath();
      ctx.moveTo(x + 18, y + 46); ctx.lineTo(x + 28, y + 22); ctx.lineTo(x + 38, y + 46);
      ctx.lineTo(x + 48, y + 24); ctx.lineTo(x + 58, y + 46); ctx.lineTo(x + 68, y + 22); ctx.lineTo(x + 78, y + 46);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1a1a1a';
      ellipse(ctx, x + 22, y + 66, 5, 5);
      ellipse(ctx, x + 46, y + 66, 5, 5);
      ellipse(ctx, x + 70, y + 66, 5, 5);
      ctx.fillStyle = '#3a3d44';
      ctx.fillRect(x + 8, y + h - 12, w - 16, 6);
    } else if (item.kind === 'knife') {
      ctx.save();
      ctx.translate(x + w / 2, y + h);
      ctx.rotate(0.5);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath(); ctx.moveTo(-7, -h + 14); ctx.lineTo(7, -h + 14); ctx.lineTo(0, -h - 8); ctx.closePath(); ctx.fill();
      ctx.fillRect(-7, -h + 14, 14, 18);
      ctx.fillStyle = PALETTE.knifeHandle;
      rr(ctx, -6, 0, 12, 16, 4); ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ellipse(ctx, x + w / 2, FIELD.groundY + 4, w / 2 + 6, 5);
    } else if (item.kind === 'pot') {
      ctx.fillStyle = '#2e2a26';
      rr(ctx, x, y + 8, w, h - 8, 10); ctx.fill();
      ctx.fillStyle = '#4a4238';
      ellipse(ctx, x + w / 2, y + 10, w / 2, 8);
      ctx.fillStyle = '#8ae86b';
      ellipse(ctx, x + w / 2 - 10, y + 2, 8, 6);
      ellipse(ctx, x + w / 2 + 12, y + 4, 7, 5);
    } else if (item.kind === 'pin') {
      ctx.fillStyle = '#c9a06a';
      rr(ctx, x, y + 10, w, 16, 8); ctx.fill();
      ctx.fillStyle = '#8a6a3a';
      ellipse(ctx, x + 4, y + 18, 6, 8);
      ellipse(ctx, x + w - 4, y + 18, 6, 8);
    } else if (item.kind === 'pan') {
      ctx.fillStyle = '#5a5d64';
      ctx.fillRect(x + w / 2 - 3, y - 46, 6, 52);
      ellipse(ctx, x + w / 2, y + 22, 26, 26);
      ctx.fillStyle = '#3a3d44';
      ellipse(ctx, x + w / 2, y + 22, 18, 18);
    } else if (item.kind === 'jet') {
      const cycle = JET.onTime + JET.offTime;
      const phase = state.jetClock % cycle;
      const on = phase < JET.onTime;
      const warn = !on && phase > JET.offTime - JET.warnTime;
      ctx.fillStyle = '#4a4238';
      rr(ctx, x, FIELD.groundY - 12, w, 12, 4); ctx.fill();
      ctx.fillStyle = '#2e2a26';
      for (let i = 0; i < 4; i += 1) ctx.fillRect(x + 10 + i * 16, FIELD.groundY - 10, 8, 4);
      if (warn) {
        ctx.fillStyle = 'rgba(255, 217, 76, 0.7)';
        ellipse(ctx, x + w / 2, FIELD.groundY - 24, 8, 6);
      }
      if (on) {
        const flick = Math.sin(time * 31 + item.phase) * 8;
        for (let i = 0; i < 3; i += 1) {
          ctx.fillStyle = PALETTE.flame[i];
          ctx.beginPath();
          ctx.moveTo(x + 8 + i * 20, FIELD.groundY - 10);
          ctx.quadraticCurveTo(x + 20 + i * 16, FIELD.groundY - 60 - flick - i * 18, x + 34 + i * 14, FIELD.groundY - 10);
          ctx.closePath(); ctx.fill();
        }
      }
    }
  }

  function drawPickup(item) {
    const bob = Math.sin(item.phase) * 4;
    const x = item.x + item.w / 2;
    const y = item.y + item.h / 2 + bob;
    if (item.kind === 'corn') {
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.beginPath(); ctx.moveTo(x - 12, y + 12); ctx.lineTo(x - 20, y + 22); ctx.lineTo(x - 4, y + 16); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 12, y + 12); ctx.lineTo(x + 20, y + 22); ctx.lineTo(x + 4, y + 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.corn;
      ellipse(ctx, x, y, 11, 15);
      ctx.strokeStyle = '#d8a83c';
      ctx.lineWidth = 1.5;
      for (let i = -1; i <= 1; i += 1) { ctx.beginPath(); ctx.moveTo(x + i * 6, y - 12); ctx.lineTo(x + i * 6, y + 12); ctx.stroke(); }
    } else if (item.kind === 'feather') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.5 + Math.sin(item.phase * 0.7) * 0.15);
      ctx.fillStyle = PALETTE.feather;
      ellipse(ctx, 0, 0, 8, 18);
      ctx.fillStyle = '#fff3e0';
      ellipse(ctx, 0, -6, 3, 10);
      ctx.restore();
      ctx.fillStyle = 'rgba(255, 217, 76, 0.35)';
      ellipse(ctx, x, y, 20 + Math.sin(time * 5) * 3, 24 + Math.sin(time * 5) * 3);
    } else {
      ctx.fillStyle = PALETTE.pumpkin;
      ellipse(ctx, x, y, 15, 13);
      ctx.strokeStyle = PALETTE.pumpkinDark;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, 7, 13, 0, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#5a8c3a';
      ctx.fillRect(x - 2, y - 18, 4, 8);
      ctx.fillStyle = 'rgba(255, 217, 76, 0.4)';
      ellipse(ctx, x, y, 20 + Math.sin(time * 5) * 2, 18);
    }
  }

  function drawHay(hay, state) {
    const x = hay.x;
    const y = FIELD.groundY - 84;
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY);
    ctx.quadraticCurveTo(x + hay.w / 2, y - 26, x + hay.w, FIELD.groundY);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + (hay.w * i) / 4, FIELD.groundY - 8);
      ctx.quadraticCurveTo(x + (hay.w * i) / 4 + 6, y + 22, x + (hay.w * i) / 4, y + 8);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5230';
    ctx.fillRect(x + hay.w / 2 - 16, y + 30, 32, 5);
    // A hidden turkey peeks out: two eyes in the hay.
    if (state.turkey.hidden) {
      ctx.fillStyle = '#1a1a1a';
      ellipse(ctx, TURKEY.runX + 18, FIELD.groundY - 52, 3, 4);
      ellipse(ctx, TURKEY.runX + 34, FIELD.groundY - 52, 3, 4);
    }
  }

  function drawHud(state, best) {
    // Top panel.
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, 14, 12, 420, 64, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    rr(ctx, 14, 12, 420, 64, 12); ctx.stroke();
    // Hearts.
    for (let i = 0; i < RUN.lives; i += 1) {
      heart(ctx, 44 + i * 34, 44, 26, i < state.lives ? '#ff5a6b' : 'rgba(255,255,255,0.18)');
    }
    // Score and distance.
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 26px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + Math.floor(state.score), 150, 40);
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(Math.floor(state.metres) + ' m  ·  ' + (state.stage === 1 ? 'FARMYARD' : 'KITCHEN'), 150, 66);
    // Right panel: dash, shield, best.
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, FIELD.width - 334, 12, 320, 64, 12); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    const dashReady = state.turkey.dashCooldown <= 0;
    ctx.fillStyle = dashReady ? PALETTE.good : PALETTE.muted;
    ctx.font = 'bold 18px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(dashReady ? 'DASH READY  [Shift]' : 'DASH ' + state.turkey.dashCooldown.toFixed(1) + 's', FIELD.width - 318, 40);
    ctx.fillStyle = state.turkey.shield ? PALETTE.feather : PALETTE.muted;
    ctx.fillText(state.turkey.shield ? 'SHIELD ON' : 'BEST ' + Math.floor(best) + ' m', FIELD.width - 318, 66);
    // Farmer proximity: a thin bar that fills red as he closes in.
    const closeness = 1 - Math.min(1, Math.max(0, (state.farmer.gap - FARMER.lungeGap) / (FARMER.startGap - FARMER.lungeGap)));
    ctx.fillStyle = 'rgba(20, 12, 8, 0.6)';
    rr(ctx, 14, 86, 420, 14, 7); ctx.fill();
    ctx.fillStyle = closeness > 0.75 ? PALETTE.danger : closeness > 0.45 ? '#ff9a2e' : '#8ae86b';
    rr(ctx, 16, 88, Math.max(8, 416 * closeness), 10, 5); ctx.fill();
    const label = state.farmer.state === 'search' ? 'FARMER IS SEARCHING…' : closeness > 0.75 ? 'HE IS RIGHT BEHIND YOU!' : 'FARMER';
    ctx.font = 'bold 13px ' + FONT;
    const labelWidth = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(20, 12, 8, 0.65)';
    rr(ctx, 436, 84, labelWidth + 12, 20, 10); ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(label, 442, 98);
    if (state.turkey.hidden) {
      ctx.fillStyle = PALETTE.good;
      ctx.font = 'bold 24px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('HIDDEN!', FIELD.width / 2, 150);
    }
    if (stageBanner > 0) {
      ctx.globalAlpha = Math.min(1, stageBanner);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 44px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(stageBannerText, FIELD.width / 2, 220);
      ctx.globalAlpha = 1;
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(20, 10, 6, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 92px ' + FONT;
    ctx.fillText('TURKEY RUN', FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.sun;
    ctx.font = 'bold 34px ' + FONT;
    ctx.fillText('A THANKSGIVING ESCAPE', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '20px ' + FONT;
    ctx.fillText('Thanksgiving dinner is tonight. The farmer is coming. Run, turkey, run!', FIELD.width / 2, 282);
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, FIELD.width / 2 - 300, 320, 600, 150, 14); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText('SPACE / CLICK — jump      ↓ / S — duck', FIELD.width / 2, 356);
    ctx.fillText('SHIFT / X — dash      E — hide in a haystack', FIELD.width / 2, 388);
    ctx.fillText('P — pause      M — mute', FIELD.width / 2, 420);
    ctx.fillStyle = PALETTE.sun;
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText('Escape the farmyard, survive the kitchen, reach the window at 800 m!', FIELD.width / 2, 500);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '18px ' + FONT;
      ctx.fillText('Best escape so far: ' + Math.floor(best) + ' m', FIELD.width / 2, 532);
    }
    ctx.fillStyle = Math.floor(time * 2) % 2 === 0 ? PALETTE.text : PALETTE.sun;
    ctx.font = 'bold 28px ' + FONT;
    ctx.fillText('PRESS SPACE OR CLICK TO START', FIELD.width / 2, 600);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 10, 6, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 64px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', FIELD.width / 2, 340);
    ctx.font = '22px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P to keep running', FIELD.width / 2, 386);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(20, 10, 6, 0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 84px ' + FONT;
    ctx.fillText('CAUGHT!', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '26px ' + FONT;
    ctx.fillText('The farmer has you. Dinner is served… almost.', FIELD.width / 2, 300);
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText('Score ' + Math.floor(state.score) + '   ·   Distance ' + Math.floor(state.metres) + ' m   ·   Best ' + Math.floor(best) + ' m', FIELD.width / 2, 360);
    ctx.fillStyle = Math.floor(time * 2) % 2 === 0 ? PALETTE.text : PALETTE.sun;
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText('PRESS SPACE TO RUN AGAIN', FIELD.width / 2, 430);
  }

  function drawEscaped(state, best) {
    ctx.fillStyle = 'rgba(20, 30, 10, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.good;
    ctx.font = 'bold 84px ' + FONT;
    ctx.fillText('ESCAPED!', FIELD.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '26px ' + FONT;
    ctx.fillText('Out the kitchen window and over the fence — free as a bird… well, a turkey.', FIELD.width / 2, 300);
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText('Score ' + Math.floor(state.score) + '   ·   Distance 800 m   ·   Best ' + Math.floor(best) + ' m', FIELD.width / 2, 360);
    ctx.fillStyle = Math.floor(time * 2) % 2 === 0 ? PALETTE.text : PALETTE.sun;
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillText('PRESS SPACE TO RUN AGAIN', FIELD.width / 2, 430);
  }

  function draw(state, screen, best, events, dt) {
    // A paused game is frozen: no drifting leaves, no ticking clock.
    const stepDt = screen === SCREEN_PAUSED ? 0 : dt;
    time += stepDt;
    if (stageBanner > 0) stageBanner -= stepDt * 0.6;
    if (events !== 0) {
      if (events & EVENT_HIT) { shake = 0.35; burst(TURKEY.runX + 30, FIELD.groundY - 40, '#e8a33c', 14, 260); }
      if (events & EVENT_CORN) burst(TURKEY.runX + 30, FIELD.groundY - 90, PALETTE.corn, 8, 160);
      if (events & EVENT_FEATHER) burst(TURKEY.runX + 30, FIELD.groundY - 120, PALETTE.feather, 12, 200);
      if (events & EVENT_STAGE) { stageBanner = 2.2; stageBannerText = 'STAGE 2 — THE KITCHEN!'; }
      if (events & EVENT_ESCAPED) burst(TURKEY.runX + 30, FIELD.groundY - 100, PALETTE.good, 26, 320);
    }
    if (shake > 0) shake -= stepDt;
    // Falling leaves, always drifting.
    for (const leaf of leaves) {
      leaf.y += leaf.v * stepDt;
      leaf.x += Math.sin(time * 1.4 + leaf.sway) * 22 * stepDt;
      if (leaf.y > FIELD.height) leaf.y = -10;
    }

    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 26, (Math.random() - 0.5) * shake * 18);
    const scaleX = canvas.width / FIELD.width;
    const scaleY = canvas.height / FIELD.height;
    ctx.scale(scaleX, scaleY);
    if (state.stage === 1) {
      drawSky(state);
      drawFarmBackground(state.distance);
    } else {
      drawKitchenBackground();
    }
    drawGround(state);
    for (const hay of state.hays) if (hay.active) drawHay(hay, state);
    for (const item of state.pickups) if (item.active) drawPickup(item);
    for (const item of state.obstacles) if (item.active) drawObstacle(item, state);
    drawTurkey(state);
    drawFarmer(state);
    // Particles.
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= stepDt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * stepDt;
      p.y += p.vy * stepDt;
      p.vy += 500 * stepDt;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ellipse(ctx, p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    // Leaves over everything.
    for (const leaf of leaves) {
      ctx.save();
      ctx.translate(leaf.x, leaf.y);
      ctx.rotate(time + leaf.sway);
      ctx.fillStyle = leaf.c;
      ctx.fillRect(-leaf.s / 2, -leaf.s / 4, leaf.s, leaf.s / 2);
      ctx.restore();
    }
    ctx.restore();

    // HUD and screens draw in screen space, unshaken.
    ctx.save();
    ctx.scale(canvas.width / FIELD.width, canvas.height / FIELD.height);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_ESCAPED) drawEscaped(state, best);
    ctx.restore();
  }

  return { draw };
}
