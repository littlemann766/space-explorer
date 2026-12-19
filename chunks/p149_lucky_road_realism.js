/* ============================================================================
 * LuckyRoadGroundRealismPack v1.0.0
 * Photorealistic Road & Ground PBR + Day/Night Tone + Embankment Skirts
 * Standalone IIFE exposing window.LuckyRoadGroundRealismPack (Three.js r160+)
 * Zero external network fetches — 100% procedural 1024x1024 PBR CanvasTextures.
 * ============================================================================ */
(function (root) {
  'use strict';

  var VERSION = '1.0.0';
  var TEXTURE_CACHE = {};
  var MATERIAL_CACHE = {};
  var REGISTERED_MATERIALS = [];

  /* --------------------------------------------------------------------------
   * 1. Deterministic PRNG & Seamless Periodic 2D Value / fBm Noise
   * -------------------------------------------------------------------------- */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash2i(ix, iy, seed) {
    var h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function smoothstep(edge0, edge1, x) {
    var t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function clampByte(v) {
    var n = Math.round(v);
    return n < 0 ? 0 : n > 255 ? 255 : n;
  }

  /* Toroidally periodic 2D value noise on [0, 1) x [0, 1) with integer period */
  function periodicNoise2D(u, v, period, seed) {
    var x = u * period;
    var y = v * period;
    var ix0 = Math.floor(x);
    var iy0 = Math.floor(y);
    var fx = x - ix0;
    var fy = y - iy0;
    var sx = fx * fx * (3 - 2 * fx);
    var sy = fy * fy * (3 - 2 * fy);
    var p = period | 0;
    var x0 = ((ix0 % p) + p) % p;
    var y0 = ((iy0 % p) + p) % p;
    var x1 = (x0 + 1) % p;
    var y1 = (y0 + 1) % p;
    var n00 = hash2i(x0, y0, seed);
    var n10 = hash2i(x1, y0, seed);
    var n01 = hash2i(x0, y1, seed);
    var n11 = hash2i(x1, y1, seed);
    var nx0 = n00 + (n10 - n00) * sx;
    var nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  }

  function periodicFbm(u, v, basePeriod, octaves, seed) {
    var sum = 0;
    var amp = 0.5;
    var norm = 0;
    var p = basePeriod;
    for (var o = 0; o < octaves; o++) {
      sum += amp * periodicNoise2D(u, v, p, seed + o * 1013);
      norm += amp;
      amp *= 0.5;
      p *= 2;
    }
    return sum / norm;
  }

  /* --------------------------------------------------------------------------
   * 2. Canvas & Three.js Texture Helpers (with DOM-less Node Fallback)
   * -------------------------------------------------------------------------- */
  function canCreateCanvas() {
    return typeof document !== 'undefined' && typeof document.createElement === 'function';
  }

  function makeCanvas(w, h) {
    if (!canCreateCanvas()) return null;
    var cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    return cv;
  }

  function wrapCanvasTexture(THREE, cv, opts) {
    if (!cv || !THREE || !THREE.CanvasTexture) return null;
    opts = opts || {};
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (opts.repeatU != null || opts.repeatV != null) {
      tex.repeat.set(opts.repeatU != null ? opts.repeatU : 1, opts.repeatV != null ? opts.repeatV : 1);
    }
    if (opts.isColor) {
      if (THREE.SRGBColorSpace !== undefined) {
        tex.colorSpace = THREE.SRGBColorSpace;
      } else if (THREE.sRGBEncoding !== undefined) {
        tex.encoding = THREE.sRGBEncoding;
      }
    }
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = opts.anisotropy != null ? opts.anisotropy : 8;
    tex.needsUpdate = true;
    return tex;
  }

  function registerMaterial(mat) {
    if (!mat) return;
    if (REGISTERED_MATERIALS.indexOf(mat) === -1) {
      REGISTERED_MATERIALS.push(mat);
    }
  }

  /* --------------------------------------------------------------------------
   * 3. Road Class Normalization & Procedural 1024x1024 Asphalt / Gravel PBR
   * -------------------------------------------------------------------------- */
  function normalizeRoadClass(roadClass) {
    var s = String(roadClass || 'primary').toLowerCase().trim();
    if (s === 'motorway' || s === 'freeway' || s === 'interstate' || s === 'expressway' || s === 'trunk' || s === 'highway') {
      return 'motorway';
    }
    if (s === 'primary' || s === 'arterial' || s === 'major') return 'primary';
    if (s === 'secondary' || s === 'collector') return 'secondary';
    if (s === 'tertiary') return 'tertiary';
    if (s === 'residential' || s === 'living_street' || s === 'local' || s === 'neighborhood') return 'residential';
    if (s === 'service' || s === 'parking' || s === 'driveway' || s === 'alley') return 'service';
    if (s === 'gravel' || s === 'unpaved' || s === 'compacted' || s === 'fine_gravel') return 'gravel';
    if (s === 'dirt' || s === 'track' || s === 'earth' || s === 'mud' || s === 'sand') return 'dirt';
    return 'primary';
  }

  function generateRoadTextureSet(THREE, normClass, showMarkings, opts) {
    var texKey = 'road:' + normClass + ':' + (showMarkings ? 'm1' : 'm0');
    if (TEXTURE_CACHE[texKey]) return TEXTURE_CACHE[texKey];
    if (!canCreateCanvas()) {
      return { map: null, bumpMap: null, roughnessMap: null };
    }

    var SIZE = 1024;
    var albedoCv = makeCanvas(SIZE, SIZE);
    var bumpCv = makeCanvas(SIZE, SIZE);
    var roughCv = makeCanvas(SIZE, SIZE);
    var aCtx = albedoCv.getContext('2d');
    var bCtx = bumpCv.getContext('2d');
    var rCtx = roughCv.getContext('2d');

    var aImg = aCtx.createImageData(SIZE, SIZE);
    var bImg = bCtx.createImageData(SIZE, SIZE);
    var rImg = rCtx.createImageData(SIZE, SIZE);
    var aData = aImg.data;
    var bData = bImg.data;
    var rData = rImg.data;

    var isGravel = normClass === 'gravel';
    var isDirt = normClass === 'dirt';
    var isUnpaved = isGravel || isDirt;

    /* Base charcoal asphalt palette (matte, weathered, zero blue-ice tint) */
    var baseRGB;
    if (normClass === 'motorway') baseRGB = [40, 41, 43];
    else if (normClass === 'primary') baseRGB = [44, 45, 47];
    else if (normClass === 'secondary') baseRGB = [47, 48, 50];
    else if (normClass === 'tertiary') baseRGB = [52, 53, 55];
    else if (normClass === 'residential') baseRGB = [56, 57, 58];
    else if (normClass === 'service') baseRGB = [62, 62, 61];
    else if (isGravel) baseRGB = [108, 103, 94];
    else baseRGB = [96, 78, 58]; /* dirt */

    /* Wheel track lateral centers (in U = 0..1 across road width) */
    var tracks;
    if (normClass === 'motorway') {
      tracks = [0.14, 0.25, 0.44, 0.56, 0.75, 0.86];
    } else if (normClass === 'primary' || normClass === 'secondary') {
      tracks = [0.21, 0.35, 0.65, 0.79];
    } else if (normClass === 'tertiary' || normClass === 'residential') {
      tracks = [0.24, 0.38, 0.62, 0.76];
    } else if (isUnpaved) {
      tracks = [0.30, 0.70];
    } else {
      tracks = [0.32, 0.68];
    }

    var seedBase = 1701 + normClass.charCodeAt(0) * 97 + normClass.charCodeAt(normClass.length - 1) * 31;

    for (var y = 0; y < SIZE; y++) {
      var v = y / SIZE;
      /* Longitudinal variation along travel direction for tire wear & patches */
      var vLong = periodicNoise2D(0.37, v, 8, seedBase + 17);

      for (var x = 0; x < SIZE; x++) {
        var u = x / SIZE;
        var idx = (y * SIZE + x) * 4;

        /* Multi-scale seamless mineral aggregate & weathering */
        var macro = periodicFbm(u, v, 6, 3, seedBase + 101);       /* broad sun/wear patches */
        var med = periodicFbm(u, v, 24, 2, seedBase + 307);        /* medium aggregate variation */
        var fine = hash2i(x, y, seedBase + 701);                   /* pixel-scale mineral grit */
        var micro2 = hash2i(x >> 1, y >> 1, seedBase + 919);       /* 2px stone flecks */

        /* Edge dust / shoulder weathering near u=0 and u=1 */
        var edgeDist = Math.min(u, 1 - u);
        var edgeDust = Math.pow(1 - smoothstep(0.0, 0.085, edgeDist), 1.6);

        /* Dual tire-wear wheel tracks */
        var wear = 0;
        for (var ti = 0; ti < tracks.length; ti++) {
          var du = u - tracks[ti];
          var sigma = isUnpaved ? 0.055 : 0.042;
          var w = Math.exp(-(du * du) / (2 * sigma * sigma));
          if (w > wear) wear = w;
        }
        wear *= (0.78 + 0.22 * vLong);

        var r, g, b, bumpVal, roughVal;

        if (isUnpaved) {
          /* Crushed gravel / packed dirt with stone flecks and wheel ruts */
          var pebble = Math.pow(micro2, 2.2) * 0.65 + fine * 0.35;
          var darkPebble = fine < 0.16 ? -18 : (fine > 0.86 ? 20 : 0);
          var rutShade = 1.0 - wear * (isDirt ? 0.20 : 0.13);
          var patch = 0.84 + macro * 0.32;

          r = (baseRGB[0] * patch + (med - 0.5) * 24 + (pebble - 0.4) * 26 + darkPebble) * rutShade;
          g = (baseRGB[1] * patch + (med - 0.5) * 22 + (pebble - 0.4) * 24 + darkPebble * 0.95) * rutShade;
          b = (baseRGB[2] * patch + (med - 0.5) * 18 + (pebble - 0.4) * 20 + darkPebble * 0.9) * rutShade;

          /* Slightly grassier/dustier fringe at outer edges of unpaved tracks */
          if (edgeDust > 0.02) {
            r = lerp(r, 76, edgeDust * 0.32);
            g = lerp(g, 82, edgeDust * 0.35);
            b = lerp(b, 56, edgeDust * 0.32);
          }

          bumpVal = 128 + (pebble - 0.45) * 110 + (med - 0.5) * 54 - wear * 28;
          roughVal = 242 + (fine - 0.5) * 14 - wear * 6; /* ~0.94..0.99 */
        } else {
          /* Weathered matte charcoal asphalt */
          var patchMul = 0.86 + macro * 0.28;
          /* Subtle quartz / light limestone mineral aggregate specks */
          var speck = (fine > 0.89 ? 20 : (fine < 0.12 ? -12 : (fine - 0.5) * 14)) + (micro2 - 0.5) * 10;
          /* Wheel tracks: slightly darker rubber/oil polish, still strictly matte */
          var tireDark = 1.0 - wear * 0.18;

          r = (baseRGB[0] * patchMul + (med - 0.5) * 12 + speck) * tireDark;
          g = (baseRGB[1] * patchMul + (med - 0.5) * 12 + speck) * tireDark;
          b = (baseRGB[2] * patchMul + (med - 0.5) * 11 + speck * 0.96) * tireDark;

          /* Warm dusty mineral grit along road edges */
          if (edgeDust > 0.01) {
            r = lerp(r, 78 + (med - 0.5) * 18, edgeDust * 0.42);
            g = lerp(g, 76 + (med - 0.5) * 16, edgeDust * 0.40);
            b = lerp(b, 70 + (med - 0.5) * 14, edgeDust * 0.38);
          }

          /* High-frequency aggregate bump + subtle wheel-track compression */
          bumpVal = 128 + (fine - 0.5) * 62 + (micro2 - 0.5) * 34 + (med - 0.5) * 26 - wear * 10;
          /* Roughness kept strictly matte: 0.91..0.985 (232..251) so mat.roughness * map = 0.88..0.94 */
          roughVal = 244 + (fine - 0.5) * 12 + (macro - 0.5) * 10 - wear * 8 + edgeDust * 7;
        }

        aData[idx] = clampByte(r);
        aData[idx + 1] = clampByte(g);
        aData[idx + 2] = clampByte(b);
        aData[idx + 3] = 255;

        var bv = clampByte(bumpVal);
        bData[idx] = bv;
        bData[idx + 1] = bv;
        bData[idx + 2] = bv;
        bData[idx + 3] = 255;

        var rv = clampByte(clamp(roughVal, 224, 253));
        rData[idx] = rv;
        rData[idx + 1] = rv;
        rData[idx + 2] = rv;
        rData[idx + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    /* Subtle sealed tar cracks & patched asphalt seams on paved roads */
    if (!isUnpaved) {
      var rnd = mulberry32(seedBase + 4099);
      var crackCount = normClass === 'motorway' ? 5 : (normClass === 'residential' || normClass === 'service' ? 12 : 8);

      /* Subtle asphalt patch rectangles on worn/residential/service roads */
      if (normClass === 'residential' || normClass === 'service' || normClass === 'secondary') {
        var patchCnt = normClass === 'service' ? 4 : 2;
        for (var pi = 0; pi < patchCnt; pi++) {
          var px = (0.14 + rnd() * 0.62) * SIZE;
          var py = (0.08 + rnd() * 0.76) * SIZE;
          var pw = (0.08 + rnd() * 0.14) * SIZE;
          var ph = (0.08 + rnd() * 0.18) * SIZE;
          aCtx.fillStyle = 'rgba(28, 29, 31, 0.24)';
          aCtx.fillRect(px, py, pw, ph);
          aCtx.strokeStyle = 'rgba(18, 18, 20, 0.42)';
          aCtx.lineWidth = 2.5;
          aCtx.strokeRect(px, py, pw, ph);
          rCtx.fillStyle = 'rgba(232, 232, 232, 0.35)';
          rCtx.fillRect(px, py, pw, ph);
        }
      }

      /* Organic meandering tar-sealed cracks */
      for (var ci = 0; ci < crackCount; ci++) {
        var cx = (0.08 + rnd() * 0.84) * SIZE;
        var cy = rnd() * SIZE;
        var steps = 14 + Math.floor(rnd() * 18);
        var ang = rnd() * Math.PI * 2;
        var pts = [[cx, cy]];
        for (var si = 0; si < steps; si++) {
          ang += (rnd() - 0.5) * 0.85;
          var stepLen = 8 + rnd() * 16;
          cx += Math.cos(ang) * stepLen;
          cy += Math.sin(ang) * stepLen;
          pts.push([cx, cy]);
        }

        /* Draw wrapped across vertical tile boundary so seams stay invisible */
        var offsets = [0, -SIZE, SIZE];
        for (var oi = 0; oi < offsets.length; oi++) {
          var dyOff = offsets[oi];
          aCtx.beginPath();
          bCtx.beginPath();
          rCtx.beginPath();
          for (var k = 0; k < pts.length; k++) {
            var qx = pts[k][0];
            var qy = pts[k][1] + dyOff;
            if (k === 0) {
              aCtx.moveTo(qx, qy);
              bCtx.moveTo(qx, qy);
              rCtx.moveTo(qx, qy);
            } else {
              aCtx.lineTo(qx, qy);
              bCtx.lineTo(qx, qy);
              rCtx.lineTo(qx, qy);
            }
          }
          aCtx.strokeStyle = 'rgba(16, 16, 18, 0.58)';
          aCtx.lineWidth = 2.0 + rnd() * 1.8;
          aCtx.lineCap = 'round';
          aCtx.stroke();

          bCtx.strokeStyle = 'rgba(72, 72, 72, 0.55)';
          bCtx.lineWidth = 2.2;
          bCtx.stroke();

          /* Sealed tar is slightly smoother than raw stone aggregate, still matte (~0.85) */
          rCtx.strokeStyle = 'rgba(218, 218, 218, 0.65)';
          rCtx.lineWidth = 2.4;
          rCtx.stroke();
        }
      }

      /* Crisp weathered road markings (U across road, V along road) */
      if (showMarkings) {
        drawRoadMarkings(aCtx, rCtx, SIZE, normClass, seedBase + 8191);
      }
    }

    var texOpts = {
      anisotropy: opts && opts.anisotropy != null ? opts.anisotropy : 8,
      repeatU: opts && opts.repeatU != null ? opts.repeatU : 1,
      repeatV: opts && opts.repeatV != null ? opts.repeatV : 1
    };

    var set = {
      map: wrapCanvasTexture(THREE, albedoCv, { isColor: true, anisotropy: texOpts.anisotropy, repeatU: texOpts.repeatU, repeatV: texOpts.repeatV }),
      bumpMap: wrapCanvasTexture(THREE, bumpCv, { isColor: false, anisotropy: texOpts.anisotropy, repeatU: texOpts.repeatU, repeatV: texOpts.repeatV }),
      roughnessMap: wrapCanvasTexture(THREE, roughCv, { isColor: false, anisotropy: texOpts.anisotropy, repeatU: texOpts.repeatU, repeatV: texOpts.repeatV })
    };
    TEXTURE_CACHE[texKey] = set;
    return set;
  }

  function drawRoadMarkings(aCtx, rCtx, SIZE, normClass, seed) {
    var rnd = mulberry32(seed);

    /* Helper: draw a weathered painted stripe along V with subtle asphalt grain showing through */
    function paintLine(uCenter, uWidth, colorRGB, dashed) {
      var x0 = Math.round((uCenter - uWidth * 0.5) * SIZE);
      var w = Math.max(4, Math.round(uWidth * SIZE));
      var alpha = 0.88;

      if (!dashed) {
        aCtx.fillStyle = 'rgba(' + colorRGB[0] + ',' + colorRGB[1] + ',' + colorRGB[2] + ',' + alpha + ')';
        aCtx.fillRect(x0, 0, w, SIZE);
        rCtx.fillStyle = 'rgba(230, 230, 230, 0.72)';
        rCtx.fillRect(x0, 0, w, SIZE);
      } else {
        /* 2 dashes per 1024px tile (~3.75m cycle on BethRoads 7.5m V tile) */
        var dashLen = Math.round(SIZE * 0.24);
        var pitch = Math.round(SIZE * 0.50);
        for (var y = Math.round(SIZE * 0.08); y < SIZE; y += pitch) {
          aCtx.fillStyle = 'rgba(' + colorRGB[0] + ',' + colorRGB[1] + ',' + colorRGB[2] + ',' + alpha + ')';
          aCtx.fillRect(x0, y, w, dashLen);
          rCtx.fillStyle = 'rgba(230, 230, 230, 0.72)';
          rCtx.fillRect(x0, y, w, dashLen);
        }
      }

      /* Subtle asphalt-grain wear specks over paint so lines look real, not digital stickers */
      aCtx.fillStyle = 'rgba(42, 43, 45, 0.36)';
      var speckCount = Math.round(w * 14);
      for (var i = 0; i < speckCount; i++) {
        var sx = x0 + rnd() * w;
        var sy = rnd() * SIZE;
        aCtx.fillRect(sx, sy, 1 + rnd() * 2.2, 1 + rnd() * 2.4);
      }
    }

    var WHITE = [212, 210, 202];
    var YELLOW = [210, 166, 48];

    if (normClass === 'motorway') {
      paintLine(0.048, 0.015, WHITE, false);    /* left solid white edge */
      paintLine(0.082, 0.013, YELLOW, false);   /* median yellow shoulder line */
      paintLine(0.355, 0.013, WHITE, true);     /* lane 1-2 dashed white */
      paintLine(0.645, 0.013, WHITE, true);     /* lane 2-3 dashed white */
      paintLine(0.952, 0.015, WHITE, false);    /* right solid white edge */
    } else if (normClass === 'primary') {
      paintLine(0.052, 0.015, WHITE, false);    /* left edge */
      paintLine(0.486, 0.013, YELLOW, false);   /* double yellow left */
      paintLine(0.514, 0.013, YELLOW, false);   /* double yellow right */
      paintLine(0.948, 0.015, WHITE, false);    /* right edge */
    } else if (normClass === 'secondary') {
      paintLine(0.056, 0.014, WHITE, false);
      paintLine(0.488, 0.012, YELLOW, false);
      paintLine(0.512, 0.012, YELLOW, false);
      paintLine(0.944, 0.014, WHITE, false);
    } else if (normClass === 'tertiary') {
      paintLine(0.060, 0.012, WHITE, false);
      paintLine(0.500, 0.014, YELLOW, true);    /* dashed yellow center */
      paintLine(0.940, 0.012, WHITE, false);
    }
    /* residential & service stay cleanly unmarked (with curb/edge dust & tire wear) */
  }

  /**
   * Build or return cached photorealistic matte road PBR MeshStandardMaterial.
   * @param {object} THREE - Three.js namespace
   * @param {string} roadClass - motorway|trunk|expressway|primary|secondary|tertiary|residential|service|gravel|dirt
   * @param {object} [opts] - { markings, anisotropy, repeatU, repeatV, envMapIntensity, polygonOffset, noCache }
   */
  function getRoadMaterial(THREE, roadClass, opts) {
    if (!THREE) throw new Error('LuckyRoadGroundRealismPack.getRoadMaterial: THREE is required');
    opts = opts || {};
    var normClass = normalizeRoadClass(roadClass);
    var showMarkings = opts.markings !== false && opts.markings !== 'none';
    var isUnpaved = normClass === 'gravel' || normClass === 'dirt';

    var cacheKey = 'roadMat:' + normClass + ':' + (showMarkings ? 'm1' : 'm0') +
      ':po' + (opts.polygonOffset ? '1' : '0') +
      ':ru' + (opts.repeatU || 1) + ':rv' + (opts.repeatV || 1);

    if (!opts.noCache && MATERIAL_CACHE[cacheKey]) {
      return MATERIAL_CACHE[cacheKey];
    }

    var texSet = generateRoadTextureSet(THREE, normClass, showMarkings, opts);
    var baseRough = isUnpaved ? 0.96 : (normClass === 'motorway' ? 0.90 : 0.92);
    var baseEnv = opts.envMapIntensity != null ? opts.envMapIntensity : (isUnpaved ? 0.10 : 0.14);

    var matParams = {
      color: new THREE.Color(1, 1, 1),
      roughness: baseRough,
      metalness: 0.0,
      envMapIntensity: baseEnv,
      side: THREE.FrontSide
    };
    if (texSet.map) matParams.map = texSet.map;
    if (texSet.bumpMap) {
      matParams.bumpMap = texSet.bumpMap;
      matParams.bumpScale = isUnpaved ? 0.085 : 0.042;
    }
    if (texSet.roughnessMap) {
      matParams.roughnessMap = texSet.roughnessMap;
    }
    if (opts.polygonOffset) {
      matParams.polygonOffset = true;
      matParams.polygonOffsetFactor = opts.polygonOffsetFactor != null ? opts.polygonOffsetFactor : -2;
      matParams.polygonOffsetUnits = opts.polygonOffsetUnits != null ? opts.polygonOffsetUnits : -2;
    }

    var mat = new THREE.MeshStandardMaterial(matParams);
    mat.name = 'LuckyRoadMat_' + normClass;
    mat.userData = mat.userData || {};
    mat.userData.luckyRealism = {
      kind: isUnpaved ? 'unpaved_road' : 'asphalt',
      roadClass: normClass,
      dayColor: [1.0, 1.0, 1.0],
      nightColor: isUnpaved ? [0.25, 0.26, 0.28] : [0.30, 0.31, 0.34],
      twilightColor: [0.92, 0.80, 0.72],
      dayRoughness: baseRough,
      nightRoughness: Math.min(0.96, baseRough + 0.02),
      dayEnvMapIntensity: baseEnv,
      nightEnvMapIntensity: 0.035
    };

    registerMaterial(mat);
    if (!opts.noCache) MATERIAL_CACHE[cacheKey] = mat;
    return mat;
  }

  /* --------------------------------------------------------------------------
   * 4. Biome Normalization & Procedural 1024x1024 Ground PBR
   * -------------------------------------------------------------------------- */
  function normalizeBiome(biome) {
    var s = String(biome || 'temperate').toLowerCase().trim();
    if (s === 'grass' || s === 'lawn' || s === 'meadow' || s === 'temperate' || s === 'dayton' || s === 'ohio') return 'temperate';
    if (s === 'urban' || s === 'city' || s === 'suburban' || s === 'park') return 'urban';
    if (s === 'forest' || s === 'woods' || s === 'boreal' || s === 'taiga' || s === 'moss') return 'forest';
    if (s === 'desert' || s === 'sand' || s === 'arid' || s === 'mesa') return 'desert';
    if (s === 'snow' || s === 'ice' || s === 'arctic' || s === 'alpine' || s === 'tundra') return 'snow';
    if (s === 'coastal' || s === 'beach' || s === 'dune') return 'coastal';
    if (s === 'farmland' || s === 'farm' || s === 'field' || s === 'crops') return 'farmland';
    if (s === 'shoulder' || s === 'gravel_shoulder') return 'shoulder';
    if (s === 'embankment' || s === 'earth' || s === 'soil') return 'embankment';
    return 'temperate';
  }

  function generateGroundTextureSet(THREE, normBiome, vertexColorsMode, opts) {
    var texKey = 'ground:' + normBiome + ':vc' + (vertexColorsMode ? '1' : '0');
    if (TEXTURE_CACHE[texKey]) return TEXTURE_CACHE[texKey];
    if (!canCreateCanvas()) {
      return { map: null, bumpMap: null, roughnessMap: null };
    }

    var SIZE = 1024;
    var albedoCv = makeCanvas(SIZE, SIZE);
    var bumpCv = makeCanvas(SIZE, SIZE);
    var roughCv = makeCanvas(SIZE, SIZE);
    var aCtx = albedoCv.getContext('2d');
    var bCtx = bumpCv.getContext('2d');
    var rCtx = roughCv.getContext('2d');

    var aImg = aCtx.createImageData(SIZE, SIZE);
    var bImg = bCtx.createImageData(SIZE, SIZE);
    var rImg = rCtx.createImageData(SIZE, SIZE);
    var aData = aImg.data;
    var bData = bImg.data;
    var rData = rImg.data;

    /* Palette per biome: primary turf/surface, secondary organic patch, soil/accent */
    var pal;
    if (vertexColorsMode) {
      /* Normalized around ~215 luminance with rich organic variation so vertexColors multiply cleanly */
      pal = {
        a: [216, 224, 206],
        b: [184, 196, 168],
        soil: [176, 164, 140],
        dry: [228, 220, 188],
        blades: true,
        bladeColor1: 'rgba(176, 194, 152, 0.34)',
        bladeColor2: 'rgba(232, 236, 206, 0.28)',
        bladeColor3: 'rgba(154, 148, 126, 0.24)'
      };
    } else if (normBiome === 'temperate') {
      pal = {
        a: [78, 102, 54],       /* natural olive-meadow grass */
        b: [56, 78, 38],        /* deeper shaded clover/grass */
        soil: [92, 76, 54],     /* warm earth peeking through */
        dry: [118, 112, 68],    /* dry grass thatch */
        blades: true,
        bladeColor1: 'rgba(54, 78, 34, 0.42)',
        bladeColor2: 'rgba(106, 128, 66, 0.36)',
        bladeColor3: 'rgba(132, 118, 72, 0.28)'
      };
    } else if (normBiome === 'urban') {
      pal = {
        a: [84, 106, 60],
        b: [68, 88, 48],
        soil: [106, 98, 84],
        dry: [122, 118, 86],
        blades: true,
        bladeColor1: 'rgba(62, 84, 42, 0.38)',
        bladeColor2: 'rgba(112, 130, 74, 0.32)',
        bladeColor3: 'rgba(128, 122, 98, 0.22)'
      };
    } else if (normBiome === 'forest') {
      pal = {
        a: [52, 72, 38],
        b: [42, 56, 30],
        soil: [68, 52, 36],
        dry: [92, 74, 46],
        blades: true,
        bladeColor1: 'rgba(38, 54, 26, 0.46)',
        bladeColor2: 'rgba(74, 92, 46, 0.34)',
        bladeColor3: 'rgba(102, 76, 46, 0.36)'
      };
    } else if (normBiome === 'desert') {
      pal = {
        a: [184, 158, 116],
        b: [162, 134, 94],
        soil: [138, 108, 76],
        dry: [204, 180, 136],
        blades: false
      };
    } else if (normBiome === 'snow') {
      pal = {
        a: [208, 214, 222],
        b: [186, 196, 208],
        soil: [168, 178, 190],
        dry: [222, 226, 232],
        blades: false
      };
    } else if (normBiome === 'coastal') {
      pal = {
        a: [158, 146, 114],
        b: [112, 118, 82],
        soil: [134, 120, 92],
        dry: [182, 168, 134],
        blades: true,
        bladeColor1: 'rgba(98, 112, 68, 0.32)',
        bladeColor2: 'rgba(154, 146, 108, 0.30)',
        bladeColor3: 'rgba(176, 162, 126, 0.25)'
      };
    } else if (normBiome === 'farmland') {
      pal = {
        a: [94, 98, 56],
        b: [78, 66, 46],
        soil: [86, 68, 48],
        dry: [128, 116, 74],
        blades: true,
        bladeColor1: 'rgba(72, 82, 42, 0.36)',
        bladeColor2: 'rgba(116, 114, 68, 0.32)',
        bladeColor3: 'rgba(96, 78, 52, 0.30)'
      };
    } else if (normBiome === 'shoulder') {
      /* Dark crushed limestone gravel / weathered asphalt shoulder */
      pal = {
        a: [70, 68, 64],
        b: [54, 53, 51],
        soil: [86, 81, 72],
        dry: [104, 98, 88],
        blades: false
      };
    } else {
      /* embankment: dark natural earth + scattered turf tufts */
      pal = {
        a: [72, 64, 48],
        b: [58, 68, 40],
        soil: [66, 54, 40],
        dry: [96, 86, 62],
        blades: true,
        bladeColor1: 'rgba(54, 68, 36, 0.40)',
        bladeColor2: 'rgba(84, 72, 50, 0.36)',
        bladeColor3: 'rgba(104, 94, 64, 0.28)'
      };
    }

    var seedBase = 5303 + normBiome.charCodeAt(0) * 131 + (vertexColorsMode ? 777 : 0);

    for (var y = 0; y < SIZE; y++) {
      var v = y / SIZE;
      for (var x = 0; x < SIZE; x++) {
        var u = x / SIZE;
        var idx = (y * SIZE + x) * 4;

        /* Multi-scale seamless organic noise — eliminates tiling */
        var nMacro = periodicFbm(u, v, 4, 3, seedBase + 11);
        var nMid = periodicFbm(u, v, 16, 3, seedBase + 223);
        var nPatch = periodicFbm(u + 0.31, v + 0.17, 6, 3, seedBase + 557);
        var nFine = hash2i(x, y, seedBase + 881);
        var nClump = hash2i(x >> 1, y >> 1, seedBase + 1091);

        var tMix = smoothstep(0.28, 0.72, nMacro * 0.65 + nMid * 0.35);
        var r = lerp(pal.a[0], pal.b[0], tMix);
        var g = lerp(pal.a[1], pal.b[1], tMix);
        var b = lerp(pal.a[2], pal.b[2], tMix);

        /* Organic soil / pebble patches */
        var soilMask = smoothstep(0.60, 0.80, nPatch);
        if (soilMask > 0.001) {
          var sm = soilMask * (normBiome === 'shoulder' ? 0.65 : 0.46);
          r = lerp(r, pal.soil[0], sm);
          g = lerp(g, pal.soil[1], sm);
          b = lerp(b, pal.soil[2], sm);
        }

        /* Dry thatch / sunlit highlight wisps */
        var dryMask = smoothstep(0.64, 0.84, 1.0 - nPatch) * smoothstep(0.45, 0.78, nMid);
        if (dryMask > 0.001) {
          var dm = dryMask * 0.38;
          r = lerp(r, pal.dry[0], dm);
          g = lerp(g, pal.dry[1], dm);
          b = lerp(b, pal.dry[2], dm);
        }

        /* Desert ripples or shoulder crushed-stone aggregate */
        var extraBump = 0;
        if (normBiome === 'desert') {
          var ripple = Math.sin((u * 14 + nMacro * 2.5) * Math.PI * 2) * 0.5 + 0.5;
          r += (ripple - 0.5) * 14;
          g += (ripple - 0.5) * 12;
          b += (ripple - 0.5) * 9;
          extraBump = (ripple - 0.5) * 44;
        } else if (normBiome === 'shoulder') {
          var stone = nClump > 0.82 ? 24 : (nClump < 0.18 ? -16 : 0);
          r += stone;
          g += stone * 0.98;
          b += stone * 0.94;
          extraBump = stone * 1.6;
        }

        /* Fine organic grain */
        var grain = (nFine - 0.5) * 18 + (nClump - 0.5) * 14;
        aData[idx] = clampByte(r + grain);
        aData[idx + 1] = clampByte(g + grain);
        aData[idx + 2] = clampByte(b + grain * 0.92);
        aData[idx + 3] = 255;

        var bv = clampByte(128 + (nMid - 0.5) * 56 + (nFine - 0.5) * 48 + (nClump - 0.5) * 32 + extraBump);
        bData[idx] = bv;
        bData[idx + 1] = bv;
        bData[idx + 2] = bv;
        bData[idx + 3] = 255;

        /* Ultra-matte ground roughness: 0.93..0.99 (238..253) */
        var rv = clampByte(245 + (nMid - 0.5) * 12 + (nFine - 0.5) * 8);
        rData[idx] = rv;
        rData[idx + 1] = rv;
        rData[idx + 2] = rv;
        rData[idx + 3] = 255;
      }
    }

    aCtx.putImageData(aImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    /* Layered natural grass blades / clover / organic litter on grassy biomes */
    if (pal.blades) {
      var rnd = mulberry32(seedBase + 9973);
      var bladeCount = normBiome === 'embankment' ? 5200 : 9500;
      var colors = [pal.bladeColor1, pal.bladeColor2, pal.bladeColor3];
      aCtx.lineCap = 'round';
      bCtx.lineCap = 'round';

      for (var bi = 0; bi < bladeCount; bi++) {
        var bx = rnd() * SIZE;
        var by = rnd() * SIZE;
        var len = 5 + rnd() * 11;
        var ang = -Math.PI * 0.5 + (rnd() - 0.5) * 1.9;
        var ex = bx + Math.cos(ang) * len;
        var ey = by + Math.sin(ang) * len;
        var col = colors[bi % 3];
        var lw = 0.8 + rnd() * 1.1;

        /* Wrap across edges for seamless tiling */
        var dxList = [0];
        var dyList = [0];
        if (bx < 16 || ex < 16) dxList.push(SIZE);
        if (bx > SIZE - 16 || ex > SIZE - 16) dxList.push(-SIZE);
        if (by < 16 || ey < 16) dyList.push(SIZE);
        if (by > SIZE - 16 || ey > SIZE - 16) dyList.push(-SIZE);

        aCtx.strokeStyle = col;
        aCtx.lineWidth = lw;
        for (var xi = 0; xi < dxList.length; xi++) {
          for (var yi = 0; yi < dyList.length; yi++) {
            aCtx.beginPath();
            aCtx.moveTo(bx + dxList[xi], by + dyList[yi]);
            aCtx.lineTo(ex + dxList[xi], ey + dyList[yi]);
            aCtx.stroke();
          }
        }

        if ((bi & 3) === 0) {
          bCtx.strokeStyle = (bi & 4) ? 'rgba(182, 182, 182, 0.35)' : 'rgba(92, 92, 92, 0.35)';
          bCtx.lineWidth = lw;
          bCtx.beginPath();
          bCtx.moveTo(bx, by);
          bCtx.lineTo(ex, ey);
          bCtx.stroke();
        }
      }
    }

    var texOpts = {
      anisotropy: opts && opts.anisotropy != null ? opts.anisotropy : 8,
      repeatU: opts && opts.repeatU != null ? opts.repeatU : 1,
      repeatV: opts && opts.repeatV != null ? opts.repeatV : 1
    };

    var set = {
      map: wrapCanvasTexture(THREE, albedoCv, { isColor: true, anisotropy: texOpts.anisotropy, repeatU: texOpts.repeatU, repeatV: texOpts.repeatV }),
      bumpMap: wrapCanvasTexture(THREE, bumpCv, { isColor: false, anisotropy: texOpts.anisotropy, repeatU: texOpts.repeatU, repeatV: texOpts.repeatV }),
      roughnessMap: wrapCanvasTexture(THREE, roughCv, { isColor: false, anisotropy: texOpts.anisotropy, repeatU: texOpts.repeatU, repeatV: texOpts.repeatV })
    };
    TEXTURE_CACHE[texKey] = set;
    return set;
  }

  /**
   * Build or return cached photorealistic matte ground PBR MeshStandardMaterial.
   * @param {object} THREE - Three.js namespace
   * @param {string} biome - temperate|grass|urban|forest|desert|snow|coastal|farmland|shoulder|embankment
   * @param {object} [opts] - { vertexColors, anisotropy, repeatU, repeatV, envMapIntensity, noCache }
   */
  function getGroundMaterial(THREE, biome, opts) {
    if (!THREE) throw new Error('LuckyRoadGroundRealismPack.getGroundMaterial: THREE is required');
    opts = opts || {};
    var normBiome = normalizeBiome(biome);
    var useVC = !!opts.vertexColors;

    var cacheKey = 'groundMat:' + normBiome + ':vc' + (useVC ? '1' : '0') +
      ':ru' + (opts.repeatU || 1) + ':rv' + (opts.repeatV || 1);

    if (!opts.noCache && MATERIAL_CACHE[cacheKey]) {
      return MATERIAL_CACHE[cacheKey];
    }

    var texSet = generateGroundTextureSet(THREE, normBiome, useVC, opts);
    var baseRough = normBiome === 'snow' ? 0.92 : (normBiome === 'shoulder' ? 0.94 : 0.96);
    var baseEnv = opts.envMapIntensity != null ? opts.envMapIntensity : (normBiome === 'snow' ? 0.16 : 0.12);

    var matParams = {
      color: new THREE.Color(1, 1, 1),
      roughness: baseRough,
      metalness: 0.0,
      envMapIntensity: baseEnv,
      vertexColors: useVC,
      side: THREE.FrontSide
    };
    if (texSet.map) matParams.map = texSet.map;
    if (texSet.bumpMap) {
      matParams.bumpMap = texSet.bumpMap;
      matParams.bumpScale = normBiome === 'shoulder' ? 0.075 : (normBiome === 'snow' ? 0.03 : 0.065);
    }
    if (texSet.roughnessMap) {
      matParams.roughnessMap = texSet.roughnessMap;
    }

    var nightCol;
    if (normBiome === 'snow') nightCol = [0.30, 0.33, 0.38];
    else if (normBiome === 'desert') nightCol = [0.24, 0.24, 0.27];
    else if (normBiome === 'shoulder') nightCol = [0.26, 0.27, 0.29];
    else if (normBiome === 'embankment') nightCol = [0.23, 0.25, 0.26];
    else nightCol = [0.24, 0.27, 0.28]; /* realistic dark moonlit grass — ZERO mint-green glow! */

    var mat = new THREE.MeshStandardMaterial(matParams);
    mat.name = 'LuckyGroundMat_' + normBiome + (useVC ? '_VC' : '');
    mat.userData = mat.userData || {};
    mat.userData.luckyRealism = {
      kind: normBiome === 'shoulder' || normBiome === 'embankment' ? normBiome : 'ground',
      biome: normBiome,
      vertexColors: useVC,
      dayColor: [1.0, 1.0, 1.0],
      nightColor: nightCol,
      twilightColor: [0.94, 0.82, 0.72],
      dayRoughness: baseRough,
      nightRoughness: Math.min(0.98, baseRough + 0.01),
      dayEnvMapIntensity: baseEnv,
      nightEnvMapIntensity: 0.03
    };

    registerMaterial(mat);
    if (!opts.noCache) MATERIAL_CACHE[cacheKey] = mat;
    return mat;
  }

  /* --------------------------------------------------------------------------
   * 5. Day / Twilight / Midnight Physically-Grounded Tone Controller
   * -------------------------------------------------------------------------- */
  function applyToneToSingleMaterial(mat, sunAltDeg) {
    if (!mat) return;
    var alt = Number(sunAltDeg);
    if (!isFinite(alt)) alt = 30;

    /* Smooth progression:
       dayFactor:   0 at sunAlt <= -8 deg, 1 at sunAlt >= +12 deg
       goldenBell:  peaks near sunAlt = +3 deg (warm sunset/sunrise tint)
       blueBell:    peaks near sunAlt = -4 deg (cool civil twilight) */
    var dayFactor = smoothstep(-8, 12, alt);
    var nightFactor = 1 - dayFactor;
    var goldenBell = Math.exp(-Math.pow((alt - 3.0) / 5.5, 2));
    var blueBell = Math.exp(-Math.pow((alt + 4.0) / 4.5, 2));

    var meta = mat.userData && mat.userData.luckyRealism;
    var dayCol = meta ? meta.dayColor : [1.0, 1.0, 1.0];
    var nightCol = meta ? meta.nightColor : [0.16, 0.17, 0.20];
    var dayRough = meta ? meta.dayRoughness : (mat.roughness != null ? Math.max(0.88, mat.roughness) : 0.92);
    var nightRough = meta ? meta.nightRoughness : Math.min(0.96, dayRough + 0.02);
    var dayEnv = meta ? meta.dayEnvMapIntensity : 0.13;
    var nightEnv = meta ? meta.nightEnvMapIntensity : 0.035;

    var r = lerp(nightCol[0], dayCol[0], dayFactor);
    var g = lerp(nightCol[1], dayCol[1], dayFactor);
    var b = lerp(nightCol[2], dayCol[2], dayFactor);

    /* Subtle warm golden-hour & cool twilight chromatic shift */
    r *= (1 + goldenBell * 0.08 - blueBell * 0.06);
    g *= (1 - goldenBell * 0.02 - blueBell * 0.02);
    b *= (1 - goldenBell * 0.10 + blueBell * 0.10);

    if (mat.color && typeof mat.color.setRGB === 'function') {
      mat.color.setRGB(clamp(r, 0.05, 1.05), clamp(g, 0.05, 1.05), clamp(b, 0.05, 1.05));
    }

    /* Strictly zero glowing night emissive (fixes P129 mint-green plastic glow!) */
    if (mat.emissive && typeof mat.emissive.setRGB === 'function') {
      mat.emissive.setRGB(0, 0, 0);
      if (mat.emissiveIntensity !== undefined) mat.emissiveIntensity = 0;
    }

    if (mat.roughness !== undefined) {
      mat.roughness = lerp(dayRough, nightRough, nightFactor);
    }
    if (mat.metalness !== undefined) {
      mat.metalness = 0.0;
    }
    if (mat.envMapIntensity !== undefined) {
      mat.envMapIntensity = lerp(dayEnv, nightEnv, nightFactor);
    }
  }

  /**
   * Smoothly adjust material(s) or a THREE.Object3D hierarchy for sun altitude (degrees).
   * @param {THREE.Material|THREE.Material[]|THREE.Object3D} target
   * @param {number} sunAltDeg - Sun altitude in degrees (-90..+90; <= -10 = midnight, >= 12 = full day)
   */
  function updateDayNightTone(target, sunAltDeg) {
    if (!target) return;
    if (Array.isArray(target)) {
      for (var i = 0; i < target.length; i++) updateDayNightTone(target[i], sunAltDeg);
      return;
    }
    if (typeof target.traverse === 'function') {
      target.traverse(function (obj) {
        if (obj && obj.isMesh && obj.material) {
          updateDayNightTone(obj.material, sunAltDeg);
        }
      });
      return;
    }
    applyToneToSingleMaterial(target, sunAltDeg);
  }

  /**
   * Update all cached/created road, ground, shoulder & embankment materials in one call.
   * @param {number} sunAltDeg
   */
  function updateAllDayNightTones(sunAltDeg) {
    for (var i = 0; i < REGISTERED_MATERIALS.length; i++) {
      applyToneToSingleMaterial(REGISTERED_MATERIALS[i], sunAltDeg);
    }
  }

  /* --------------------------------------------------------------------------
   * 6. Road Shoulder & Sloped Embankment Skirt Generator
   * -------------------------------------------------------------------------- */
  function isRoadRibbonMesh(mesh) {
    if (!mesh || !mesh.isMesh || !mesh.geometry) return false;
    if (mesh.userData && (mesh.userData.isEmbankmentSkirt || mesh.userData.skipEmbankmentSkirt)) return false;
    var nm = String(mesh.name || '').toLowerCase();
    if (nm.indexOf('paint') !== -1 || nm.indexOf('curb') !== -1 || nm.indexOf('sidewalk') !== -1 ||
        nm.indexOf('verge') !== -1 || nm.indexOf('skirt') !== -1 || nm.indexOf('shoulder') !== -1 ||
        nm.indexOf('embank') !== -1 || nm.indexOf('stripe') !== -1 || nm.indexOf('marking') !== -1) {
      return false;
    }
    return true;
  }

  function pushQuadBucket(bucket, p0, p1, p2, p3, n0, n1, n2, n3, uv0, uv1, uv2, uv3) {
    var base = bucket.count;
    bucket.pos.push(
      p0[0], p0[1], p0[2],
      p1[0], p1[1], p1[2],
      p2[0], p2[1], p2[2],
      p3[0], p3[1], p3[2]
    );
    bucket.norm.push(
      n0[0], n0[1], n0[2],
      n1[0], n1[1], n1[2],
      n2[0], n2[1], n2[2],
      n3[0], n3[1], n3[2]
    );
    bucket.uv.push(
      uv0[0], uv0[1],
      uv1[0], uv1[1],
      uv2[0], uv2[1],
      uv3[0], uv3[1]
    );
    bucket.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    bucket.count += 4;
  }

  function buildBucketMesh(THREE, bucket, mat, name, renderOrder) {
    if (!bucket.count) return null;
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(bucket.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(bucket.norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(bucket.uv, 2));
    geo.setIndex(bucket.idx);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    var mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.renderOrder = renderOrder;
    mesh.userData.isEmbankmentSkirt = true;
    return mesh;
  }

  /**
   * Ground road edges seamlessly into sloped terrain by extracting outer boundary chains
   * from road ribbon meshes (indexed or non-indexed, including BethRoadsRefined merged asphalt)
   * and generating:
   *   1) Dark crushed-gravel / weathered asphalt shoulder strips
   *   2) Sloped earth/turf embankment skirts tucked cleanly below terrain elevation
   *
   * @param {object} THREE - Three.js namespace
   * @param {THREE.Object3D} roadGroup - Group or Mesh containing road ribbons
   * @param {function} [getElevAt] - Optional (x, z) => terrainY in roadGroup local coordinates
   * @param {object} [opts] - { shoulderWidth, shoulderDrop, skirtWidth, tuckDepth, minDepth, fallbackDepth, attach, weldTolerance }
   * @returns {THREE.Group} skirtGroup
   */
  function addRoadEmbankmentSkirt(THREE, roadGroup, getElevAt, opts) {
    if (!THREE || !roadGroup) return null;
    if (typeof getElevAt === 'object' && getElevAt !== null && opts === undefined) {
      opts = getElevAt;
      getElevAt = null;
    }
    opts = opts || {};

    var shoulderW = opts.shoulderWidth != null ? opts.shoulderWidth : 1.05;
    var shoulderDrop = opts.shoulderDrop != null ? opts.shoulderDrop : 0.06;
    var skirtW = opts.skirtWidth != null ? opts.skirtWidth : 2.8;
    var tuckDepth = opts.tuckDepth != null ? opts.tuckDepth : 0.65;
    var minDepth = opts.minDepth != null ? opts.minDepth : 0.85;
    var fallbackDepth = opts.fallbackDepth != null ? opts.fallbackDepth : 2.4;
    var weldTol = opts.weldTolerance != null ? opts.weldTolerance : 0.03;
    var invWeld = 1.0 / Math.max(1e-4, weldTol);
    var hasElev = typeof getElevAt === 'function';

    /* Remove any previous skirt attached to this roadGroup to avoid duplicates */
    var existing = roadGroup.getObjectByName ? roadGroup.getObjectByName('LuckyRoadEmbankmentSkirt') : null;
    if (existing && existing.parent) existing.parent.remove(existing);

    var targetMeshes = [];
    if (roadGroup.isMesh) {
      if (isRoadRibbonMesh(roadGroup)) targetMeshes.push(roadGroup);
    } else if (typeof roadGroup.traverse === 'function') {
      roadGroup.traverse(function (obj) {
        if (isRoadRibbonMesh(obj)) targetMeshes.push(obj);
      });
    }

    var shoulderBucket = { pos: [], norm: [], uv: [], idx: [], count: 0 };
    var skirtBucket = { pos: [], norm: [], uv: [], idx: [], count: 0 };

    if (roadGroup.updateMatrixWorld) roadGroup.updateMatrixWorld(true);
    var invGroupMat = new THREE.Matrix4();
    if (roadGroup.matrixWorld) invGroupMat.copy(roadGroup.matrixWorld).invert();
    var relMat = new THREE.Matrix4();
    var tmpV = new THREE.Vector3();

    for (var mi = 0; mi < targetMeshes.length; mi++) {
      var mesh = targetMeshes[mi];
      var geo = mesh.geometry;
      var posAttr = geo.getAttribute('position');
      if (!posAttr || posAttr.count < 3) continue;

      var useRel = mesh !== roadGroup && mesh.matrixWorld && roadGroup.matrixWorld;
      if (useRel) relMat.multiplyMatrices(invGroupMat, mesh.matrixWorld);

      /* Step 1: Weld vertices spatially in XZ (crucial for BethRoadsRefined addQuad unshared quads!) */
      var vCount = posAttr.count;
      var vertToWeld = new Int32Array(vCount);
      var weldMap = Object.create(null);
      var weldPts = []; /* [x, y, z, count] */

      for (var vi = 0; vi < vCount; vi++) {
        tmpV.set(posAttr.getX(vi), posAttr.getY(vi), posAttr.getZ(vi));
        if (useRel) tmpV.applyMatrix4(relMat);
        var kx = Math.round(tmpV.x * invWeld);
        var kz = Math.round(tmpV.z * invWeld);
        var key = kx + ',' + kz;
        var wid = weldMap[key];
        if (wid === undefined) {
          wid = weldPts.length;
          weldMap[key] = wid;
          weldPts.push([tmpV.x, tmpV.y, tmpV.z, 1]);
        } else {
          var wp = weldPts[wid];
          wp[0] += tmpV.x;
          wp[1] += tmpV.y;
          wp[2] += tmpV.z;
          wp[3] += 1;
        }
        vertToWeld[vi] = wid;
      }

      for (var wi = 0; wi < weldPts.length; wi++) {
        var c = weldPts[wi][3];
        if (c > 1) {
          weldPts[wi][0] /= c;
          weldPts[wi][1] /= c;
          weldPts[wi][2] /= c;
        }
      }

      /* Step 2: Build undirected edge incidence table across all triangles */
      var idxAttr = geo.getIndex();
      var triCount = idxAttr ? Math.floor(idxAttr.count / 3) : Math.floor(vCount / 3);
      var edgeMap = Object.create(null);

      for (var ti = 0; ti < triCount; ti++) {
        var i0 = idxAttr ? idxAttr.getX(ti * 3) : ti * 3;
        var i1 = idxAttr ? idxAttr.getX(ti * 3 + 1) : ti * 3 + 1;
        var i2 = idxAttr ? idxAttr.getX(ti * 3 + 2) : ti * 3 + 2;
        var w0 = vertToWeld[i0];
        var w1 = vertToWeld[i1];
        var w2 = vertToWeld[i2];
        if (w0 === w1 || w1 === w2 || w2 === w0) continue;

        var triEdges = [
          [w0, w1, w2],
          [w1, w2, w0],
          [w2, w0, w1]
        ];
        for (var ei = 0; ei < 3; ei++) {
          var a = triEdges[ei][0];
          var b = triEdges[ei][1];
          var opp = triEdges[ei][2];
          var lo = a < b ? a : b;
          var hi = a < b ? b : a;
          var eKey = lo + '_' + hi;
          var rec = edgeMap[eKey];
          if (!rec) {
            edgeMap[eKey] = { a: a, b: b, opp: opp, count: 1 };
          } else {
            rec.count++;
          }
        }
      }

      /* Step 3: Collect outer boundary edges & accumulate smooth outward miter normals */
      var boundaryEdges = [];
      var vertOutN = Object.create(null); /* wid -> [nx, nz, count] */

      for (var ek in edgeMap) {
        var eRec = edgeMap[ek];
        if (eRec.count !== 1) continue;

        var pA = weldPts[eRec.a];
        var pB = weldPts[eRec.b];
        var pOpp = weldPts[eRec.opp];
        var dx = pB[0] - pA[0];
        var dz = pB[2] - pA[2];
        var len = Math.hypot(dx, dz);
        if (len < 0.20 || len > 45.0) continue;

        /* Candidate horizontal perpendicular to edge AB */
        var nx = -dz / len;
        var nz = dx / len;

        /* Ensure normal points OUTWARD (away from opposite triangle vertex pOpp) */
        var midX = (pA[0] + pB[0]) * 0.5;
        var midZ = (pA[2] + pB[2]) * 0.5;
        var toOppX = pOpp[0] - midX;
        var toOppZ = pOpp[2] - midZ;
        if (nx * toOppX + nz * toOppZ > 0) {
          nx = -nx;
          nz = -nz;
          /* Flip edge orientation so (a -> b) always has outward normal to its right/left consistently */
          var tmp = eRec.a;
          eRec.a = eRec.b;
          eRec.b = tmp;
        }

        boundaryEdges.push({ a: eRec.a, b: eRec.b, nx: nx, nz: nz, len: len });

        var na = vertOutN[eRec.a];
        if (!na) vertOutN[eRec.a] = [nx, nz, 1];
        else { na[0] += nx; na[1] += nz; na[2] += 1; }

        var nb = vertOutN[eRec.b];
        if (!nb) vertOutN[eRec.b] = [nx, nz, 1];
        else { nb[0] += nx; nb[1] += nz; nb[2] += 1; }
      }

      /* Normalize smoothed vertex outward normals (clamped miter for sharp corners) */
      for (var vk in vertOutN) {
        var vn = vertOutN[vk];
        var vl = Math.hypot(vn[0], vn[1]);
        if (vl > 1e-4) {
          vn[0] /= vl;
          vn[1] /= vl;
        } else {
          vn[0] = 0;
          vn[1] = 0;
        }
      }

      /* Step 4: Emit shoulder & sloped embankment skirt quads for each boundary edge */
      for (var bi = 0; bi < boundaryEdges.length; bi++) {
        var be = boundaryEdges[bi];
        var ptA = weldPts[be.a];
        var ptB = weldPts[be.b];

        var vna = vertOutN[be.a];
        var vnb = vertOutN[be.b];

        /* Miter blend: if vertex normal aligns reasonably with edge normal, use smoothed normal */
        var dotA = vna ? (vna[0] * be.nx + vna[1] * be.nz) : 1;
        var dotB = vnb ? (vnb[0] * be.nx + vnb[1] * be.nz) : 1;
        var nAx = dotA > 0.45 ? vna[0] : be.nx;
        var nAz = dotA > 0.45 ? vna[1] : be.nz;
        var nBx = dotB > 0.45 ? vnb[0] : be.nx;
        var nBz = dotB > 0.45 ? vnb[1] : be.nz;
        var miterA = dotA > 0.45 ? Math.min(1.38, 1.0 / dotA) : 1.0;
        var miterB = dotB > 0.45 ? Math.min(1.38, 1.0 / dotB) : 1.0;

        /* Inner road edge (tucked -0.005 m under road surface to eliminate any z-fighting) */
        var inA = [ptA[0], ptA[1] - 0.005, ptA[2]];
        var inB = [ptB[0], ptB[1] - 0.005, ptB[2]];

        /* Outer shoulder edge */
        var shAx = ptA[0] + nAx * shoulderW * miterA;
        var shAz = ptA[2] + nAz * shoulderW * miterA;
        var shBx = ptB[0] + nBx * shoulderW * miterB;
        var shBz = ptB[2] + nBz * shoulderW * miterB;
        var shA = [shAx, ptA[1] - shoulderDrop, shAz];
        var shB = [shBx, ptB[1] - shoulderDrop, shBz];

        /* Outer embankment toe tucked cleanly into terrain */
        var toeAx = shAx + nAx * skirtW * miterA;
        var toeAz = shAz + nAz * skirtW * miterA;
        var toeBx = shBx + nBx * skirtW * miterB;
        var toeBz = shBz + nBz * skirtW * miterB;

        var toeAy = shA[1] - fallbackDepth;
        var toeBy = shB[1] - fallbackDepth;
        if (hasElev) {
          var tA = getElevAt(toeAx, toeAz);
          var tB = getElevAt(toeBx, toeBz);
          if (isFinite(tA)) toeAy = Math.min(shA[1] - minDepth, tA - tuckDepth);
          if (isFinite(tB)) toeBy = Math.min(shB[1] - minDepth, tB - tuckDepth);
        }

        var toeA = [toeAx, toeAy, toeAz];
        var toeB = [toeBx, toeBy, toeBz];

        /* Outward-tilted normals for natural daylight/moonlight/headlight shading */
        var shNormA = [nAx * 0.14, 0.99, nAz * 0.14];
        var shNormB = [nBx * 0.14, 0.99, nBz * 0.14];

        var dropA = Math.max(0.2, shA[1] - toeA[1]);
        var dropB = Math.max(0.2, shB[1] - toeB[1]);
        var slopeLenA = Math.hypot(skirtW, dropA);
        var slopeLenB = Math.hypot(skirtW, dropB);
        var skNormA = [nAx * (dropA / slopeLenA), skirtW / slopeLenA, nAz * (dropA / slopeLenA)];
        var skNormB = [nBx * (dropB / slopeLenB), skirtW / slopeLenB, nBz * (dropB / slopeLenB)];

        /* Ensure CCW winding when viewed from above/outside */
        var e1x = inB[0] - inA[0], e1z = inB[2] - inA[2];
        var e2x = shA[0] - inA[0], e2z = shA[2] - inA[2];
        var crossY = e1z * e2x - e1x * e2z; /* y-component of (inB-inA) x (shA-inA) */

        var vSpan = be.len / 6.0;
        if (crossY >= 0) {
          pushQuadBucket(shoulderBucket, inA, inB, shB, shA, shNormA, shNormB, shNormB, shNormA,
            [0, 0], [0, vSpan], [0.5, vSpan], [0.5, 0]);
          pushQuadBucket(skirtBucket, shA, shB, toeB, toeA, skNormA, skNormB, skNormB, skNormA,
            [0, 0], [0, vSpan], [1.0, vSpan], [1.0, 0]);
        } else {
          pushQuadBucket(shoulderBucket, inB, inA, shA, shB, shNormB, shNormA, shNormA, shNormB,
            [0, vSpan], [0, 0], [0.5, 0], [0.5, vSpan]);
          pushQuadBucket(skirtBucket, shB, shA, toeA, toeB, skNormB, skNormA, skNormA, skNormB,
            [0, vSpan], [0, 0], [1.0, 0], [1.0, vSpan]);
        }
      }
    }

    var skirtGroup = new THREE.Group();
    skirtGroup.name = 'LuckyRoadEmbankmentSkirt';
    skirtGroup.userData.isEmbankmentSkirt = true;

    var shoulderMat = getGroundMaterial(THREE, 'shoulder', { anisotropy: opts.anisotropy != null ? opts.anisotropy : 8 });
    var embankmentMat = getGroundMaterial(THREE, 'embankment', { anisotropy: opts.anisotropy != null ? opts.anisotropy : 8 });

    var shoulderMesh = buildBucketMesh(THREE, shoulderBucket, shoulderMat, 'LuckyRoadShoulders', 1);
    var embankmentMesh = buildBucketMesh(THREE, skirtBucket, embankmentMat, 'LuckyRoadEmbankments', 0);

    if (shoulderMesh) skirtGroup.add(shoulderMesh);
    if (embankmentMesh) skirtGroup.add(embankmentMesh);

    skirtGroup.userData.stats = {
      shoulderVertices: shoulderBucket.count,
      shoulderTriangles: shoulderBucket.idx.length / 3,
      embankmentVertices: skirtBucket.count,
      embankmentTriangles: skirtBucket.idx.length / 3
    };

    if (opts.attach !== false && typeof roadGroup.add === 'function') {
      roadGroup.add(skirtGroup);
    }

    return skirtGroup;
  }

  /* --------------------------------------------------------------------------
   * 7. Public Export
   * -------------------------------------------------------------------------- */
  var api = {
    VERSION: VERSION,
    getRoadMaterial: getRoadMaterial,
    getGroundMaterial: getGroundMaterial,
    updateDayNightTone: updateDayNightTone,
    updateAllDayNightTones: updateAllDayNightTones,
    addRoadEmbankmentSkirt: addRoadEmbankmentSkirt,
    normalizeRoadClass: normalizeRoadClass,
    normalizeBiome: normalizeBiome,
    getRegisteredMaterials: function () { return REGISTERED_MATERIALS.slice(); }
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.LuckyRoadGroundRealismPack = api;
  }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
