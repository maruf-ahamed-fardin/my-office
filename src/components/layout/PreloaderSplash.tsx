import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { MONO_FONT } from '../../theme/theme';

interface PreloaderSplashProps {
  visible: boolean;
  onComplete: () => void;
}

const ENGINE_MODULES = [
  { ext: 'PDF', label: '300 DPI Scan', color: '#E11D48' },
  { ext: 'DOCX', label: 'OpenXML DOM', color: '#2563EB' },
  { ext: 'XLSX', label: 'Formula Grid', color: '#10B981' },
  { ext: 'PPTX', label: '16:9 Keynote', color: '#EA580C' },
  { ext: 'SVG', label: 'Vector Tree', color: '#8B5CF6' },
  { ext: 'ZIP', label: 'Hex Stream', color: '#EAB308' },
];

const BOOT_LOGS = [
  { code: 'FS.MOUNT', msg: 'Mounting offline workspace & sandbox cache...' },
  { code: 'XML.INIT', msg: 'Binding OpenXML (DOCX / XLSX / PPTX) compiler...' },
  { code: 'PDF.LUTS', msg: 'Calibrating 300 DPI optical scanner & SHA-256 seal...' },
  { code: 'SYS.READY', msg: 'All 6 document engines verified — launching studio.' },
];

export const PreloaderSplash: React.FC<PreloaderSplashProps> = ({
  visible,
  onComplete,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [percentText, setPercentText] = useState(12);

  const progressAnim = useRef(new Animated.Value(0.08)).current;
  const cardEnterAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const exitAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible) return;

    setStepIndex(0);
    setPercentText(12);
    progressAnim.setValue(0.08);
    cardEnterAnim.setValue(0);
    exitAnim.setValue(1);

    // 1. Crisp entrance spring for the studio boot card
    Animated.spring(cardEnterAnim, {
      toValue: 1,
      damping: 18,
      stiffness: 180,
      mass: 0.8,
      useNativeDriver: true,
    }).start();

    // 2. Subtle precision pulse loop for the emblem ring
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 750,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    // 3. Smooth progress bar fill
    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 1250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    // 4. Sequenced telemetry steps & percentage readout
    const t1 = setTimeout(() => {
      setStepIndex(1);
      setPercentText(42);
    }, 300);

    const t2 = setTimeout(() => {
      setStepIndex(2);
      setPercentText(76);
    }, 640);

    const t3 = setTimeout(() => {
      setStepIndex(3);
      setPercentText(100);
    }, 980);

    const tExit = setTimeout(() => {
      Animated.timing(exitAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start(() => {
        onComplete();
      });
    }, 1320);

    return () => {
      pulseLoop.stop();
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(tExit);
    };
  }, [visible, onComplete, progressAnim, cardEnterAnim, pulseAnim, exitAnim]);

  if (!visible) return null;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['8%', '100%'],
  });

  const cardScale = cardEnterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1],
  });

  const ringScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.12],
  });

  const ringOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.08],
  });

  const activeModulesCount =
    stepIndex === 0 ? 2 : stepIndex === 1 ? 4 : 6;

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="light-content" />

      <TouchableOpacity
        activeOpacity={1}
        onPress={onComplete}
        style={styles.touchViewport}
      >
        <Animated.View
          style={[
            styles.viewportInner,
            {
              opacity: exitAnim,
              transform: [{ scale: cardScale }],
            },
          ]}
        >
          {/* Top Architectural Telemetry Bar */}
          <View style={styles.topTelemetryRow}>
            <View style={styles.statusPill}>
              <View style={styles.liveDot} />
              <Text style={styles.statusPillText}>
                KERNEL // FOLIO-RUNTIME-2.4
              </Text>
            </View>

            <View style={styles.archTag}>
              <Text style={styles.archTagText}>
                {Platform.OS.toUpperCase()} • ARM64
              </Text>
            </View>
          </View>

          {/* Center Precision Studio Boot Card */}
          <View style={styles.bootCard}>
            {/* Corner Registration Reticles */}
            <View style={[styles.cornerMark, styles.cornerTL]} />
            <View style={[styles.cornerMark, styles.cornerTR]} />
            <View style={[styles.cornerMark, styles.cornerBL]} />
            <View style={[styles.cornerMark, styles.cornerBR]} />

            {/* Card Header Strip */}
            <View style={styles.cardHeaderStrip}>
              <Text style={styles.cardHeaderLeft}>
                01 // UNIVERSAL OFFICE SUITE
              </Text>
              <Text style={styles.cardHeaderRight}>LOCAL-FIRST ENGINE</Text>
            </View>

            {/* Brand Emblem + Identity Row */}
            <View style={styles.identitySection}>
              <View style={styles.emblemOuterWrap}>
                <Animated.View
                  style={[
                    styles.emblemPulseRing,
                    {
                      opacity: ringOpacity,
                      transform: [{ scale: ringScale }],
                    },
                  ]}
                />
                <View style={styles.emblemHousing}>
                  <Image
                    source={require('../../../assets/icon.png')}
                    style={styles.emblemImage}
                  />
                </View>
              </View>

              <View style={styles.identityTextCol}>
                <View style={styles.titleBadgeRow}>
                  <Text style={styles.brandTitle}>Folio</Text>
                  <View style={styles.proBadge}>
                    <Text style={styles.proBadgeText}>STUDIO v2.4</Text>
                  </View>
                </View>
                <Text style={styles.brandTagline}>
                  Precision Document Editor, 300 DPI Scanner &amp; Format Compiler
                </Text>
              </View>
            </View>

            {/* 6 Format Engine Readiness Grid */}
            <View style={styles.moduleGrid}>
              {ENGINE_MODULES.map((mod, idx) => {
                const isReady = idx < activeModulesCount;
                return (
                  <View
                    key={mod.ext}
                    style={[
                      styles.moduleChip,
                      isReady && styles.moduleChipActive,
                    ]}
                  >
                    <View style={styles.moduleChipTop}>
                      <View
                        style={[
                          styles.moduleDot,
                          {
                            backgroundColor: isReady ? mod.color : '#3F3F46',
                          },
                        ]}
                      />
                      <Text
                        style={[
                          styles.moduleExtText,
                          { color: isReady ? '#FAFAFA' : '#71717A' },
                        ]}
                      >
                        {mod.ext}
                      </Text>
                      <Feather
                        name={isReady ? 'check' : 'loader'}
                        size={10}
                        color={isReady ? '#10B981' : '#52525B'}
                      />
                    </View>
                    <Text numberOfLines={1} style={styles.moduleSpecText}>
                      {mod.label}
                    </Text>
                  </View>
                );
              })}
            </View>

            {/* Live Progress Bar & Monospace Percentage Counter */}
            <View style={styles.progressSection}>
              <View style={styles.progressLabelRow}>
                <Text style={styles.progressStageCode}>
                  [{BOOT_LOGS[stepIndex].code}]
                </Text>
                <Text style={styles.progressPercentMono}>
                  {percentText < 10 ? `0${percentText}` : percentText}%
                </Text>
              </View>

              <View style={styles.progressTrack}>
                <Animated.View
                  style={[styles.progressFill, { width: progressWidth }]}
                />
              </View>

              {/* Terminal Boot Log Stream */}
              <View style={styles.terminalBox}>
                {BOOT_LOGS.map((log, i) => {
                  const isDone = i < stepIndex;
                  const isCurrent = i === stepIndex;
                  if (i > stepIndex) return null;
                  return (
                    <View key={log.code} style={styles.terminalRow}>
                      <Text
                        style={[
                          styles.terminalPrefix,
                          {
                            color: isDone
                              ? '#10B981'
                              : isCurrent
                              ? '#3B82F6'
                              : '#52525B',
                          },
                        ]}
                      >
                        {isDone ? '✓' : '›'}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.terminalMsg,
                          {
                            color: isCurrent ? '#E4E4E7' : '#71717A',
                            fontWeight: isCurrent ? '600' : '400',
                          },
                        ]}
                      >
                        {log.msg}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>

          {/* Bottom Architectural Footer */}
          <View style={styles.footerBar}>
            <Text style={styles.footerSpecText}>
              ZERO CLOUD LOCK-IN • OFFLINE PERSISTENCE • SHA-256 VERIFIED
            </Text>
            <Text style={styles.skipHintText}>TAP TO SKIP →</Text>
          </View>
        </Animated.View>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#09090B',
  },
  touchViewport: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  viewportInner: {
    width: '100%',
    maxWidth: 430,
    flex: 1,
    justifyContent: 'space-between',
  },
  topTelemetryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
    gap: 7,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  statusPillText: {
    fontFamily: MONO_FONT,
    color: '#A1A1AA',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  archTag: {
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  archTagText: {
    fontFamily: MONO_FONT,
    color: '#71717A',
    fontSize: 10,
    fontWeight: '600',
  },
  bootCard: {
    backgroundColor: '#121215',
    borderWidth: 1,
    borderColor: '#27272A',
    borderRadius: 12,
    padding: 18,
    position: 'relative',
  },
  cornerMark: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderColor: '#52525B',
  },
  cornerTL: {
    top: 6,
    left: 6,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
  },
  cornerTR: {
    top: 6,
    right: 6,
    borderTopWidth: 1.5,
    borderRightWidth: 1.5,
  },
  cornerBL: {
    bottom: 6,
    left: 6,
    borderBottomWidth: 1.5,
    borderLeftWidth: 1.5,
  },
  cornerBR: {
    bottom: 6,
    right: 6,
    borderBottomWidth: 1.5,
    borderRightWidth: 1.5,
  },
  cardHeaderStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#222226',
    paddingBottom: 10,
    marginBottom: 16,
  },
  cardHeaderLeft: {
    fontFamily: MONO_FONT,
    color: '#71717A',
    fontSize: 9.5,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  cardHeaderRight: {
    fontFamily: MONO_FONT,
    color: '#3B82F6',
    fontSize: 9.5,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  identitySection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
  },
  emblemOuterWrap: {
    width: 62,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  emblemPulseRing: {
    position: 'absolute',
    width: 62,
    height: 62,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#3B82F6',
  },
  emblemHousing: {
    width: 54,
    height: 54,
    borderRadius: 13,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#3F3F46',
    backgroundColor: '#09090B',
  },
  emblemImage: {
    width: '100%',
    height: '100%',
  },
  identityTextCol: {
    flex: 1,
    minWidth: 0,
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandTitle: {
    color: '#FAFAFA',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  proBadge: {
    backgroundColor: '#18181B',
    borderWidth: 1,
    borderColor: '#27272A',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  proBadgeText: {
    fontFamily: MONO_FONT,
    color: '#E4E4E7',
    fontSize: 9.5,
    fontWeight: '600',
  },
  brandTagline: {
    color: '#A1A1AA',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  moduleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
    marginBottom: 18,
  },
  moduleChip: {
    width: '31.6%',
    backgroundColor: '#09090B',
    borderWidth: 1,
    borderColor: '#222226',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 8,
  },
  moduleChipActive: {
    borderColor: '#27272A',
    backgroundColor: '#0D0D10',
  },
  moduleChipTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  moduleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  moduleExtText: {
    fontFamily: MONO_FONT,
    fontSize: 10.5,
    fontWeight: '700',
    flex: 1,
    marginLeft: 6,
  },
  moduleSpecText: {
    fontFamily: MONO_FONT,
    color: '#71717A',
    fontSize: 9,
  },
  progressSection: {
    backgroundColor: '#09090B',
    borderWidth: 1,
    borderColor: '#222226',
    borderRadius: 9,
    padding: 12,
  },
  progressLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressStageCode: {
    fontFamily: MONO_FONT,
    color: '#3B82F6',
    fontSize: 10.5,
    fontWeight: '700',
  },
  progressPercentMono: {
    fontFamily: MONO_FONT,
    color: '#FAFAFA',
    fontSize: 12,
    fontWeight: '700',
  },
  progressTrack: {
    width: '100%',
    height: 4,
    backgroundColor: '#18181B',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FAFAFA',
    borderRadius: 2,
  },
  terminalBox: {
    gap: 4,
  },
  terminalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  terminalPrefix: {
    fontFamily: MONO_FONT,
    fontSize: 10.5,
    fontWeight: '700',
  },
  terminalMsg: {
    fontFamily: MONO_FONT,
    fontSize: 10,
    flex: 1,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  footerSpecText: {
    fontFamily: MONO_FONT,
    color: '#52525B',
    fontSize: 9,
    letterSpacing: 0.3,
    flex: 1,
    marginRight: 8,
  },
  skipHintText: {
    fontFamily: MONO_FONT,
    color: '#71717A',
    fontSize: 9.5,
    fontWeight: '600',
  },
});
