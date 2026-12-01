// NöroZihin — React Native sürümü.
// Telefonda: Haberler · Harita · Kartlar · Ayarlar sekmeleri. Geniş ekranda (tablet) haber akışı ve harita yan yana.
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Easing, useWindowDimensions, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';

import Icon from './src/ui/Icon';
import { C, F, R, GRAD, alpha } from './src/ui/theme';
import { Backdrop, Toast, Btn } from './src/ui/kit';
import { useStore, hydrate, stats, setUi, openVisualStudio, requestUpdate, openFlashcards } from './src/logic/store';
import FeedScreen from './src/screens/FeedScreen';
import MapScreen from './src/screens/MapScreen';
import CardsScreen from './src/screens/CardsScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import ReaderSheet from './src/screens/ReaderSheet';
import { NodeDrawer, StudioSheet, AddNodeSheet } from './src/screens/Sheets';

/* Nabız gibi atan logo */
function Logo({ size = 40 }) {
  const a = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(a, { toValue: 1, duration: 2400, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start(); return () => loop.stop();
  }, [a]);
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: size / 3, borderWidth: 2, borderColor: C.pink,
        opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] }), transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }] }]} />
      <LinearGradient colors={GRAD.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: size / 3, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="brain" size={size * 0.58} color="#fff" strokeWidth={1.9} />
      </LinearGradient>
    </View>
  );
}

function StatPill({ icon, color, n, label }) {
  return (
    <View style={st.pill} accessibilityLabel={`${label}: ${n}`}>
      <Icon name={icon} size={13} color={color} />
      <Text style={[st.pillN, { color }]}>{n}</Text>
      <Text style={st.pillT}>{label}</Text>
    </View>
  );
}

function Header() {
  const S = useStore();
  const x = stats();
  return (
    <View style={{ gap: 14 }}>
      <View style={st.headRow}>
        <Logo />
        <View style={{ flex: 1 }}>
          <Text style={st.brand}>NöroZihin</Text>
          <View style={st.badge}><Text style={st.badgeText}>v3.2 Türkçe Haber</Text></View>
        </View>
        <Pressable onPress={() => openVisualStudio()} style={st.headBtn} accessibilityLabel="Görsel Stüdyo">
          <LinearGradient colors={GRAD.studio} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.headBtnIn}><Icon name="palette" size={19} color="#fff" /></LinearGradient>
        </Pressable>
        <Pressable onPress={() => requestUpdate('new')} disabled={S.busy} style={st.headBtn} accessibilityLabel="Yeni haberleri getir">
          <LinearGradient colors={GRAD.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.headBtnIn}>
            {S.busy ? <ActivityIndicator size="small" color="#fff" /> : <Icon name="refresh" size={19} color="#fff" />}
          </LinearGradient>
        </Pressable>
      </View>
      <View style={st.pills}>
        <StatPill icon="news" color="#a99cff" n={x.read} label="Okunan" />
        <StatPill icon="brain" color={C.mint} n={x.nodes} label="Balon" />
        <StatPill icon="link" color="#c4b5fd" n={x.links} label="Sinaps" />
        <StatPill icon="cards" color={C.amber} n={x.notes} label="Kart" />
      </View>
    </View>
  );
}

const TABS = [
  { key: 'feed', label: 'Haberler', icon: 'news' },
  { key: 'map', label: 'Harita', icon: 'network' },
  { key: 'cards', label: 'Kartlar', icon: 'cards' },
  { key: 'settings', label: 'Ayarlar', icon: 'settings' },
];

function TabBar({ wide }) {
  const S = useStore();
  const insets = useSafeAreaInsets();
  const x = stats();
  const tabs = wide ? TABS.filter(t => t.key !== 'map') : TABS;
  const cur = wide && S.ui.tab === 'map' ? 'feed' : S.ui.tab;
  return (
    <View style={[st.tabWrap, { bottom: Math.max(insets.bottom, 10) + 4 }]} pointerEvents="box-none">
      <View style={st.tabBar}>
        {tabs.map(t => {
          const on = t.key === cur;
          const badge = t.key === 'cards' ? x.due : t.key === 'map' ? x.nodes : 0;
          return (
            <Pressable key={t.key} onPress={() => t.key === 'cards' ? openFlashcards() : setUi({ tab: t.key })} style={st.tab}
              accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t.label}>
              {on && <LinearGradient colors={[alpha(C.primary, 0.55), alpha(C.pink, 0.35)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.tabOn} />}
              <View>
                <Icon name={t.icon} size={21} color={on ? '#fff' : C.muted} />
                {badge > 0 && (
                  <View style={[st.tabBadge, t.key === 'map' && { backgroundColor: C.primary2 }]}>
                    <Text style={st.tabBadgeText}>{badge > 99 ? '99+' : badge}</Text>
                  </View>
                )}
              </View>
              <Text style={[st.tabText, on && { color: '#fff' }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Main() {
  const S = useStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  useEffect(() => { hydrate().catch(e => console.error('[nz] hydrate hata', e)); }, []);

  if (!S.ready) {
    return (
      <View style={[st.fill, st.center]}>
        <Backdrop />
        <Logo size={64} />
        <Text style={[st.brand, { marginTop: 16 }]}>NöroZihin</Text>
        <ActivityIndicator color={C.primary} style={{ marginTop: 12 }} />
      </View>
    );
  }

  const header = <Header />;
  const tab = S.ui.tab;
  let body;
  if (wide && (tab === 'feed' || tab === 'map')) {
    body = (
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View style={{ width: Math.min(500, width * 0.42), borderRightWidth: 1, borderRightColor: C.border }}><FeedScreen header={header} /></View>
        <View style={{ flex: 1 }}><MapScreen compact /></View>
      </View>
    );
  } else if (tab === 'map') body = <MapScreen />;
  else if (tab === 'cards') body = <CardsScreen header={header} />;
  else if (tab === 'settings') body = <SettingsScreen header={header} />;
  else body = <FeedScreen header={header} />;

  return (
    <View style={[st.fill, { paddingTop: tab === 'map' && !wide ? 0 : insets.top }]}>
      <Backdrop />
      {body}
      <TabBar wide={wide} />
      <ReaderSheet />
      <NodeDrawer />
      <StudioSheet />
      <AddNodeSheet />
      <Toast toast={S.ui.toast} />
    </View>
  );
}

export default function App() {
  const [loaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold });
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {loaded ? <Main /> : <View style={[st.fill, { backgroundColor: C.bg }]} />}
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brand: { color: C.text, fontFamily: F.brand, fontSize: 22, letterSpacing: -0.3 },
  badge: { alignSelf: 'flex-start', marginTop: 2, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: alpha(C.primary, 0.18), borderWidth: 1, borderColor: alpha(C.primary, 0.4) },
  badgeText: { color: '#c4b5fd', fontFamily: F.semi, fontSize: 10 },
  headBtn: { borderRadius: 14, overflow: 'hidden' },
  headBtnIn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  pills: { flexDirection: 'row', gap: 6 },
  pill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8, borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  pillN: { fontFamily: F.bold, fontSize: 13 },
  pillT: { color: C.muted, fontFamily: F.medium, fontSize: 10.5 },
  tabWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  tabBar: { flexDirection: 'row', gap: 4, padding: 6, borderRadius: 26, backgroundColor: 'rgba(20,14,50,0.94)', borderWidth: 1, borderColor: C.borderHi,
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 12, width: '92%', maxWidth: 460 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: 20, gap: 3 },
  tabOn: { ...StyleSheet.absoluteFillObject, borderRadius: 20 },
  tabText: { color: C.muted, fontFamily: F.semi, fontSize: 10.5 },
  tabBadge: { position: 'absolute', top: -6, right: -12, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: '#e2559a', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: '#140e32' },
  tabBadgeText: { color: '#fff', fontFamily: F.bold, fontSize: 9.5 },
});
