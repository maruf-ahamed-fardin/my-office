import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { OriginalKind, readFileBase64 } from '../../core/original-file';
import { PdfPara } from '../../core/pdf-text';
import { useTheme } from '../../theme/ThemeContext';
import { useLayout } from '../../theme/useLayout';
import { RADIUS, SPACE, TYPE } from '../../theme/theme';
import { Button, Touchable } from '../ui/primitives';
import { buildOriginalHtml } from './originalHtml';

import { fontWeightStyle } from '../../theme/theme';
interface OriginalDocumentViewProps {
  uri: string;
  kind: OriginalKind;
  height: number;
  /** Switch to the structured editable view */
  onFallback: () => void;
  /** PDF only: exact per-page text read by the renderer, for the editable view */
  onText?: (data: { pages: { paras: PdfPara[] }[]; numPages: number }) => void;
}

/** injectJavaScript with one multi-megabyte string stalls Android; send the file in slices. */
const INJECT_CHUNK = 512 * 1024;
const ZOOMS = [1, 1.25, 1.5, 2] as const;

type Status = 'loading' | 'ready' | 'error';

export const OriginalDocumentView: React.FC<OriginalDocumentViewProps> = ({
  uri,
  kind,
  height,
  onFallback,
  onText,
}) => {
  const theme = useTheme();
  const { isPhone, gutter } = useLayout();
  const canvasBg = theme.sunken;
  const html = useMemo(() => buildOriginalHtml(kind, canvasBg), [kind, canvasBg]);

  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [pages, setPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [zoomIdx, setZoomIdx] = useState(0);

  const b64 = useRef<string | null>(null);
  const htmlLoaded = useRef(false);
  const injected = useRef(false);
  const webRef = useRef<React.ComponentRef<typeof WebView>>(null);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  const evalInViewer = (js: string) => {
    if (Platform.OS === 'web') {
      const w = frameRef.current?.contentWindow as
        | (Window & {
            __loadDoc?: (b: string) => void;
            __setZoom?: (z: number) => void;
            __jumpPage?: (idx: number) => void;
          })
        | null;
      return w;
    }
    if (js) webRef.current?.injectJavaScript(`${js}; true;`);
    return null;
  };

  const inject = () => {
    if (injected.current || !b64.current || !htmlLoaded.current) return;
    injected.current = true;
    if (Platform.OS === 'web') {
      const w = evalInViewer('');
      w?.__loadDoc?.(b64.current);
    } else {
      const data = b64.current;
      const web = webRef.current;
      if (!web) return;
      web.injectJavaScript('window.__parts = []; true;');
      for (let i = 0; i < data.length; i += INJECT_CHUNK) {
        web.injectJavaScript(
          `window.__parts.push(${JSON.stringify(data.slice(i, i + INJECT_CHUNK))}); true;`
        );
      }
      web.injectJavaScript(
        "window.__loadDoc(window.__parts.join('')); window.__parts = null; true;"
      );
    }
  };

  useEffect(() => {
    let alive = true;
    setStatus('loading');
    setCurrentPage(0);
    setZoomIdx(0);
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
        setError('This file copy could not be read from device storage.');
        setStatus('error');
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uri, attempt]);

  const applyZoom = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(ZOOMS.length - 1, nextIdx));
    setZoomIdx(clamped);
    const z = ZOOMS[clamped];
    if (Platform.OS === 'web') {
      evalInViewer('')?.__setZoom?.(z);
    } else {
      evalInViewer(`window.__setZoom && window.__setZoom(${z})`);
    }
  };

  const jumpPage = (idx: number) => {
    const clamped = Math.max(0, Math.min(Math.max(0, pages - 1), idx));
    setCurrentPage(clamped);
    if (Platform.OS === 'web') {
      evalInViewer('')?.__jumpPage?.(clamped);
    } else {
      evalInViewer(`window.__jumpPage && window.__jumpPage(${clamped})`);
    }
  };

  const handleMessage = (raw: string) => {
    let msg: {
      type: string;
      pages?: number | { paras: PdfPara[] }[];
      current?: number;
      total?: number;
      numPages?: number;
      message?: string;
    };
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (msg.type === 'loaded') {
      htmlLoaded.current = true;
      inject();
    } else if (msg.type === 'ready') {
      setPages(typeof msg.pages === 'number' ? msg.pages : 0);
      setStatus('ready');
    } else if (msg.type === 'page' && typeof msg.current === 'number') {
      setCurrentPage(msg.current);
    } else if (msg.type === 'text' && Array.isArray(msg.pages)) {
      onTextRef.current?.({
        pages: msg.pages,
        numPages: msg.numPages || msg.pages.length,
      });
    } else if (msg.type === 'error') {
      setError(`Could not render this document offline (${msg.message || 'unknown error'}).`);
      setStatus('error');
    }
  };

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onMsg = (e: MessageEvent) => {
      if (
        frameRef.current &&
        e.source === frameRef.current.contentWindow &&
        typeof e.data === 'string'
      ) {
        handleMessage(e.data);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unitLabel = kind === 'pptx' ? 'Slide' : 'Page';
  const toolbarH = 44;

  const frame =
    Platform.OS === 'web' ? (
      React.createElement('iframe', {
        key: attempt,
        ref: frameRef,
        srcDoc: html,
        title: 'Document viewer',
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
        allowFileAccess
        style={{ flex: 1, backgroundColor: canvasBg }}
      />
    );

  return (
    <View
      style={{
        height,
        borderRadius: isPhone ? 0 : RADIUS.lg,
        marginHorizontal: isPhone ? -gutter : 0,
        borderWidth: isPhone ? 0 : 1,
        borderColor: theme.border,
        overflow: 'hidden',
        backgroundColor: canvasBg,
      }}
    >
      {/* Desktop-browser style viewer chrome bar */}
      <View
        style={{
          height: toolbarH,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: SPACE.md,
          backgroundColor: theme.card,
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {pages > 1 ? (
            <>
              <Touchable
                onPress={() => jumpPage(currentPage - 1)}
                disabled={currentPage === 0}
                accessibilityLabel={`Previous ${unitLabel.toLowerCase()}`}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: RADIUS.sm,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: theme.cardAlt,
                }}
              >
                <Feather name="chevron-up" size={15} color={theme.text} />
              </Touchable>
              <Text style={{ fontSize: 12.5, ...fontWeightStyle('600'), color: theme.text, minWidth: 74, textAlign: 'center' }}>
                {unitLabel} {currentPage + 1} / {pages}
              </Text>
              <Touchable
                onPress={() => jumpPage(currentPage + 1)}
                disabled={currentPage >= pages - 1}
                accessibilityLabel={`Next ${unitLabel.toLowerCase()}`}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: RADIUS.sm,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: theme.cardAlt,
                }}
              >
                <Feather name="chevron-down" size={15} color={theme.text} />
              </Touchable>
            </>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Feather name="check-circle" size={13} color={theme.success} />
              <Text style={{ fontSize: 12.5, ...fontWeightStyle('600'), color: theme.subtext }}>
                {kind.toUpperCase()} Reader · Offline
              </Text>
            </View>
          )}
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: theme.cardAlt,
            borderRadius: RADIUS.sm,
            padding: 2,
          }}
        >
          <Touchable
            onPress={() => applyZoom(zoomIdx - 1)}
            disabled={zoomIdx === 0}
            accessibilityLabel="Zoom out"
            style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}
          >
            <Feather name="minus" size={14} color={theme.text} />
          </Touchable>
          <Touchable
            onPress={() => applyZoom(0)}
            scaleOnPress={false}
            accessibilityLabel="Fit width"
            style={{ minWidth: 44, height: 28, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ fontSize: 12, ...fontWeightStyle('700'), color: theme.text }}>
              {zoomIdx === 0 ? 'Fit' : `${Math.round(ZOOMS[zoomIdx] * 100)}%`}
            </Text>
          </Touchable>
          <Touchable
            onPress={() => applyZoom(zoomIdx + 1)}
            disabled={zoomIdx === ZOOMS.length - 1}
            accessibilityLabel="Zoom in"
            style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}
          >
            <Feather name="plus" size={14} color={theme.text} />
          </Touchable>
        </View>
      </View>

      <View style={{ flex: 1 }}>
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
            <Text style={[TYPE.callout, { color: theme.subtext }]}>
              Rendering {kind.toUpperCase()} offline…
            </Text>
          </View>
        ) : null}

        {status === 'error' ? (
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              padding: SPACE.xxl,
              gap: SPACE.md,
            }}
          >
            <Text style={[TYPE.headline, { color: theme.text, textAlign: 'center' }]}>
              Couldn’t render the original layout
            </Text>
            <Text
              style={[
                TYPE.callout,
                { color: theme.subtext, textAlign: 'center', maxWidth: 320 },
              ]}
            >
              {error}
            </Text>
            <View style={{ flexDirection: 'row', gap: SPACE.sm, marginTop: SPACE.sm }}>
              <Button
                label="Try again"
                icon="refresh-cw"
                variant="secondary"
                onPress={() => setAttempt((a) => a + 1)}
              />
              <Button label="Open Editor" icon="edit-3" onPress={onFallback} />
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
};
