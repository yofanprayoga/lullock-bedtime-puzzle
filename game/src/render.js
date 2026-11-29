// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the night colour.
// Soft shapes only — circles, arcs and rounded petals — in a low-contrast dusk palette that
// stays readable as it darkens, because the text is always drawn at full brightness over a
// scene that dims beneath it.

import { FIELD, FONT, PALETTE, RING, SKY_STARS, BREATH } from './config.js';
import { SCREEN_BREATH, SCREEN_NIGHT, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return `rgb(${Math.round(ca[0] + (cb[0] - ca[0]) * t)}, ${Math.round(ca[1] + (cb[1] - ca[1]) * t)}, ${Math.round(ca[2] + (cb[2] - ca[2]) * t)})`;
}

function easeInOut(t) {
  return t * t * (3 - 2 * t);
}

export function createRenderer(canvas, random) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  // The sky's stars: fixed seeded positions, so the scene is the same every visit.
  const skyStars = [];
  for (let index = 0; index < SKY_STARS; index += 1) {
    skyStars.push({
      x: 30 + random() * (FIELD.width - 60),
      y: 24 + random() * (FIELD.height - 48),
      radius: 0.8 + random() * 1.6,
      twinkle: random() * Math.PI * 2,
    });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawSky(state) {
    const dim = state.dim;
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mix(PALETTE.skyTop, PALETTE.nightTop, dim));
    gradient.addColorStop(1, mix(PALETTE.skyBottom, PALETTE.nightBottom, dim));
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // The sky's stars fade in as the scene dims, like real stars at nightfall.
    for (const star of skyStars) {
      const glow = 0.25 + 0.55 * dim + 0.2 * Math.sin(state.elapsed * 0.6 + star.twinkle);
      context.fillStyle = `rgba(233, 230, 242, ${Math.max(0.08, Math.min(0.9, glow))})`;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawMoon(state) {
    const cx = RING.centreX;
    const cy = RING.centreY;
    const glow = context.createRadialGradient(cx, cy, 10, cx, cy, 150);
    glow.addColorStop(0, 'rgba(232, 207, 150, 0.35)');
    glow.addColorStop(1, 'rgba(232, 207, 150, 0)');
    context.fillStyle = glow;
    context.fillRect(cx - 150, cy - 150, 300, 300);
    context.fillStyle = mix(PALETTE.moon, PALETTE.nightTop, state.dim * 0.35);
    context.beginPath();
    context.arc(cx, cy, 96, 0, Math.PI * 2);
    context.fill();
    // Closed eyes: two soft downward curves, the moon asleep.
    context.strokeStyle = '#6b5a3a';
    context.lineWidth = 5;
    context.lineCap = 'round';
    for (const eyeX of [cx - 34, cx + 34]) {
      context.beginPath();
      context.arc(eyeX, cy - 12, 16, Math.PI * 0.15, Math.PI * 0.85);
      context.stroke();
    }
    // A small sleepy smile.
    context.beginPath();
    context.arc(cx, cy + 26, 18, Math.PI * 0.2, Math.PI * 0.8);
    context.stroke();
  }

  function drawStarGlyph(x, y, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    for (let point = 0; point < 8; point += 1) {
      const angle = (point * Math.PI) / 4 - Math.PI / 2;
      const r = point % 2 === 0 ? radius : radius * 0.4;
      const px = x + Math.cos(angle) * r;
      const py = y + Math.sin(angle) * r;
      if (point === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
  }

  function drawRing(state) {
    const cx = RING.centreX;
    const cy = RING.centreY;
    const gap = 0.035;
    const wobble = state.wobble > 0 ? Math.sin(state.elapsed * 22) * 0.02 * state.wobble : 0;
    for (const tile of state.tiles) {
      const start = -Math.PI / 2 + tile.slot * RING.stepAngle + state.angle + gap + wobble;
      const end = -Math.PI / 2 + (tile.slot + 1) * RING.stepAngle + state.angle - gap + wobble;
      const mid = (start + end) / 2;
      const midRadius = (RING.innerRadius + RING.outerRadius) / 2;
      const mx = cx + Math.cos(mid) * midRadius;
      const my = cy + Math.sin(mid) * midRadius;
      context.beginPath();
      context.arc(cx, cy, RING.outerRadius, start, end);
      context.arc(cx, cy, RING.innerRadius, end, start, true);
      context.closePath();
      context.fillStyle = tile.settled
        ? mix(PALETTE.petalLit, PALETTE.nightTop, state.dim * 0.3)
        : mix(PALETTE.petal, PALETTE.nightTop, state.dim * 0.3);
      context.fill();
      context.strokeStyle = mix(PALETTE.ringEdge, PALETTE.nightTop, state.dim * 0.4);
      context.lineWidth = 2;
      context.stroke();
      if (tile.star) {
        const glow = tile.settled ? 1 : 0.55 + 0.25 * Math.sin(state.elapsed * 1.4 + tile.slot);
        context.globalAlpha = Math.max(0.3, Math.min(1, glow));
        drawStarGlyph(mx, my, tile.settled ? 20 : 15, PALETTE.star);
        context.globalAlpha = 1;
      } else {
        context.fillStyle = mix(PALETTE.mote, PALETTE.nightTop, state.dim * 0.4);
        context.beginPath();
        context.arc(mx, my, 5, 0, Math.PI * 2);
        context.fill();
      }
    }
    // The cradle: a small gold bracket above the ring, marking where a star should rest.
    const cradleAngle = -Math.PI / 2;
    const cradleX = cx + Math.cos(cradleAngle) * (RING.outerRadius + 34);
    const cradleY = cy + Math.sin(cradleAngle) * (RING.outerRadius + 34);
    context.strokeStyle = PALETTE.cradle;
    context.lineWidth = 4;
    context.lineCap = 'round';
    context.beginPath();
    context.arc(cradleX, cradleY + 26, 26, Math.PI * 1.15, Math.PI * 1.85);
    context.stroke();
    text('the cradle', cradleX, cradleY - 14, 20, PALETTE.cradle, 'center');
  }

  function drawLullabyStars(state) {
    // Top-left, clear of the cradle label at the top centre.
    text('lullaby stars', 48, 52, 20, PALETTE.muted, 'left');
    for (let index = 0; index < 3; index += 1) {
      const x = 64 + index * 56;
      if (index < state.litStars) {
        drawStarGlyph(x, 84, 16, PALETTE.star);
      } else {
        context.strokeStyle = PALETTE.muted;
        context.lineWidth = 2;
        context.beginPath();
        context.arc(x, 84, 13, 0, Math.PI * 2);
        context.stroke();
      }
    }
  }

  function drawHint(state) {
    context.textBaseline = 'alphabetic';
    let hint = 'Turn the ring with ← → or drag. Rest a star in the cradle.';
    if (state.wobble > 0) hint = 'Not yet — that petal holds no star. Keep turning, slowly.';
    else if (state.cradleTile >= 0) {
      const tile = state.tiles[state.cradleTile];
      if (tile && tile.star && !tile.settled) hint = 'A star rests in the cradle — press Space or tap to settle it.';
      else if (tile && tile.settled) hint = 'That star is already resting. Turn on to the next one.';
    }
    text(hint, FIELD.width / 2, FIELD.height - 28, 22, PALETTE.text, 'center');
    text('M mute · R begin again', FIELD.width - 24, 30, 16, PALETTE.muted, 'right');
  }

  function drawBreath(state) {
    // The breathing cue fills the screen on its own: the ring and moon rest behind a dark
    // veil, and the circle is the whole scene, so the cue reads at a glance when shrunk.
    const progress = easeInOut(state.breathProgress);
    const radius = state.breathPhase === 'in' ? 90 + 110 * progress : 200 - 110 * progress;
    const cx = FIELD.width / 2;
    const cy = 360;
    context.strokeStyle = PALETTE.breathCircle;
    context.lineWidth = 3;
    context.globalAlpha = 0.9;
    context.beginPath();
    context.arc(cx, cy, radius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 0.25;
    context.beginPath();
    context.arc(cx, cy, radius * 0.82, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.breathCircle;
    context.beginPath();
    context.arc(cx, cy, 10, 0, Math.PI * 2);
    context.fill();
    text('three slow breaths to close the night', cx, 72, 26, PALETTE.muted, 'center');
    if (state.breathPhase === 'in') text('Breathe in…', cx, 640, 40, PALETTE.text, 'center');
    else text('Breathe out…', cx, 640, 40, PALETTE.text, 'center');
    text(`Breath ${Math.min(state.breathsDone + 1, BREATH.count)} of ${BREATH.count} — slow and soft`, cx, 688, 20, PALETTE.muted, 'center');
  }

  function drawPanel(title, lines, prompt) {
    const width = 640;
    const height = 150 + lines.length * 36;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(23, 26, 46, 0.82)';
    context.beginPath();
    context.roundRect(x, y, width, height, 18);
    context.fill();
    context.strokeStyle = PALETTE.ringEdge;
    context.lineWidth = 2;
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 52, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 122 + index * 36, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 24, PALETTE.star, 'center');
  }

  /** Paint one frame: the sky, the moonring, then the panel for the screen the game is on. */
  function draw(state, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.nightBottom;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    if (screen === SCREEN_BREATH) {
      // The cue is the whole scene: dimmed sky, the three lit lullaby stars, the breath circle.
      context.fillStyle = 'rgba(7, 8, 26, 0.55)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawLullabyStars(state);
      drawBreath(state);
      return;
    }
    if (screen === SCREEN_TITLE) {
      drawMoon(state);
      drawRing(state);
      drawPanel(
        'Lullock',
        ['One slow puzzle before sleep.', 'Turn the ring. Rest three stars in the cradle.', 'Then breathe, and let the night take over.'],
        'Press Space or click to begin',
      );
      return;
    }
    drawMoon(state);
    drawRing(state);
    drawLullabyStars(state);
    if (screen === SCREEN_PLAY) {
      drawHint(state);
    } else if (screen === SCREEN_NIGHT) {
      drawPanel(
        'Good night.',
        ['Three stars are resting. Three breaths are done.', 'The moon is asleep, and so, soon, are you.'],
        'Press Space or click to begin again',
      );
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
