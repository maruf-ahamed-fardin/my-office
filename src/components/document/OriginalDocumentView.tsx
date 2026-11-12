import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { OriginalKind, readFileBase64 } from '../../core/original-file';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS, SPACE, TYPE } from '../../theme/theme';
import { Button } from '../ui/primitives';
import { buildOriginalHtml } from './originalHtml';

interface OriginalDocumentViewProps {
  uri: string;
  kind: OriginalKind;
  height: number;
  /** Switch to the editable (parsed) view */
  onFallback: () => void;
}

type Status = 'loading' | 'ready' | 'error';

export const OriginalDocumentView: React.FC<OriginalDocumentViewProps> = ({ uri, kind, height, onFallback }) => {
  const theme = useTheme();
  const canvasBg = theme.isDark ? '#1A1916' : '#E7E4DD';
  const html = useMemo(() => buildOriginalHtml(kind, canvasBg), [kind, canvasBg]);

  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [pages, setPages] = useState(0);

  const b64 = useRef<string | null>(null);
  const htmlLoaded = useRef(false);
  const injected = useRef(false);
  const webRef = useRef<React.ComponentRef<typeof WebView>>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);

  const inject = () => {
    if (injected.current || !b64.current || !htmlLoaded.current) return;
    injected.current = true;
    if (Platform.OS === 'web') {
      const w = frameRef.current?.contentWindow as (Window & { __loadDoc?: (b: string) => void }) | null;
      w?.__loadDoc?.(b64.current);
    } else {
      webRef.current?.injectJavaScript(`window.__loadDoc(${JSON.stringify(b64.current)}); true;`);
    }
  };

  // Read the file bytes
  useEffect(() => {
    let alive = true;
    setStatus('loading');
    b64.current = null;
    htmlLoaded.current = false;
    injected.current = false;
    readFileBase64(uri)
      .then((data) => {
        if (!alive) return;
        b64.current = data;
        inject();
      })
      .catch(() => {
        if (!alive) return;
        setError('The original file is no longer available on this device.');
        setStatus('error');
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uri, attempt]);

  const handleMessage = (raw: string) => {
    let msg: { type: string; pages?: number; message?: string };
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (msg.type === 'loaded') {
      htmlLoaded.current = true;
      inject();
    } else if (msg.type === 'ready') {
      setPages(msg.pages || 0);
      setStatus('ready');
    } else if (msg.type === 'error') {
      setError(
        msg.message === 'offline'
          ? 'Connect to the internet once to load the document renderer, then try again.'
          : `This file could not be rendered (${msg.message}).`
      );
      setStatus('error');
    }
  };

  // Web: listen to iframe postMessage
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onMsg = (e: MessageEvent) => {
      if (frameRef.current && e.source === frameRef.current.contentWindow && typeof e.data === 'string') {
        handleMessage(e.data);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const frame =
    Platform.OS === 'web' ? (
      React.createElement('iframe', {
        key: attempt,
        ref: frameRef,
        srcDoc: html,
        title: 'Document',
        style: { width: '100%', height: '100%', border: 'none', display: 'block' },
      })
    ) : (
      <WebView
        key={attempt}
        ref={webRef}
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://folio.local/' }}
        onMessage={(e: WebViewMessageEvent) => handleMessage(e.nativeEvent.data)}
        nestedScrollEnabled
        style={{ flex: 1, backgroundColor: canvasBg }}
      />
    );

  return (
    <View style={{ height, borderRadius: RADIUS.xl, overflow: 'hidden', backgroundColor: canvasBg }}>
      {status !== 'error' ? frame : null}

      {status === 'loading' ? (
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
            gap: 12,
            backgroundColor: canvasBg,
          }}
        >
          <ActivityIndicator color={theme.accent} />
          <Text style={[TYPE.callout, { color: theme.subtext }]}>Opening original document…</Text>
        </View>
      ) : null}

      {status === 'error' ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACE.xxl, gap: SPACE.md }}>
          <Text style={[TYPE.headline, { color: theme.text, textAlign: 'center' }]}>Couldn’t show the original</Text>
          <Text style={[TYPE.callout, { color: theme.subtext, textAlign: 'center', maxWidth: 320 }]}>{error}</Text>
          <View style={{ flexDirection: 'row', gap: SPACE.sm, marginTop: SPACE.sm }}>
            <Button label="Try again" icon="refresh-cw" variant="secondary" onPress={() => setAttempt((a) => a + 1)} />
            <Button label="Editable view" icon="edit-3" onPress={onFallback} />
          </View>
        </View>
      ) : null}

      {status === 'ready' && pages > 0 ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: RADIUS.pill,
            backgroundColor: 'rgba(18,18,16,0.72)',
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
            {pages} {kind === 'pptx' ? (pages === 1 ? 'slide' : 'slides') : pages === 1 ? 'page' : 'pages'}
          </Text>
        </View>
      ) : null}
    </View>
  );
};
