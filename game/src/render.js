// The chase view: day sky, mountain ridge, valley floor with fields and a lake,
// the grass strip, glowing rings, the Kestrel in frame, and a lit instrument panel.
import { RUNWAY_HALF_WIDTH, RUNWAY_LENGTH, RUNWAY_Z, RING_RADIUS } from './config.js';
import { terrainHeight } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const FOCAL = 0.9; // focal length as a fraction of canvas width

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 0;
  let H = 0;
  let propAngle = 0;

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function project(state, x, y, z) {
    const dx = x - state.x;
    const dy = y - state.y;
    const dz = z - state.z;
    const sin = Math.sin(state.heading);
    const cos = Math.cos(state.heading);
    const forward = dx * sin + dz * cos;
    const right = dx * cos - dz * sin;
    if (forward < 8) return null;
    const f = W * FOCAL;
    const horizonY = H * 0.42 - Math.sin(state.pitch) * H * 0.55;
    return {
      x: W / 2 + (right * f) / forward,
      y: horizonY - (dy * f) / forward,
      s: f / forward,
      forward,
    };
  }

  function groundPoint(state, x, z) {
    return project(state, x, terrainHeight(x, z), z);
  }

  function drawSky(state) {
    // The whole canvas: the world leans with the bank, and the sky must still
    // cover the corners it uncovers.
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.55);
    g.addColorStop(0, '#2f6fb8');
    g.addColorStop(0.55, '#7fb2e0');
    g.addColorStop(1, '#cfe6f2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Sun with a soft halo.
    const sx = W * 0.82;
    const sy = H * 0.12;
    const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 90);
    halo.addColorStop(0, 'rgba(255,244,200,0.95)');
    halo.addColorStop(0.25, 'rgba(255,230,150,0.55)');
    halo.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sx - 95, sy - 95, 190, 190);
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(sx, sy, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawMountains(state) {
    const horizonY = H * 0.42 - Math.sin(state.pitch) * H * 0.55;
    const shift = ((state.heading * 260) % (W * 1.6) + W * 1.6) % (W * 1.6);
    for (const layer of [
      { color: '#8fa8c4', base: 0.06, amp: 0.5 },
      { color: '#6d8aa8', base: 0.1, amp: 0.7 },
    ]) {
      ctx.fillStyle = layer.color;
      ctx.beginPath();
      ctx.moveTo(-4, horizonY + 2);
      for (let sx = -4; sx <= W + 4; sx += 8) {
        const t = (((sx + shift) % (W * 1.6)) / (W * 1.6)) * 2 - 1;
        // Overlapping cosine bumps: a smooth range, never a spike.
        let h = 0;
        for (const p of state.peaks) {
          const d = (t - p.x) / p.w;
          if (Math.abs(d) < 1) {
            const c = Math.cos((d * Math.PI) / 2);
            h += p.h * c * c;
          }
        }
        h = Math.min(h, 0.2);
        ctx.lineTo(sx, horizonY - h * H * layer.amp - H * layer.base * 0.4);
      }
      ctx.lineTo(W + 4, horizonY + 2);
      ctx.closePath();
      ctx.fill();
    }
    // Snow caps on the nearer ridge are drawn as part of the ridge itself.
  }

  function drawClouds(state) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (const c of state.clouds) {
      const p = project(state, c.x, c.y, c.z);
      if (!p || p.y > H * 0.45) continue;
      const r = c.s * p.s * 0.9;
      if (r < 2) continue;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r, r * 0.36, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x - r * 0.7, p.y + r * 0.08, r * 0.6, r * 0.28, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x + r * 0.7, p.y + r * 0.06, r * 0.65, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGround(state) {
    const horizonY = H * 0.42 - Math.sin(state.pitch) * H * 0.55;
    const g = ctx.createLinearGradient(0, horizonY, 0, H);
    g.addColorStop(0, '#75904f');
    g.addColorStop(0.4, '#64853f');
    g.addColorStop(1, '#46632f');
    ctx.fillStyle = g;
    // Wide and tall below the horizon: the world leans with the bank and the
    // ground must still cover the corners it uncovers. It starts just above
    // the horizon so the sky and mountains stay visible.
    ctx.fillRect(-W, horizonY - 30, W * 3, H - horizonY + 1230);
    // Horizon haze: a soft band where the valley meets the sky.
    const haze = ctx.createLinearGradient(0, horizonY - 26, 0, horizonY + 34);
    haze.addColorStop(0, 'rgba(207,230,242,0)');
    haze.addColorStop(0.5, 'rgba(207,230,242,0.35)');
    haze.addColorStop(1, 'rgba(207,230,242,0)');
    ctx.fillStyle = haze;
    ctx.fillRect(-W, horizonY - 26, W * 3, 60);

    // The lake: a blue sheet west of the valley. Skipped whole if any of its
    // rim is behind the camera, so it never smears across the frame.
    const lakePts = [];
    let lakeOk = true;
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.3) {
      const p = groundPoint(state, -95 + Math.cos(a) * 70, 1500 + Math.sin(a) * 150);
      if (!p) { lakeOk = false; break; }
      lakePts.push(p);
    }
    if (lakeOk && lakePts.length > 4) {
      ctx.fillStyle = '#5fa8c9';
      ctx.beginPath();
      ctx.moveTo(lakePts[0].x, lakePts[0].y);
      for (const p of lakePts.slice(1)) ctx.lineTo(p.x, p.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      let shineOk = true;
      let first = true;
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.3) {
        const p = groundPoint(state, -110 + Math.cos(a) * 40, 1470 + Math.sin(a) * 90);
        if (!p) { shineOk = false; break; }
        if (first) { ctx.moveTo(p.x, p.y); first = false; }
        else ctx.lineTo(p.x, p.y);
      }
      if (shineOk) { ctx.closePath(); ctx.fill(); }
    }

    // Fields, far to near. Only fully on-screen quads are drawn: at close
    // range their perspective scale explodes and one quad would swallow the
    // screen, so the valley reads as patchwork, never as shards.
    const fields = state.fields
      .map((f) => ({ f, p: groundPoint(state, f.x, f.z) }))
      .filter((o) => o.p && o.p.forward > 250 && o.p.forward < 1400)
      .sort((a, b) => b.p.forward - a.p.forward);
    for (const { f, p } of fields) {
      const c1 = groundPoint(state, f.x - f.w / 2, f.z - f.d / 2);
      const c2 = groundPoint(state, f.x + f.w / 2, f.z - f.d / 2);
      const c3 = groundPoint(state, f.x + f.w / 2, f.z + f.d / 2);
      const c4 = groundPoint(state, f.x - f.w / 2, f.z + f.d / 2);
      if (!c1 || !c2 || !c3 || !c4) continue;
      const xs = [c1.x, c2.x, c3.x, c4.x];
      const ys = [c1.y, c2.y, c3.y, c4.y];
      if (Math.min(...xs) < -20 || Math.max(...xs) > W + 20) continue;
      if (Math.min(...ys) < horizonY - 10 || Math.max(...ys) > H + 20) continue;
      if (Math.max(...xs) - Math.min(...xs) > 620 || Math.max(...ys) - Math.min(...ys) > 320) continue;
      const pts = [c1, c2, c3, c4].map((c) => ({
        x: clamp(c.x, -240, W + 240),
        y: clamp(c.y, -80, H + 80),
      }));
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.closePath();
      ctx.fill();
    }

    // Trees, near ones only.
    const trees = state.trees
      .map((t) => ({ t, p: groundPoint(state, t.x, t.z) }))
      .filter((o) => o.p && o.p.forward > 25 && o.p.forward < 500)
      .sort((a, b) => b.p.forward - a.p.forward);
    for (const { t, p } of trees) {
      const h = t.h * p.s;
      if (h < 1.5 || h > 130) continue;
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - h);
      ctx.lineTo(p.x - h * 0.45, p.y);
      ctx.lineTo(p.x + h * 0.45, p.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawRunway(state) {
    const z0 = RUNWAY_Z - RUNWAY_LENGTH / 2;
    const z1 = RUNWAY_Z + RUNWAY_LENGTH / 2;
    const corners = [
      groundPoint(state, -RUNWAY_HALF_WIDTH, z0),
      groundPoint(state, RUNWAY_HALF_WIDTH, z0),
      groundPoint(state, RUNWAY_HALF_WIDTH, z1),
      groundPoint(state, -RUNWAY_HALF_WIDTH, z1),
    ];
    if (corners.some((c) => !c)) return;
    ctx.fillStyle = '#5a5a58';
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (const c of corners.slice(1)) ctx.lineTo(c.x, c.y);
    ctx.closePath();
    ctx.fill();
    // Edge lines and centre dashes.
    ctx.strokeStyle = '#f2f2e8';
    ctx.lineWidth = Math.max(1, corners[0].s * 0.25);
    for (const side of [-1, 1]) {
      const a = groundPoint(state, side * (RUNWAY_HALF_WIDTH - 1.5), z0);
      const b = groundPoint(state, side * (RUNWAY_HALF_WIDTH - 1.5), z1);
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = Math.max(1, corners[0].s * 0.3);
    ctx.setLineDash([14, 18]);
    const m0 = groundPoint(state, 0, z0);
    const m1 = groundPoint(state, 0, z1);
    if (m0 && m1) {
      ctx.beginPath();
      ctx.moveTo(m0.x, m0.y);
      ctx.lineTo(m1.x, m1.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    // Threshold marker at the near end, only once it is close enough to read.
    const t = groundPoint(state, 0, z0 + 8);
    if (t && t.forward < 900) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(10, Math.round(t.s * 1.1))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('27', t.x, t.y - 6);
    }
  }

  function drawRings(state, time) {
    for (const ring of state.ringList) {
      const p = project(state, ring.x, ring.y, ring.z);
      if (!p || p.forward > 1200) continue;
      const r = RING_RADIUS * p.s;
      // A hoop right at the camera would project enormous — a passed ring
      // the plane is flying through must never paint the whole frame green.
      if (r < 2 || r > 400) continue;
      const next = state.ringList.find((o) => !o.passed) === ring;
      const pulse = next ? 1 + 0.12 * Math.sin(time * 5) : 1;
      ctx.save();
      ctx.lineWidth = Math.max(2, r * 0.14 * pulse);
      ctx.strokeStyle = ring.passed ? 'rgba(90,220,120,0.75)' : next ? '#ffb62e' : '#ff8c2e';
      ctx.shadowColor = ring.passed ? '#5adc78' : '#ffb62e';
      ctx.shadowBlur = next ? 18 : 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (next) {
        ctx.fillStyle = '#fff3cf';
        ctx.font = `bold ${Math.max(12, Math.round(r * 0.28))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.round(p.forward)}m`, p.x, p.y - r - 10);
      }
    }
  }

  function drawPlane(state, dt) {
    propAngle += dt * (4 + state.throttle * 40);
    const cx = W / 2;
    const cy = H * 0.68;
    const scale = Math.min(W / 1280, H / 800) * 1.15;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(state.bank);
    ctx.scale(scale, scale);
    // Shadow on the ground below.
    // Fuselage: nose points up-screen, tail toward the viewer.
    ctx.fillStyle = '#c8352c';
    ctx.beginPath();
    ctx.moveTo(0, -118);
    ctx.quadraticCurveTo(16, -70, 14, -10);
    ctx.quadraticCurveTo(13, 34, 8, 62);
    ctx.lineTo(-8, 62);
    ctx.quadraticCurveTo(-13, 34, -14, -10);
    ctx.quadraticCurveTo(-16, -70, 0, -118);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4ead8';
    ctx.beginPath();
    ctx.moveTo(0, -118);
    ctx.quadraticCurveTo(12, -80, 11, -30);
    ctx.lineTo(-11, -30);
    ctx.quadraticCurveTo(-12, -80, 0, -118);
    ctx.closePath();
    ctx.fill();
    // Canopy.
    ctx.fillStyle = '#9fd4e8';
    ctx.beginPath();
    ctx.ellipse(0, -58, 8, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(-2, -64, 3, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Main wings.
    ctx.fillStyle = '#e8b13c';
    ctx.beginPath();
    ctx.moveTo(-118, -18);
    ctx.quadraticCurveTo(-60, -30, -14, -22);
    ctx.lineTo(-14, 2);
    ctx.quadraticCurveTo(-60, 6, -118, 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(118, -18);
    ctx.quadraticCurveTo(60, -30, 14, -22);
    ctx.lineTo(14, 2);
    ctx.quadraticCurveTo(60, 6, 118, 2);
    ctx.closePath();
    ctx.fill();
    // Tailplane and fin.
    ctx.fillStyle = '#c8352c';
    ctx.beginPath();
    ctx.moveTo(-34, 44);
    ctx.lineTo(-8, 38);
    ctx.lineTo(-8, 56);
    ctx.lineTo(-34, 58);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(34, 44);
    ctx.lineTo(8, 38);
    ctx.lineTo(8, 56);
    ctx.lineTo(34, 58);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 62);
    ctx.lineTo(-7, 30);
    ctx.lineTo(7, 30);
    ctx.closePath();
    ctx.fill();
    // Spinning prop disc at the nose.
    ctx.save();
    ctx.translate(0, -118);
    ctx.rotate(propAngle);
    ctx.strokeStyle = 'rgba(40,40,40,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(16, 0);
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 16);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#333';
    ctx.beginPath();
    ctx.arc(0, -118, 4, 0, Math.PI * 2);
    ctx.fill();
    // Nav lights.
    ctx.fillStyle = '#ff2e2e';
    ctx.beginPath();
    ctx.arc(-118, -8, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2eff5a';
    ctx.beginPath();
    ctx.arc(118, -8, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N-KSTRL', 0, 78);
    ctx.restore();
  }

  function drawHud(state, screen, best) {
    const altFt = Math.round(state.y * 3.28 * 10);
    const spdKt = Math.round(state.speed * 1.94);
    const hdg = Math.round(((state.heading * 180) / Math.PI % 360 + 360) % 360);
    const timeLeft = Math.max(0, 240 - state.time);
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px sans-serif';
    const boxes = [
      [`ALT ${altFt} FT`, '#7fd4ff'],
      [`SPD ${spdKt} KT`, '#ffd94d'],
      [`HDG ${String(hdg).padStart(3, '0')}°`, '#c9f2a8'],
      [`SCORE ${state.score}`, '#ffffff'],
      [`RINGS ${state.rings}/8`, '#ffb62e'],
    ];
    let x = 16;
    ctx.textBaseline = 'middle';
    for (const [label, color] of boxes) {
      const w = ctx.measureText(label).width + 22;
      ctx.fillStyle = 'rgba(10,18,28,0.72)';
      ctx.beginPath();
      ctx.roundRect(x, 12, w, 34, 8);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillText(label, x + 11, 30);
      x += w + 8;
    }
    // Fuel bar.
    const fw = 150;
    ctx.fillStyle = 'rgba(10,18,28,0.72)';
    ctx.beginPath();
    ctx.roundRect(W - fw - 16, 12, fw, 34, 8);
    ctx.fill();
    ctx.fillStyle = state.fuel < 20 ? '#ff5a3c' : '#5adc78';
    ctx.fillRect(W - fw - 4, 20, (fw - 24) * (state.fuel / 100), 18);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('FUEL', W - fw - 4, 29);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`TIME ${Math.floor(timeLeft / 60)}:${String(Math.floor(timeLeft % 60)).padStart(2, '0')}`, W - 16, 62);
    ctx.textAlign = 'left';
    // Compass strip.
    const stripY = 56;
    ctx.fillStyle = 'rgba(10,18,28,0.55)';
    ctx.fillRect(W / 2 - 190, stripY, 380, 22);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    for (let d = -60; d <= 60; d += 15) {
      const deg = Math.round(((hdg + d) % 360 + 360) % 360);
      const sx = W / 2 + d * 2.4;
      const label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : String(deg);
      ctx.fillText(label, sx, stripY + 11);
    }
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(W / 2, stripY + 22);
    ctx.lineTo(W / 2 - 6, stripY + 28);
    ctx.lineTo(W / 2 + 6, stripY + 28);
    ctx.closePath();
    ctx.fill();
    ctx.textAlign = 'left';
    // Next-ring pointer when the hoop is off frame.
    const ring = state.ringList.find((r) => !r.passed);
    if (ring && screen === SCREEN_PLAY) {
      const p = project(state, ring.x, ring.y, ring.z);
      if (!p || p.x < 40 || p.x > W - 40 || p.y < 90 || p.y > H - 160) {
        const dx = ring.x - state.x;
        const dz = ring.z - state.z;
        const ang = Math.atan2(dx, dz) - state.heading;
        const ax = W / 2 + Math.sin(ang) * 190;
        const ay = H * 0.3 + -Math.cos(ang) * 40;
        ctx.save();
        ctx.translate(clamp(ax, 50, W - 50), clamp(ay, 100, H - 220));
        ctx.rotate(Math.atan2(Math.sin(ang), Math.cos(ang)) - Math.PI / 2 + Math.PI / 2);
        ctx.fillStyle = '#ffb62e';
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(12, 10);
        ctx.lineTo(-12, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    if (screen === SCREEN_TITLE && best > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`BEST SCORE ${best}`, W / 2, H - 210);
      ctx.textAlign = 'left';
    }
  }

  function drawPanel(state) {
    const pw = 300;
    const ph = 108;
    const px = (W - pw) / 2;
    const py = H - ph - 14;
    ctx.fillStyle = 'rgba(12,16,22,0.82)';
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,77,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Artificial horizon.
    const cx = px + 62;
    const cy = py + 54;
    const r = 40;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate(-state.bank);
    ctx.translate(0, state.pitch * 90);
    ctx.fillStyle = '#3f8fd2';
    ctx.fillRect(-r, -r * 2, r * 2, r * 2);
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(-r, 0, r * 2, r * 2);
    ctx.fillStyle = '#fff';
    ctx.fillRect(-r, -1, r * 2, 2);
    ctx.restore();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy);
    ctx.lineTo(cx - 4, cy);
    ctx.moveTo(cx + 4, cy);
    ctx.lineTo(cx + 16, cy);
    ctx.stroke();
    ctx.fillStyle = '#cfe6f2';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ATTITUDE', cx, py + ph - 8);
    // Throttle gauge.
    const tx = px + 140;
    ctx.fillStyle = '#20262e';
    ctx.beginPath();
    ctx.roundRect(tx, py + 16, 18, 72, 6);
    ctx.fill();
    ctx.fillStyle = '#ffb62e';
    const th = state.throttle * 66;
    ctx.fillRect(tx + 3, py + 16 + 66 - th, 12, th);
    ctx.fillStyle = '#cfe6f2';
    ctx.fillText('THR', tx + 9, py + ph - 8);
    // Vertical speed.
    const vx = px + 196;
    ctx.fillStyle = '#cfe6f2';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('VERT', vx + 40, py + 26);
    const vs = clamp(state.verticalSpeed, -12, 12);
    ctx.fillStyle = vs >= 0 ? '#5adc78' : '#ff8c5a';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`${vs >= 0 ? '+' : ''}${vs.toFixed(1)} m/s`, vx + 40, py + 52);
    ctx.fillStyle = '#cfe6f2';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(`FUEL ${Math.round(state.fuel)}%`, vx + 40, py + 78);
    ctx.textAlign = 'left';
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(8,14,22,0.62)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText(title, W / 2, H * 0.32);
    ctx.fillStyle = '#f2f2e8';
    ctx.font = '20px sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, W / 2, H * 0.32 + 44 + i * 32));
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best, time) {
    resize();
    ctx.clearRect(0, 0, W, H);
    drawSky(state);
    ctx.save();
    // The world leans with the bank; the panel and HUD stay level.
    ctx.translate(W / 2, H * 0.42);
    ctx.rotate(-state.bank * 0.25);
    ctx.translate(-W / 2, -H * 0.42);
    drawMountains(state);
    drawClouds(state);
    drawGround(state);
    drawRunway(state);
    drawRings(state, time);
    ctx.restore();
    if (screen === SCREEN_TITLE) {
      drawPlane(state, 1 / 60);
      drawHud(state, screen, best);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10,18,28,0.55)';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 360, H * 0.16, 720, 150, 16);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 54px sans-serif';
      ctx.fillText('GOLDEN RIDGE COURIER', W / 2, H * 0.16 + 62);
      ctx.fillStyle = '#fff';
      ctx.font = '21px sans-serif';
      ctx.fillText('Fly the mail through 8 valley rings, then land on the grass strip.', W / 2, H * 0.16 + 100);
      ctx.font = '17px sans-serif';
      ctx.fillStyle = '#cfe6f2';
      ctx.fillText('Arrows / WASD — pitch & bank   ·   Shift / Ctrl — throttle   ·   Mouse steers too', W / 2, H * 0.16 + 128);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('Press SPACE or click to take off', W / 2, H - 150);
      ctx.textAlign = 'left';
      drawPanel(state);
      return;
    }
    drawPlane(state, 1 / 60);
    drawHud(state, screen, best);
    drawPanel(state);
    if (screen === SCREEN_PAUSED) {
      overlay('PAUSED', ['Press P or Space to keep flying.'], '#ffd94d');
    } else if (screen === SCREEN_OVER) {
      if (state.landed) {
        overlay('MAIL DELIVERED', [
          state.message,
          `Rings ${state.rings}/8   ·   Score ${state.score}   ·   Best ${Math.max(best, state.score)}`,
          'Press R or Space to fly again.',
        ], '#5adc78');
      } else {
        overlay('SORTIE LOST', [
          state.message,
          `Rings ${state.rings}/8   ·   Score ${state.score}   ·   Best ${Math.max(best, state.score)}`,
          'Press R or Space to try again.',
        ], '#ff6a4d');
      }
    }
  }

  return { draw };
}
