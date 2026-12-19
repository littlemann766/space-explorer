/* BethHudGauges v1.1.0 — Global IIFE build (exposes window.BethHudGauges) */
(function (root) {
  'use strict';
/**
 * BethHudGauges v1.1.0 — Refined Physical Vehicle Instrument Cluster HUD
 * Modes: Automotive (Car / Muscle / Plum Shaker / Indy / Truck),
 *        Aviation (Prop / Glider / Business Jet / Airliner / Mach 3+ Recon / Spaceplane),
 *        Marine (Offshore Speedboat / Jet Ski / Ocean Ships).
 *
 * Commercial-use safe: 100% original procedural Canvas 2D artwork, zero trademarked logos.
 * Performance: Static machined bezels, dial faces, ticks, numerals & glass reflections are
 * pre-rendered to offscreen canvases (< 0.35 ms/frame live composite + sweeping needles).
 */

const DEG = Math.PI / 180;
const MPS_PER_MPH = 0.44704;
const MPS_PER_KT = 0.514444;
const SPEED_OF_SOUND_KT_SL = 661.47;
const SPEED_OF_SOUND_KT_STRAT = 573.6;

const VERSION = '1.1.0';
const FT_PER_M = 3.28084;
const FT_PER_KM = 3280.84;
const KARMAN_FT = 328084; // ~100 km

const userData = Object.freeze({
  illustrative: true,
  honestyNote: 'Procedural instrument cluster artwork inspired by automotive, aviation, and marine gauges; readouts reflect in-game telemetry.',
  sources: ['BethHudGauges v1.1.0 Original Procedural Canvas 2D Engine (commercial-OK)'],
  estimated: false
});

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function createOffscreen(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function roundRectPath(g, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  g.beginPath();
  g.moveTo(x + rr, y);
  g.lineTo(x + w - rr, y);
  g.quadraticCurveTo(x + w, y, x + w, y + rr);
  g.lineTo(x + w, y + h - rr);
  g.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  g.lineTo(x + rr, y + h);
  g.quadraticCurveTo(x, y + h, x, y + h - rr);
  g.lineTo(x, y + rr);
  g.quadraticCurveTo(x, y, x + rr, y);
  g.closePath();
}

/**
 * Conic brushed-metal gradient with radial fallback.
 */
function makeBrushedMetalFill(g, cx, cy, rOuter, style, night) {
  const n = night ? 0.68 : 1.0;
  const mul = (rgb, k) => {
    const f = k * n;
    return `rgb(${Math.round(clamp(rgb[0] * f, 0, 255))},${Math.round(clamp(rgb[1] * f, 0, 255))},${Math.round(clamp(rgb[2] * f, 0, 255))})`;
  };
  let hi, mid, lo;
  if (style === 'chrome') {
    hi = [248, 252, 255]; mid = [148, 162, 178]; lo = [46, 56, 68];
  } else if (style === 'titanium') {
    hi = [184, 196, 210]; mid = [88, 98, 112]; lo = [30, 36, 44];
  } else if (style === 'plum') {
    hi = [226, 216, 240]; mid = [118, 112, 134]; lo = [36, 32, 48];
  } else {
    // brushed aluminum / gunmetal
    hi = [228, 236, 246]; mid = [122, 134, 150]; lo = [38, 44, 54];
  }
  if (typeof g.createConicGradient === 'function') {
    const cg = g.createConicGradient(-Math.PI * 0.68, cx, cy);
    cg.addColorStop(0.00, mul(hi, 1.05));
    cg.addColorStop(0.11, mul(mid, 0.95));
    cg.addColorStop(0.24, mul(lo, 1.0));
    cg.addColorStop(0.36, mul(mid, 1.08));
    cg.addColorStop(0.49, mul(hi, 0.96));
    cg.addColorStop(0.62, mul(mid, 0.88));
    cg.addColorStop(0.75, mul(lo, 0.92));
    cg.addColorStop(0.89, mul(mid, 1.12));
    cg.addColorStop(1.00, mul(hi, 1.05));
    return cg;
  }
  const lg = g.createLinearGradient(cx - rOuter, cy - rOuter, cx + rOuter, cy + rOuter);
  lg.addColorStop(0, mul(hi, 1.0));
  lg.addColorStop(0.45, mul(mid, 1.0));
  lg.addColorStop(0.75, mul(lo, 1.0));
  lg.addColorStop(1, mul(hi, 0.85));
  return lg;
}

/**
 * Draw machined recessed screw head (hex/slotted avionics/automotive fastener).
 */
function drawScrew(g, x, y, r, night) {
  g.save();
  g.beginPath();
  g.arc(x, y, r * 1.22, 0, Math.PI * 2);
  g.fillStyle = 'rgba(0,0,0,0.68)';
  g.fill();

  const sg = g.createLinearGradient(x - r, y - r, x + r, y + r);
  sg.addColorStop(0, night ? '#8b99ab' : '#cfd9e6');
  sg.addColorStop(0.5, night ? '#485260' : '#738091');
  sg.addColorStop(1, '#1d232c');
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = sg;
  g.fill();

  // Slot
  g.strokeStyle = 'rgba(8,12,18,0.85)';
  g.lineWidth = Math.max(1.2, r * 0.34);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - r * 0.56, y - r * 0.25);
  g.lineTo(x + r * 0.56, y + r * 0.25);
  g.stroke();
  g.restore();
}

/**
 * Draw subtle carbon-fiber weave pattern clipped to current path.
 */
function fillCarbonWeave(g, x, y, w, h, night) {
  g.save();
  g.fillStyle = night ? '#090c13' : '#131822';
  g.fillRect(x, y, w, h);
  const step = Math.max(4, Math.round(w * 0.011));
  g.fillStyle = night ? 'rgba(255,255,255,0.032)' : 'rgba(255,255,255,0.055)';
  for (let py = y; py < y + h; py += step) {
    const off = ((Math.floor((py - y) / step) & 1) * step) * 0.5;
    for (let px = x + off; px < x + w; px += step * 1.4) {
      g.fillRect(px, py, step * 0.65, step * 0.48);
    }
  }
  g.restore();
}

/**
 * Draw a sculpted binocular twin-pod binnacle housing behind the dials.
 */
function drawBinocularHousing(g, c1, c2, W, H, theme, night) {
  g.save();
  const pad = Math.max(5, Math.min(W, H) * 0.025);
  const r1 = c1.r + pad;
  const r2 = c2.r + pad;

  // Build unified silhouette path connecting both pods
  g.beginPath();
  g.arc(c1.x, c1.y, r1, Math.PI * 0.36, Math.PI * 1.64, false);
  g.quadraticCurveTo((c1.x + c2.x) * 0.52, Math.min(c1.y - r1, c2.y - r2) + pad * 0.85, c2.x + Math.cos(-Math.PI * 0.68) * r2, c2.y + Math.sin(-Math.PI * 0.68) * r2);
  g.arc(c2.x, c2.y, r2, -Math.PI * 0.68, Math.PI * 0.68, false);
  g.quadraticCurveTo((c1.x + c2.x) * 0.52, Math.max(c1.y + r1, c2.y + r2) - pad * 0.85, c1.x + Math.cos(Math.PI * 0.36) * r1, c1.y + Math.sin(Math.PI * 0.36) * r1);
  g.closePath();

  // Outer drop shadow
  g.shadowColor = 'rgba(0,0,0,0.72)';
  g.shadowBlur = Math.max(8, H * 0.055);
  g.shadowOffsetY = Math.max(3, H * 0.02);
  g.fillStyle = night ? '#080b12' : '#121721';
  g.fill();
  g.shadowColor = 'transparent';

  g.save();
  g.clip();
  fillCarbonWeave(g, 0, 0, W, H, night);
  // Top hood ambient light rim
  const rimGrad = g.createLinearGradient(0, 0, 0, H);
  rimGrad.addColorStop(0, night ? 'rgba(130,170,255,0.14)' : 'rgba(255,255,255,0.16)');
  rimGrad.addColorStop(0.28, 'rgba(0,0,0,0)');
  rimGrad.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = rimGrad;
  g.fillRect(0, 0, W, H);
  g.restore();

  // Crisp outer housing chamfer stroke
  g.lineWidth = Math.max(1.5, H * 0.006);
  g.strokeStyle = theme === 'plum'
    ? (night ? 'rgba(192,132,252,0.45)' : 'rgba(180,145,220,0.50)')
    : (theme === 'marine'
      ? (night ? 'rgba(120,220,255,0.38)' : 'rgba(200,225,245,0.55)')
      : (night ? 'rgba(111,160,255,0.35)' : 'rgba(185,205,230,0.38)'));
  g.stroke();
  g.restore();
}

/**
 * Draw a machined multi-ring circular dial bezel + deep recessed dial face.
 */
function drawMachinedBezelAndFace(g, cx, cy, R, opts) {
  const { metalStyle, faceColorTop, faceColorBot, accentHalo, night, innerGrooves } = opts;
  const bezelW = R * 0.105;
  const innerR = R - bezelW;

  g.save();

  // 1. Subtle outer recessed ring shadow
  g.beginPath();
  g.arc(cx, cy, R + 1.5, 0, Math.PI * 2);
  g.fillStyle = 'rgba(0,0,0,0.75)';
  g.fill();

  // 2. Main brushed-metal outer bezel
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.fillStyle = makeBrushedMetalFill(g, cx, cy, R, metalStyle, night);
  g.fill();

  // Fine lathe-turned concentric micro-rings on the bezel
  g.strokeStyle = night ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.14)';
  g.lineWidth = 0.8;
  for (let k = 0.25; k <= 0.85; k += 0.3) {
    g.beginPath();
    g.arc(cx, cy, innerR + bezelW * k, 0, Math.PI * 2);
    g.stroke();
  }

  // Outer specular bevel highlight (top-left bright, bottom-right dark)
  const rimGrad = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  rimGrad.addColorStop(0, night ? 'rgba(255,255,255,0.36)' : 'rgba(255,255,255,0.72)');
  rimGrad.addColorStop(0.45, 'rgba(255,255,255,0.04)');
  rimGrad.addColorStop(1, 'rgba(0,0,0,0.72)');
  g.beginPath();
  g.arc(cx, cy, R - 1, 0, Math.PI * 2);
  g.strokeStyle = rimGrad;
  g.lineWidth = Math.max(1.5, R * 0.016);
  g.stroke();

  // 3. Inner chamfered chrome step
  const stepGrad = g.createLinearGradient(cx + innerR, cy + innerR, cx - innerR, cy - innerR);
  stepGrad.addColorStop(0, night ? 'rgba(215,230,255,0.35)' : 'rgba(255,255,255,0.65)');
  stepGrad.addColorStop(0.5, 'rgba(20,26,34,0.85)');
  stepGrad.addColorStop(1, 'rgba(0,0,0,0.92)');
  g.beginPath();
  g.arc(cx, cy, innerR + bezelW * 0.16, 0, Math.PI * 2);
  g.fillStyle = stepGrad;
  g.fill();

  // 4. Deep recessed dial face
  const faceGrad = g.createRadialGradient(cx - innerR * 0.22, cy - innerR * 0.25, innerR * 0.06, cx, cy, innerR);
  faceGrad.addColorStop(0, faceColorTop);
  faceGrad.addColorStop(0.72, faceColorBot);
  faceGrad.addColorStop(1, '#04060a');
  g.beginPath();
  g.arc(cx, cy, innerR, 0, Math.PI * 2);
  g.fillStyle = faceGrad;
  g.fill();

  // Subtle concentric spun-metal inner disk texture
  if (innerGrooves) {
    g.save();
    g.beginPath();
    g.arc(cx, cy, innerR * 0.62, 0, Math.PI * 2);
    g.strokeStyle = night ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.05)';
    g.lineWidth = 0.7;
    for (let gr = innerR * 0.18; gr < innerR * 0.60; gr += Math.max(2.2, innerR * 0.032)) {
      g.beginPath();
      g.arc(cx, cy, gr, 0, Math.PI * 2);
      g.stroke();
    }
    g.restore();
  }

  // Subtle backlit perimeter halo glow (especially gorgeous at night or Plum Shaker!)
  if (accentHalo) {
    const halo = g.createRadialGradient(cx, cy, innerR * 0.72, cx, cy, innerR);
    halo.addColorStop(0, 'rgba(0,0,0,0)');
    halo.addColorStop(0.84, accentHalo.inner);
    halo.addColorStop(1, accentHalo.outer);
    g.beginPath();
    g.arc(cx, cy, innerR, 0, Math.PI * 2);
    g.fillStyle = halo;
    g.fill();
  }

  // Deep bezel inner drop-shadow ring (makes the dial sit physically inside the barrel)
  const wellGrad = g.createRadialGradient(cx, cy, innerR * 0.86, cx, cy, innerR);
  wellGrad.addColorStop(0, 'rgba(0,0,0,0)');
  wellGrad.addColorStop(0.75, 'rgba(0,0,0,0.42)');
  wellGrad.addColorStop(1, 'rgba(0,0,0,0.88)');
  g.beginPath();
  g.arc(cx, cy, innerR, 0, Math.PI * 2);
  g.fillStyle = wellGrad;
  g.fill();

  g.restore();
  return innerR;
}

/**
 * Draw curved anti-reflective glass lens sheen onto the overlay canvas (drawn OVER needles).
 */
function drawGlassLensOverlay(g, cx, cy, innerR, night) {
  g.save();
  g.beginPath();
  g.arc(cx, cy, innerR - 0.5, 0, Math.PI * 2);
  g.clip();

  // Upper-left curved sapphire reflection crescent
  const refl = g.createLinearGradient(cx - innerR * 0.85, cy - innerR * 0.95, cx + innerR * 0.35, cy + innerR * 0.35);
  refl.addColorStop(0.0, night ? 'rgba(210,232,255,0.16)' : 'rgba(255,255,255,0.26)');
  refl.addColorStop(0.36, night ? 'rgba(180,215,255,0.06)' : 'rgba(255,255,255,0.09)');
  refl.addColorStop(0.50, 'rgba(255,255,255,0.0)');
  refl.addColorStop(1.0, 'rgba(255,255,255,0.0)');

  g.beginPath();
  g.ellipse(cx - innerR * 0.16, cy - innerR * 0.44, innerR * 0.92, innerR * 0.58, -0.34, 0, Math.PI * 2);
  g.fillStyle = refl;
  g.fill();

  // Subtle lower-right AR blue-violet rim bounce
  const ar = g.createRadialGradient(cx + innerR * 0.55, cy + innerR * 0.55, innerR * 0.05, cx + innerR * 0.55, cy + innerR * 0.55, innerR * 0.65);
  ar.addColorStop(0, night ? 'rgba(100,175,255,0.09)' : 'rgba(140,200,255,0.08)');
  ar.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = ar;
  g.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

  g.restore();
}

/**
 * Draw calibrated radial ticks + crisp upright numerals around an analog dial.
 */
function drawDialScale(g, cx, cy, innerR, cfg) {
  const {
    aStart, aEnd, minVal, maxVal, majorStep, minorPerMajor,
    labelFormatter, numColor, tickColor, minorTickColor,
    redlineStartVal, redColor, night, numFontScale
  } = cfg;
  const aSpan = aEnd - aStart;
  const totalMajor = Math.round((maxVal - minVal) / majorStep);
  const totalSteps = totalMajor * minorPerMajor;

  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';

  // Optional redline band behind ticks
  if (redlineStartVal != null && redlineStartVal < maxVal) {
    const tRed = clamp((redlineStartVal - minVal) / (maxVal - minVal), 0, 1);
    const aRed = aStart + tRed * aSpan;
    g.save();
    if (night) {
      g.shadowColor = redColor || '#ff3b30';
      g.shadowBlur = innerR * 0.10;
    }
    g.beginPath();
    g.arc(cx, cy, innerR * 0.865, aRed, aEnd);
    g.strokeStyle = redColor || '#ff3b30';
    g.lineWidth = Math.max(3, innerR * 0.068);
    g.lineCap = 'butt';
    g.stroke();
    g.restore();
  }

  // Ticks
  for (let i = 0; i <= totalSteps; i++) {
    const t = i / totalSteps;
    const val = minVal + t * (maxVal - minVal);
    const ang = aStart + t * aSpan;
    const isMajor = (i % minorPerMajor) === 0;
    const isMid = !isMajor && minorPerMajor >= 4 && (i % (minorPerMajor / 2)) === 0;
    const inRed = redlineStartVal != null && val >= redlineStartVal - 1e-6;

    const rOuter = innerR * 0.915;
    const rInner = isMajor ? innerR * 0.765 : (isMid ? innerR * 0.815 : innerR * 0.848);

    g.beginPath();
    g.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
    g.lineTo(cx + Math.cos(ang) * rOuter, cy + Math.sin(ang) * rOuter);
    g.strokeStyle = inRed ? (redColor || '#ff4d42') : (isMajor ? tickColor : minorTickColor);
    g.lineWidth = isMajor ? Math.max(1.8, innerR * 0.024) : (isMid ? Math.max(1.2, innerR * 0.015) : Math.max(0.9, innerR * 0.010));
    g.lineCap = 'round';
    g.stroke();
  }

  // Numerals
  const fontPx = Math.max(9, Math.round(innerR * (numFontScale || 0.165)));
  g.font = `700 ${fontPx}px "Segoe UI", system-ui, -apple-system, sans-serif`;
  const rNum = innerR * 0.615;
  for (let m = 0; m <= totalMajor; m++) {
    const val = minVal + m * majorStep;
    const t = m / totalMajor;
    const ang = aStart + t * aSpan;
    const inRed = redlineStartVal != null && val >= redlineStartVal - 1e-6;
    const txt = labelFormatter ? labelFormatter(val) : String(Math.round(val));
    if (!txt) continue;

    g.save();
    if (night) {
      g.shadowColor = inRed ? 'rgba(255,60,50,0.85)' : 'rgba(130,190,255,0.55)';
      g.shadowBlur = Math.max(3, innerR * 0.06);
    }
    g.fillStyle = inRed ? '#ff645a' : numColor;
    g.fillText(txt, cx + Math.cos(ang) * rNum, cy + Math.sin(ang) * rNum);
    g.restore();
  }

  g.restore();
}

/**
 * Draw a physical tapered sweeping needle with drop shadow, luminous core & spun-metal hub cap.
 */
function drawTactileNeedle(g, cx, cy, innerR, angle, opts) {
  const { bodyColor, coreColor, glowColor, night, tailFrac, tipFrac } = opts;
  const tipLen = innerR * (tipFrac || 0.82);
  const tailLen = innerR * (tailFrac || 0.21);
  const baseW = Math.max(2.6, innerR * 0.044);
  const tipW = Math.max(0.9, innerR * 0.011);

  g.save();
  g.translate(cx, cy);
  g.rotate(angle);

  // 1. Offset physical drop shadow on dial face
  g.save();
  g.translate(Math.max(1.8, innerR * 0.025), Math.max(2.4, innerR * 0.032));
  g.beginPath();
  g.moveTo(-tailLen, -baseW * 0.85);
  g.lineTo(tipLen, -tipW);
  g.lineTo(tipLen, tipW);
  g.lineTo(-tailLen, baseW * 0.85);
  g.closePath();
  g.fillStyle = 'rgba(0,0,0,0.58)';
  g.fill();
  g.restore();

  // 2. Needle body with night backlight glow
  if (night && glowColor) {
    g.shadowColor = glowColor;
    g.shadowBlur = Math.max(6, innerR * 0.11);
  }
  const nGrad = g.createLinearGradient(-tailLen, 0, tipLen, 0);
  nGrad.addColorStop(0, '#1e242e');
  nGrad.addColorStop(0.22, bodyColor);
  nGrad.addColorStop(1, bodyColor);

  g.beginPath();
  g.moveTo(-tailLen, -baseW * 0.72);
  g.lineTo(0, -baseW);
  g.lineTo(tipLen, -tipW);
  g.lineTo(tipLen + tipW * 1.4, 0);
  g.lineTo(tipLen, tipW);
  g.lineTo(0, baseW);
  g.lineTo(-tailLen, baseW * 0.72);
  g.closePath();
  g.fillStyle = nGrad;
  g.fill();

  // 3. Luminous center spine highlight
  g.shadowColor = 'transparent';
  g.beginPath();
  g.moveTo(innerR * 0.08, 0);
  g.lineTo(tipLen * 0.94, 0);
  g.strokeStyle = coreColor || 'rgba(255,245,235,0.88)';
  g.lineWidth = Math.max(1.0, innerR * 0.013);
  g.lineCap = 'round';
  g.stroke();

  g.restore();

  // 4. Spun-metal center hub cap
  const capR = Math.max(5.5, innerR * 0.115);
  g.save();
  g.beginPath();
  g.arc(cx, cy, capR + 1.6, 0, Math.PI * 2);
  g.fillStyle = 'rgba(0,0,0,0.68)';
  g.fill();

  g.beginPath();
  g.arc(cx, cy, capR, 0, Math.PI * 2);
  g.fillStyle = makeBrushedMetalFill(g, cx, cy, capR, 'chrome', night);
  g.fill();

  const innerCap = g.createRadialGradient(cx - capR * 0.3, cy - capR * 0.3, capR * 0.08, cx, cy, capR * 0.72);
  innerCap.addColorStop(0, night ? '#5d697a' : '#96a5b8');
  innerCap.addColorStop(0.65, '#1b2029');
  innerCap.addColorStop(1, '#0b0e14');
  g.beginPath();
  g.arc(cx, cy, capR * 0.68, 0, Math.PI * 2);
  g.fillStyle = innerCap;
  g.fill();
  g.restore();
}

/**
 * Draw a recessed OLED / LCD info box with subtle inner bevel.
 */
function drawLcdBox(g, x, y, w, h, borderCol, night) {
  g.save();
  roundRectPath(g, x, y, w, h, Math.max(4, h * 0.18));
  const bg = g.createLinearGradient(x, y, x, y + h);
  bg.addColorStop(0, night ? '#040812' : '#080e1a');
  bg.addColorStop(1, night ? '#091224' : '#0f182a');
  g.fillStyle = bg;
  g.fill();
  g.strokeStyle = borderCol;
  g.lineWidth = Math.max(1.0, h * 0.032);
  g.stroke();

  // Top inset shadow inside LCD well
  g.save();
  g.clip();
  const sh = g.createLinearGradient(x, y, x, y + h * 0.35);
  sh.addColorStop(0, 'rgba(0,0,0,0.65)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh;
  g.fillRect(x, y, w, h * 0.35);
  g.restore();
  g.restore();
}

/**
 * Compute layout geometry for the two dials inside any canvas (W x H).
 */
function computeLayout(W, H) {
  const aspect = W / Math.max(1, H);
  // Wide binocular layout (ideal ~1.83:1 like 528x288) vs compact (1.38:1 like 392x284)
  if (aspect >= 1.55) {
    const r1 = Math.min(H * 0.455, W * 0.275);
    const r2 = r1 * 0.855;
    const totalW = r1 * 2 + r2 * 2 - r1 * 0.24;
    const startX = (W - totalW) * 0.5;
    const c1 = { x: startX + r1, y: H * 0.51, r: r1 };
    const c2 = { x: c1.x + r1 + r2 - r1 * 0.24, y: H * 0.535, r: r2 };
    return { c1, c2, compact: false };
  }
  // Compact 392x284 layout (fits Lucian's existing canvas dimensions seamlessly!)
  const r1 = Math.min(H * 0.43, W * 0.315);
  const r2 = r1 * 0.78;
  const c1 = { x: W * 0.345, y: H * 0.515, r: r1 };
  const c2 = { x: W * 0.745, y: H * 0.555, r: r2 };
  return { c1, c2, compact: true };
}

/**
 * Determine clean automotive dial max MPH based on vehicle top speed.
 */
function pickCarMaxMph(vehicleMaxMph) {
  const m = Number(vehicleMaxMph) || 140;
  if (m <= 100) return 120;
  if (m <= 145) return 160;
  if (m <= 190) return 200;
  if (m <= 200) return 240;
  if (m <= 245) return 260;
  return 280;
}

/**
 * Determine aviation mode sub-type & airspeed scale.
 */
function resolveAviationProfile(state) {
  const style = String(state.style || '').toLowerCase();
  const maxMph = Number(state.maxMph) || 145;
  const altFt = Number(state.altFt) || 0;
  const kts = Number(state.speedKts) || 0;

  const isSpace = style.includes('space') || style.includes('orbital') || altFt > 120000 || maxMph > 2600;
  const isRecon = !isSpace && (style.includes('recon') || style.includes('blackbird') || style.includes('sr71') || maxMph > 1000 || altFt > 52000);
  const isAirliner = !isSpace && !isRecon && (style.includes('airliner') || style.includes('widebody') || style.includes('jet') || maxMph > 350);
  const isGlider = style.includes('glider');

  if (isSpace) {
    return { kind: 'space', useMach: true, maxMach: 8.0, majorStep: 1.0, maxKts: 5000 };
  }
  if (isRecon) {
    return { kind: 'recon', useMach: true, maxMach: 3.6, majorStep: 0.6, maxKts: 2200 };
  }
  if (isAirliner) {
    return { kind: 'jet', useMach: kts > 340 || altFt > 26000, maxMach: 1.0, maxKts: 560, majorStep: 80 };
  }
  if (isGlider) {
    return { kind: 'glider', useMach: false, maxKts: 120, majorStep: 20 };
  }
  return { kind: 'prop', useMach: false, maxKts: 180, majorStep: 20 };
}

function headingToCardinal(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}

/**
 * Resolve altitude in feet from state (altFt preferred; altM / altitudeM meters accepted as fallback).
 */
function resolveAltFt(state) {
  if (state.altFt != null && isFinite(Number(state.altFt))) return Math.max(0, Number(state.altFt));
  const m = state.altM != null ? state.altM : state.altitudeM;
  if (m != null && isFinite(Number(m))) return Math.max(0, Number(m) * FT_PER_M);
  return 0;
}

function commaInt(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Three-pod Aviation layout: Airspeed/Mach | Artificial Horizon | 3-pointer Altimeter.
 * Equal pods in a balanced cockpit strip that fits any canvas aspect (wide, compact, mobile).
 */
function computeAviationLayout(W, H) {
  const aspect = W / Math.max(1, H);
  const mx = W * 0.030;          // side margin for housing flange
  const gap = W * 0.014;         // gap between pods
  const rW = (W - mx * 2 - gap * 2) / 6;
  const rH = H * 0.455;
  const R = Math.min(rW, rH);
  const totalW = R * 6 + gap * 2;
  const x0 = (W - totalW) * 0.5 + R;
  const y = H * 0.505;
  const step = R * 2 + gap;
  return {
    c1: { x: x0, y, r: R },
    c2: { x: x0 + step, y, r: R },
    c3: { x: x0 + step * 2, y, r: R },
    compact: aspect < 1.55,
    triple: true
  };
}

/**
 * Sculpted three-pod avionics binnacle housing (rounded cockpit strip with flange).
 */
function drawTripleHousing(g, c1, c3, W, H, night) {
  g.save();
  const pad = Math.max(4, Math.min(W, H) * 0.030);
  const x = c1.x - c1.r - pad;
  const right = c3.x + c3.r + pad;
  const top = Math.min(c1.y - c1.r, c3.y - c3.r) - pad;
  const bot = Math.max(c1.y + c1.r, c3.y + c3.r) + pad;
  const w = right - x, h = bot - top;
  roundRectPath(g, x, top, w, h, Math.min(h * 0.5, (c1.r + pad)));
  g.shadowColor = 'rgba(0,0,0,0.72)';
  g.shadowBlur = Math.max(8, H * 0.055);
  g.shadowOffsetY = Math.max(3, H * 0.02);
  g.fillStyle = night ? '#080b12' : '#121721';
  g.fill();
  g.shadowColor = 'transparent';

  g.save();
  g.clip();
  fillCarbonWeave(g, 0, 0, W, H, night);
  const rimGrad = g.createLinearGradient(0, top, 0, bot);
  rimGrad.addColorStop(0, night ? 'rgba(130,170,255,0.14)' : 'rgba(255,255,255,0.16)');
  rimGrad.addColorStop(0.28, 'rgba(0,0,0,0)');
  rimGrad.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = rimGrad;
  g.fillRect(0, 0, W, H);
  g.restore();

  g.lineWidth = Math.max(1.5, H * 0.006);
  g.strokeStyle = night ? 'rgba(111,160,255,0.35)' : 'rgba(185,205,230,0.38)';
  g.stroke();

  // Inner machined flange groove
  const inset = Math.max(2, pad * 0.32);
  roundRectPath(g, x + inset, top + inset, w - inset * 2, h - inset * 2, Math.min(h * 0.5, c1.r + pad) - inset);
  g.lineWidth = Math.max(0.8, H * 0.003);
  g.strokeStyle = night ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.10)';
  g.stroke();
  g.restore();
}

/**
 * Static altimeter dial face: 0–9 scale, 50 minor ticks, luminous triangle index marks,
 * ALT / x100 FT legend, and Kollsman barometric window.
 */
function drawAltimeterFace(g, cx, cy, innerR, night, baro) {
  g.save();
  const top = -Math.PI * 0.5;

  // Ticks: 10 major (numbered), 5 minor per major (20 ft each)
  for (let i = 0; i < 50; i++) {
    const ang = top + (i / 50) * Math.PI * 2;
    const major = i % 5 === 0;
    const rO = innerR * 0.925;
    const rI = major ? innerR * 0.755 : innerR * 0.835;
    g.beginPath();
    g.moveTo(cx + Math.cos(ang) * rI, cy + Math.sin(ang) * rI);
    g.lineTo(cx + Math.cos(ang) * rO, cy + Math.sin(ang) * rO);
    g.strokeStyle = major ? (night ? '#e6f6ff' : '#f2f8ff') : 'rgba(196,224,244,0.58)';
    g.lineWidth = major ? Math.max(1.6, innerR * 0.030) : Math.max(0.8, innerR * 0.013);
    g.lineCap = 'butt';
    g.stroke();
  }

  // Numerals 0–9
  const fontPx = Math.max(8, Math.round(innerR * 0.205));
  g.font = `800 ${fontPx}px "Segoe UI", system-ui, -apple-system, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const rNum = innerR * 0.665;
  for (let n = 0; n < 10; n++) {
    const ang = top + (n / 10) * Math.PI * 2;
    g.save();
    if (night) {
      g.shadowColor = 'rgba(150,230,255,0.6)';
      g.shadowBlur = Math.max(2, innerR * 0.06);
    }
    g.fillStyle = night ? '#e8fbff' : '#f6fbff';
    g.fillText(String(n), cx + Math.cos(ang) * rNum, cy + Math.sin(ang) * rNum);
    g.restore();
  }

  // Luminous reference triangle at 0 (top), small ticks-triangles at 3/6/9 classic indices
  g.save();
  const triR = innerR * 0.955;
  g.translate(cx, cy - triR);
  g.beginPath();
  g.moveTo(0, innerR * 0.075);
  g.lineTo(-innerR * 0.06, -innerR * 0.02);
  g.lineTo(innerR * 0.06, -innerR * 0.02);
  g.closePath();
  g.fillStyle = night ? '#7dffd8' : '#d8fff1';
  if (night) { g.shadowColor = 'rgba(94,234,212,0.9)'; g.shadowBlur = innerR * 0.08; }
  g.fill();
  g.restore();

  // Legends
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = night ? '#5eead4' : '#7dd3fc';
  g.font = `800 ${Math.max(6, Math.round(innerR * 0.115))}px "Segoe UI", system-ui, sans-serif`;
  g.fillText('ALT', cx, cy - innerR * 0.33);
  g.fillStyle = 'rgba(196,224,244,0.78)';
  g.font = `700 ${Math.max(5, Math.round(innerR * 0.078))}px "Segoe UI", system-ui, sans-serif`;
  g.fillText('×100 FT', cx + innerR * 0.25, cy - innerR * 0.27);

  // Kollsman barometric window (right side, ~3 o'clock, inside the numeral ring)
  const kW = innerR * 0.36, kH = innerR * 0.155;
  const kX = cx + innerR * 0.15, kY = cy - innerR * 0.20;
  g.save();
  roundRectPath(g, kX - 1.2, kY - 1.2, kW + 2.4, kH + 2.4, kH * 0.22);
  g.fillStyle = night ? '#9aa6b6' : '#c9d3df';
  g.fill();
  roundRectPath(g, kX, kY, kW, kH, kH * 0.18);
  g.fillStyle = '#05080d';
  g.fill();
  g.clip();
  // subtle vertical drum shading
  const kg = g.createLinearGradient(kX, kY, kX, kY + kH);
  kg.addColorStop(0, 'rgba(0,0,0,0.7)');
  kg.addColorStop(0.5, 'rgba(255,255,255,0.05)');
  kg.addColorStop(1, 'rgba(0,0,0,0.7)');
  g.fillStyle = kg;
  g.fillRect(kX, kY, kW, kH);
  g.fillStyle = '#f4f7fb';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${Math.max(5, Math.round(kH * 0.66))}px ui-monospace, "Cascadia Mono", monospace`;
  g.fillText(Number(baro).toFixed(2), kX + kW * 0.5, kY + kH * 0.54);
  g.restore();


  g.restore();
}

/**
 * Altimeter pointer. kind: 'hundred' (long slender), 'thousand' (short broad), 'tenk' (thin, hollow triangle tip).
 */
function drawAltimeterHand(g, cx, cy, innerR, angle, kind, night) {
  g.save();
  g.translate(cx, cy);
  g.rotate(angle);
  const tail = innerR * 0.16;

  const shadow = (draw) => {
    g.save();
    g.translate(Math.max(1, innerR * 0.022), Math.max(1.4, innerR * 0.03));
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.strokeStyle = 'rgba(0,0,0,0.55)';
    draw(true);
    g.restore();
  };

  if (kind === 'hundred') {
    const tip = innerR * 0.88;
    const bw = Math.max(1.6, innerR * 0.030);
    const shape = () => {
      g.beginPath();
      g.moveTo(-tail, -bw * 0.7);
      g.lineTo(tip * 0.55, -bw * 0.55);
      g.lineTo(tip, -bw * 0.18);
      g.lineTo(tip + bw * 0.9, 0);
      g.lineTo(tip, bw * 0.18);
      g.lineTo(tip * 0.55, bw * 0.55);
      g.lineTo(-tail, bw * 0.7);
      g.closePath();
    };
    shadow(() => { shape(); g.fill(); });
    shape();
    g.fillStyle = night ? '#f4fbff' : '#ffffff';
    if (night) { g.shadowColor = 'rgba(170,230,255,0.8)'; g.shadowBlur = innerR * 0.07; }
    g.fill();
    g.shadowColor = 'transparent';
    // luminous tip band
    g.beginPath();
    g.moveTo(tip * 0.62, 0);
    g.lineTo(tip * 0.95, 0);
    g.strokeStyle = night ? '#7dffd8' : '#b8f7e4';
    g.lineWidth = Math.max(0.9, bw * 0.42);
    g.stroke();
  } else if (kind === 'thousand') {
    const tip = innerR * 0.64;
    const bw = Math.max(2.6, innerR * 0.062);
    const shape = () => {
      g.beginPath();
      g.moveTo(-tail * 1.1, -bw * 0.62);
      g.lineTo(tip * 0.62, -bw * 0.62);
      g.lineTo(tip, 0);
      g.lineTo(tip * 0.62, bw * 0.62);
      g.lineTo(-tail * 1.1, bw * 0.62);
      g.closePath();
    };
    shadow(() => { shape(); g.fill(); });
    shape();
    const grd = g.createLinearGradient(0, -bw, 0, bw);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.5, night ? '#dfe9f3' : '#eef3f8');
    grd.addColorStop(1, '#a9b6c6');
    g.fillStyle = grd;
    g.fill();
    g.strokeStyle = 'rgba(20,28,40,0.65)';
    g.lineWidth = Math.max(0.6, innerR * 0.008);
    g.stroke();
    // luminous center stripe
    g.beginPath();
    g.moveTo(innerR * 0.05, 0);
    g.lineTo(tip * 0.6, 0);
    g.strokeStyle = night ? '#7dffd8' : '#9ff0da';
    g.lineWidth = Math.max(1, bw * 0.26);
    g.stroke();
  } else {
    // 10,000 ft: thin pointer with hollow triangle tip
    const triBase = innerR * 0.50;
    const triTip = innerR * 0.74;
    const triHalf = Math.max(2.4, innerR * 0.075);
    const lw = Math.max(1.1, innerR * 0.022);
    const draw = () => {
      g.beginPath();
      g.moveTo(-tail, 0);
      g.lineTo(triBase, 0);
      g.stroke();
      g.beginPath();
      g.moveTo(triBase, -triHalf);
      g.lineTo(triTip, 0);
      g.lineTo(triBase, triHalf);
      g.closePath();
      g.stroke();
    };
    g.lineJoin = 'round';
    g.save();
    g.translate(Math.max(1, innerR * 0.022), Math.max(1.4, innerR * 0.03));
    g.strokeStyle = 'rgba(0,0,0,0.55)';
    g.lineWidth = lw * 1.6;
    draw();
    g.restore();
    g.strokeStyle = night ? '#ffd27a' : '#ffe2a3';
    if (night) { g.shadowColor = 'rgba(255,200,110,0.8)'; g.shadowBlur = innerR * 0.07; }
    g.lineWidth = lw;
    draw();
  }
  g.restore();
}

function drawAltimeterHub(g, cx, cy, innerR, night) {
  const capR = Math.max(3.6, innerR * 0.105);
  g.save();
  g.beginPath();
  g.arc(cx, cy, capR + 1.4, 0, Math.PI * 2);
  g.fillStyle = 'rgba(0,0,0,0.68)';
  g.fill();
  g.beginPath();
  g.arc(cx, cy, capR, 0, Math.PI * 2);
  g.fillStyle = makeBrushedMetalFill(g, cx, cy, capR, 'chrome', night);
  g.fill();
  const ic = g.createRadialGradient(cx - capR * 0.3, cy - capR * 0.3, capR * 0.08, cx, cy, capR * 0.72);
  ic.addColorStop(0, night ? '#5d697a' : '#96a5b8');
  ic.addColorStop(0.65, '#1b2029');
  ic.addColorStop(1, '#0b0e14');
  g.beginPath();
  g.arc(cx, cy, capR * 0.66, 0, Math.PI * 2);
  g.fillStyle = ic;
  g.fill();
  g.restore();
}

class HudGaugeCluster {
  constructor(options = {}) {
    this.options = options;
    this._cacheKey = '';
    this._bgCanvas = null;
    this._glassCanvas = null;
    this._layout = null;
    this._innerR1 = 0;
    this._innerR2 = 0;

    // Physically spring-damped needle state
    this._spd = 0;
    this._spdVel = 0;
    this._rpm = 0.12;
    this._rpmVel = 0;
    this._pitch = 0;
    this._roll = 0;
    this._hdg = 0;
    this._odometerMi = typeof options.startOdometerMi === 'number' ? options.startOdometerMi : 1482.6;
    this._lastTimeMs = 0;
    this._shiftPulse = 0;
    this._alt = 0;
    this._innerR3 = 0;
  }

  dispose() {
    this._bgCanvas = null;
    this._glassCanvas = null;
    this._cacheKey = '';
  }

  /**
   * Spring-damped needle physics update.
   */
  update(dt, state = {}) {
    const h = clamp(Number(dt) || 0.016, 0.001, 0.1);
    const mode = state.mode || 'car';
    const targetSpd = mode === 'car'
      ? Math.abs(Number(state.speedMph) || 0)
      : Math.abs(Number(state.speedKts) || 0);
    const targetRpm = clamp(Number(state.rpmRatio ?? state.throttle ?? 0.12), 0, 1.05);

    // Critically-damped-ish mechanical needle spring with stable substepping (fixes huge-number Euler blowup on slow frames)
    if (!isFinite(this._spd) || this._spd > 5000 || this._spd < 0) { this._spd = Math.min(5000, Math.max(0, targetSpd)); this._spdVel = 0; }
    if (!isFinite(this._spdVel) || Math.abs(this._spdVel) > 50000) this._spdVel = 0;
    if (!isFinite(this._rpm)) { this._rpm = targetRpm; this._rpmVel = 0; }
    if (!isFinite(this._rpmVel)) this._rpmVel = 0;
    const subN = Math.max(1, Math.min(8, Math.ceil(h / 0.016)));
    const sh = h / subN;
    const omegaS = 17.5, zetaS = 0.82;
    const omegaR = 20.0, zetaR = 0.80;
    for (let si = 0; si < subN; si++) {
      const accS = omegaS * omegaS * (targetSpd - this._spd) - 2 * zetaS * omegaS * this._spdVel;
      this._spdVel += accS * sh;
      this._spd = clamp(this._spd + this._spdVel * sh, 0, 5000);
      const accR = omegaR * omegaR * (targetRpm - this._rpm) - 2 * zetaR * omegaR * this._rpmVel;
      this._rpmVel += accR * sh;
      this._rpm = clamp(this._rpm + this._rpmVel * sh, 0, 1.05);
    }
    if (targetSpd < 0.15 && this._spd < 0.45 && Math.abs(this._spdVel) < 2.0) { this._spd = 0; this._spdVel = 0; }

    // Attitude & heading smoothing
    const targetPitch = Number(state.pitchDeg) || 0;
    const targetRoll = Number(state.rollDeg) || 0;
    const targetHdg = ((Number(state.headingDeg) || 0) % 360 + 360) % 360;
    this._pitch = lerp(this._pitch, targetPitch, clamp(h * 11, 0, 1));
    this._roll = lerp(this._roll, targetRoll, clamp(h * 11, 0, 1));

    // Shortest-angle heading interpolation
    let dh = targetHdg - this._hdg;
    if (dh > 180) dh -= 360;
    if (dh < -180) dh += 360;
    this._hdg = ((this._hdg + dh * clamp(h * 10, 0, 1)) % 360 + 360) % 360;

    // Altimeter smoothing (hands glide like a real aneroid movement)
    const targetAlt = resolveAltFt(state);
    this._alt = lerp(this._alt, targetAlt, clamp(h * 6, 0, 1));
    if (Math.abs(targetAlt - this._alt) < 0.5) this._alt = targetAlt;

    // Odometer accumulation
    if (typeof state.odometerMi === 'number' && isFinite(state.odometerMi)) {
      this._odometerMi = state.odometerMi;
    } else if (mode === 'car') {
      this._odometerMi += (Math.abs(Number(state.speedMph) || 0) * h) / 3600;
    }

    this._shiftPulse += h * 14;
  }

  /**
   * Pre-render static bezels, faces, ticks, numerals & glass reflections once per config.
   */
  _ensureCache(W, H, mode, theme, night, maxCarMph, maxRpmK, avProfile) {
    const key = [
      W, H, mode, theme, night ? 1 : 0,
      maxCarMph, maxRpmK,
      avProfile ? (avProfile.kind + ':' + (avProfile.useMach ? 'M' : 'K')) : ''
    ].join('|');
    if (this._cacheKey === key && this._bgCanvas && this._glassCanvas) return;

    this._cacheKey = key;
    this._bgCanvas = createOffscreen(W, H);
    this._glassCanvas = createOffscreen(W, H);
    const bg = this._bgCanvas.getContext('2d');
    const gl = this._glassCanvas.getContext('2d');

    const layout = mode === 'plane' ? computeAviationLayout(W, H) : computeLayout(W, H);
    this._layout = layout;
    const { c1, c2 } = layout;

    const screwR = Math.max(2.2, H * 0.014);
    if (mode === 'plane') {
      // Outer three-pod avionics binnacle housing
      drawTripleHousing(bg, c1, layout.c3, W, H, night);
      // Recessed flange fasteners at the four housing corners
      const hp = Math.max(4, Math.min(W, H) * 0.030);
      const fx0 = c1.x - c1.r - hp * 0.5, fx1 = layout.c3.x + layout.c3.r + hp * 0.5;
      const fyT = c1.y - c1.r - hp * 0.5, fyB = c1.y + c1.r + hp * 0.5;
      const sr3 = Math.max(1.6, H * 0.011);
      drawScrew(bg, fx0, fyT, sr3, night);
      drawScrew(bg, fx1, fyT, sr3, night);
      drawScrew(bg, fx0, fyB, sr3, night);
      drawScrew(bg, fx1, fyB, sr3, night);
    } else {
      // Outer binocular binnacle housing
      drawBinocularHousing(bg, c1, c2, W, H, mode === 'boat' ? 'marine' : theme, night);

      // Subtle recessed fasteners on housing flange
      const bridgeX = c1.x + c1.r * 0.86;
      drawScrew(bg, bridgeX, c1.y - c1.r * 0.72, screwR, night);
      drawScrew(bg, bridgeX, c1.y + c1.r * 0.78, screwR, night);
    }

    if (mode === 'car') {
      const isPlum = theme === 'plum';
      const isIndy = theme === 'indy';
      const metalStyle = isPlum ? 'plum' : (isIndy ? 'titanium' : 'aluminum');
      const halo = isPlum
        ? { inner: night ? 'rgba(182,102,255,0.22)' : 'rgba(160,92,235,0.10)', outer: night ? 'rgba(168,85,247,0.45)' : 'rgba(140,70,220,0.22)' }
        : { inner: night ? 'rgba(111,160,255,0.16)' : 'rgba(111,160,255,0.06)', outer: night ? 'rgba(90,150,255,0.34)' : 'rgba(90,145,235,0.16)' };

      // Right dial (Tachometer) drawn FIRST so left primary speedo overlaps slightly on top
      const r2In = drawMachinedBezelAndFace(bg, c2.x, c2.y, c2.r, {
        metalStyle,
        faceColorTop: isPlum ? (night ? '#191028' : '#251c36') : (night ? '#111622' : '#1e2430'),
        faceColorBot: isPlum ? '#0a0612' : '#080b12',
        accentHalo: halo,
        night,
        innerGrooves: true
      });
      this._innerR2 = r2In;

      const redStart = maxRpmK >= 10 ? maxRpmK - 1.5 : (maxRpmK >= 8 ? maxRpmK - 1.3 : maxRpmK - 1.0);
      drawDialScale(bg, c2.x, c2.y, r2In, {
        aStart: Math.PI * 0.82,
        aEnd: Math.PI * 2.18,
        minVal: 0,
        maxVal: maxRpmK,
        majorStep: maxRpmK >= 10 ? 2 : 1,
        minorPerMajor: 2,
        numColor: night ? '#e8f1ff' : '#e6eef8',
        tickColor: night ? '#dcebff' : '#d6e2f0',
        minorTickColor: 'rgba(180,200,228,0.42)',
        redlineStartVal: redStart,
        redColor: '#ff3b30',
        night,
        numFontScale: 0.165
      });

      // Tach unit label
      bg.save();
      bg.textAlign = 'center';
      bg.textBaseline = 'middle';
      bg.fillStyle = isPlum ? '#d8b4fe' : '#90b4e8';
      bg.font = `700 ${Math.max(7, Math.round(r2In * 0.115))}px "Segoe UI", system-ui, sans-serif`;
      bg.fillText('RPM', c2.x, c2.y - r2In * 0.25);
      bg.fillStyle = 'rgba(175,198,230,0.68)';
      bg.font = `600 ${Math.max(6, Math.round(r2In * 0.085))}px "Segoe UI", system-ui, sans-serif`;
      bg.fillText('x1000', c2.x, c2.y - r2In * 0.13);
      bg.restore();

      // Left primary dial (Speedometer)
      const r1In = drawMachinedBezelAndFace(bg, c1.x, c1.y, c1.r, {
        metalStyle,
        faceColorTop: isPlum ? (night ? '#1c112d' : '#281e3b') : (night ? '#131926' : '#202735'),
        faceColorBot: isPlum ? '#0a0612' : '#080b12',
        accentHalo: halo,
        night,
        innerGrooves: true
      });
      this._innerR1 = r1In;

      const majorStep = maxCarMph >= 240 ? 40 : 20;
      drawDialScale(bg, c1.x, c1.y, r1In, {
        aStart: Math.PI * 0.80,
        aEnd: Math.PI * 2.20,
        minVal: 0,
        maxVal: maxCarMph,
        majorStep,
        minorPerMajor: 4,
        numColor: night ? '#f2f7ff' : '#eef4fc',
        tickColor: isPlum ? (night ? '#e9d5ff' : '#e2d4f5') : (night ? '#e0eeff' : '#dce7f5'),
        minorTickColor: 'rgba(180,200,228,0.38)',
        redlineStartVal: null,
        night,
        numFontScale: 0.145
      });

      // Speedo brand-free unit badge
      bg.save();
      bg.textAlign = 'center';
      bg.textBaseline = 'middle';
      bg.fillStyle = isPlum ? '#d8b4fe' : '#8cb8f8';
      bg.font = `700 ${Math.max(8, Math.round(r1In * 0.115))}px "Segoe UI", system-ui, sans-serif`;
      bg.fillText('MPH', c1.x, c1.y - r1In * 0.25);
      if (isPlum) {
        bg.fillStyle = 'rgba(216,180,254,0.78)';
        bg.font = `700 ${Math.max(6, Math.round(r1In * 0.072))}px "Segoe UI", system-ui, sans-serif`;
        bg.fillText('SHAKER 1500', c1.x, c1.y - r1In * 0.37);
      }
      bg.restore();

      // Pre-render static glass reflections
      drawGlassLensOverlay(gl, c2.x, c2.y, r2In, night);
      drawGlassLensOverlay(gl, c1.x, c1.y, r1In, night);

    } else if (mode === 'plane') {
      const avHalo = {
        inner: night ? 'rgba(56,214,255,0.14)' : 'rgba(56,189,248,0.05)',
        outer: night ? 'rgba(34,211,238,0.30)' : 'rgba(56,189,248,0.14)'
      };

      // Right dial: Attitude Indicator (Artificial Horizon) bezel
      const r2In = drawMachinedBezelAndFace(bg, c2.x, c2.y, c2.r, {
        metalStyle: 'titanium',
        faceColorTop: '#0d1522',
        faceColorBot: '#060a10',
        accentHalo: avHalo,
        night,
        innerGrooves: false
      });
      this._innerR2 = r2In;

      // Left dial: Airspeed / Mach Indicator
      const r1In = drawMachinedBezelAndFace(bg, c1.x, c1.y, c1.r, {
        metalStyle: 'titanium',
        faceColorTop: night ? '#0e1622' : '#18212e',
        faceColorBot: '#06090f',
        accentHalo: avHalo,
        night,
        innerGrooves: true
      });
      this._innerR1 = r1In;

      const aStart = Math.PI * 0.82, aEnd = Math.PI * 2.18, aSpan = aEnd - aStart;
      // Aviation color-coded speed arcs (white/green/yellow/red Vne)
      const drawArcBand = (t0, t1, col, widthFrac) => {
        bg.beginPath();
        bg.arc(c1.x, c1.y, r1In * 0.89, aStart + t0 * aSpan, aStart + t1 * aSpan);
        bg.strokeStyle = col;
        bg.lineWidth = Math.max(2.5, r1In * widthFrac);
        bg.stroke();
      };
      if (avProfile.useMach) {
        drawArcBand(0.08, 0.72, 'rgba(34,211,238,0.72)', 0.048);
        drawArcBand(0.72, 0.88, 'rgba(251,191,36,0.82)', 0.048);
        drawArcBand(0.88, 1.00, 'rgba(255,68,58,0.92)', 0.056);
        drawDialScale(bg, c1.x, c1.y, r1In, {
          aStart, aEnd,
          minVal: 0,
          maxVal: avProfile.maxMach,
          majorStep: avProfile.majorStep,
          minorPerMajor: 3,
          labelFormatter: (v) => v === 0 ? '0' : (v % 1 === 0 ? String(v) : v.toFixed(1)),
          numColor: night ? '#aef4ff' : '#e6f6ff',
          tickColor: night ? '#9ceeff' : '#d8eefc',
          minorTickColor: 'rgba(150,210,235,0.42)',
          redlineStartVal: avProfile.maxMach * 0.88,
          redColor: '#ff453a',
          night,
          numFontScale: 0.145
        });
      } else {
        drawArcBand(0.18, 0.42, 'rgba(240,248,255,0.65)', 0.042);
        drawArcBand(0.24, 0.76, 'rgba(52,211,153,0.80)', 0.048);
        drawArcBand(0.76, 0.90, 'rgba(251,191,36,0.85)', 0.048);
        drawArcBand(0.90, 1.00, 'rgba(255,68,58,0.92)', 0.056);
        drawDialScale(bg, c1.x, c1.y, r1In, {
          aStart, aEnd,
          minVal: 0,
          maxVal: avProfile.maxKts,
          majorStep: avProfile.majorStep,
          minorPerMajor: 2,
          numColor: night ? '#b8f3ff' : '#edf6ff',
          tickColor: night ? '#a6eeff' : '#dceeff',
          minorTickColor: 'rgba(160,210,235,0.40)',
          redlineStartVal: avProfile.maxKts * 0.90,
          redColor: '#ff453a',
          night,
          numFontScale: 0.140
        });
      }

      bg.save();
      bg.textAlign = 'center';
      bg.textBaseline = 'middle';
      bg.fillStyle = night ? '#5eead4' : '#7dd3fc';
      bg.font = `700 ${Math.max(7, Math.round(r1In * 0.11))}px "Segoe UI", system-ui, sans-serif`;
      bg.fillText(avProfile.useMach ? 'MACH' : 'AIRSPEED', c1.x, c1.y - r1In * 0.28);
      bg.fillStyle = 'rgba(180,224,245,0.75)';
      bg.font = `600 ${Math.max(6, Math.round(r1In * 0.085))}px "Segoe UI", system-ui, sans-serif`;
      bg.fillText(avProfile.useMach ? 'STRAT / ORBIT' : 'KNOTS', c1.x, c1.y - r1In * 0.16);
      bg.restore();

      // Right-most dial: dedicated 3-pointer Altimeter
      const c3 = layout.c3;
      const r3In = drawMachinedBezelAndFace(bg, c3.x, c3.y, c3.r, {
        metalStyle: 'titanium',
        faceColorTop: night ? '#0d1622' : '#17202c',
        faceColorBot: '#05080d',
        accentHalo: avHalo,
        night,
        innerGrooves: true
      });
      this._innerR3 = r3In;
      drawAltimeterFace(bg, c3.x, c3.y, r3In, night, 29.92);
      // Bezel screw rivets (instrument-panel mounting screws at 45 diagonals)
      const rivR = Math.max(1.3, c3.r * 0.040);
      const rivD = (c3.r + r3In) * 0.5;
      for (let k = 0; k < 4; k++) {
        const a = Math.PI * (0.25 + k * 0.5);
        drawScrew(bg, c3.x + Math.cos(a) * rivD, c3.y + Math.sin(a) * rivD, rivR, night);
      }

      drawGlassLensOverlay(gl, c2.x, c2.y, r2In, night);
      drawGlassLensOverlay(gl, c1.x, c1.y, r1In, night);
      drawGlassLensOverlay(gl, c3.x, c3.y, r3In, night);

    } else {
      // MARINE CLUSTER (Offshore Speedboat / Jet Ski / Ships)
      const marHalo = {
        inner: night ? 'rgba(45,212,191,0.16)' : 'rgba(56,189,248,0.06)',
        outer: night ? 'rgba(56,189,248,0.34)' : 'rgba(56,189,248,0.16)'
      };

      // Right dial: Marine RPM + Compass Rose
      const r2In = drawMachinedBezelAndFace(bg, c2.x, c2.y, c2.r, {
        metalStyle: 'chrome',
        faceColorTop: night ? '#08182a' : '#10253c',
        faceColorBot: '#040c16',
        accentHalo: marHalo,
        night,
        innerGrooves: true
      });
      this._innerR2 = r2In;

      drawDialScale(bg, c2.x, c2.y, r2In, {
        aStart: Math.PI * 0.82,
        aEnd: Math.PI * 2.18,
        minVal: 0,
        maxVal: 7,
        majorStep: 1,
        minorPerMajor: 2,
        numColor: night ? '#ccfbf1' : '#e6f6ff',
        tickColor: night ? '#99f6e4' : '#d6f0ff',
        minorTickColor: 'rgba(140,210,235,0.42)',
        redlineStartVal: 5.8,
        redColor: '#ff5247',
        night,
        numFontScale: 0.165
      });

      bg.save();
      bg.textAlign = 'center';
      bg.textBaseline = 'middle';
      bg.fillStyle = '#5eead4';
      bg.font = `700 ${Math.max(7, Math.round(r2In * 0.11))}px "Segoe UI", system-ui, sans-serif`;
      bg.fillText('RPM x1000', c2.x, c2.y - r2In * 0.25);
      bg.restore();

      // Left primary dial: Marine Knots Speedometer
      const r1In = drawMachinedBezelAndFace(bg, c1.x, c1.y, c1.r, {
        metalStyle: 'chrome',
        faceColorTop: night ? '#091b2e' : '#122a44',
        faceColorBot: '#040d18',
        accentHalo: marHalo,
        night,
        innerGrooves: true
      });
      this._innerR1 = r1In;

      drawDialScale(bg, c1.x, c1.y, r1In, {
        aStart: Math.PI * 0.80,
        aEnd: Math.PI * 2.20,
        minVal: 0,
        maxVal: 80,
        majorStep: 10,
        minorPerMajor: 2,
        numColor: night ? '#d5f9ff' : '#eef8ff',
        tickColor: night ? '#7eeeff' : '#d8f0ff',
        minorTickColor: 'rgba(140,210,235,0.42)',
        redlineStartVal: null,
        night,
        numFontScale: 0.15
      });

      bg.save();
      bg.textAlign = 'center';
      bg.textBaseline = 'middle';
      bg.fillStyle = '#67e8f9';
      bg.font = `700 ${Math.max(8, Math.round(r1In * 0.115))}px "Segoe UI", system-ui, sans-serif`;
      bg.fillText('KNOTS', c1.x, c1.y - r1In * 0.25);
      bg.restore();

      drawGlassLensOverlay(gl, c2.x, c2.y, r2In, night);
      drawGlassLensOverlay(gl, c1.x, c1.y, r1In, night);
    }
  }

  /**
   * Render live Artificial Horizon inside the right aviation dial.
   */
  _drawArtificialHorizon(g, cx, cy, innerR, pitchDeg, rollDeg, night) {
    const r = innerR * 0.94;
    g.save();
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.clip();

    // Rotate & translate horizon sphere by roll and pitch
    g.save();
    g.translate(cx, cy);
    g.rotate(-rollDeg * DEG);
    const pxPerDeg = r * 0.025;
    const py = clamp(pitchDeg, -45, 45) * pxPerDeg;
    g.translate(0, py);

    // Sky hemisphere
    const skyG = g.createLinearGradient(0, -r * 2.2, 0, 0);
    skyG.addColorStop(0, night ? '#0a294d' : '#16589e');
    skyG.addColorStop(1, night ? '#1b64a8' : '#3ea0e8');
    g.fillStyle = skyG;
    g.fillRect(-r * 2.2, -r * 2.6, r * 4.4, r * 2.6);

    // Earth hemisphere
    const gndG = g.createLinearGradient(0, 0, 0, r * 2.2);
    gndG.addColorStop(0, night ? '#5e3c1f' : '#8a582c');
    gndG.addColorStop(1, night ? '#2b1a0c' : '#4a2d14');
    g.fillStyle = gndG;
    g.fillRect(-r * 2.2, 0, r * 4.4, r * 2.6);

    // Crisp horizon line
    g.strokeStyle = '#ffffff';
    g.lineWidth = Math.max(1.6, r * 0.026);
    g.beginPath();
    g.moveTo(-r * 2, 0);
    g.lineTo(r * 2, 0);
    g.stroke();

    // Calibrated pitch ladder (±10°, ±20°, ±30°)
    g.strokeStyle = 'rgba(255,255,255,0.88)';
    g.fillStyle = 'rgba(255,255,255,0.88)';
    g.font = `700 ${Math.max(7, Math.round(r * 0.11))}px "Segoe UI", system-ui, sans-serif`;
    g.textBaseline = 'middle';
    for (let deg = -30; deg <= 30; deg += 5) {
      if (deg === 0) continue;
      const yOff = -deg * pxPerDeg;
      const isMajor = (deg % 10) === 0;
      const halfW = isMajor ? r * 0.28 : r * 0.13;
      g.lineWidth = isMajor ? Math.max(1.3, r * 0.02) : Math.max(0.9, r * 0.013);
      g.beginPath();
      g.moveTo(-halfW, yOff);
      g.lineTo(halfW, yOff);
      g.stroke();
      if (isMajor && Math.abs(deg) <= 20) {
        g.textAlign = 'right';
        g.fillText(String(Math.abs(deg)), -halfW - r * 0.05, yOff);
        g.textAlign = 'left';
        g.fillText(String(Math.abs(deg)), halfW + r * 0.05, yOff);
      }
    }
    g.restore();

    // Top roll bank-angle scale (fixed to instrument case)
    const bankTicks = [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60];
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < bankTicks.length; i++) {
      const b = bankTicks[i];
      const ang = -Math.PI * 0.5 + b * DEG;
      const rO = r * 0.96;
      const rI = b === 0 ? r * 0.80 : (Math.abs(b) % 30 === 0 ? r * 0.83 : r * 0.88);
      g.lineWidth = (b === 0 || Math.abs(b) === 30) ? Math.max(1.6, r * 0.024) : Math.max(1.0, r * 0.015);
      g.beginPath();
      g.moveTo(cx + Math.cos(ang) * rI, cy + Math.sin(ang) * rI);
      g.lineTo(cx + Math.cos(ang) * rO, cy + Math.sin(ang) * rO);
      g.stroke();
    }

    // Live roll pointer triangle
    g.save();
    g.translate(cx, cy);
    g.rotate(-rollDeg * DEG);
    g.fillStyle = '#ff9500';
    g.beginPath();
    g.moveTo(0, -r * 0.84);
    g.lineTo(-r * 0.075, -r * 0.71);
    g.lineTo(r * 0.075, -r * 0.71);
    g.closePath();
    g.fill();
    g.restore();

    // Fixed high-contrast orange aircraft reference wings (— v —)
    g.strokeStyle = '#ff9500';
    g.lineWidth = Math.max(2.6, r * 0.045);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // Left wing
    g.beginPath();
    g.moveTo(cx - r * 0.44, cy);
    g.lineTo(cx - r * 0.14, cy);
    g.lineTo(cx - r * 0.14, cy + r * 0.09);
    g.stroke();
    // Right wing
    g.beginPath();
    g.moveTo(cx + r * 0.44, cy);
    g.lineTo(cx + r * 0.14, cy);
    g.lineTo(cx + r * 0.14, cy + r * 0.09);
    g.stroke();
    // Center dot
    g.fillStyle = '#ff9500';
    g.beginPath();
    g.arc(cx, cy, Math.max(2.5, r * 0.045), 0, Math.PI * 2);
    g.fill();

    // Inner depth vignette
    const vig = g.createRadialGradient(cx, cy, r * 0.72, cx, cy, r);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.58)');
    g.fillStyle = vig;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);

    g.restore();
  }

  /**
   * Main per-frame render (< 0.35 ms).
   */
  render(g, W, H, state = {}) {
    const mode = state.mode || 'car';
    const style = String(state.style || '').toLowerCase();
    const theme = style === 'plum_shaker' ? 'plum' : (style === 'indy' ? 'indy' : 'standard');
    const night = Boolean(state.night);
    const maxCarMph = pickCarMaxMph(state.maxMph);
    const maxRpmK = theme === 'indy' ? 12 : (style === 'semi' || style === 'rv' ? 5 : 8);
    const avProfile = mode === 'plane' ? resolveAviationProfile(state) : null;

    this._ensureCache(W, H, mode, theme, night, maxCarMph, maxRpmK, avProfile);

    g.clearRect(0, 0, W, H);
    // 1. Blit pre-rendered machined bezels, faces, ticks & numerals
    g.drawImage(this._bgCanvas, 0, 0);

    const { c1, c2 } = this._layout;
    const r1 = this._innerR1;
    const r2 = this._innerR2;

    if (mode === 'car') {
      const isPlum = theme === 'plum';

      // --- RIGHT DIAL: RPM TACHOMETER ---
      // Bottom mini-LCD inside tach (RPM digital + status)
      const tBoxW = r2 * 0.84, tBoxH = r2 * 0.33;
      const tBoxX = c2.x - tBoxW * 0.5, tBoxY = c2.y + r2 * 0.36;
      drawLcdBox(g, tBoxX, tBoxY, tBoxW, tBoxH, isPlum ? 'rgba(192,132,252,0.45)' : 'rgba(111,160,255,0.40)', night);

      const rpmKVal = clamp(0.75 + this._rpm * (maxRpmK - 0.85), 0.7, maxRpmK);
      const nearRed = this._rpm >= 0.84;

      g.save();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = nearRed ? '#ff645a' : '#e6f1ff';
      g.font = `700 ${Math.max(9, Math.round(tBoxH * 0.52))}px ui-monospace, "Cascadia Mono", monospace`;
      g.fillText(`${Math.round(rpmKVal * 1000)}`, c2.x, tBoxY + tBoxH * 0.48);
      g.restore();

      // Tachometer needle
      const aTach = Math.PI * 0.82 + clamp(rpmKVal / maxRpmK, 0, 1.02) * (Math.PI * 1.36);
      drawTactileNeedle(g, c2.x, c2.y, r2, aTach, {
        bodyColor: isPlum ? '#e040fb' : '#ff3b30',
        coreColor: '#fff5f2',
        glowColor: isPlum ? 'rgba(224,64,251,0.85)' : 'rgba(255,65,54,0.85)',
        night
      });

      // Shift-light jewel LED at top of tach bezel
      const ledX = c2.x, ledY = c2.y - c2.r * 0.945, ledR = Math.max(3.4, r2 * 0.058);
      g.save();
      g.beginPath();
      g.arc(ledX, ledY, ledR * 1.25, 0, Math.PI * 2);
      g.fillStyle = '#141922';
      g.fill();
      if (nearRed) {
        const pulse = 0.75 + 0.25 * Math.sin(this._shiftPulse);
        g.shadowColor = '#ff3b30';
        g.shadowBlur = ledR * 3.8 * pulse;
        g.fillStyle = `rgba(255, 72, 58, ${pulse.toFixed(2)})`;
      } else {
        g.fillStyle = night ? 'rgba(90,28,32,0.85)' : 'rgba(72,26,30,0.85)';
      }
      g.beginPath();
      g.arc(ledX, ledY, ledR, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // --- LEFT DIAL: MPH SPEEDOMETER + LCD (MPH, GEAR, ODO) ---
      const lcdW = r1 * 1.02, lcdH = r1 * 0.52;
      const lcdX = c1.x - lcdW * 0.5, lcdY = c1.y + r1 * 0.29;
      drawLcdBox(g, lcdX, lcdY, lcdW, lcdH, isPlum ? 'rgba(192,132,252,0.52)' : 'rgba(111,160,255,0.46)', night);

      // Digital MPH (left half of LCD)
      const spdInt = Math.round(this._spd);
      g.save();
      g.textAlign = 'right';
      g.textBaseline = 'middle';
      if (night) {
        g.shadowColor = isPlum ? 'rgba(216,180,254,0.65)' : 'rgba(111,160,255,0.65)';
        g.shadowBlur = 5;
      }
      g.fillStyle = '#ffffff';
      g.font = `800 ${Math.max(12, Math.round(lcdH * 0.52))}px ui-monospace, "Cascadia Mono", system-ui, monospace`;
      g.fillText(String(spdInt), lcdX + lcdW * 0.57, lcdY + lcdH * 0.36);

      // Gear badge (right half of LCD)
      const gW = lcdW * 0.28, gH = lcdH * 0.54;
      const gX = lcdX + lcdW * 0.65, gY = lcdY + lcdH * 0.09;
      g.shadowColor = 'transparent';
      roundRectPath(g, gX, gY, gW, gH, Math.max(3, gH * 0.18));
      g.fillStyle = isPlum ? 'rgba(147,51,234,0.34)' : 'rgba(59,130,246,0.28)';
      g.fill();
      g.strokeStyle = isPlum ? '#c084fc' : '#6FA0FF';
      g.lineWidth = Math.max(1.1, gH * 0.05);
      g.stroke();

      const gearTxt = String(state.gear || 'P');
      g.textAlign = 'center';
      g.fillStyle = '#ffffff';
      g.font = `800 ${Math.max(10, Math.round(gH * 0.68))}px "Segoe UI", system-ui, sans-serif`;
      g.fillText(gearTxt, gX + gW * 0.5, gY + gH * 0.54);

      // 6-digit Odometer strip at bottom of LCD
      const odoStr = 'ODO ' + this._odometerMi.toFixed(1).padStart(7, '0');
      g.textAlign = 'center';
      g.fillStyle = isPlum ? '#d8b4fe' : '#9cc4ff';
      g.font = `600 ${Math.max(7, Math.round(lcdH * 0.22))}px ui-monospace, "Cascadia Mono", monospace`;
      g.fillText(odoStr, c1.x, lcdY + lcdH * 0.81);
      g.restore();

      // Surface / Ice warning pill (only when non-road / special)
      if (state.statusTag) {
        const pw = r1 * 0.66, ph = Math.max(12, r1 * 0.16);
        const px = c1.x - pw * 0.5, py = c1.y - r1 * 0.50;
        g.save();
        roundRectPath(g, px, py, pw, ph, ph * 0.45);
        g.fillStyle = state.statusWarn ? 'rgba(220,58,48,0.85)' : 'rgba(18,38,72,0.85)';
        g.fill();
        g.fillStyle = '#ffffff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `700 ${Math.max(7, Math.round(ph * 0.62))}px "Segoe UI", system-ui, sans-serif`;
        g.fillText(String(state.statusTag).toUpperCase(), c1.x, py + ph * 0.52);
        g.restore();
      }

      // Speedometer needle
      if (!Number.isFinite(this._spd) || this._spd < 0) this._spd = 0;
      if (this._spd > maxCarMph * 1.02) this._spd = maxCarMph * 1.02;
      const aSpd = Math.PI * 0.80 + clamp(this._spd / maxCarMph, 0, 1.02) * (Math.PI * 1.40);
      drawTactileNeedle(g, c1.x, c1.y, r1, aSpd, {
        bodyColor: isPlum ? '#d946ef' : '#ff453a',
        coreColor: '#ffffff',
        glowColor: isPlum ? 'rgba(217,70,239,0.85)' : 'rgba(255,69,58,0.85)',
        night
      });

    } else if (mode === 'plane') {
      // --- RIGHT DIAL: LIVE ARTIFICIAL HORIZON + HDG/VSI ---
      this._drawArtificialHorizon(g, c2.x, c2.y, r2, this._pitch, this._roll, night);

      // Compact HDG + VSI OLED strip at bottom of Attitude Indicator
      const hW = r2 * 1.18, hH = r2 * 0.36;
      const hX = c2.x - hW * 0.5, hY = c2.y + r2 * 0.46;
      drawLcdBox(g, hX, hY, hW, hH, 'rgba(56,214,255,0.48)', night);

      const hdgInt = Math.round(this._hdg) % 360;
      const fpm = Math.round(Number(state.climbFpm) || 0);
      const fpmTxt = Math.abs(fpm) >= 1000 ? `${fpm >= 0 ? '+' : ''}${(fpm / 1000).toFixed(1)}k` : `${fpm >= 0 ? '+' : ''}${fpm}`;
      const thrPct = Math.round(clamp(this._rpm, 0, 1) * 100);
      g.save();
      g.textBaseline = 'middle';
      g.font = `700 ${Math.max(7.5, Math.round(hH * 0.36))}px ui-monospace, "Cascadia Mono", monospace`;
      g.textAlign = 'left';
      g.fillStyle = '#7dd3fc';
      g.fillText(`HDG ${String(hdgInt).padStart(3, '0')}°`, hX + hW * 0.07, hY + hH * 0.34);
      g.textAlign = 'right';
      g.fillStyle = fpm >= 0 ? '#5eead4' : '#fbbf24';
      g.fillText(fpmTxt, hX + hW * 0.93, hY + hH * 0.34);

      g.textAlign = 'center';
      g.fillStyle = '#cbd5e1';
      g.font = `600 ${Math.max(7, Math.round(hH * 0.36))}px ui-monospace, "Cascadia Mono", monospace`;
      g.fillText(`THR ${thrPct}% · FPM`, c2.x, hY + hH * 0.77);
      g.restore();

      // --- LEFT DIAL: AIRSPEED / MACH + ALTIMETER LCD ---
      const altFt = Math.max(0, Number(state.altFt) || 0);
      const soundKt = altFt > 36000 ? SPEED_OF_SOUND_KT_STRAT : lerp(SPEED_OF_SOUND_KT_SL, SPEED_OF_SOUND_KT_STRAT, altFt / 36000);
      const mach = this._spd / soundKt;

      const lcdW = r1 * 1.06, lcdH = r1 * 0.50;
      const lcdX = c1.x - lcdW * 0.5, lcdY = c1.y + r1 * 0.29;
      drawLcdBox(g, lcdX, lcdY, lcdW, lcdH, 'rgba(56,214,255,0.48)', night);

      g.save();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (night) {
        g.shadowColor = 'rgba(56,214,255,0.65)';
        g.shadowBlur = 5;
      }
      g.fillStyle = '#ffffff';
      g.font = `800 ${Math.max(11, Math.round(lcdH * 0.44))}px ui-monospace, "Cascadia Mono", monospace`;
      const primarySpdTxt = avProfile.useMach
        ? `M ${mach.toFixed(2)}`
        : `${Math.round(this._spd)} KT`;
      g.fillText(primarySpdTxt, c1.x, lcdY + lcdH * 0.34);

      // Altimeter readout (ft / km in space)
      g.shadowColor = 'transparent';
      let altTxt;
      if (altFt >= 328084) {
        altTxt = `ALT ${(altFt / 3280.84).toFixed(1)} KM`;
      } else {
        altTxt = `ALT ${Math.round(altFt).toLocaleString()} FT`;
      }
      g.fillStyle = '#5eead4';
      g.font = `700 ${Math.max(8, Math.round(lcdH * 0.28))}px ui-monospace, "Cascadia Mono", monospace`;
      g.fillText(altTxt, c1.x, lcdY + lcdH * 0.76);
      g.restore();

      // Warning annunciator (STALL / TAWS / TCAS)
      if (state.stall || state.tawsActive || state.tcasActive) {
        const txt = state.stall ? 'STALL' : (state.tawsActive ? 'TAWS' : 'TCAS');
        const pw = r1 * 0.56, ph = Math.max(12, r1 * 0.16);
        g.save();
        roundRectPath(g, c1.x - pw * 0.5, c1.y - r1 * 0.50, pw, ph, ph * 0.4);
        g.fillStyle = state.stall ? '#dc2626' : '#d97706';
        g.fill();
        g.fillStyle = '#ffffff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `800 ${Math.max(7, Math.round(ph * 0.65))}px "Segoe UI", system-ui, sans-serif`;
        g.fillText(txt, c1.x, c1.y - r1 * 0.50 + ph * 0.52);
        g.restore();
      }

      // Airspeed / Mach needle
      const ratio = avProfile.useMach
        ? clamp(mach / avProfile.maxMach, 0, 1.02)
        : clamp(this._spd / avProfile.maxKts, 0, 1.02);
      const aAir = Math.PI * 0.82 + ratio * (Math.PI * 1.36);
      drawTactileNeedle(g, c1.x, c1.y, r1, aAir, {
        bodyColor: '#f8fafc',
        coreColor: '#38bdf8',
        glowColor: 'rgba(56,214,255,0.85)',
        night
      });

      // --- RIGHT-MOST DIAL: 3-POINTER ANALOG ALTIMETER + DIGITAL READOUT ---
      const c3 = this._layout.c3;
      const r3 = this._innerR3;
      if (c3 && r3 > 0) {
        const alt = Math.max(0, this._alt);
        const TAU = Math.PI * 2;
        const topA = -Math.PI * 0.5;
        const aTen = topA + ((alt % 100000) / 100000) * TAU;
        const aThou = topA + ((alt % 10000) / 10000) * TAU;
        const aHund = topA + ((alt % 1000) / 1000) * TAU;
        // Draw order: 10,000-ft (lowest), 1,000-ft, 100-ft (top), hub
        drawAltimeterHand(g, c3.x, c3.y, r3, aTen, 'tenk', night);
        drawAltimeterHand(g, c3.x, c3.y, r3, aThou, 'thousand', night);
        drawAltimeterHand(g, c3.x, c3.y, r3, aHund, 'hundred', night);
        drawAltimeterHub(g, c3.x, c3.y, r3, night);

        // Digital altitude cutout (lower-left of dial face, crisp & always readable)
        const altShown = Math.max(0, resolveAltFt(state));
        const km = altShown / FT_PER_KM;
        const isOrbit = altShown >= KARMAN_FT;
        const isStrat = !isOrbit && altShown >= 50000;
        const dW = r3 * 0.94, dH = r3 * (isOrbit ? 0.46 : (isStrat ? 0.38 : 0.27));
        const dX = c3.x - dW * 0.5, dY = c3.y + r3 * (isOrbit ? 0.10 : 0.17);
        g.save();
        // keep the cutout inside the dial face
        g.beginPath();
        g.arc(c3.x, c3.y, r3 * 0.985, 0, Math.PI * 2);
        g.clip();
        drawLcdBox(g, dX, dY, dW, dH, isOrbit ? 'rgba(192,132,252,0.62)' : 'rgba(56,214,255,0.52)', night);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const dcx = dX + dW * 0.5;
        const fit = (txt, px, weight, maxW) => {
          let f = px;
          g.font = [weight, f].join(' ') + 'px ui-monospace, "Cascadia Mono", monospace';
          while (f > 5 && g.measureText(txt).width > maxW) {
            f -= 0.5;
            g.font = [weight, f].join(' ') + 'px ui-monospace, "Cascadia Mono", monospace';
          }
        };
        if (night) {
          g.shadowColor = isOrbit ? 'rgba(192,132,252,0.7)' : 'rgba(56,214,255,0.6)';
          g.shadowBlur = 4;
        }
        if (isOrbit) {
          // Header row: ORBITAL / SPACE badge
          g.shadowColor = 'transparent';
          const bTxt = altShown < 2000000 ? 'ORBITAL' : 'SPACE';
          const bW = dW * 0.62, bH = dH * 0.27;
          roundRectPath(g, dcx - bW * 0.5, dY + dH * 0.05, bW, bH, bH * 0.45);
          g.fillStyle = 'rgba(109,40,217,0.90)';
          g.fill();
          g.fillStyle = '#ffffff';
          g.font = '800 ' + Math.max(5, Math.round(bH * 0.66)) + 'px "Segoe UI", system-ui, sans-serif';
          g.fillText(bTxt, dcx, dY + dH * 0.05 + bH * 0.56);
          const main = km.toFixed(1) + ' KM';
          fit(main, Math.max(8, dH * 0.34), 800, dW * 0.88);
          g.fillStyle = '#ffffff';
          g.fillText(main, dcx, dY + dH * 0.54);
          const sub = commaInt(altShown) + ' FT';
          fit(sub, Math.max(6, dH * 0.22), 700, dW * 0.88);
          g.fillStyle = '#d8b4fe';
          g.fillText(sub, dcx, dY + dH * 0.83);
        } else if (isStrat) {
          const main = commaInt(altShown) + ' FT';
          fit(main, Math.max(8, dH * 0.40), 800, dW * 0.88);
          g.fillStyle = '#ffffff';
          g.fillText(main, dcx, dY + dH * 0.30);
          g.shadowColor = 'transparent';
          const sub = km.toFixed(1) + ' KM';
          fit(sub, Math.max(6, dH * 0.28), 700, dW * 0.88);
          g.fillStyle = '#5eead4';
          g.fillText(sub, dcx, dY + dH * 0.73);
        } else {
          const main = commaInt(altShown) + ' FT';
          fit(main, Math.max(8, dH * 0.56), 800, dW * 0.88);
          g.fillStyle = '#ffffff';
          g.fillText(main, dcx, dY + dH * 0.53);
        }
        g.restore();
      }

    } else {
      // --- MARINE MODE ---
      // Right dial: Marine RPM + Live Rotating Compass Rose / Depth LCD
      const mW = r2 * 1.00, mH = r2 * 0.44;
      const mX = c2.x - mW * 0.5, mY = c2.y + r2 * 0.33;
      drawLcdBox(g, mX, mY, mW, mH, 'rgba(45,212,191,0.48)', night);

      const hdgInt = Math.round(this._hdg) % 360;
      const card = headingToCardinal(hdgInt);
      const depthTxt = state.depthFt != null
        ? `DEP ${Math.round(state.depthFt)} FT`
        : (state.onWater ? 'OPEN SEA' : 'COASTAL');

      g.save();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#5eead4';
      g.font = `800 ${Math.max(9, Math.round(mH * 0.42))}px ui-monospace, "Cascadia Mono", monospace`;
      g.fillText(`${card} ${String(hdgInt).padStart(3, '0')}°`, c2.x, mY + mH * 0.34);
      g.fillStyle = '#bae6fd';
      g.font = `700 ${Math.max(7, Math.round(mH * 0.30))}px ui-monospace, "Cascadia Mono", monospace`;
      g.fillText(depthTxt, c2.x, mY + mH * 0.76);
      g.restore();

      const marRpmK = clamp(0.7 + this._rpm * 5.8, 0.7, 7.0);
      const aMarRpm = Math.PI * 0.82 + clamp(marRpmK / 7.0, 0, 1.02) * (Math.PI * 1.36);
      drawTactileNeedle(g, c2.x, c2.y, r2, aMarRpm, {
        bodyColor: '#ff6b4a',
        coreColor: '#fff5eb',
        glowColor: 'rgba(255,107,74,0.85)',
        night
      });

      // Left dial: Marine Knots Speedometer + Digital KTS/MPH LCD
      const kW = r1 * 1.04, kH = r1 * 0.48;
      const kX = c1.x - kW * 0.5, kY = c1.y + r1 * 0.30;
      drawLcdBox(g, kX, kY, kW, kH, 'rgba(56,189,248,0.48)', night);

      const ktsInt = Math.round(this._spd);
      const mphEq = Math.round(this._spd * (MPS_PER_KT / MPS_PER_MPH));
      g.save();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      if (night) {
        g.shadowColor = 'rgba(56,189,248,0.65)';
        g.shadowBlur = 5;
      }
      g.fillStyle = '#ffffff';
      g.font = `800 ${Math.max(12, Math.round(kH * 0.48))}px ui-monospace, "Cascadia Mono", monospace`;
      g.fillText(`${ktsInt} KT`, c1.x, kY + kH * 0.36);
      g.shadowColor = 'transparent';
      g.fillStyle = '#7dd3fc';
      g.font = `700 ${Math.max(7, Math.round(kH * 0.24))}px ui-monospace, "Cascadia Mono", monospace`;
      g.fillText(`${mphEq} MPH · ${Math.round(this._rpm * 100)}% THR`, c1.x, kY + kH * 0.78);
      g.restore();

      const aKts = Math.PI * 0.80 + clamp(this._spd / 80, 0, 1.02) * (Math.PI * 1.40);
      drawTactileNeedle(g, c1.x, c1.y, r1, aKts, {
        bodyColor: '#38bdf8',
        coreColor: '#ffffff',
        glowColor: 'rgba(56,189,248,0.85)',
        night
      });
    }

    // 2. Composite anti-reflective glass lens sheen OVER needles
    g.drawImage(this._glassCanvas, 0, 0);
  }

  /**
   * 1-line drop-in helper for Lucian's p113_hud_sandbox.js drawSpeedo().
   */
  drawFromLiveGlobals(canvas, dt) {
    if (!canvas) return false;
    const g = canvas.getContext('2d');
    if (!g) return false;

    const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    const stepDt = dt != null ? dt : (this._lastTimeMs ? clamp((now - this._lastTimeMs) / 1000, 0.004, 0.08) : 0.016);
    this._lastTimeMs = now;

    const _SKY = (typeof window !== 'undefined' && window.SKY) || null;
    const P102 = (typeof window !== 'undefined' && window.P102) || null;
    const P107 = (typeof window !== 'undefined' && window.P107) || null;
    const P111 = (typeof window !== 'undefined' && window.P111) || null;
    const P113_PHYS = (typeof window !== 'undefined' && window.P113_PHYS) || null;
    const P115 = (typeof window !== 'undefined' && window.P115) || null;

    const v = (P107 && P107.VEHICLES && P102 && P107.VEHICLES[P102.veh]) || { kind: 'car', mph: 140, style: 'sedan' };
    const mode = v.kind === 'plane' ? 'plane' : (v.kind === 'boat' ? 'boat' : 'car');
    const spdMps = Math.abs((P102 && P102.spd) || 0);
    const mph = spdMps / MPS_PER_MPH;
    const kts = spdMps / MPS_PER_KT;
    const maxSpd = Math.max(20, v.mph || 140);
    const gearNum = (P107 && P107.gear) || 1;

    let rpmRatio = 0.12;
    if (mode === 'plane' && P115 && P115.flight) {
      rpmRatio = clamp(P115.flight.throttle || 0, 0.06, 1.0);
    } else if (mode === 'boat') {
      rpmRatio = clamp(mph / Math.max(25, maxSpd), 0.10, 1.0);
    } else {
      const gearMax = maxSpd * (gearNum / 6);
      const gearMin = maxSpd * ((gearNum - 1) / 6) * 0.78;
      rpmRatio = mph < 1 ? 0.10 : clamp((mph - gearMin) / Math.max(12, gearMax - gearMin), 0.10, 1.0);
    }

    const gearTxt = ((P102 && P102.spd) || 0) < -0.4 ? 'R' : (mph < 0.8 ? 'P' : String(gearNum));
    const sunAlt = _SKY && typeof _SKY.sunAlt === 'number' ? _SKY.sunAlt : 25;
    const night = sunAlt < -2;

    let statusTag = null;
    let statusWarn = false;
    if (P113_PHYS && P113_PHYS.iceMode) {
      statusTag = 'ICE MODE'; statusWarn = false;
    } else if (P107 && P107.surface && P107.surface !== 'Road') {
      statusTag = P107.surface;
    }

    const fl = (P115 && P115.flight) || {};
    const state = {
      mode,
      style: v.style || 'sedan',
      maxMph: maxSpd,
      speedMph: mph,
      speedKts: kts,
      rpmRatio,
      throttle: fl.throttle != null ? fl.throttle : rpmRatio,
      gear: gearTxt,
      altFt: fl.altFt != null ? fl.altFt : (fl.altM != null ? fl.altM * FT_PER_M : 0),
      climbFpm: fl.climbFpm || 0,
      pitchDeg: fl.pitchDeg || 0,
      rollDeg: fl.rollDeg || 0,
      headingDeg: (_SKY && typeof _SKY.az === 'number') ? _SKY.az : 0,
      stall: Boolean(fl.stall),
      tawsActive: Boolean(fl.tawsActive),
      tcasActive: Boolean(fl.tcasActive),
      onWater: Boolean(P111 && P111.onWater),
      depthFt: (P111 && typeof P111.depthFt === 'number') ? P111.depthFt : null,
      statusTag,
      statusWarn,
      night
    };

    this.update(stepDt, state);
    this.render(g, canvas.width, canvas.height, state);
    return true;
  }
}

function createCluster(options) {
  return new HudGaugeCluster(options);
}

let _defaultCluster = null;

function getDefaultCluster() {
  if (!_defaultCluster) _defaultCluster = new HudGaugeCluster();
  return _defaultCluster;
}

/**
 * Drop-in 1-line call for p113_hud_sandbox.js:
 *   if (window.BethHudGauges) { window.BethHudGauges.drawFromLiveGlobals(cv); return; }
 */
function drawFromLiveGlobals(canvas, dt) {
  return getDefaultCluster().drawFromLiveGlobals(canvas, dt);
}

/**
 * Optional responsive sizing helper: upgrades #p113speedo to ideal binocular aspect ratio
 * (264x144 desktop, 196x108 mobile <= 640px) without overlapping bottom-left touch controls.
 */
function applyResponsiveStyle(wrapEl, canvasEl) {
  if (!canvasEl) return;
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 640;
  const cssW = isMobile ? 196 : 264;
  const cssH = isMobile ? 108 : 144;
  const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 2);
  canvasEl.style.width = cssW + 'px';
  canvasEl.style.height = cssH + 'px';
  const bw = Math.round(cssW * dpr);
  const bh = Math.round(cssH * dpr);
  if (canvasEl.width !== bw || canvasEl.height !== bh) {
    canvasEl.width = bw;
    canvasEl.height = bh;
  }
  if (wrapEl) {
    /* Wave 14N: don't snap a user-moved speedometer back to its default corner every frame
       (that reset left/bottom while drag set top, which stretched the box instead of moving it). */
    var _cfg = window.P135 && P135.layout && P135.layout.speedo;
    var _userMoved = !!(_cfg && _cfg.left != null && _cfg.top != null);
    if (!_userMoved) {
      wrapEl.style.left = isMobile ? '8px' : '14px';
      wrapEl.style.bottom = isMobile ? '108px' : '146px';
      wrapEl.style.top = 'auto';
    } else {
      wrapEl.style.bottom = 'auto';
      wrapEl.style.right = 'auto';
    }
  }
}


  root.BethHudGauges = {
    VERSION: VERSION,
    userData: userData,
    HudGaugeCluster: HudGaugeCluster,
    createCluster: createCluster,
    getDefaultCluster: getDefaultCluster,
    drawFromLiveGlobals: drawFromLiveGlobals,
    applyResponsiveStyle: applyResponsiveStyle
  };
})(typeof window !== 'undefined' ? window : globalThis);
