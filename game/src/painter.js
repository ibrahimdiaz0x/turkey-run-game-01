// Drawing only: the farm, Pipkin, Farmer Hank, the oven and the knives, and
// every screen. The 1280x720 playfield is scaled to fit the window and
// centred; the margin is filled with the backdrop colour. The sky cools from
// Thanksgiving sunset to night as Pipkin nears the forest gate.
import { ARENA, ESCAPE_METRES, FARMER, HEARTS, PALETTE, TURKEY } from './tuning.js';
import { OB_FENCE, OB_HAY, OB_KNIFE, OB_OVEN, OB_PUDDLE, PK_CORN, PK_FEATHER, PK_PUMPKIN } from './farm.js';

export const SCR_TITLE = 'title';
export const SCR_PLAY = 'play';
export const SCR_PAUSED = 'paused';
export const SCR_CAUGHT = 'caught';
export const SCR_ESCAPED = 'escaped';

const PANEL = { width: 640, top: 150, line: 32, bottom: 76 };

function lerp(a, b, t) { return a + (b - a) * t; }
function mix3(c1, c2, t) {
  return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
}
function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function skyColour(progress) {
  const day = PALETTE.skyDay.map(hexToRgb);
  const dusk = PALETTE.skyDusk.map(hexToRgb);
  const night = PALETTE.skyNight.map(hexToRgb);
  const t = Math.min(1, Math.max(0, progress));
  const top = t < 0.5 ? mix3(day[0], dusk[0], t * 2) : mix3(dusk[0], night[0], (t - 0.5) * 2);
  const low = t < 0.5 ? mix3(day[2], dusk[2], t * 2) : mix3(dusk[2], night[2], (t - 0.5) * 2);
  return { top: `rgb(${top[0] | 0},${top[1] | 0},${top[2] | 0})`, low: `rgb(${low[0] | 0},${low[1] | 0},${low[2] | 0})` };
}

export function createPainter(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / ARENA.width, canvas.height / ARENA.height);
    view.x = (canvas.width - ARENA.width * view.scale) / 2;
    view.y = (canvas.height - ARENA.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`);
    ctx.font = fonts.get(size);
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = baseline || 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  function drawSky(state) {
    const p = Math.min(1, state.metres / ESCAPE_METRES);
    const sky = skyColour(p);
    const grad = ctx.createLinearGradient(0, 0, 0, ARENA.groundY);
    grad.addColorStop(0, sky.top);
    grad.addColorStop(1, sky.low);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, ARENA.width, ARENA.groundY);
    // Sun sinking, moon rising as the escape goes on.
    const sunX = ARENA.width - 190 - p * 120;
    const sunY = 150 + p * 190;
    if (p < 0.75) {
      circle(sunX, sunY, 46, PALETTE.sun);
      circle(sunX, sunY, 62, 'rgba(255, 215, 106, 0.25)');
    }
    if (p > 0.55) {
      circle(180, 120, 30, PALETTE.moon);
      circle(172, 114, 26, sky.top);
    }
    // Clouds drift with the scroll, slower than the ground.
    const drift = state.scrolled * 0.12;
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 340 - drift) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + i * 34;
      ctx.fillStyle = 'rgba(255, 233, 201, 0.75)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34, cy + 6, 44, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBackdrop(state) {
    const far = state.scrolled * 0.25;
    const near = state.scrolled * 0.5;
    // Distant hills.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, ARENA.groundY);
    for (let x = 0; x <= ARENA.width; x += 80) {
      ctx.lineTo(x, ARENA.groundY - 90 - Math.sin((x + far) * 0.006) * 46);
    }
    ctx.lineTo(ARENA.width, ARENA.groundY);
    ctx.closePath(); ctx.fill();
    // The barn and silo, sliding past slowly.
    const barnX = ((ARENA.width * 0.62 - far) % 1800 + 1800) % 1800 - 260;
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(barnX, ARENA.groundY - 150, 190, 150);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(barnX - 14, ARENA.groundY - 150);
    ctx.lineTo(barnX + 95, ARENA.groundY - 208);
    ctx.lineTo(barnX + 204, ARENA.groundY - 150);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.silo;
    ctx.fillRect(barnX + 210, ARENA.groundY - 190, 52, 190);
    ctx.beginPath(); ctx.arc(barnX + 236, ARENA.groundY - 190, 26, Math.PI, 0); ctx.fill();
    // Near tree line.
    ctx.fillStyle = PALETTE.treeDark;
    for (let i = 0; i < 9; i += 1) {
      const tx = ((i * 210 - near) % 1600 + 1600) % 1600 - 140;
      ctx.beginPath();
      ctx.moveTo(tx, ARENA.groundY);
      ctx.lineTo(tx + 34, ARENA.groundY - 96 - (i % 3) * 18);
      ctx.lineTo(tx + 68, ARENA.groundY);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawGround(state) {
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, ARENA.groundY, ARENA.width, ARENA.height - ARENA.groundY);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, ARENA.groundY, ARENA.width, 10);
    // Fence posts and grass tufts scroll with the world.
    const off = state.scrolled % 96;
    ctx.fillStyle = PALETTE.fence;
    for (let x = -off; x < ARENA.width; x += 96) {
      ctx.fillRect(x, ARENA.groundY - 44, 8, 44);
      ctx.fillRect(x, ARENA.groundY - 44, 96, 6);
      ctx.fillRect(x, ARENA.groundY - 26, 96, 6);
    }
    ctx.fillStyle = PALETTE.grass;
    for (let x = -((state.scrolled * 1) % 64); x < ARENA.width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, ARENA.groundY + 34);
      ctx.lineTo(x + 6, ARENA.groundY + 18);
      ctx.lineTo(x + 12, ARENA.groundY + 34);
      ctx.closePath(); ctx.fill();
    }
    // The forest gate at the end of the run.
    const gateX = ESCAPE_METRES * 40 - state.scrolled + 700;
    if (gateX > -80 && gateX < ARENA.width + 80) {
      ctx.fillStyle = PALETTE.tree;
      ctx.fillRect(gateX - 8, ARENA.groundY - 190, 16, 190);
      ctx.fillRect(gateX + 96, ARENA.groundY - 190, 16, 190);
      ctx.fillStyle = PALETTE.grassDry;
      ctx.fillRect(gateX - 22, ARENA.groundY - 206, 150, 22);
      text('FREEDOM', gateX + 53, ARENA.groundY - 216, 22, PALETTE.hudText, 'center');
    }
  }

  function drawTurkey(bird) {
    const cx = bird.x + bird.w / 2;
    const feet = bird.y + bird.h;
    const sliding = bird.h < TURKEY.standH;
    const legSwing = Math.sin(bird.stride) * (bird.grounded ? 10 : 4);
    // Tail fan, fanned behind (Pipkin faces right).
    const sway = Math.sin(bird.stride * 0.7) * 0.08;
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42 + sway;
      const len = sliding ? 34 : 52 - Math.abs(i - 2) * 5;
      ctx.strokeStyle = PALETTE.turkeyTail[i];
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(cx - 16, feet - bird.h * 0.45);
      ctx.lineTo(cx - 16 + Math.cos(angle) * len, feet - bird.h * 0.45 + Math.sin(angle) * len);
      ctx.stroke();
    }
    // Legs, scissoring while running, tucked while airborne.
    ctx.strokeStyle = PALETTE.turkeyLeg;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 6, feet - 12); ctx.lineTo(cx - 6 + legSwing, feet);
    ctx.moveTo(cx + 8, feet - 12); ctx.lineTo(cx + 8 - legSwing, feet);
    ctx.stroke();
    // Body and belly.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(cx + 4, feet - bird.h * 0.48, bird.w * 0.42, bird.h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.turkeyBelly;
    ctx.beginPath();
    ctx.ellipse(cx + 12, feet - bird.h * 0.38, bird.w * 0.26, bird.h * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!sliding) {
      // Wing, flapping a little in the air.
      const flap = bird.airborne ? Math.sin(bird.stride * 2) * 0.5 : 0;
      ctx.fillStyle = '#6d4218';
      ctx.beginPath();
      ctx.ellipse(cx - 2, feet - bird.h * 0.5, 20, 11, flap, 0, Math.PI * 2);
      ctx.fill();
      // Head, beak and wattle.
      circle(cx + 24, feet - bird.h + 6, 12, PALETTE.turkeyHead);
      ctx.fillStyle = PALETTE.turkeyBeak;
      ctx.beginPath();
      ctx.moveTo(cx + 33, feet - bird.h + 4);
      ctx.lineTo(cx + 46, feet - bird.h + 9);
      ctx.lineTo(cx + 33, feet - bird.h + 13);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.turkeyWattle;
      ctx.beginPath();
      ctx.ellipse(cx + 28, feet - bird.h + 18, 4, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      circle(cx + 27, feet - bird.h + 2, 2.5, '#222');
    } else {
      // Sliding: head low, beak forward.
      circle(cx + 30, feet - 16, 10, PALETTE.turkeyHead);
      ctx.fillStyle = PALETTE.turkeyBeak;
      ctx.beginPath();
      ctx.moveTo(cx + 38, feet - 18);
      ctx.lineTo(cx + 50, feet - 14);
      ctx.lineTo(cx + 38, feet - 10);
      ctx.closePath(); ctx.fill();
    }
    // Golden shield shimmer.
    if (bird.shield > 0) {
      ctx.strokeStyle = 'rgba(255, 215, 106, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx + 4, feet - bird.h * 0.5, bird.w * 0.72, bird.h * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawFarmer(state) {
    const fx = state.bird.x - state.farmerGap - FARMER.width;
    if (fx < -120) return;
    const feet = ARENA.groundY;
    const swing = Math.sin(state.bird.stride * 1.05) * 9;
    const cx = fx + FARMER.width / 2;
    // Legs in overalls.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(cx - 8, feet - 46); ctx.lineTo(cx - 8 + swing, feet);
    ctx.moveTo(cx + 8, feet - 46); ctx.lineTo(cx + 8 - swing, feet);
    ctx.stroke();
    // Shirt and overall bib.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(cx - 20, feet - 92, 40, 50);
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(cx - 14, feet - 92, 28, 34);
    // Arms reaching forward, one hand gripping a pitchfork.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx + 14, feet - 84); ctx.lineTo(cx + 34, feet - 62);
    ctx.moveTo(cx + 14, feet - 84); ctx.lineTo(cx + 30, feet - 96);
    ctx.stroke();
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + 34, feet - 62); ctx.lineTo(cx + 52, feet - 128);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.knifeBlade;
    ctx.lineWidth = 3;
    for (let t = -1; t <= 1; t += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + 52 + t * 6, feet - 128); ctx.lineTo(cx + 52 + t * 6, feet - 146);
      ctx.stroke();
    }
    // Head, beard and straw hat.
    circle(cx + 2, feet - 106, 15, PALETTE.farmerSkin);
    ctx.fillStyle = PALETTE.farmerBeard;
    ctx.beginPath();
    ctx.ellipse(cx + 4, feet - 96, 11, 9, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(cx + 2, feet - 118, 26, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 12, feet - 136, 28, 20);
  }

  function drawObstacles(state) {
    for (const o of state.obstacles) {
      if (!o.on) continue;
      if (o.kind === OB_HAY) {
        ctx.fillStyle = PALETTE.hay;
        ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PALETTE.hayDark; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2 - 8, o.h / 2 - 8, 0, 0, Math.PI * 2); ctx.stroke();
      } else if (o.kind === OB_FENCE) {
        ctx.fillStyle = PALETTE.fence;
        ctx.fillRect(o.x, o.y, 8, o.h);
        ctx.fillRect(o.x + o.w - 8, o.y, 8, o.h);
        ctx.fillRect(o.x, o.y + 8, o.w, 7);
        ctx.fillRect(o.x, o.y + o.h / 2, o.w, 7);
      } else if (o.kind === OB_OVEN) {
        ctx.fillStyle = PALETTE.ovenBody;
        ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.fillStyle = '#2c2c33';
        ctx.fillRect(o.x + 10, o.y + 12, o.w - 20, 26);
        const flick = 0.7 + Math.sin(o.bob * 2) * 0.3;
        ctx.fillStyle = PALETTE.ovenGlow;
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2, o.y + o.h - 16, (o.w / 2 - 12) * flick + 8, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.ovenFire;
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2, o.y + o.h - 12, 12, 9 + Math.sin(o.bob * 3) * 3, 0, 0, Math.PI * 2);
        ctx.fill();
        text('HOT!', o.x + o.w / 2, o.y - 8, 18, PALETTE.ovenGlow, 'center');
      } else if (o.kind === OB_KNIFE) {
        ctx.save();
        ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
        ctx.rotate(Math.sin(o.bob) * 0.6);
        ctx.fillStyle = PALETTE.knifeHandle;
        ctx.fillRect(-o.w / 2, -5, 16, 10);
        ctx.fillStyle = PALETTE.knifeBlade;
        ctx.beginPath();
        ctx.moveTo(-o.w / 2 + 16, -7); ctx.lineTo(o.w / 2, 0); ctx.lineTo(-o.w / 2 + 16, 7);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (o.kind === OB_PUDDLE) {
        ctx.fillStyle = PALETTE.puddle;
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2 - 14, o.y + o.h / 2 - 2, 18, 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    for (const p of state.pickups) {
      if (!p.on) continue;
      const py = p.y + Math.sin(p.bob) * 4;
      if (p.kind === PK_CORN) {
        ctx.fillStyle = PALETTE.corn;
        ctx.beginPath(); ctx.ellipse(p.x + 15, py + 17, 9, 15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.cornHusk;
        ctx.beginPath();
        ctx.moveTo(p.x + 6, py + 28); ctx.lineTo(p.x + 15, py + 34); ctx.lineTo(p.x + 24, py + 28);
        ctx.closePath(); ctx.fill();
      } else if (p.kind === PK_PUMPKIN) {
        ctx.fillStyle = PALETTE.pumpkin;
        ctx.beginPath(); ctx.ellipse(p.x + 20, py + 18, 19, 15, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.cornHusk;
        ctx.fillRect(p.x + 17, py, 6, 8);
      } else if (p.kind === PK_FEATHER) {
        ctx.strokeStyle = PALETTE.feather; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(p.x + 17, py + 15, 8, 14, 0.5, 0, Math.PI * 2);
        ctx.stroke();
        circle(p.x + 17, py + 15, 3, PALETTE.feather);
      }
    }
  }

  function drawHud(state) {
    const score = Math.floor(state.score);
    const p = Math.min(1, state.metres / ESCAPE_METRES);
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.fillRect(16, 14, 250, 64);
    ctx.fillRect(ARENA.width - 266, 14, 250, 64);
    text(`SCORE ${score}`, 30, 40, 26, PALETTE.hudText, 'left');
    text(`LEVEL ${state.level}`, 30, 66, 18, PALETTE.hudMuted, 'left');
    // Hearts.
    for (let i = 0; i < HEARTS; i += 1) {
      const hx = ARENA.width - 250 + i * 34;
      ctx.fillStyle = i < state.hearts ? PALETTE.turkeyWattle : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(hx + 8, ARENA.height - ARENA.height + 42, 9, 0, Math.PI * 2);
      ctx.arc(hx + 22, 42, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(hx + 1, 46); ctx.lineTo(hx + 29, 46); ctx.lineTo(hx + 15, 64);
      ctx.closePath(); ctx.fill();
    }
    text('Pipkin', ARENA.width - 250, 66, 16, PALETTE.hudMuted, 'left');
    // Escape progress bar across the top centre.
    const barX = 300; const barW = ARENA.width - 600; const barY = 22;
    ctx.fillStyle = 'rgba(20, 10, 24, 0.62)';
    ctx.fillRect(barX - 6, barY - 6, barW + 12, 30);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(barX, barY, barW, 18);
    ctx.fillStyle = PALETTE.safe;
    ctx.fillRect(barX, barY, barW * p, 18);
    text(`ESCAPE ${Math.floor(state.metres)} / ${ESCAPE_METRES} m`, ARENA.width / 2, barY + 15, 16, PALETTE.hudText, 'center', 'middle');
    // Farmer danger meter, bottom left.
    const danger = 1 - Math.min(1, state.farmerGap / FARMER.maxGap);
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.fillRect(16, ARENA.height - 52, 300, 38);
    text('FARMER HANK', 28, ARENA.height - 26, 16, danger > 0.66 ? PALETTE.danger : PALETTE.hudText, 'left', 'middle');
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(150, ARENA.height - 36, 150, 12);
    ctx.fillStyle = danger > 0.66 ? PALETTE.danger : PALETTE.ovenGlow;
    ctx.fillRect(150, ARENA.height - 36, 150 * danger, 12);
    // Dash readiness, bottom right.
    const dashReady = state.bird.dashReady <= 0;
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.fillRect(ARENA.width - 216, ARENA.height - 52, 200, 38);
    text(dashReady ? 'DASH READY  [Shift]' : 'DASH …', ARENA.width - 116, ARENA.height - 26, 16, dashReady ? PALETTE.safe : PALETTE.hudMuted, 'center', 'middle');
    if (state.bird.shield > 0) text('🛡 GOLDEN FEATHER', ARENA.width / 2, ARENA.height - 26, 18, PALETTE.feather, 'center', 'middle');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (ARENA.width - PANEL.width) / 2;
    const y = (ARENA.height - height) / 2;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, PANEL.width, height);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, PANEL.width, height);
    text(title, ARENA.width / 2, y + 74, 44, PALETTE.hudText, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], ARENA.width / 2, y + PANEL.top + i * PANEL.line, 21, PALETTE.hudMuted, 'center');
    }
    text(prompt, ARENA.width / 2, y + height - 36, 23, PALETTE.corn, 'center');
  }

  const TITLE_KEYS = 'Space / ↑ jump    ↓ slide    Shift dash    P pause    M mute';
  const TITLE_LINES = [
    'Thanksgiving is coming — and Pipkin is on the menu.',
    'Outrun Farmer Hank, jump the hay, fences and the oven,',
    'slide under the carving knives, and reach the forest gate.',
    'Corn pushes Hank back. A feather shields you.',
    TITLE_KEYS,
  ];

  function draw(state, screen, best, muted) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawBackdrop(state);
    drawGround(state);
    drawObstacles(state);
    const bird = state.bird;
    if (bird.hurt <= 0 || Math.floor(bird.hurt * 10) % 2 === 1) drawTurkey(bird);
    drawFarmer(state);
    if (screen === SCR_TITLE) {
      const lines = TITLE_LINES.slice();
      if (best > 0) lines.push(`Best escape: ${best} points`);
      drawPanel("Pipkin's Great Escape", lines, 'Space or click to run');
      return;
    }
    drawHud(state);
    if (screen === SCR_PAUSED) {
      drawPanel('Paused', ['The oven stays hot. Hank waits.'], 'Press P to keep running');
    } else if (screen === SCR_CAUGHT) {
      drawPanel('Caught for dinner!', [
        `Score ${Math.floor(state.score)}   •   Best ${best}`,
        `Pipkin made it ${Math.floor(state.metres)} m of ${ESCAPE_METRES} m toward the forest.`,
        'Hank is already sharpening the carving knife…',
      ], 'Press Space or click to run again');
    } else if (screen === SCR_ESCAPED) {
      drawPanel('ESCAPED! 🦃', [
        `Score ${Math.floor(state.score)}   •   Best ${best}`,
        `Pipkin ran all ${ESCAPE_METRES} m and slipped into the forest.`,
        'Thanksgiving is cancelled — for this turkey, anyway.',
      ], 'Press Space or click to run again');
    }
    if (muted) text('🔇 MUTED (M)', ARENA.width - 24, ARENA.height - 64, 16, PALETTE.hudMuted, 'right');
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
