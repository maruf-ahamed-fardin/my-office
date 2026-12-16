import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { ScanFilterPreset, ScanQualityPreset } from '../../core/file-types';
import { readFileBase64 } from '../../core/original-file';
import { useTheme } from '../../theme/ThemeContext';
import { buildScannerEngineHtml } from './scannerEngineHtml';

export interface QuadPoint {
  x: number;
  y: number;
}

export interface BakedScanResult {
  dataUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
  quad: QuadPoint[];
}

export interface ScannerWorkbenchHandle {
  quadAction: (action: 'auto' | 'full' | 'rotate90') => void;
  setSignature: (pngDataUri: string | null) => void;
  bakeOutput: (quality?: ScanQualityPreset) => Promise<BakedScanResult>;
  processRawImage: (
    rawUri: string,
    preset: ScanFilterPreset,
    quality: ScanQualityPreset,
    brightness?: number,
    contrast?: number
  ) => Promise<BakedScanResult>;
  runOcr: () => Promise<string>;
  composeIdCardA4: (
    frontDataUri: string | null,
    backDataUri: string | null,
    quality?: ScanQualityPreset
  ) => Promise<{ dataUrl: string; sizeBytes: number }>;
}

interface ScannerWorkbenchProps {
  imageUri: string;
  pageId: string;
  mode: 'crop' | 'enhance';
  filter: ScanFilterPreset;
  brightness: number;
  contrast: number;
  quality: ScanQualityPreset;
  initialQuad?: QuadPoint[];
  autoDetectOnLoad?: boolean;
  signatureUri?: string | null;
  onQuadChange?: (quad: QuadPoint[]) => void;
  onError?: (msg: string) => void;
}

const INJECT_CHUNK = 384 * 1024;

export const ScannerWorkbenchView = forwardRef<
  ScannerWorkbenchHandle,
  ScannerWorkbenchProps
>(
  (
    {
      imageUri,
      pageId,
      mode,
      filter,
      brightness,
      contrast,
      quality,
      initialQuad,
      autoDetectOnLoad = true,
      signatureUri,
      onQuadChange,
      onError,
    },
    ref
  ) => {
    const theme = useTheme();
    const html = useMemo(
      () => buildScannerEngineHtml(theme.sunken, theme.accent),
      [theme.sunken, theme.accent]
    );

    const [loading, setLoading] = useState(true);
    const webRef = useRef<React.ComponentRef<typeof WebView>>(null);
    const frameRef = useRef<HTMLIFrameElement | null>(null);
    const bridgeReady = useRef(false);
    const pendingB64 = useRef<{ b64: string; mime: string } | null>(null);
    const loadedKey = useRef('');

    const bakeWaiters = useRef<
      Record<
        string,
        { resolve: (r: BakedScanResult) => void; reject: (e: Error) => void }
      >
    >({});
    const idCardWaiters = useRef<
      Record<
        string,
        {
          resolve: (r: { dataUrl: string; sizeBytes: number }) => void;
          reject: (e: Error) => void;
        }
      >
    >({});
    const ocrWaiter = useRef<{
      resolve: (txt: string) => void;
      reject: (e: Error) => void;
    } | null>(null);

    const evalJs = (code: string) => {
      if (Platform.OS === 'web') {
        const win = frameRef.current?.contentWindow as
          | (Window & { eval?: (s: string) => unknown })
          | null;
        if (win?.eval) win.eval(code);
      } else {
        webRef.current?.injectJavaScript(`${code}; true;`);
      }
    };

    const sendChunkedCall = (fnExprPrefix: string, largeStr: string, suffixArgs = '') => {
      if (Platform.OS === 'web') {
        const win = frameRef.current?.contentWindow as unknown as Record<
          string,
          (...args: unknown[]) => void
        > | null;
        if (!win) return;
        evalJs(`${fnExprPrefix}(${JSON.stringify(largeStr)}${suffixArgs})`);
        return;
      }
      const web = webRef.current;
      if (!web) return;
      web.injectJavaScript('window.__scParts = []; true;');
      for (let i = 0; i < largeStr.length; i += INJECT_CHUNK) {
        web.injectJavaScript(
          `window.__scParts.push(${JSON.stringify(largeStr.slice(i, i + INJECT_CHUNK))}); true;`
        );
      }
      web.injectJavaScript(
        `${fnExprPrefix}(window.__scParts.join('')${suffixArgs}); window.__scParts = null; true;`
      );
    };

    const flushLoadImage = () => {
      if (!bridgeReady.current || !pendingB64.current) return;
      const { b64, mime } = pendingB64.current;
      pendingB64.current = null;
      const initOpts = {
        mode,
        filter,
        brightness,
        contrast,
        quality,
        quad: initialQuad,
        autoDetect: autoDetectOnLoad && !initialQuad,
      };
      sendChunkedCall(
        'window.__loadImage',
        b64,
        `, ${JSON.stringify(mime)}, ${JSON.stringify(initOpts)}`
      );
    };

    // Load raw image whenever pageId or imageUri changes
    useEffect(() => {
      const key = `${pageId}::${imageUri}`;
      if (loadedKey.current === key) return;
      loadedKey.current = key;
      let alive = true;
      setLoading(true);
      const mime = imageUri.toLowerCase().includes('image/png') || imageUri.toLowerCase().endsWith('.png')
        ? 'image/png'
        : 'image/jpeg';
      readFileBase64(imageUri)
        .then((b64) => {
          if (!alive) return;
          pendingB64.current = { b64, mime };
          flushLoadImage();
        })
        .catch(() => {
          if (!alive) return;
          setLoading(false);
          onError?.('Could not read photo from device storage.');
        });
      return () => {
        alive = false;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pageId, imageUri]);

    // Sync live parameters without reloading the image
    useEffect(() => {
      if (!bridgeReady.current) return;
      evalJs(
        `window.__setParams && window.__setParams(${JSON.stringify({
          mode,
          filter,
          brightness,
          contrast,
          quality,
        })})`
      );
    }, [mode, filter, brightness, contrast, quality]);

    // Sync signature overlay
    useEffect(() => {
      if (!bridgeReady.current) return;
      if (!signatureUri) {
        evalJs('window.__setSignature && window.__setSignature(null)');
      } else {
        sendChunkedCall('window.__setSignature', signatureUri);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [signatureUri]);

    useImperativeHandle(ref, () => ({
      quadAction: (act) => {
        evalJs(`window.__quadAction && window.__quadAction(${JSON.stringify(act)})`);
      },
      setSignature: (pngDataUri) => {
        if (!pngDataUri) {
          evalJs('window.__setSignature && window.__setSignature(null)');
        } else {
          sendChunkedCall('window.__setSignature', pngDataUri);
        }
      },
      bakeOutput: (q) =>
        new Promise<BakedScanResult>((resolve, reject) => {
          const reqId = `bake-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          bakeWaiters.current[reqId] = { resolve, reject };
          evalJs(
            `window.__bakeOutput && window.__bakeOutput(${JSON.stringify(reqId)}, ${JSON.stringify(
              q || quality
            )})`
          );
          setTimeout(() => {
            if (bakeWaiters.current[reqId]) {
              delete bakeWaiters.current[reqId];
              reject(new Error('Image processing timed out'));
            }
          }, 12000);
        }),
      processRawImage: async (rawUri, preset, reqQuality, br = 0, ct = 0) => {
        const b64 = await readFileBase64(rawUri);
        const mime =
          rawUri.toLowerCase().includes('image/png') || rawUri.toLowerCase().endsWith('.png')
            ? 'image/png'
            : 'image/jpeg';
        return new Promise<BakedScanResult>((resolve, reject) => {
          const reqId = `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          bakeWaiters.current[reqId] = { resolve, reject };
          if (Platform.OS === 'web') {
            evalJs(
              `window.__processBatchRaw(${JSON.stringify(reqId)}, ${JSON.stringify(
                b64
              )}, ${JSON.stringify(mime)}, ${JSON.stringify(preset)}, ${JSON.stringify(
                reqQuality
              )}, ${br}, ${ct})`
            );
          } else {
            const web = webRef.current;
            if (!web) {
              reject(new Error('Scanner canvas not ready'));
              return;
            }
            web.injectJavaScript('window.__bParts = []; true;');
            for (let i = 0; i < b64.length; i += INJECT_CHUNK) {
              web.injectJavaScript(
                `window.__bParts.push(${JSON.stringify(b64.slice(i, i + INJECT_CHUNK))}); true;`
              );
            }
            web.injectJavaScript(
              `window.__processBatchRaw(${JSON.stringify(reqId)}, window.__bParts.join(''), ${JSON.stringify(
                mime
              )}, ${JSON.stringify(preset)}, ${JSON.stringify(
                reqQuality
              )}, ${br}, ${ct}); window.__bParts = null; true;`
            );
          }
          setTimeout(() => {
            if (bakeWaiters.current[reqId]) {
              delete bakeWaiters.current[reqId];
              reject(new Error('Batch image processing timed out'));
            }
          }, 15000);
        });
      },
      runOcr: () =>
        new Promise<string>((resolve, reject) => {
          ocrWaiter.current = { resolve, reject };
          evalJs('window.__runOcr && window.__runOcr()');
          setTimeout(() => {
            if (ocrWaiter.current) {
              ocrWaiter.current = null;
              reject(new Error('OCR timed out'));
            }
          }, 18000);
        }),
      composeIdCardA4: (frontDataUri, backDataUri, q) =>
        new Promise<{ dataUrl: string; sizeBytes: number }>((resolve, reject) => {
          const reqId = `idcard-${Date.now()}`;
          idCardWaiters.current[reqId] = { resolve, reject };
          if (Platform.OS === 'web') {
            evalJs(
              `window.__composeIdCardA4(${JSON.stringify(reqId)}, ${JSON.stringify(
                frontDataUri
              )}, ${JSON.stringify(backDataUri)}, ${JSON.stringify(q || quality)})`
            );
          } else {
            const web = webRef.current;
            if (!web) {
              reject(new Error('Scanner canvas not ready'));
              return;
            }
            const injectVar = (varName: string, val: string | null) => {
              if (!val) {
                web.injectJavaScript(`window.${varName} = null; true;`);
                return;
              }
              web.injectJavaScript(`window.${varName} = []; true;`);
              for (let i = 0; i < val.length; i += INJECT_CHUNK) {
                web.injectJavaScript(
                  `window.${varName}.push(${JSON.stringify(val.slice(i, i + INJECT_CHUNK))}); true;`
                );
              }
              web.injectJavaScript(`window.${varName} = window.${varName}.join(''); true;`);
            };
            injectVar('__idFront', frontDataUri);
            injectVar('__idBack', backDataUri);
            web.injectJavaScript(
              `window.__composeIdCardA4(${JSON.stringify(reqId)}, window.__idFront, window.__idBack, ${JSON.stringify(
                q || quality
              )}); window.__idFront = null; window.__idBack = null; true;`
            );
          }
          setTimeout(() => {
            if (idCardWaiters.current[reqId]) {
              delete idCardWaiters.current[reqId];
              reject(new Error('ID card composition timed out'));
            }
          }, 14000);
        }),
    }));

    const handleRawMessage = (raw: string) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw);
      } catch {
        return;
      }
      if (msg.type === 'ready') {
        bridgeReady.current = true;
        flushLoadImage();
        if (signatureUri) {
          sendChunkedCall('window.__setSignature', signatureUri);
        }
      } else if (msg.type === 'loaded') {
        setLoading(false);
        if (Array.isArray(msg.quad)) {
          onQuadChange?.(msg.quad as QuadPoint[]);
        }
      } else if (msg.type === 'quadChanged') {
        if (Array.isArray(msg.quad)) {
          onQuadChange?.(msg.quad as QuadPoint[]);
        }
      } else if (msg.type === 'baked') {
        const id = String(msg.reqId || '');
        const waiter = bakeWaiters.current[id];
        if (waiter) {
          delete bakeWaiters.current[id];
          if (msg.error) waiter.reject(new Error(String(msg.error)));
          else {
            waiter.resolve({
              dataUrl: String(msg.dataUrl || ''),
              sizeBytes: Number(msg.sizeBytes || 0),
              width: Number(msg.width || 0),
              height: Number(msg.height || 0),
              quad: (msg.quad as QuadPoint[]) || [],
            });
          }
        }
      } else if (msg.type === 'idCardComposed') {
        const id = String(msg.reqId || '');
        const waiter = idCardWaiters.current[id];
        if (waiter) {
          delete idCardWaiters.current[id];
          if (msg.error) waiter.reject(new Error(String(msg.error)));
          else {
            waiter.resolve({
              dataUrl: String(msg.dataUrl || ''),
              sizeBytes: Number(msg.sizeBytes || 0),
            });
          }
        }
      } else if (msg.type === 'ocrResult') {
        const w = ocrWaiter.current;
        if (w) {
          ocrWaiter.current = null;
          if (msg.error) w.reject(new Error(String(msg.error)));
          else w.resolve(String(msg.text || ''));
        }
      } else if (msg.type === 'error') {
        setLoading(false);
        onError?.(String(msg.message || 'Image processing error'));
      }
    };

    useEffect(() => {
      if (Platform.OS !== 'web') return;
      const listener = (ev: MessageEvent) => {
        if (typeof ev.data === 'string') handleRawMessage(ev.data);
      };
      window.addEventListener('message', listener);
      return () => window.removeEventListener('message', listener);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
      <View style={{ flex: 1, width: '100%', height: '100%', backgroundColor: theme.sunken }}>
        {Platform.OS === 'web' ? (
          React.createElement('iframe', {
            ref: frameRef,
            srcDoc: html,
            title: 'Scanner Workbench',
            style: {
              width: '100%',
              height: '100%',
              border: 'none',
              backgroundColor: theme.sunken,
            },
          })
        ) : (
          <WebView
            ref={webRef}
            originWhitelist={['*']}
            source={{ html }}
            javaScriptEnabled
            domStorageEnabled
            scrollEnabled={false}
            bounces={false}
            overScrollMode="never"
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            style={{ flex: 1, backgroundColor: theme.sunken }}
            onMessage={(e: WebViewMessageEvent) => handleRawMessage(e.nativeEvent.data)}
          />
        )}

        {loading ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.sunken,
            }}
          >
            <ActivityIndicator size="large" color={theme.accent} />
          </View>
        ) : null}
      </View>
    );
  }
);
