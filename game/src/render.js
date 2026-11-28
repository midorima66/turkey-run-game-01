// Everything on screen, drawn in code: the turkey, the farmer, the farm, barn, kitchen and
// forest, the HUD and every screen. No images are loaded; the palette is autumn throughout.

import { FIELD, FONT, PALETTE, STAGES, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

/** Deterministic pseudo-random value in [0, 1) for a segment index. */
function hash(index) {
  const value = Math.imul(index + 1, 2654435761) ^ 0x9e3779b9;
  return ((value >>> 0) % 1000) / 1000;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fitCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  }
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  function frame() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const offsetX = (canvas.width - FIELD.width * scale) / 2;
    const offsetY = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#241a12';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  }

  function skyAndGround(state) {
    const stage = state.stageIndex;
    const tops = [PALETTE.skyTop, PALETTE.skyBarn, PALETTE.skyKitchen, PALETTE.skyForest];
    const bottoms = [PALETTE.skyBottom, '#b06a3a', '#8a4b32', '#4a6b3f'];
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, tops[stage]);
    gradient.addColorStop(1, bottoms[stage]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

    // Sun and slow clouds.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(1080, 110, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 246, 232, 0.85)';
    for (let index = 0; index < 4; index += 1) {
      const segment = Math.floor((state.scrollX * 0.2 + index * 420) / 420);
      const x = ((state.scrollX * 0.2 + index * 420) % (FIELD.width + 320)) - 160;
      const y = 70 + hash(segment) * 130;
      ctx.beginPath();
      ctx.ellipse(x, y, 70, 22, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 40, y + 6, 50, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant hills, barns and trees, drifting at a third of the scroll.
    const far = state.scrollX * 0.3;
    ctx.fillStyle = stage === 3 ? '#24402a' : '#7a4a26';
    for (let index = -1; index < 8; index += 1) {
      const segment = Math.floor(far / 220) + index;
      const x = segment * 220 - (far % 220);
      const h = 60 + hash(segment) * 90;
      ctx.beginPath();
      ctx.ellipse(x + 110, FIELD.groundY, 150, h, 0, Math.PI, 0);
      ctx.fill();
    }
    if (stage === 0) drawDistantBarn(state);
    if (stage === 3) drawForestEdge(state);

    // Ground and its scrolling texture.
    const grounds = [PALETTE.groundFarm, PALETTE.groundBarn, PALETTE.groundKitchen, PALETTE.groundForest];
    ctx.fillStyle = grounds[stage];
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = stage === 2 ? '#5d3524' : PALETTE.grass;
    for (let index = 0; index < 26; index += 1) {
      const segment = Math.floor(state.scrollX / 52) + index;
      const x = segment * 52 - (state.scrollX % 52);
      const tuft = hash(segment);
      ctx.fillRect(x, FIELD.groundY + 8 + tuft * 26, 3, 10);
      ctx.fillRect(x + 6, FIELD.groundY + 10 + tuft * 22, 3, 8);
    }
    if (stage === 2) {
      // Kitchen tiles.
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      for (let x = -((state.scrollX % 90)); x < FIELD.width; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, FIELD.groundY);
        ctx.lineTo(x, FIELD.height);
        ctx.stroke();
      }
    }
  }

  function drawDistantBarn(state) {
    const x = 760 - ((state.scrollX * 0.3) % 1400);
    if (x < -200 || x > FIELD.width + 100) return;
    ctx.fillStyle = '#8a3a2a';
    ctx.fillRect(x, FIELD.groundY - 120, 170, 120);
    ctx.beginPath();
    ctx.moveTo(x - 12, FIELD.groundY - 120);
    ctx.lineTo(x + 85, FIELD.groundY - 178);
    ctx.lineTo(x + 182, FIELD.groundY - 120);
    ctx.closePath();
    ctx.fillStyle = '#6e2c20';
    ctx.fill();
    ctx.fillStyle = '#f7e8c8';
    ctx.fillRect(x + 62, FIELD.groundY - 62, 46, 62);
  }

  function drawForestEdge(state) {
    const far = state.scrollX * 0.55;
    ctx.fillStyle = '#1e3a22';
    for (let index = -1; index < 10; index += 1) {
      const segment = Math.floor(far / 150) + index;
      const x = segment * 150 - (far % 150);
      const h = 120 + hash(segment) * 90;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY);
      ctx.lineTo(x + 34, FIELD.groundY - h);
      ctx.lineTo(x + 68, FIELD.groundY);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawTurkey(state) {
    const turkey = state.turkey;
    const hidden = turkey.hidden;
    const x = hidden && turkey.hiddenHay ? turkey.hiddenHay.x + 18 : TURKEY.x;
    const height = turkey.ducking ? TURKEY.duckHeight : TURKEY.standHeight;
    const feetY = FIELD.groundY - turkey.air;
    const blink = turkey.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (blink) return;
    const phase = turkey.runPhase;
    const legSwing = turkey.air > 0 ? 0 : Math.sin(phase * 2.4) * 8;

    ctx.save();
    ctx.translate(x, feetY);

    if (hidden) {
      // Only the tail fan pokes out of the hay.
      ctx.fillStyle = PALETTE.turkeyTail[1];
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.ellipse(i * 12, -58, 7, 22, i * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // Tail fan.
    for (let i = 0; i < 4; i += 1) {
      const angle = -0.9 + i * 0.55;
      ctx.save();
      ctx.translate(-22, -height + 26);
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.turkeyTail[i];
      ctx.beginPath();
      ctx.ellipse(0, -24, 11, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, -height + 30, 32, height / 2 - 4, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(-4, -height + 32, 20, 13, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Legs.
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -8);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Head and neck.
    const headY = -height - 2;
    ctx.fillStyle = PALETTE.turkeyHead;
    ctx.beginPath();
    ctx.arc(24, headY, 13, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(34, headY - 2);
    ctx.lineTo(48, headY + 3);
    ctx.lineTo(34, headY + 7);
    ctx.closePath();
    ctx.fill();
    // Wattle.
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(36, headY + 10, 5, 8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Eye.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(27, headY - 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(state) {
    const gap = state.farmerGap;
    if (gap > 520) return;
    const x = TURKEY.x - gap;
    const stride = Math.sin(state.farmerStride * 2.2) * 10;
    ctx.save();
    ctx.translate(x, FIELD.groundY);
    // Legs.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(-6 + stride, 0);
    ctx.moveTo(6, -52);
    ctx.lineTo(6 - stride, 0);
    ctx.stroke();
    // Body: overalls and shirt.
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-20, -96, 40, 48);
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-20, -118, 40, 26);
    // Arms pumping, one holding a pitchfork.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(14, -108);
    ctx.lineTo(30, -88 - stride);
    ctx.moveTo(-14, -108);
    ctx.lineTo(-28, -92 + stride);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30, -88 - stride);
    ctx.lineTo(44, -150 - stride);
    ctx.stroke();
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(44, -150 - stride);
    ctx.lineTo(38, -162 - stride);
    ctx.moveTo(44, -150 - stride);
    ctx.lineTo(50, -162 - stride);
    ctx.stroke();
    // Head and straw hat.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(0, -132, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(0, -142, 26, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-12, -156, 24, 14);
    ctx.restore();
  }

  function drawObstacle(obstacle) {
    const { kind, x, y, width, height } = obstacle;
    if (kind === 'oven') {
      ctx.fillStyle = PALETTE.ovenBody;
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = '#23272e';
      ctx.fillRect(x - 6, y - 14, width + 12, 14);
      ctx.fillStyle = PALETTE.ovenGlow;
      ctx.fillRect(x + 12, y + 44, width - 24, 40);
      ctx.fillStyle = 'rgba(255,154,60,0.5)';
      ctx.fillRect(x + 12, y + 44, width - 24, 8);
      ctx.fillStyle = '#c9ced6';
      ctx.fillRect(x + 8, y + 14, width - 16, 8);
      ctx.fillStyle = '#ff6b4a';
      ctx.beginPath();
      ctx.arc(x + width / 2, y - 26, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'fence') {
      ctx.fillStyle = '#8a6a3b';
      ctx.fillRect(x - 4, y, 8, height);
      ctx.fillRect(x + width - 4, y, 8, height);
      ctx.fillRect(x - 6, y + 14, width + 12, 8);
      ctx.fillRect(x - 6, y + 40, width + 12, 8);
    } else if (kind === 'knife') {
      ctx.save();
      ctx.translate(x + width / 2, y + height / 2);
      ctx.rotate(obstacle.spin || 0);
      ctx.fillStyle = PALETTE.knifeBlade;
      ctx.beginPath();
      ctx.moveTo(-32, -6);
      ctx.lineTo(14, -9);
      ctx.lineTo(32, 0);
      ctx.lineTo(14, 9);
      ctx.lineTo(-32, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.knifeHandle;
      ctx.fillRect(-46, -7, 16, 14);
      ctx.restore();
    } else if (kind === 'hay') {
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.ellipse(x + width / 2, y + height - 8, width / 2, height - 8, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(x, y + height - 12, width, 12);
      ctx.strokeStyle = PALETTE.hayDark;
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + 12 + i * 20, y + 12);
        ctx.quadraticCurveTo(x + 18 + i * 20, y + 34, x + 12 + i * 20, y + height - 12);
        ctx.stroke();
      }
    } else if (kind === 'corn') {
      ctx.fillStyle = PALETTE.cornHusk;
      ctx.beginPath();
      ctx.moveTo(x - 4, y + height);
      ctx.lineTo(x + width / 2, y + 6);
      ctx.lineTo(x + width + 4, y + height);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(x + width / 2, y + height / 2, 10, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9a92c';
      for (let i = -1; i <= 1; i += 1) {
        ctx.fillRect(x + width / 2 + i * 5 - 1, y + 4, 2, 18);
      }
    }
  }

  function drawHud(state, best) {
    const stage = STAGES[state.stageIndex];
    ctx.fillStyle = 'rgba(43, 33, 24, 0.85)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 26px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${state.score}`, 20, 42);
    ctx.fillText(`${Math.floor(state.distance)} m`, 260, 42);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText(stage.name, 460, 41);
    ctx.textAlign = 'right';
    ctx.fillText(`BEST ${Math.max(best, state.score)}`, FIELD.width - 20, 41);
    // Lives as hearts.
    for (let i = 0; i < 3; i += 1) {
      const x = 620 + i * 40;
      const y = 32;
      ctx.fillStyle = i < state.lives ? PALETTE.danger : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(x, y + 8);
      ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 14, x, y - 6);
      ctx.bezierCurveTo(x + 6, y - 14, x + 12, y - 4, x, y + 8);
      ctx.fill();
    }
    // Farmer proximity warning.
    if (state.farmerGap < 120 && !state.over) {
      ctx.fillStyle = state.spottedFlash > 0 ? '#ff2e2e' : PALETTE.danger;
      ctx.font = `800 30px ${FONT}`;
      ctx.textAlign = 'center';
      const flash = Math.floor(state.time * 6) % 2 === 0;
      ctx.globalAlpha = flash ? 1 : 0.45;
      ctx.fillText(state.spottedFlash > 0 ? 'SPOTTED!' : "HE'S CLOSE!", FIELD.width / 2, 116);
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = 'left';
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(30, 18, 10, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 92px ${FONT}`;
    ctx.fillText('TURKEY RUN', FIELD.width / 2, 190);
    ctx.fillStyle = PALETTE.beak;
    ctx.font = `700 34px ${FONT}`;
    ctx.fillText('Escape the farmer before Thanksgiving dinner!', FIELD.width / 2, 244);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText('SPACE / ↑ jump  •  ↓ duck & hide in the hay  •  P pause', FIELD.width / 2, 330);
    ctx.fillText('Dodge ovens, fences and carving knives. Grab corn. Reach the forest.', FIELD.width / 2, 368);
    ctx.fillStyle = PALETTE.good;
    ctx.font = `800 34px ${FONT}`;
    // Always on: the prompt must read in screenshots, not only between blinks.
    ctx.fillText('PRESS SPACE OR CLICK TO START', FIELD.width / 2, 452);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 24px ${FONT}`;
      ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 500);
    }
    ctx.textAlign = 'left';
  }

  function drawEnd(state, best, escaped) {
    ctx.fillStyle = escaped ? 'rgba(20, 50, 24, 0.55)' : 'rgba(40, 10, 8, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = escaped ? PALETTE.good : PALETTE.danger;
    ctx.font = `800 96px ${FONT}`;
    ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', FIELD.width / 2, 240);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `600 30px ${FONT}`;
    ctx.fillText(
      escaped
        ? 'You made it to the forest — no Thanksgiving dinner for you!'
        : 'The farmer caught you. Thanksgiving dinner is served…',
      FIELD.width / 2,
      300,
    );
    ctx.font = `700 34px ${FONT}`;
    ctx.fillText(`Score ${state.score}   •   Distance ${Math.floor(state.distance)} m   •   Best ${Math.max(best, state.score)}`, FIELD.width / 2, 380);
    // Always on: the prompt must read in screenshots, not only between blinks.
    ctx.fillStyle = PALETTE.beak;
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText('PRESS SPACE OR CLICK TO RUN AGAIN', FIELD.width / 2, 460);
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 14, 8, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 72px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, 330);
    ctx.font = `600 28px ${FONT}`;
    ctx.fillText('Press P or Space to keep running', FIELD.width / 2, 384);
    ctx.textAlign = 'left';
  }

  function draw(state, screen, best) {
    frame();
    skyAndGround(state);
    for (const obstacle of state.obstacles) drawObstacle(obstacle);
    drawFarmer(state);
    drawTurkey(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawEnd(state, best, false);
    if (screen === SCREEN_ESCAPED) drawEnd(state, best, true);
  }

  return { draw };
}
