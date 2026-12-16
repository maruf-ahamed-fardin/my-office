import ocradSource from '../../vendor/renderers/ocrad';

/**
 * Self-contained 100% offline HTML5 Canvas computer-vision engine for Folio Scanner:
 * - Auto document quad detection (Sobel gradient + bright-sheet contour corner scoring)
 * - Interactive 4-corner + 4-edge-midpoint perspective crop handles with 3x zoom magnifier loupe
 * - True 3x3 Projective Homography warp with sub-pixel bilinear interpolation
 * - Pixel-level CamScanner filters:
 *     * Magic Color (local illumination estimation + shadow division + background whitening + ink boost)
 *     * B&W Sharp (2D integral-image adaptive local thresholding, smooth anti-aliased edges)
 *     * Lighten (gentle shadow leveling + gamma lift)
 *     * Grayscale (perceptual luma + auto percentile contrast stretch)
 *     * Original (perspective-deskewed natural color)
 * - Live Brightness (-50..+50) & Contrast (-50..+50) adjustments
 * - Draggable & resizable transparent Hand-Drawn Ink Signature placement
 * - 2-Sided ID Card / NID / Passport A4 sheet compositor
 * - Offline Optical Character Recognition via vendored GNU Ocrad (ocrad.js)
 */
export function buildScannerEngineHtml(bgHex: string, accentHex: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100%;
    overflow: hidden;
    background: ${bgHex};
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  #wrap {
    position: relative;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  canvas#stage {
    display: block;
    width: 100%;
    height: 100%;
    touch-action: none;
  }
  canvas#loupe {
    position: absolute;
    top: 12px;
    left: 12px;
    width: 112px;
    height: 112px;
    border-radius: 56px;
    border: 2.5px solid #FFFFFF;
    box-shadow: 0 6px 20px rgba(0,0,0,0.45);
    pointer-events: none;
    display: none;
    background: #0B0D12;
  }
</style>
</head>
<body>
<div id="wrap">
  <canvas id="stage"></canvas>
  <canvas id="loupe" width="224" height="224"></canvas>
</div>
<script>${ocradSource}</script>
<script>
(function() {
  var ACCENT = ${JSON.stringify(accentHex)};
  var BG = ${JSON.stringify(bgHex)};

  function post(msg) {
    var s = JSON.stringify(msg);
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(s);
    } else if (window.parent && window.parent !== window) {
      window.parent.postMessage(s, '*');
    }
  }

  var stage = document.getElementById('stage');
  var ctx = stage.getContext('2d');
  var loupe = document.getElementById('loupe');
  var lctx = loupe.getContext('2d');

  // Source raw image canvas (after any 90-deg base rotations)
  var srcCanvas = document.createElement('canvas');
  var srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  var hasImage = false;

  // Normalized quad corners: [TL, TR, BR, BL] in 0..1 of srcCanvas
  var quad = [
    { x: 0.06, y: 0.06 },
    { x: 0.94, y: 0.06 },
    { x: 0.94, y: 0.94 },
    { x: 0.06, y: 0.94 }
  ];

  var mode = 'enhance'; // 'crop' | 'enhance'
  var filter = 'magic'; // 'magic' | 'bw' | 'lighten' | 'grayscale' | 'original'
  var brightness = 0;   // -50..+50
  var contrast = 0;     // -50..+50
  var quality = 'hd';   // 'small' | 'medium' | 'hd'

  // Signature overlay state: normalized center (x, y) & width fraction of page
  var sigImg = null;
  var sigState = { x: 0.72, y: 0.84, w: 0.28, aspect: 0.42, active: false };

  // Cached warped preview & processed preview
  var warpPreview = document.createElement('canvas');
  var dispCanvas = document.createElement('canvas');
  var warpDirty = true;
  var filterDirty = true;

  // Layout geometry on stage
  var viewRect = { x: 0, y: 0, w: 100, h: 100 };
  var dpr = Math.min(window.devicePixelRatio || 1, 2.5);

  // Active pointer drag
  var dragKind = null; // 'corner' | 'edge' | 'sig-move' | 'sig-scale'
  var dragIdx = -1;
  var dragStart = { px: 0, py: 0, q0: null, q1: null, sigX: 0, sigY: 0, sigW: 0 };

  function qualitySpec(q) {
    if (q === 'small') return { maxSide: 1120, jpgQ: 0.58 };
    if (q === 'medium') return { maxSide: 1580, jpgQ: 0.76 };
    return { maxSide: 2150, jpgQ: 0.91 };
  }

  function resizeStage() {
    var w = window.innerWidth || 360;
    var h = window.innerHeight || 460;
    stage.width = Math.max(1, Math.round(w * dpr));
    stage.height = Math.max(1, Math.round(h * dpr));
    renderStage();
  }
  window.addEventListener('resize', resizeStage);

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  /* ---------------- 1. Auto Document Quad Edge Detection ---------------- */
  function autoDetectDocumentQuad() {
    if (!hasImage) return;
    var sw = srcCanvas.width, sh = srcCanvas.height;
    var scale = Math.min(1, 240 / Math.max(sw, sh));
    var w = Math.max(32, Math.round(sw * scale));
    var h = Math.max(32, Math.round(sh * scale));

    var tmp = document.createElement('canvas');
    tmp.width = w; tmp.height = h;
    var tctx = tmp.getContext('2d', { willReadFrequently: true });
    tctx.drawImage(srcCanvas, 0, 0, w, h);
    var data = tctx.getImageData(0, 0, w, h).data;

    var lum = new Float32Array(w * h);
    for (var i = 0, p = 0; i < data.length; i += 4, p++) {
      lum[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    }

    // 3x3 box blur to suppress texture noise
    var blur = new Float32Array(w * h);
    for (var y = 1; y < h - 1; y++) {
      for (var x = 1; x < w - 1; x++) {
        var idx = y * w + x;
        blur[idx] = (
          lum[idx - w - 1] + lum[idx - w] + lum[idx - w + 1] +
          lum[idx - 1]     + lum[idx]     + lum[idx + 1] +
          lum[idx + w - 1] + lum[idx + w] + lum[idx + w + 1]
        ) / 9;
      }
    }

    // Sobel gradient magnitude + brightness score
    var mag = new Float32Array(w * h);
    var hist = new Uint32Array(256);
    var count = 0;
    var marginX = Math.max(2, Math.round(w * 0.03));
    var marginY = Math.max(2, Math.round(h * 0.03));

    for (var y2 = marginY; y2 < h - marginY; y2++) {
      for (var x2 = marginX; x2 < w - marginX; x2++) {
        var k = y2 * w + x2;
        var gx = -blur[k - w - 1] + blur[k - w + 1]
                 - 2 * blur[k - 1] + 2 * blur[k + 1]
                 - blur[k + w - 1] + blur[k + w + 1];
        var gy = -blur[k - w - 1] - 2 * blur[k - w] - blur[k - w + 1]
                 + blur[k + w - 1] + 2 * blur[k + w] + blur[k + w + 1];
        var g = Math.min(255, Math.round(Math.sqrt(gx * gx + gy * gy) * 0.5));
        mag[k] = g;
        hist[g]++;
        count++;
      }
    }

    // Top 8% strongest edge pixels
    var target = Math.max(40, Math.round(count * 0.08));
    var acc = 0, thresh = 42;
    for (var b = 255; b >= 18; b--) {
      acc += hist[b];
      if (acc >= target) { thresh = b; break; }
    }

    // Score extreme corners among strong edges (biased away from 1px border frame)
    var bestTL = null, bestTR = null, bestBR = null, bestBL = null;
    var sTL = 1e9, sTR = -1e9, sBR = -1e9, sBL = 1e9;
    var ptsFound = 0;

    for (var yy = marginY; yy < h - marginY; yy++) {
      for (var xx = marginX; xx < w - marginX; xx++) {
        if (mag[yy * w + xx] < thresh) continue;
        ptsFound++;
        var nx = xx / w, ny = yy / h;
        var sum = nx + ny;
        var diff = nx - ny;
        if (sum < sTL) { sTL = sum; bestTL = { x: nx, y: ny }; }
        if (diff > sTR) { sTR = diff; bestTR = { x: nx, y: ny }; }
        if (sum > sBR) { sBR = sum; bestBR = { x: nx, y: ny }; }
        if (diff < sBL) { sBL = diff; bestBL = { x: nx, y: ny }; }
      }
    }

    if (ptsFound > 30 && bestTL && bestTR && bestBR && bestBL) {
      var candidate = [bestTL, bestTR, bestBR, bestBL];
      var area = quadArea(candidate);
      // Accept only if quad covers between 16% and 96% of frame and is convex
      if (area > 0.16 && area < 0.96 && isConvexQuad(candidate)) {
        quad = candidate;
        return;
      }
    }

    // Clean fallback inset frame so handles are immediately visible and draggable
    quad = [
      { x: 0.05, y: 0.05 },
      { x: 0.95, y: 0.05 },
      { x: 0.95, y: 0.95 },
      { x: 0.05, y: 0.95 }
    ];
  }

  function quadArea(q) {
    var a = 0;
    for (var i = 0; i < 4; i++) {
      var j = (i + 1) % 4;
      a += q[i].x * q[j].y - q[j].x * q[i].y;
    }
    return Math.abs(a) * 0.5;
  }

  function isConvexQuad(q) {
    var sign = 0;
    for (var i = 0; i < 4; i++) {
      var a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4];
      var cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
      if (Math.abs(cross) < 1e-5) return false;
      var s = cross > 0 ? 1 : -1;
      if (sign === 0) sign = s;
      else if (sign !== s) return false;
    }
    return true;
  }

  /* ---------------- 2. True 3x3 Projective Homography Warp ---------------- */
  function solveLinear8(A, b) {
    var n = 8;
    for (var col = 0; col < n; col++) {
      var pivot = col;
      var maxVal = Math.abs(A[col][col]);
      for (var row = col + 1; row < n; row++) {
        var v = Math.abs(A[row][col]);
        if (v > maxVal) { maxVal = v; pivot = row; }
      }
      if (maxVal < 1e-11) return null;
      if (pivot !== col) {
        var tmpR = A[col]; A[col] = A[pivot]; A[pivot] = tmpR;
        var tmpB = b[col]; b[col] = b[pivot]; b[pivot] = tmpB;
      }
      var diag = A[col][col];
      for (var j = col; j < n; j++) A[col][j] /= diag;
      b[col] /= diag;
      for (var r = 0; r < n; r++) {
        if (r === col) continue;
        var factor = A[r][col];
        if (factor === 0) continue;
        for (var c = col; c < n; c++) A[r][c] -= factor * A[col][c];
        b[r] -= factor * b[col];
      }
    }
    return b;
  }

  function computeHomographyDstToSrc(dstW, dstH, pts) {
    // Maps (u, v) in [0..dstW-1]x[0..dstH-1] -> (x, y) in source pixels
    var du = [0, dstW - 1, dstW - 1, 0];
    var dv = [0, 0, dstH - 1, dstH - 1];
    var A = [], B = [];
    for (var i = 0; i < 4; i++) {
      var u = du[i], v = dv[i], x = pts[i].x, y = pts[i].y;
      A.push([u, v, 1, 0, 0, 0, -u * x, -v * x]);
      B.push(x);
      A.push([0, 0, 0, u, v, 1, -u * y, -v * y]);
      B.push(y);
    }
    return solveLinear8(A, B);
  }

  function warpQuadToCanvas(outCanvas, maxSide) {
    var sw = srcCanvas.width, sh = srcCanvas.height;
    var pts = [
      { x: quad[0].x * sw, y: quad[0].y * sh },
      { x: quad[1].x * sw, y: quad[1].y * sh },
      { x: quad[2].x * sw, y: quad[2].y * sh },
      { x: quad[3].x * sw, y: quad[3].y * sh }
    ];

    var topW = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    var botW = Math.hypot(pts[2].x - pts[3].x, pts[2].y - pts[3].y);
    var leftH = Math.hypot(pts[3].x - pts[0].x, pts[3].y - pts[0].y);
    var rightH = Math.hypot(pts[2].x - pts[1].x, pts[2].y - pts[1].y);

    var rawW = Math.max(64, Math.max(topW, botW));
    var rawH = Math.max(64, Math.max(leftH, rightH));
    var sc = Math.min(1, maxSide / Math.max(rawW, rawH));
    var dstW = Math.max(64, Math.round(rawW * sc));
    var dstH = Math.max(64, Math.round(rawH * sc));

    outCanvas.width = dstW;
    outCanvas.height = dstH;
    var octx = outCanvas.getContext('2d', { willReadFrequently: true });

    // Fast path if quad is essentially full image
    var isFull =
      quad[0].x < 0.005 && quad[0].y < 0.005 &&
      quad[1].x > 0.995 && quad[1].y < 0.005 &&
      quad[2].x > 0.995 && quad[2].y > 0.995 &&
      quad[3].x < 0.005 && quad[3].y > 0.995;
    if (isFull) {
      octx.drawImage(srcCanvas, 0, 0, dstW, dstH);
      return;
    }

    var H = computeHomographyDstToSrc(dstW, dstH, pts);
    if (!H) {
      octx.drawImage(srcCanvas, 0, 0, dstW, dstH);
      return;
    }

    var srcData = srcCtx.getImageData(0, 0, sw, sh).data;
    var dstImg = octx.createImageData(dstW, dstH);
    var dstData = dstImg.data;

    var h0 = H[0], h1 = H[1], h2 = H[2];
    var h3 = H[3], h4 = H[4], h5 = H[5];
    var h6 = H[6], h7 = H[7];
    var maxX = sw - 1.001, maxY = sh - 1.001;

    var outIdx = 0;
    for (var v = 0; v < dstH; v++) {
      var rowX = h1 * v + h2;
      var rowY = h4 * v + h5;
      var rowW = h7 * v + 1;
      for (var u = 0; u < dstW; u++) {
        var invW = 1 / (h6 * u + rowW);
        var sx = (h0 * u + rowX) * invW;
        var sy = (h3 * u + rowY) * invW;

        if (sx < 0) sx = 0; else if (sx > maxX) sx = maxX;
        if (sy < 0) sy = 0; else if (sy > maxY) sy = maxY;

        var x0 = sx | 0, y0 = sy | 0;
        var fx = sx - x0, fy = sy - y0;
        var ifx = 1 - fx, ify = 1 - fy;

        var w00 = ifx * ify, w10 = fx * ify, w01 = ifx * fy, w11 = fx * fy;
        var i00 = (y0 * sw + x0) << 2;
        var i10 = i00 + 4;
        var i01 = i00 + (sw << 2);
        var i11 = i01 + 4;

        dstData[outIdx]     = srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11;
        dstData[outIdx + 1] = srcData[i00 + 1] * w00 + srcData[i10 + 1] * w10 + srcData[i01 + 1] * w01 + srcData[i11 + 1] * w11;
        dstData[outIdx + 2] = srcData[i00 + 2] * w00 + srcData[i10 + 2] * w10 + srcData[i01 + 2] * w01 + srcData[i11 + 2] * w11;
        dstData[outIdx + 3] = 255;
        outIdx += 4;
      }
    }
    octx.putImageData(dstImg, 0, 0);
  }

  /* ---------------- 3. Real Pixel-Level Document Filters ---------------- */
  function estimateBackgroundGrid(rgba, w, h) {
    // Downsample 1/12 + morphological max dilation (erases dark ink strokes) + 2-pass smooth blur
    var step = Math.max(6, Math.round(Math.max(w, h) / 96));
    var gw = Math.max(4, Math.ceil(w / step));
    var gh = Math.max(4, Math.ceil(h / step));
    var grid = new Float32Array(gw * gh);

    for (var gy = 0; gy < gh; gy++) {
      var y0 = gy * step, y1 = Math.min(h, y0 + step);
      for (var gx = 0; gx < gw; gx++) {
        var x0 = gx * step, x1 = Math.min(w, x0 + step);
        // Take 85th-percentile / local max brightness in cell to represent un-inked paper
        var maxL = 40;
        for (var y = y0; y < y1; y += 2) {
          var rowOff = y * w;
          for (var x = x0; x < x1; x += 2) {
            var p = (rowOff + x) << 2;
            var l = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
            if (l > maxL) maxL = l;
          }
        }
        grid[gy * gw + gx] = maxL;
      }
    }

    // 1-cell 3x3 max dilation to bridge thick headings
    var dil = new Float32Array(gw * gh);
    for (var y2 = 0; y2 < gh; y2++) {
      for (var x2 = 0; x2 < gw; x2++) {
        var m = 0;
        for (var dy = -1; dy <= 1; dy++) {
          var yy = clamp(y2 + dy, 0, gh - 1);
          for (var dx = -1; dx <= 1; dx++) {
            var xx = clamp(x2 + dx, 0, gw - 1);
            var val = grid[yy * gw + xx];
            if (val > m) m = val;
          }
        }
        dil[y2 * gw + x2] = m;
      }
    }

    // 2-pass 3x3 box blur for smooth illumination field
    var sm = new Float32Array(gw * gh);
    for (var pass = 0; pass < 2; pass++) {
      var srcG = pass === 0 ? dil : sm;
      var dstG = pass === 0 ? sm : dil;
      for (var y3 = 0; y3 < gh; y3++) {
        for (var x3 = 0; x3 < gw; x3++) {
          var s = 0;
          for (var dy2 = -1; dy2 <= 1; dy2++) {
            var yy2 = clamp(y3 + dy2, 0, gh - 1);
            for (var dx2 = -1; dx2 <= 1; dx2++) {
              var xx2 = clamp(x3 + dx2, 0, gw - 1);
              s += srcG[yy2 * gw + xx2];
            }
          }
          dstG[y3 * gw + x3] = s / 9;
        }
      }
    }
    return { data: dil, gw: gw, gh: gh, step: step };
  }

  function sampleBg(bgObj, x, y) {
    var gx = clamp(x / bgObj.step - 0.5, 0, bgObj.gw - 1.001);
    var gy = clamp(y / bgObj.step - 0.5, 0, bgObj.gh - 1.001);
    var x0 = gx | 0, y0 = gy | 0;
    var fx = gx - x0, fy = gy - y0;
    var gw = bgObj.gw, d = bgObj.data;
    var i00 = y0 * gw + x0;
    var top = d[i00] * (1 - fx) + d[i00 + 1] * fx;
    var bot = d[i00 + gw] * (1 - fx) + d[i00 + gw + 1] * fx;
    return Math.max(48, top * (1 - fy) + bot * fy);
  }

  function applyPixelPipeline(inCanvas, outCanvas, preset, br, ct) {
    var w = inCanvas.width, h = inCanvas.height;
    outCanvas.width = w; outCanvas.height = h;
    var ictx = inCanvas.getContext('2d', { willReadFrequently: true });
    var octx = outCanvas.getContext('2d', { willReadFrequently: true });
    var imgData = ictx.getImageData(0, 0, w, h);
    var d = imgData.data;

    // Brightness/contrast LUT multiplier
    var bShift = br * 1.8;
    var cFactor = (259 * (ct * 1.8 + 255)) / (255 * (259 - ct * 1.8));

    if (preset === 'bw') {
      // Fast 2D Integral-Image Adaptive Sauvola/Bradley Thresholding
      var lum = new Uint8Array(w * h);
      var integ = new Float64Array((w + 1) * (h + 1));
      var stride = w + 1;
      for (var y = 0; y < h; y++) {
        var rowSum = 0;
        var pOff = y * w;
        var iOff = (y + 1) * stride;
        var prevOff = y * stride;
        for (var x = 0; x < w; x++) {
          var idx = (pOff + x) << 2;
          var l = (77 * d[idx] + 150 * d[idx + 1] + 29 * d[idx + 2]) >> 8;
          lum[pOff + x] = l;
          rowSum += l;
          integ[iOff + x + 1] = integ[prevOff + x + 1] + rowSum;
        }
      }

      var rad = Math.max(10, Math.round(Math.min(w, h) / 34));
      var sens = 0.875 - (br * 0.0025); // brightness shifts ink threshold cleanly
      var softness = Math.max(4, 15 - ct * 0.18);

      for (var y2 = 0; y2 < h; y2++) {
        var y0 = Math.max(0, y2 - rad), y1 = Math.min(h - 1, y2 + rad);
        var rA = y0 * stride, rB = (y1 + 1) * stride;
        for (var x2 = 0; x2 < w; x2++) {
          var x0 = Math.max(0, x2 - rad), x1 = Math.min(w - 1, x2 + rad);
          var area = (y1 - y0 + 1) * (x1 - x0 + 1);
          var sum = integ[rB + x1 + 1] - integ[rA + x1 + 1] - integ[rB + x0] + integ[rA + x0];
          var mean = sum / area;
          var pxL = lum[y2 * w + x2];
          var cutoff = mean * sens;
          // Smooth anti-aliased ramp around cutoff so letter curves look crisp, not jagged
          var v;
          if (pxL >= cutoff + softness) v = 255;
          else if (pxL <= cutoff - softness) v = 10;
          else v = Math.round(10 + ((pxL - (cutoff - softness)) / (2 * softness)) * 245);

          var q = (y2 * w + x2) << 2;
          d[q] = v; d[q + 1] = v; d[q + 2] = v;
        }
      }
      octx.putImageData(imgData, 0, 0);
      return;
    }

    if (preset === 'magic' || preset === 'lighten') {
      var bg = estimateBackgroundGrid(d, w, h);
      var isMagic = preset === 'magic';
      for (var ym = 0; ym < h; ym++) {
        for (var xm = 0; xm < w; xm++) {
          var bgVal = sampleBg(bg, xm, ym);
          var idx2 = (ym * w + xm) << 2;
          var r = d[idx2], g = d[idx2 + 1], b = d[idx2 + 2];

          if (isMagic) {
            // Divide shadow field -> pure white paper + vivid crisp ink
            var nr = Math.min(255, (r * 250) / bgVal);
            var ng = Math.min(255, (g * 250) / bgVal);
            var nb = Math.min(255, (b * 250) / bgVal);

            // S-curve contrast: push paper (>222) cleanly to 255, deepen dark ink (<150)
            nr = nr > 224 ? 255 : nr < 45 ? nr * 0.72 : ((nr - 45) / (224 - 45)) * 242 + 13;
            ng = ng > 224 ? 255 : ng < 45 ? ng * 0.72 : ((ng - 45) / (224 - 45)) * 242 + 13;
            nb = nb > 224 ? 255 : nb < 45 ? nb * 0.72 : ((nb - 45) / (224 - 45)) * 242 + 13;

            // Boost ink saturation slightly (1.22x) for blue signatures / red stamps
            var avg = (nr + ng + nb) / 3;
            r = avg + (nr - avg) * 1.24;
            g = avg + (ng - avg) * 1.24;
            b = avg + (nb - avg) * 1.24;
          } else {
            // Lighten: 60% shadow leveling + gentle gamma 0.84 lift
            var lr = Math.min(255, r * 0.35 + ((r * 250) / bgVal) * 0.65);
            var lg = Math.min(255, g * 0.35 + ((g * 250) / bgVal) * 0.65);
            var lb = Math.min(255, b * 0.35 + ((b * 250) / bgVal) * 0.65);
            r = 255 * Math.pow(lr / 255, 0.84);
            g = 255 * Math.pow(lg / 255, 0.84);
            b = 255 * Math.pow(lb / 255, 0.84);
          }

          if (br !== 0 || ct !== 0) {
            r = cFactor * (r + bShift - 128) + 128;
            g = cFactor * (g + bShift - 128) + 128;
            b = cFactor * (b + bShift - 128) + 128;
          }
          d[idx2]     = r < 0 ? 0 : r > 255 ? 255 : r;
          d[idx2 + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
          d[idx2 + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
        }
      }
      octx.putImageData(imgData, 0, 0);
      return;
    }

    if (preset === 'grayscale') {
      // Auto 2%..98% contrast stretch grayscale
      var gHist = new Uint32Array(256);
      var total = w * h;
      for (var i = 0; i < d.length; i += 4) {
        var gl = (77 * d[i] + 150 * d[i + 1] + 29 * d[i + 2]) >> 8;
        d[i] = gl;
        gHist[gl]++;
      }
      var lo = 0, hi = 255, sumLo = 0, sumHi = 0;
      for (var k = 0; k < 256; k++) { sumLo += gHist[k]; if (sumLo > total * 0.015) { lo = k; break; } }
      for (var k2 = 255; k2 >= 0; k2--) { sumHi += gHist[k2]; if (sumHi > total * 0.02) { hi = k2; break; } }
      var span = Math.max(20, hi - lo);
      for (var j = 0; j < d.length; j += 4) {
        var gv = ((d[j] - lo) * 255) / span;
        if (br !== 0 || ct !== 0) gv = cFactor * (gv + bShift - 128) + 128;
        gv = gv < 0 ? 0 : gv > 255 ? 255 : gv;
        d[j] = gv; d[j + 1] = gv; d[j + 2] = gv;
      }
      octx.putImageData(imgData, 0, 0);
      return;
    }

    // 'original' with optional brightness & contrast
    if (br !== 0 || ct !== 0) {
      for (var n = 0; n < d.length; n += 4) {
        var or = cFactor * (d[n] + bShift - 128) + 128;
        var og = cFactor * (d[n + 1] + bShift - 128) + 128;
        var ob = cFactor * (d[n + 2] + bShift - 128) + 128;
        d[n]     = or < 0 ? 0 : or > 255 ? 255 : or;
        d[n + 1] = og < 0 ? 0 : og > 255 ? 255 : og;
        d[n + 2] = ob < 0 ? 0 : ob > 255 ? 255 : ob;
      }
    }
    octx.putImageData(imgData, 0, 0);
  }

  function ensurePreviewReady() {
    if (!hasImage) return;
    if (warpDirty) {
      warpQuadToCanvas(warpPreview, 960);
      warpDirty = false;
      filterDirty = true;
    }
    if (filterDirty) {
      applyPixelPipeline(warpPreview, dispCanvas, filter, brightness, contrast);
      filterDirty = false;
    }
  }

  /* ---------------- 4. Stage Rendering (Crop Handles, Loupe, Signature) ---------------- */
  function fitRect(imgW, imgH, boxW, boxH, pad) {
    var availW = Math.max(40, boxW - pad * 2);
    var availH = Math.max(40, boxH - pad * 2);
    var sc = Math.min(availW / imgW, availH / imgH);
    var rw = imgW * sc, rh = imgH * sc;
    return {
      x: (boxW - rw) * 0.5,
      y: (boxH - rh) * 0.5,
      w: rw,
      h: rh
    };
  }

  function renderStage() {
    var sw = stage.width, sh = stage.height;
    ctx.save();
    ctx.clearRect(0, 0, sw, sh);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, sw, sh);

    if (!hasImage) { ctx.restore(); return; }

    var cssW = sw / dpr, cssH = sh / dpr;
    ctx.scale(dpr, dpr);

    if (mode === 'crop') {
      viewRect = fitRect(srcCanvas.width, srcCanvas.height, cssW, cssH, 24);
      ctx.drawImage(srcCanvas, viewRect.x, viewRect.y, viewRect.w, viewRect.h);

      // Darken exterior outside quad using evenodd path
      var pts = quad.map(function(q) {
        return { x: viewRect.x + q.x * viewRect.w, y: viewRect.y + q.y * viewRect.h };
      });

      ctx.save();
      ctx.fillStyle = 'rgba(7, 10, 16, 0.54)';
      ctx.beginPath();
      ctx.rect(viewRect.x, viewRect.y, viewRect.w, viewRect.h);
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.closePath();
      ctx.fill('evenodd');
      ctx.restore();

      // Subtle 3x3 perspective grid inside quad
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      ctx.lineWidth = 1;
      for (var t = 1; t <= 2; t++) {
        var f = t / 3;
        var lX = pts[0].x + (pts[3].x - pts[0].x) * f;
        var lY = pts[0].y + (pts[3].y - pts[0].y) * f;
        var rX = pts[1].x + (pts[2].x - pts[1].x) * f;
        var rY = pts[1].y + (pts[2].y - pts[1].y) * f;
        ctx.beginPath(); ctx.moveTo(lX, lY); ctx.lineTo(rX, rY); ctx.stroke();

        var tX = pts[0].x + (pts[1].x - pts[0].x) * f;
        var tY = pts[0].y + (pts[1].y - pts[0].y) * f;
        var bX = pts[3].x + (pts[2].x - pts[3].x) * f;
        var bY = pts[3].y + (pts[2].y - pts[3].y) * f;
        ctx.beginPath(); ctx.moveTo(tX, tY); ctx.lineTo(bX, bY); ctx.stroke();
      }

      // Quad perimeter outline
      ctx.strokeStyle = ACCENT;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.closePath();
      ctx.stroke();

      // 4 Edge Midpoint pill handles
      for (var e = 0; e < 4; e++) {
        var a = pts[e], b = pts[(e + 1) % 4];
        var mx = (a.x + b.x) * 0.5, my = (a.y + b.y) * 0.5;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 4 Corner ring handles
      for (var c = 0; c < 4; c++) {
        var p = pts[c];
        ctx.fillStyle = 'rgba(37, 99, 235, 0.22)';
        ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else {
      ensurePreviewReady();
      viewRect = fitRect(dispCanvas.width, dispCanvas.height, cssW, cssH, 16);

      // Subtle paper drop shadow
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(viewRect.x, viewRect.y, viewRect.w, viewRect.h);
      ctx.restore();

      ctx.drawImage(dispCanvas, viewRect.x, viewRect.y, viewRect.w, viewRect.h);

      // Signature overlay if placed
      if (sigImg && sigState.active) {
        var swPx = sigState.w * viewRect.w;
        var shPx = swPx * sigState.aspect;
        var sxPx = viewRect.x + sigState.x * viewRect.w - swPx * 0.5;
        var syPx = viewRect.y + sigState.y * viewRect.h - shPx * 0.5;

        ctx.drawImage(sigImg, sxPx, syPx, swPx, shPx);

        // Clean interactive selection frame + bottom-right resize knob
        ctx.strokeStyle = ACCENT;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sxPx - 4, syPx - 4, swPx + 8, shPx + 8);

        ctx.fillStyle = ACCENT;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sxPx + swPx + 4, syPx + shPx + 4, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function updateLoupe(normX, normY, screenX) {
    if (!hasImage || mode !== 'crop') {
      loupe.style.display = 'none';
      return;
    }
    loupe.style.display = 'block';
    // Move loupe to opposite top corner so user's finger never covers it
    var halfW = (window.innerWidth || 360) * 0.5;
    if (screenX < halfW) {
      loupe.style.left = 'auto';
      loupe.style.right = '12px';
    } else {
      loupe.style.right = 'auto';
      loupe.style.left = '12px';
    }

    var lw = loupe.width, lh = loupe.height;
    lctx.clearRect(0, 0, lw, lh);
    lctx.fillStyle = '#0F172A';
    lctx.fillRect(0, 0, lw, lh);

    var cropR = Math.max(24, Math.min(srcCanvas.width, srcCanvas.height) * 0.075);
    var cx = normX * srcCanvas.width;
    var cy = normY * srcCanvas.height;
    lctx.drawImage(
      srcCanvas,
      cx - cropR, cy - cropR, cropR * 2, cropR * 2,
      0, 0, lw, lh
    );

    // Crosshair reticle
    lctx.strokeStyle = ACCENT;
    lctx.lineWidth = 2.5;
    lctx.beginPath();
    lctx.moveTo(lw * 0.5 - 22, lh * 0.5); lctx.lineTo(lw * 0.5 + 22, lh * 0.5);
    lctx.moveTo(lw * 0.5, lh * 0.5 - 22); lctx.lineTo(lw * 0.5, lh * 0.5 + 22);
    lctx.stroke();
  }

  /* ---------------- 5. Touch / Pointer Gestures ---------------- */
  stage.addEventListener('pointerdown', function(ev) {
    if (!hasImage) return;
    var rect = stage.getBoundingClientRect();
    var px = ev.clientX - rect.left;
    var py = ev.clientY - rect.top;

    if (mode === 'crop') {
      var pts = quad.map(function(q) {
        return { x: viewRect.x + q.x * viewRect.w, y: viewRect.y + q.y * viewRect.h };
      });

      // Check 4 corners first (generous 34px touch radius)
      var bestC = -1, minD = 36;
      for (var i = 0; i < 4; i++) {
        var d = Math.hypot(px - pts[i].x, py - pts[i].y);
        if (d < minD) { minD = d; bestC = i; }
      }
      if (bestC >= 0) {
        dragKind = 'corner';
        dragIdx = bestC;
        stage.setPointerCapture(ev.pointerId);
        updateLoupe(quad[bestC].x, quad[bestC].y, px);
        return;
      }

      // Check 4 edge midpoints
      var bestE = -1, minED = 30;
      for (var e = 0; e < 4; e++) {
        var mx = (pts[e].x + pts[(e + 1) % 4].x) * 0.5;
        var my = (pts[e].y + pts[(e + 1) % 4].y) * 0.5;
        var ed = Math.hypot(px - mx, py - my);
        if (ed < minED) { minED = ed; bestE = e; }
      }
      if (bestE >= 0) {
        dragKind = 'edge';
        dragIdx = bestE;
        dragStart.px = px;
        dragStart.py = py;
        dragStart.q0 = { x: quad[bestE].x, y: quad[bestE].y };
        dragStart.q1 = { x: quad[(bestE + 1) % 4].x, y: quad[(bestE + 1) % 4].y };
        stage.setPointerCapture(ev.pointerId);
      }
    } else if (sigImg && sigState.active) {
      var swPx = sigState.w * viewRect.w;
      var shPx = swPx * sigState.aspect;
      var sxPx = viewRect.x + sigState.x * viewRect.w - swPx * 0.5;
      var syPx = viewRect.y + sigState.y * viewRect.h - shPx * 0.5;
      var knobX = sxPx + swPx + 4, knobY = syPx + shPx + 4;

      if (Math.hypot(px - knobX, py - knobY) < 28) {
        dragKind = 'sig-scale';
        dragStart.px = px;
        dragStart.sigW = sigState.w;
        stage.setPointerCapture(ev.pointerId);
        return;
      }
      if (px >= sxPx - 12 && px <= sxPx + swPx + 12 && py >= syPx - 12 && py <= syPx + shPx + 12) {
        dragKind = 'sig-move';
        dragStart.px = px;
        dragStart.py = py;
        dragStart.sigX = sigState.x;
        dragStart.sigY = sigState.y;
        stage.setPointerCapture(ev.pointerId);
      }
    }
  });

  stage.addEventListener('pointermove', function(ev) {
    if (!dragKind) return;
    var rect = stage.getBoundingClientRect();
    var px = ev.clientX - rect.left;
    var py = ev.clientY - rect.top;

    if (dragKind === 'corner') {
      var nx = clamp((px - viewRect.x) / viewRect.w, 0.0, 1.0);
      var ny = clamp((py - viewRect.y) / viewRect.h, 0.0, 1.0);
      var prev = quad[dragIdx];
      quad[dragIdx] = { x: nx, y: ny };
      if (!isConvexQuad(quad) || quadArea(quad) < 0.03) {
        quad[dragIdx] = prev;
      } else {
        warpDirty = true;
      }
      updateLoupe(quad[dragIdx].x, quad[dragIdx].y, px);
      renderStage();
    } else if (dragKind === 'edge') {
      var dx = (px - dragStart.px) / viewRect.w;
      var dy = (py - dragStart.py) / viewRect.h;
      var i0 = dragIdx, i1 = (dragIdx + 1) % 4;
      var old0 = quad[i0], old1 = quad[i1];
      quad[i0] = { x: clamp(dragStart.q0.x + dx, 0, 1), y: clamp(dragStart.q0.y + dy, 0, 1) };
      quad[i1] = { x: clamp(dragStart.q1.x + dx, 0, 1), y: clamp(dragStart.q1.y + dy, 0, 1) };
      if (!isConvexQuad(quad) || quadArea(quad) < 0.03) {
        quad[i0] = old0; quad[i1] = old1;
      } else {
        warpDirty = true;
      }
      renderStage();
    } else if (dragKind === 'sig-move') {
      var sdx = (px - dragStart.px) / viewRect.w;
      var sdy = (py - dragStart.py) / viewRect.h;
      sigState.x = clamp(dragStart.sigX + sdx, 0.08, 0.92);
      sigState.y = clamp(dragStart.sigY + sdy, 0.06, 0.94);
      renderStage();
    } else if (dragKind === 'sig-scale') {
      var wDelta = (px - dragStart.px) / viewRect.w;
      sigState.w = clamp(dragStart.sigW + wDelta, 0.12, 0.72);
      renderStage();
    }
  });

  function endDrag() {
    if (!dragKind) return;
    dragKind = null;
    dragIdx = -1;
    loupe.style.display = 'none';
    if (mode === 'crop') {
      post({ type: 'quadChanged', quad: quad });
    } else {
      post({ type: 'sigChanged', sig: sigState });
    }
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  /* ---------------- 6. Public Bridge Commands ---------------- */
  window.__loadImage = function(b64, mime, initOpts) {
    var img = new Image();
    img.onload = function() {
      // Cap raw working buffer at 2200px to guarantee fast mobile RAM budget
      var sc = Math.min(1, 2200 / Math.max(img.width, img.height));
      srcCanvas.width = Math.max(64, Math.round(img.width * sc));
      srcCanvas.height = Math.max(64, Math.round(img.height * sc));
      srcCtx.drawImage(img, 0, 0, srcCanvas.width, srcCanvas.height);
      hasImage = true;

      if (initOpts) {
        mode = initOpts.mode || 'enhance';
        filter = initOpts.filter || 'magic';
        brightness = initOpts.brightness || 0;
        contrast = initOpts.contrast || 0;
        quality = initOpts.quality || 'hd';
      }

      if (initOpts && initOpts.quad && initOpts.quad.length === 4) {
        quad = initOpts.quad;
      } else if (initOpts && initOpts.autoDetect) {
        autoDetectDocumentQuad();
      } else {
        quad = [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 1, y: 1 },
          { x: 0, y: 1 }
        ];
      }

      warpDirty = true;
      filterDirty = true;
      resizeStage();
      post({ type: 'loaded', quad: quad, width: srcCanvas.width, height: srcCanvas.height });
    };
    img.onerror = function() {
      post({ type: 'error', message: 'Could not decode selected photo.' });
    };
    img.src = 'data:' + (mime || 'image/jpeg') + ';base64,' + b64;
  };

  window.__setParams = function(opts) {
    if (!opts) return;
    if (opts.mode && opts.mode !== mode) {
      mode = opts.mode;
    }
    if (opts.filter !== undefined && opts.filter !== filter) {
      filter = opts.filter;
      filterDirty = true;
    }
    if (opts.brightness !== undefined && opts.brightness !== brightness) {
      brightness = opts.brightness;
      filterDirty = true;
    }
    if (opts.contrast !== undefined && opts.contrast !== contrast) {
      contrast = opts.contrast;
      filterDirty = true;
    }
    if (opts.quality !== undefined) {
      quality = opts.quality;
    }
    renderStage();
  };

  window.__quadAction = function(act) {
    if (!hasImage) return;
    if (act === 'auto') {
      autoDetectDocumentQuad();
    } else if (act === 'full') {
      quad = [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
        { x: 0, y: 1 }
      ];
    } else if (act === 'rotate90') {
      var ow = srcCanvas.width, oh = srcCanvas.height;
      var rot = document.createElement('canvas');
      rot.width = oh; rot.height = ow;
      var rctx = rot.getContext('2d');
      rctx.translate(oh, 0);
      rctx.rotate(Math.PI * 0.5);
      rctx.drawImage(srcCanvas, 0, 0);
      srcCanvas.width = oh; srcCanvas.height = ow;
      srcCtx.drawImage(rot, 0, 0);
      // Rotate quad 90 deg clockwise: (x, y) -> (1 - y, x) and shift TL index
      var rPts = quad.map(function(q) { return { x: 1 - q.y, y: q.x }; });
      quad = [rPts[3], rPts[0], rPts[1], rPts[2]];
    }
    warpDirty = true;
    filterDirty = true;
    renderStage();
    post({ type: 'quadChanged', quad: quad });
  };

  window.__setSignature = function(pngDataUri) {
    if (!pngDataUri) {
      sigImg = null;
      sigState.active = false;
      renderStage();
      return;
    }
    var im = new Image();
    im.onload = function() {
      sigImg = im;
      sigState.aspect = im.height / Math.max(1, im.width);
      sigState.active = true;
      renderStage();
      post({ type: 'sigChanged', sig: sigState });
    };
    im.src = pngDataUri;
  };

  window.__bakeOutput = function(reqId, reqQuality) {
    if (!hasImage) {
      post({ type: 'baked', reqId: reqId, error: 'No image loaded' });
      return;
    }
    try {
      var spec = qualitySpec(reqQuality || quality);
      var fullWarp = document.createElement('canvas');
      warpQuadToCanvas(fullWarp, spec.maxSide);
      var fullOut = document.createElement('canvas');
      applyPixelPipeline(fullWarp, fullOut, filter, brightness, contrast);

      if (sigImg && sigState.active) {
        var octx = fullOut.getContext('2d');
        var swPx = sigState.w * fullOut.width;
        var shPx = swPx * sigState.aspect;
        var sxPx = sigState.x * fullOut.width - swPx * 0.5;
        var syPx = sigState.y * fullOut.height - shPx * 0.5;
        octx.drawImage(sigImg, sxPx, syPx, swPx, shPx);
      }

      var dataUrl = fullOut.toDataURL('image/jpeg', spec.jpgQ);
      var approxBytes = Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);
      post({
        type: 'baked',
        reqId: reqId,
        dataUrl: dataUrl,
        sizeBytes: approxBytes,
        width: fullOut.width,
        height: fullOut.height,
        quad: quad
      });
    } catch (e) {
      post({ type: 'baked', reqId: reqId, error: String((e && e.message) || e) });
    }
  };

  window.__runOcr = function() {
    if (!hasImage) {
      post({ type: 'ocrResult', text: '', error: 'No image loaded' });
      return;
    }
    try {
      var ocrWarp = document.createElement('canvas');
      warpQuadToCanvas(ocrWarp, 1550);
      var ocrBin = document.createElement('canvas');
      applyPixelPipeline(ocrWarp, ocrBin, 'bw', 0, 12);

      var rawText = typeof OCRAD === 'function' ? OCRAD(ocrBin) : '';
      var cleaned = String(rawText || '')
        .replace(/[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F]/g, '')
        .replace(/[ \\t]+\\n/g, '\\n')
        .replace(/\\n{3,}/g, '\\n\\n')
        .trim();

      post({ type: 'ocrResult', text: cleaned });
    } catch (e) {
      post({ type: 'ocrResult', text: '', error: String((e && e.message) || e) });
    }
  };

  window.__composeIdCardA4 = function(reqId, frontDataUri, backDataUri, reqQuality) {
    try {
      var spec = qualitySpec(reqQuality || quality);
      var a4W = reqQuality === 'small' ? 960 : reqQuality === 'medium' ? 1240 : 1654;
      var a4H = Math.round(a4W * 1.4142);
      var sheet = document.createElement('canvas');
      sheet.width = a4W;
      sheet.height = a4H;
      var sctx = sheet.getContext('2d');
      sctx.fillStyle = '#FFFFFF';
      sctx.fillRect(0, 0, a4W, a4H);

      // Standard ID-1 card (85.6 x 54mm -> ratio 1.585) occupying ~62% of A4 width
      var cardW = Math.round(a4W * 0.62);
      var cardH = Math.round(cardW / 1.585);
      var cardX = Math.round((a4W - cardW) * 0.5);
      var gap = Math.round(a4H * 0.075);
      var totalH = cardH * 2 + gap;
      var topY = Math.round((a4H - totalH) * 0.5);
      var botY = topY + cardH + gap;

      function drawCardSlot(im, x, y) {
        if (!im) return;
        sctx.save();
        var r = Math.round(cardW * 0.032);
        sctx.beginPath();
        sctx.moveTo(x + r, y);
        sctx.arcTo(x + cardW, y, x + cardW, y + cardH, r);
        sctx.arcTo(x + cardW, y + cardH, x, y + cardH, r);
        sctx.arcTo(x, y + cardH, x, y, r);
        sctx.arcTo(x, y, x + cardW, y, r);
        sctx.closePath();
        sctx.save();
        sctx.clip();
        // Fit/cover card cleanly inside ID-1 frame
        var ir = im.width / Math.max(1, im.height);
        var cr = cardW / cardH;
        var dw = cardW, dh = cardH, dx = x, dy = y;
        if (ir > cr) { dw = cardW; dh = cardW / ir; dy = y + (cardH - dh) * 0.5; }
        else { dh = cardH; dw = cardH * ir; dx = x + (cardW - dw) * 0.5; }
        sctx.fillStyle = '#F8FAFC';
        sctx.fillRect(x, y, cardW, cardH);
        sctx.drawImage(im, dx, dy, dw, dh);
        sctx.restore();
        sctx.strokeStyle = '#CBD5E1';
        sctx.lineWidth = Math.max(1.5, a4W * 0.0015);
        sctx.stroke();
        sctx.restore();
      }

      var loaded = 0;
      var fImg = null, bImg = null;
      var needed = (frontDataUri ? 1 : 0) + (backDataUri ? 1 : 0);
      if (needed === 0) {
        post({ type: 'idCardComposed', reqId: reqId, error: 'Capture at least one card side' });
        return;
      }

      function finishCompose() {
        drawCardSlot(fImg, cardX, topY);
        drawCardSlot(bImg, cardX, botY);
        if (sigImg && sigState.active) {
          var swPx = sigState.w * a4W;
          var shPx = swPx * sigState.aspect;
          sctx.drawImage(sigImg, sigState.x * a4W - swPx * 0.5, sigState.y * a4H - shPx * 0.5, swPx, shPx);
        }
        var outUrl = sheet.toDataURL('image/jpeg', spec.jpgQ);
        var bytes = Math.round(((outUrl.length - outUrl.indexOf(',') - 1) * 3) / 4);
        post({ type: 'idCardComposed', reqId: reqId, dataUrl: outUrl, sizeBytes: bytes });
      }

      if (frontDataUri) {
        fImg = new Image();
        fImg.onload = function() { loaded++; if (loaded >= needed) finishCompose(); };
        fImg.onerror = function() { loaded++; if (loaded >= needed) finishCompose(); };
        fImg.src = frontDataUri;
      }
      if (backDataUri) {
        bImg = new Image();
        bImg.onload = function() { loaded++; if (loaded >= needed) finishCompose(); };
        bImg.onerror = function() { loaded++; if (loaded >= needed) finishCompose(); };
        bImg.src = backDataUri;
      }
    } catch (e) {
      post({ type: 'idCardComposed', reqId: reqId, error: String((e && e.message) || e) });
    }
  };

  window.__processBatchRaw = function(reqId, b64, mime, preset, reqQuality, br, ct) {
    var im = new Image();
    im.onload = function() {
      try {
        var spec = qualitySpec(reqQuality || 'hd');
        var sc = Math.min(1, spec.maxSide / Math.max(im.width, im.height));
        var w = Math.max(64, Math.round(im.width * sc));
        var h = Math.max(64, Math.round(im.height * sc));
        var cIn = document.createElement('canvas');
        cIn.width = w; cIn.height = h;
        cIn.getContext('2d').drawImage(im, 0, 0, w, h);
        var cOut = document.createElement('canvas');
        applyPixelPipeline(cIn, cOut, preset || 'magic', br || 0, ct || 0);
        var url = cOut.toDataURL('image/jpeg', spec.jpgQ);
        var bytes = Math.round(((url.length - url.indexOf(',') - 1) * 3) / 4);
        post({ type: 'baked', reqId: reqId, dataUrl: url, sizeBytes: bytes, width: w, height: h, quad: [] });
      } catch (err) {
        post({ type: 'baked', reqId: reqId, error: String((err && err.message) || err) });
      }
    };
    im.onerror = function() {
      post({ type: 'baked', reqId: reqId, error: 'Failed to decode batch image' });
    };
    im.src = 'data:' + (mime || 'image/jpeg') + ';base64,' + b64;
  };

  resizeStage();
  post({ type: 'ready' });
})();
</script>
</body>
</html>`;
}
