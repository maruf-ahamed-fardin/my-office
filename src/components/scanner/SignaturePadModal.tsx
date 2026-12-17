import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { haptic } from '../../core/haptics';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TYPE } from '../../theme/theme';
import { Button, IconButton } from '../ui/primitives';

import { fontWeightStyle } from '../../theme/theme';
interface SignaturePadModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (pngDataUri: string) => void;
}

const INK_COLORS = [
  { id: 'black', label: 'Executive Ink', hex: '#0F172A' },
  { id: 'blue', label: 'Ballpoint Blue', hex: '#1D4ED8' },
  { id: 'red', label: 'Official Stamp', hex: '#DC2626' },
] as const;

function buildSignaturePadHtml(): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<style>
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100%;
    overflow: hidden; background: #FFFFFF;
    touch-action: none; user-select: none; -webkit-user-select: none;
  }
  canvas { display: block; width: 100%; height: 100%; touch-action: none; cursor: crosshair; }
  #guide {
    position: absolute; left: 24px; right: 24px; bottom: 26%;
    border-bottom: 1.5px dashed #CBD5E1; pointer-events: none;
  }
  #hint {
    position: absolute; left: 24px; bottom: calc(26% + 8px);
    font: 600 11px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    letter-spacing: 0.8px; color: #94A3B8; text-transform: uppercase; pointer-events: none;
  }
</style>
</head>
<body>
<div id="guide"></div>
<div id="hint">Sign here</div>
<canvas id="pad"></canvas>
<script>
(function() {
  function post(msg) {
    var s = JSON.stringify(msg);
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(s);
    } else if (window.parent && window.parent !== window) {
      window.parent.postMessage(s, '*');
    }
  }

  var pad = document.getElementById('pad');
  var ctx = pad.getContext('2d', { willReadFrequently: true });
  var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  var strokes = []; // [{ color, points: [{x, y, w}] }]
  var current = null;
  var inkColor = '#0F172A';

  function resize() {
    var w = window.innerWidth || 340;
    var h = window.innerHeight || 220;
    pad.width = Math.max(1, Math.round(w * dpr));
    pad.height = Math.max(1, Math.round(h * dpr));
    redraw();
  }
  window.addEventListener('resize', resize);

  function redraw() {
    ctx.save();
    ctx.clearRect(0, 0, pad.width, pad.height);
    ctx.scale(dpr, dpr);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (var s = 0; s < strokes.length; s++) {
      var st = strokes[s];
      var pts = st.points;
      if (!pts.length) continue;
      ctx.strokeStyle = st.color;
      ctx.fillStyle = st.color;
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, pts[0].w * 0.5, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      for (var i = 1; i < pts.length; i++) {
        var p0 = pts[i - 1], p1 = pts[i];
        var mx = (p0.x + p1.x) * 0.5, my = (p0.y + p1.y) * 0.5;
        ctx.lineWidth = (p0.w + p1.w) * 0.5;
        ctx.beginPath();
        if (i === 1) {
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(mx, my);
        } else {
          var prev = pts[i - 2];
          ctx.moveTo((prev.x + p0.x) * 0.5, (prev.y + p0.y) * 0.5);
          ctx.quadraticCurveTo(p0.x, p0.y, mx, my);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  pad.addEventListener('pointerdown', function(ev) {
    var r = pad.getBoundingClientRect();
    var x = ev.clientX - r.left, y = ev.clientY - r.top;
    current = { color: inkColor, points: [{ x: x, y: y, t: Date.now(), w: 3.4 }] };
    strokes.push(current);
    pad.setPointerCapture(ev.pointerId);
    redraw();
    post({ type: 'count', count: strokes.length });
  });

  pad.addEventListener('pointermove', function(ev) {
    if (!current) return;
    var r = pad.getBoundingClientRect();
    var x = ev.clientX - r.left, y = ev.clientY - r.top;
    var last = current.points[current.points.length - 1];
    var dist = Math.hypot(x - last.x, y - last.y);
    if (dist < 1.5) return;
    var dt = Math.max(1, Date.now() - last.t);
    var vel = dist / dt;
    // Natural fountain-pen pressure feel: faster stroke = slightly thinner line
    var targetW = Math.max(1.8, Math.min(4.6, 4.3 - vel * 0.75));
    var w = last.w * 0.6 + targetW * 0.4;
    current.points.push({ x: x, y: y, t: Date.now(), w: w });
    redraw();
  });

  function finishStroke() { current = null; }
  pad.addEventListener('pointerup', finishStroke);
  pad.addEventListener('pointercancel', finishStroke);

  window.__setInk = function(hex) { inkColor = hex; };
  window.__undo = function() {
    strokes.pop();
    redraw();
    post({ type: 'count', count: strokes.length });
  };
  window.__clear = function() {
    strokes = [];
    redraw();
    post({ type: 'count', count: 0 });
  };
  window.__exportTrimmed = function() {
    if (!strokes.length) {
      post({ type: 'exported', dataUrl: '' });
      return;
    }
    var w = pad.width, h = pad.height;
    var data = ctx.getImageData(0, 0, w, h).data;
    var minX = w, minY = h, maxX = 0, maxY = 0, found = false;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        if (data[((y * w + x) << 2) + 3] > 12) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          found = true;
        }
      }
    }
    if (!found) {
      post({ type: 'exported', dataUrl: '' });
      return;
    }
    var padPx = Math.round(14 * dpr);
    minX = Math.max(0, minX - padPx);
    minY = Math.max(0, minY - padPx);
    maxX = Math.min(w - 1, maxX + padPx);
    maxY = Math.min(h - 1, maxY + padPx);
    var tw = Math.max(16, maxX - minX + 1);
    var th = Math.max(16, maxY - minY + 1);

    var out = document.createElement('canvas');
    out.width = tw; out.height = th;
    out.getContext('2d').drawImage(pad, minX, minY, tw, th, 0, 0, tw, th);
    post({ type: 'exported', dataUrl: out.toDataURL('image/png') });
  };

  resize();
})();
</script>
</body>
</html>`;
}

export const SignaturePadModal: React.FC<SignaturePadModalProps> = ({
  visible,
  onClose,
  onSave,
}) => {
  const theme = useTheme();
  const html = useMemo(() => buildSignaturePadHtml(), []);
  const [ink, setInk] = useState<string>(INK_COLORS[0].hex);
  const [strokeCount, setStrokeCount] = useState(0);
  const webRef = useRef<React.ComponentRef<typeof WebView>>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (visible) {
      setStrokeCount(0);
      setInk(INK_COLORS[0].hex);
    }
  }, [visible]);

  const evalPad = (js: string) => {
    if (Platform.OS === 'web') {
      const win = frameRef.current?.contentWindow as
        | (Window & { eval?: (s: string) => unknown })
        | null;
      win?.eval?.(js);
    } else {
      webRef.current?.injectJavaScript(`${js}; true;`);
    }
  };

  const handleMessage = (raw: string) => {
    try {
      const msg = JSON.parse(raw);
      if (msg.type === 'count') {
        setStrokeCount(Number(msg.count || 0));
      } else if (msg.type === 'exported') {
        if (msg.dataUrl) {
          haptic('success');
          onSave(String(msg.dataUrl));
          onClose();
        }
      }
    } catch {
      // ignore non-json messages
    }
  };

  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) return;
    const listener = (ev: MessageEvent) => {
      if (typeof ev.data === 'string') handleMessage(ev.data);
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: theme.overlay,
          justifyContent: 'center',
          padding: SPACE.lg,
        }}
      >
        <SafeAreaView
          style={{
            width: '100%',
            maxWidth: 540,
            alignSelf: 'center',
            backgroundColor: theme.card,
            borderRadius: RADIUS.xl,
            borderWidth: 1,
            borderColor: theme.border,
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: SPACE.lg,
              paddingVertical: SPACE.md,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
            }}
          >
            <View>
              <Text style={[TYPE.headline, { color: theme.text }]}>
                Draw Signature
              </Text>
              <Text style={[TYPE.caption, { color: theme.muted }]}>
                Draw with your finger — transparent ink overlay
              </Text>
            </View>
            <IconButton icon="x" onPress={onClose} accessibilityLabel="Close signature pad" />
          </View>

          {/* Ink Color Bar + Undo / Clear */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: SPACE.lg,
              paddingVertical: SPACE.sm,
              backgroundColor: theme.cardAlt,
              borderBottomWidth: 1,
              borderBottomColor: theme.border,
              flexWrap: 'wrap',
              gap: 8,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {INK_COLORS.map((c) => {
                const active = ink === c.hex;
                return (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => {
                      haptic('select');
                      setInk(c.hex);
                      evalPad(`window.__setInk && window.__setInk(${JSON.stringify(c.hex)})`);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: RADIUS.pill,
                      borderWidth: 1.5,
                      borderColor: active ? theme.accent : theme.border,
                      backgroundColor: active ? theme.accentSoft : theme.card,
                    }}
                  >
                    <View
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 7,
                        backgroundColor: c.hex,
                      }}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        ...fontWeightStyle('600'),
                        color: active ? theme.accentText : theme.subtext,
                      }}
                    >
                      {c.id.charAt(0).toUpperCase() + c.id.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Button
                label="Undo"
                icon="rotate-ccw"
                size="sm"
                variant="ghost"
                disabled={strokeCount === 0}
                onPress={() => evalPad('window.__undo && window.__undo()')}
              />
              <Button
                label="Clear"
                icon="trash-2"
                size="sm"
                variant="ghost"
                disabled={strokeCount === 0}
                onPress={() => evalPad('window.__clear && window.__clear()')}
              />
            </View>
          </View>

          {/* White Paper Signature Drawing Canvas */}
          <View
            style={{
              height: 230,
              margin: SPACE.md,
              borderRadius: RADIUS.lg,
              borderWidth: 1,
              borderColor: theme.borderStrong,
              overflow: 'hidden',
              backgroundColor: '#FFFFFF',
            }}
          >
            {Platform.OS === 'web' ? (
              React.createElement('iframe', {
                ref: frameRef,
                srcDoc: html,
                title: 'Signature Pad',
                style: { width: '100%', height: '100%', border: 'none' },
              })
            ) : (
              <WebView
                ref={webRef}
                originWhitelist={['*']}
                source={{ html }}
                javaScriptEnabled
                scrollEnabled={false}
                bounces={false}
                overScrollMode="never"
                style={{ flex: 1, backgroundColor: '#FFFFFF' }}
                onMessage={(e: WebViewMessageEvent) => handleMessage(e.nativeEvent.data)}
              />
            )}
          </View>

          {/* Footer CTAs */}
          <View
            style={{
              flexDirection: 'row',
              gap: SPACE.sm,
              paddingHorizontal: SPACE.lg,
              paddingBottom: SPACE.lg,
            }}
          >
            <Button label="Cancel" variant="secondary" flex onPress={onClose} />
            <Button
              label="Place Signature"
              icon="check"
              flex
              disabled={strokeCount === 0}
              onPress={() => evalPad('window.__exportTrimmed && window.__exportTrimmed()')}
            />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
};
