import { OriginalKind } from '../../core/original-file';
import pdfjsSource from '../../vendor/renderers/pdfjs';
import pdfWorkerSource from '../../vendor/renderers/pdfWorker';
import jszipSource from '../../vendor/renderers/jszip';
import docxPreviewSource from '../../vendor/renderers/docxPreview';
import pptxPreviewSource from '../../vendor/renderers/pptxPreview';

/*
 * Self-contained offline HTML renderer for PDF, DOCX and PPTX files.
 * Zero external network calls: pdf.js 3.11, docx-preview 0.3.5, pptx-preview 1.0.7,
 * and JSZip are all vendored locally in src/vendor/renderers/.
 */

function buildOfflineScripts(kind: OriginalKind): string {
  if (kind === 'pdf') {
    return (
      `<script>\n${pdfjsSource}\n</script>\n` +
      `<script>\nwindow.__PDF_WORKER_SRC = ${JSON.stringify(pdfWorkerSource)};\n</script>`
    );
  }
  if (kind === 'docx') {
    return (
      `<script>\n${jszipSource}\n</script>\n` +
      `<script>\n${docxPreviewSource}\n</script>`
    );
  }
  return (
    `<script>\n${jszipSource}\n</script>\n` +
    `<script>\n${pptxPreviewSource}\n</script>`
  );
}

export function buildOriginalHtml(kind: OriginalKind, canvasBg: string): string {
  const scripts = buildOfflineScripts(kind);
  return `<!doctype html>
<html><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=5, user-scalable=yes" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: ${canvasBg};
    -webkit-text-size-adjust: 100%;
    scroll-behavior: smooth;
  }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
  #viewport {
    width: 100%;
    overflow-x: auto;
    padding: 18px 12px 64px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  #root {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    transform-origin: top center;
  }
  .page {
    background: #ffffff;
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.14), 0 10px 28px rgba(15, 23, 42, 0.16);
    border-radius: 2px;
    position: relative;
    overflow: hidden;
  }
  .page canvas { display: block; width: 100%; height: 100%; }
  /* docx-preview overrides: crisp Word / Google Docs desktop print pages */
  .docx-wrapper {
    background: transparent !important;
    padding: 0 !important;
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .docx-wrapper > section.docx {
    background: #ffffff !important;
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.14), 0 10px 28px rgba(15, 23, 42, 0.16) !important;
    border-radius: 2px !important;
    margin: 0 0 16px 0 !important;
    color: #111827 !important;
  }
  /* pptx-preview overrides */
  .pptx-preview-wrapper {
    height: auto !important;
    overflow: visible !important;
    background: transparent !important;
  }
  .pptx-preview-slide-wrapper {
    margin: 0 auto 16px !important;
    border-radius: 4px !important;
    overflow: hidden !important;
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.14), 0 10px 28px rgba(15, 23, 42, 0.16);
  }
</style>
</head><body>
<div id="viewport"><div id="root"></div></div>
<script>
  function post(msg) {
    var s = JSON.stringify(msg);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
    else if (window.parent && window.parent !== window) window.parent.postMessage(s, '*');
  }
  var failed = false;
  function __fail(m) {
    if (failed) return;
    failed = true;
    post({ type: 'error', message: String(m) });
  }
  window.onerror = function (m) { __fail(m); };

  function b64ToBytes(b64) {
    var bin = atob(b64), len = bin.length, out = new Uint8Array(len);
    for (var i = 0; i < len; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  var KIND = '${kind}';
  var root = document.getElementById('root');
  var pageEls = [];
  var currentZoom = 1;
  var activePageIdx = 0;

  var baseAvail = function () {
    return Math.max(240, Math.min(820, window.innerWidth - 28));
  };

  function trackPages(els) {
    pageEls = els;
    function update() {
      if (!pageEls.length) return;
      var probe = window.innerHeight * 0.35, cur = 0;
      for (var i = 0; i < pageEls.length; i++) {
        if (pageEls[i].getBoundingClientRect().top <= probe) cur = i;
      }
      if (cur !== activePageIdx) {
        activePageIdx = cur;
        post({ type: 'page', current: cur, total: pageEls.length });
      }
    }
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  window.__jumpPage = function (idx) {
    if (!pageEls.length) return;
    var target = pageEls[Math.max(0, Math.min(pageEls.length - 1, idx))];
    if (target && target.scrollIntoView) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  window.__setZoom = function (z) {
    currentZoom = Math.max(0.75, Math.min(2.25, Number(z) || 1));
    if (KIND === 'docx' && window.__docxBaseWidth) {
      var host = root.firstElementChild;
      if (host) {
        var fitScale = Math.min(1, baseAvail() / window.__docxBaseWidth);
        host.style.zoom = fitScale * currentZoom;
      }
    } else {
      root.style.zoom = currentZoom;
    }
  };
</script>
${scripts}
<script>
  function configureOfflinePdfWorker() {
    try {
      if (window.__PDF_WORKER_SRC) {
        var blob = new Blob([window.__PDF_WORKER_SRC], { type: 'application/javascript' });
        pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(blob);
        return true;
      }
    } catch (e) {}
    return false;
  }

  async function renderPdf(bytes) {
    var hasWorker = configureOfflinePdfWorker();
    var docParams = hasWorker ? { data: bytes } : { data: bytes, disableWorker: true };
    var pdf;
    try {
      pdf = await pdfjsLib.getDocument(docParams).promise;
    } catch (workerErr) {
      pdf = await pdfjsLib.getDocument({ data: bytes, disableWorker: true }).promise;
    }
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var availW = baseAvail();
    var els = [];
    for (var n = 1; n <= pdf.numPages; n++) {
      var page = await pdf.getPage(n);
      var base = page.getViewport({ scale: 1 });
      var cssScale = availW / base.width;
      var div = document.createElement('div');
      div.className = 'page';
      div.style.width = Math.floor(base.width * cssScale) + 'px';
      div.style.height = Math.floor(base.height * cssScale) + 'px';
      div.dataset.n = n;
      root.appendChild(div);
      els.push(div);
      if (n === 1) post({ type: 'ready', pages: pdf.numPages });
    }
    var rendered = {};
    async function draw(div) {
      var n = +div.dataset.n;
      if (rendered[n]) return;
      rendered[n] = true;
      var page = await pdf.getPage(n);
      var base = page.getViewport({ scale: 1 });
      var vp = page.getViewport({ scale: (availW / base.width) * dpr });
      var c = document.createElement('canvas');
      c.width = Math.floor(vp.width);
      c.height = Math.floor(vp.height);
      div.appendChild(c);
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) draw(e.target); });
    }, { rootMargin: '1200px 0px' });
    els.forEach(function (d) { io.observe(d); });
    trackPages(els);
    extractPdfText(pdf);
  }

  function extractPdfText(pdf) {
    (async function () {
      var out = [], budget = 600000, max = Math.min(pdf.numPages, 150);
      for (var n = 1; n <= max && budget > 0; n++) {
        var page = await pdf.getPage(n);
        var tc = await page.getTextContent();
        var lines = [], cur = null;
        tc.items.forEach(function (it) {
          if (typeof it.str !== 'string') return;
          var x = it.transform[4], y = it.transform[5], h = Math.abs(it.transform[3]) || it.height || 0;
          if (cur && Math.abs(y - cur.y) > Math.max(2, h * 0.5)) { lines.push(cur); cur = null; }
          if (!cur) cur = { text: '', y: y, h: h, x0: x, x1: x };
          cur.text += it.str;
          if (h > cur.h) cur.h = h;
          if (it.str.trim()) { cur.x0 = Math.min(cur.x0, x); cur.x1 = Math.max(cur.x1, x + (it.width || 0)); }
          if (it.hasEOL) { lines.push(cur); cur = null; }
        });
        if (cur) lines.push(cur);
        lines = lines.filter(function (l) { return l.text.trim(); });
        var gaps = [];
        for (var i = 1; i < lines.length; i++) { var d = lines[i - 1].y - lines[i].y; if (d > 0) gaps.push(d); }
        gaps.sort(function (a, b) { return a - b; });
        var typical = gaps.length ? gaps[Math.floor(gaps.length * 0.2)] : 0;
        var right = 0;
        lines.forEach(function (l) { right = Math.max(right, l.x1); });
        var paras = [], p = null;
        lines.forEach(function (l, i) {
          var t = l.text.trim().split(' ').filter(Boolean).join(' ');
          var prev = lines[i - 1];
          var gap = prev ? prev.y - l.y : 0;
          var prevShort = prev && right && (right - prev.x1) > Math.max(24, (right - prev.x0) * 0.15);
          var fresh = !p || gap <= 0 || (typical && gap > typical * 1.3) || Math.abs(l.h - p.size) > 1.2 || prevShort;
          if (fresh) { if (p) paras.push(p); p = { text: t, size: Math.round(l.h * 10) / 10 }; }
          else p.text = p.text.slice(-1) === '-' ? p.text.slice(0, -1) + t : p.text + ' ' + t;
        });
        if (p) paras.push(p);
        paras.forEach(function (q) { budget -= q.text.length; });
        out.push({ paras: paras });
      }
      post({ type: 'text', pages: out, numPages: pdf.numPages });
    })().catch(function () {});
  }

  async function renderDocx(bytes) {
    var host = document.createElement('div');
    root.appendChild(host);
    await docx.renderAsync(bytes.buffer, host, null, {
      className: 'docx',
      inWrapper: true,
      breakPages: true,
      ignoreLastRenderedPageBreak: false,
      experimental: true,
      useBase64URL: true,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
    });
    paginateDocx(host);
    var pages = host.querySelectorAll('section.docx');
    var widest = 0;
    pages.forEach(function (p) { widest = Math.max(widest, p.offsetWidth); });
    window.__docxBaseWidth = widest || 794;
    if (widest > 0) host.style.zoom = Math.min(1, baseAvail() / widest) * currentZoom;
    post({ type: 'ready', pages: pages.length || 1 });
    trackPages(Array.prototype.slice.call(pages));
  }

  function paginateDocx(host) {
    var guard = 0;
    var queue = Array.prototype.slice.call(host.querySelectorAll('section.docx'));
    while (queue.length && guard++ < 400) {
      var sec = queue.shift();
      var cs = getComputedStyle(sec);
      var pageH = parseFloat(cs.minHeight) || 0;
      if (!pageH || sec.scrollHeight <= pageH + 2) continue;
      var article = sec.querySelector(':scope > article') || sec;
      var limit = sec.getBoundingClientRect().top + pageH - (parseFloat(cs.paddingBottom) || 0);
      var kids = Array.prototype.slice.call(article.children);
      var cut = -1;
      for (var i = 0; i < kids.length; i++) {
        if (kids[i].getBoundingClientRect().bottom > limit) { cut = i; break; }
      }
      if (cut <= 0) { if (cut === 0 && kids.length > 1) cut = 1; else continue; }
      var next = sec.cloneNode(false);
      var nextArticle = article === sec ? next : article.cloneNode(false);
      if (nextArticle !== next) next.appendChild(nextArticle);
      for (var k = cut; k < kids.length; k++) nextArticle.appendChild(kids[k]);
      sec.parentNode.insertBefore(next, sec.nextSibling);
      queue.unshift(next);
    }
  }

  async function renderPptx(bytes) {
    var w = baseAvail();
    var host = document.createElement('div');
    host.id = 'pptx';
    root.appendChild(host);
    var viewer = pptxPreview.init(host, { width: w, height: Math.round(w * 9 / 16) });
    await viewer.preview(bytes.buffer);
    setTimeout(function () {
      var slides = host.querySelectorAll('.pptx-preview-slide-wrapper');
      post({ type: 'ready', pages: slides.length || 1 });
      if (slides.length) trackPages(Array.prototype.slice.call(slides));
    }, 280);
  }

  window.__loadDoc = function (b64) {
    if (failed) return;
    try {
      var bytes = b64ToBytes(b64);
      var job = KIND === 'pdf' ? renderPdf(bytes) : KIND === 'docx' ? renderDocx(bytes) : renderPptx(bytes);
      job.catch(function (e) { __fail(e && e.message ? e.message : e); });
    } catch (e) { __fail(e && e.message ? e.message : e); }
  };
  post({ type: 'loaded' });
</script>
</body></html>`;
}
