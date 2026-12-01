// Ortak arayüz parçaları: arka plan, cam kart, düğmeler, çipler, alt sayfa (sheet), seçim listesi, bildirim.
import React, { memo, useEffect, useRef, useState } from 'react';
import {
  View, Text, Pressable, Modal, ScrollView, TextInput, Animated, StyleSheet, ActivityIndicator, Platform, KeyboardAvoidingView, useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, RadialGradient, Stop, Circle, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from './Icon';
import { C, F, R, GRAD, alpha } from './theme';
import { makeVisual } from '../logic/visual';
import SvgHtml, { NATIVE } from './SvgHtml';

/* ---------- Arka plan: koyu gradyan + yumuşak ışık küreleri + sinaps çizgileri ---------- */
export const Backdrop = memo(function Backdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={[C.bg2, C.bg, '#070516']} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id="o1" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#8b7cf6" stopOpacity=".45" /><Stop offset="1" stopColor="#8b7cf6" stopOpacity="0" /></RadialGradient>
          <RadialGradient id="o2" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#f472b6" stopOpacity=".28" /><Stop offset="1" stopColor="#f472b6" stopOpacity="0" /></RadialGradient>
          <RadialGradient id="o3" cx="50%" cy="50%" r="50%"><Stop offset="0" stopColor="#2dd4bf" stopOpacity=".22" /><Stop offset="1" stopColor="#2dd4bf" stopOpacity="0" /></RadialGradient>
        </Defs>
        <Circle cx="40" cy="60" r="260" fill="url(#o1)" />
        <Circle cx="380" cy="320" r="220" fill="url(#o2)" />
        <Circle cx="60" cy="760" r="260" fill="url(#o3)" />
        <Path d="M-10 180 C80 140 140 240 230 200 S360 120 420 170" stroke="#8b7cf6" strokeOpacity=".10" strokeWidth="1.2" fill="none" />
        <Path d="M-10 560 C90 600 160 500 250 540 S350 640 420 600" stroke="#f472b6" strokeOpacity=".08" strokeWidth="1.2" fill="none" />
      </Svg>
    </View>
  );
});

/* ---------- Cam kart ---------- */
export function Glass({ style, children, strong, glow, ...p }) {
  return (
    <View style={[s.glass, strong && { backgroundColor: C.surfaceHi, borderColor: C.borderHi }, glow && { borderColor: alpha(glow, 0.45), shadowColor: glow, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } }, style]} {...p}>
      {children}
    </View>
  );
}

/* ---------- Düğmeler ---------- */
export function Btn({ title, icon, onPress, variant = 'primary', size = 'md', disabled, busy, style, color, textStyle, iconRight, accessibilityLabel, flex }) {
  const pad = size === 'sm' ? { paddingVertical: 7, paddingHorizontal: 11 } : size === 'lg' ? { paddingVertical: 14, paddingHorizontal: 18 } : { paddingVertical: 10, paddingHorizontal: 14 };
  const fs = size === 'sm' ? 12 : size === 'lg' ? 15 : 13;
  const grad = variant === 'primary' ? GRAD.primary : variant === 'studio' ? GRAD.studio : variant === 'mint' ? GRAD.mint : variant === 'amber' ? GRAD.amber : null;
  const tint = color || (variant === 'danger' ? C.danger : variant === 'ghost' ? C.textDim : C.primary);
  const fg = grad ? '#fff' : variant === 'soft' || variant === 'danger' ? tint : C.textDim;
  const content = (
    <View style={[s.btnRow, pad]}>
      {busy ? <ActivityIndicator size="small" color={fg} /> : icon ? <Icon name={icon} size={fs + 3} color={fg} /> : null}
      {!!title && <Text style={[s.btnText, { fontSize: fs, color: fg }, textStyle]} numberOfLines={1}>{title}</Text>}
      {iconRight ? <Icon name={iconRight} size={fs + 2} color={fg} /> : null}
    </View>
  );
  return (
    <Pressable onPress={onPress} disabled={disabled || busy} accessibilityRole="button" accessibilityLabel={accessibilityLabel || title}
      style={({ pressed }) => [{ borderRadius: R.md, overflow: 'hidden', opacity: disabled ? 0.45 : pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] }, flex && { flex: 1 }, style]}>
      {grad ? (
        <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.btnGrad}>{content}</LinearGradient>
      ) : (
        <View style={[s.btnFlat, variant === 'soft' || variant === 'danger' ? { backgroundColor: alpha(tint, 0.14), borderColor: alpha(tint, 0.35) } : null]}>{content}</View>
      )}
    </Pressable>
  );
}

export function IconBtn({ icon, onPress, size = 38, color = C.textDim, active, activeColor = C.amber, fill, disabled, label, style }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} hitSlop={6}
      style={({ pressed }) => [s.iconBtn, { width: size, height: size, opacity: disabled ? 0.35 : pressed ? 0.7 : 1 }, active && { backgroundColor: alpha(activeColor, 0.16), borderColor: alpha(activeColor, 0.4) }, style]}>
      <Icon name={icon} size={size * 0.5} color={active ? activeColor : color} fill={fill} />
    </Pressable>
  );
}

/* ---------- Çip ---------- */
export function Chip({ label, icon, active, onPress, color = C.primary, count, small }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [s.chip, small && { paddingVertical: 4, paddingHorizontal: 8 }, active ? { backgroundColor: alpha(color, 0.22), borderColor: alpha(color, 0.6) } : null, pressed && { opacity: 0.75 }]}>
      {icon ? <Icon name={icon} size={small ? 12 : 14} color={active ? '#fff' : color} /> : null}
      <Text style={[s.chipText, small && { fontSize: 11 }, active && { color: '#fff' }]}>{label}</Text>
      {count !== undefined && <Text style={[s.chipCount, active && { color: alpha('#ffffff', 0.8) }]}>{count}</Text>}
    </Pressable>
  );
}

export function Tag({ label, color = C.primary, icon, style }) {
  return (
    <View style={[s.tag, { backgroundColor: alpha(color, 0.14), borderColor: alpha(color, 0.32) }, style]}>
      {icon ? <Icon name={icon} size={11} color={color} strokeWidth={2} /> : null}
      <Text style={[s.tagText, { color: lighten(color) }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}
const lighten = c => (c && c.startsWith('#') ? mix(c, '#ffffff', 0.35) : c);
function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = sh => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

/* ---------- Bölüm başlığı ---------- */
export function SectionTitle({ icon, title, color = C.primary, right }) {
  return (
    <View style={s.sectionRow}>
      <View style={[s.sectionIcon, { backgroundColor: alpha(color, 0.16) }]}><Icon name={icon} size={14} color={color} /></View>
      <Text style={[s.sectionText, { color }]}>{title}</Text>
      <View style={{ flex: 1 }} />
      {right}
    </View>
  );
}

/* ---------- Giriş kutusu ---------- */
export function Field({ label, multiline, style, ...p }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {!!label && <Text style={s.label}>{label}</Text>}
      <TextInput placeholderTextColor={C.faint} multiline={multiline} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        style={[s.input, multiline && { minHeight: 76, textAlignVertical: 'top' }, focus && { borderColor: alpha(C.primary, 0.7), backgroundColor: 'rgba(139,124,246,0.08)' }, style]} {...p} />
    </View>
  );
}

/* ---------- Alt sayfa / tam ekran modal ---------- */
export function Sheet({ visible, onClose, title, subtitle, icon, iconColor = C.primary, children, full, headerRight, scroll = true, footer, scrollKey }) {
  const insets = useSafeAreaInsets();
  const { height: H } = useWindowDimensions();
  return (
    <Modal visible={visible} animationType="slide" transparent statusBarTranslucent onRequestClose={onClose}>
      <View style={s.scrim}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Kapat" />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.sheetWrap, { maxHeight: H - insets.top - 8 }, full && { flex: 1, marginTop: insets.top + 8 }]}>
          <View style={[s.sheet, { flexShrink: 1 }, full && { flex: 1 }, { paddingBottom: footer ? 0 : insets.bottom + 8 }]}>
            <LinearGradient colors={[alpha(iconColor, 0.18), 'transparent']} style={s.sheetGlow} pointerEvents="none" />
            <View style={s.grabber} />
            <View style={s.sheetHead}>
              {icon ? <View style={[s.sheetIcon, { backgroundColor: alpha(iconColor, 0.18), borderColor: alpha(iconColor, 0.35) }]}><Icon name={icon} size={18} color={iconColor} /></View> : null}
              <View style={{ flex: 1 }}>
                {!!title && <Text style={s.sheetTitle} numberOfLines={3}>{title}</Text>}
                {!!subtitle && <Text style={s.sheetSub}>{subtitle}</Text>}
              </View>
              {headerRight}
              <IconBtn icon="close" onPress={onClose} label="Kapat" size={34} />
            </View>
            {scroll ? (
              <ScrollView key={scrollKey} style={full ? { flex: 1 } : { flexShrink: 1 }} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
                {children}
              </ScrollView>
            ) : children}
            {footer ? <View style={{ paddingBottom: insets.bottom + 8 }}>{footer}</View> : null}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

/* ---------- Seçim listesi (web'deki <select> yerine) ---------- */
export function Select({ label, value, options, onChange, placeholder = 'Seç', icon }) {
  const [open, setOpen] = useState(false);
  const cur = options.find(o => o.value === value);
  return (
    <View style={{ gap: 6 }}>
      {!!label && <Text style={s.label}>{label}</Text>}
      <Pressable onPress={() => setOpen(true)} style={({ pressed }) => [s.input, s.selectRow, pressed && { opacity: 0.8 }]} accessibilityRole="button" accessibilityLabel={label}>
        {cur && cur.icon ? <Icon name={cur.icon} size={16} color={cur.color || C.primary} /> : icon ? <Icon name={icon} size={16} color={C.muted} /> : null}
        <Text style={[s.selectText, !cur && { color: C.faint }]} numberOfLines={1}>{cur ? cur.label : placeholder}</Text>
        <Icon name="chevronDown" size={16} color={C.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={[s.scrim, { justifyContent: 'center', padding: 24 }]} onPress={() => setOpen(false)}>
          <View style={s.selectBox}>
            {!!label && <Text style={[s.label, { padding: 14, paddingBottom: 8 }]}>{label}</Text>}
            <ScrollView style={{ maxHeight: 460 }}>
              {options.map(o => {
                const on = o.value === value;
                return (
                  <Pressable key={String(o.value)} onPress={() => { onChange(o.value); setOpen(false); }} style={({ pressed }) => [s.selectItem, on && { backgroundColor: alpha(C.primary, 0.16) }, pressed && { backgroundColor: C.surfaceHi }]}>
                    {o.icon ? <Icon name={o.icon} size={16} color={o.color || C.primary} /> : null}
                    <Text style={[s.selectItemText, on && { color: '#fff', fontFamily: F.semi }]} numberOfLines={2}>{o.label}</Text>
                    {on ? <Icon name="check" size={16} color={C.primary} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

/* ---------- Segment (sekme) denetimi ---------- */
export function Segment({ options, value, onChange, style }) {
  return (
    <View style={[s.segment, style]} accessibilityRole="tablist">
      {options.map(o => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[s.segItem, on && s.segOn]}>
            {o.icon ? <Icon name={o.icon} size={14} color={on ? '#fff' : C.muted} fill={on && o.fillOn ? true : 'none'} /> : null}
            <Text style={[s.segText, on && { color: '#fff' }]} numberOfLines={1}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- Habere göre çizilen görsel ---------- */
// react-native-svg bulanıklık filtrelerini öğe öğe CPU'da çizdiği için çok yavaş; filtreyi kaldırıp
// parıltıyı aynı şeklin altına konan yarı saydam, kalın çizgili bir kopyayla taklit ederiz.
const nativeCache = new Map();
export function forNative(svg) {
  if (nativeCache.has(svg)) return nativeCache.get(svg);
  const out = svg.replace(/<(circle|path|line|rect)\b([^>]*?) filter="url\(#g[^)]*\)"([^>]*?)\/>/g, (m, tag, a, b) => {
    const attrs = (a + b).replace(/\s(opacity|stroke-width|stroke-linejoin)="[^"]*"/g, '');
    const fill = (attrs.match(/\sfill="([^"]*)"/) || [])[1];
    const strokeAttr = / stroke="/.test(attrs) ? '' : fill && fill !== 'none' ? ` stroke="${fill}"` : '';
    return `<${tag}${attrs}${strokeAttr} opacity=".28" stroke-width="10" stroke-linejoin="round"/><${tag}${a}${b}/>`;
  }).replace(/<filter[\s\S]*?<\/filter>/g, '');
  if (nativeCache.size > 300) nativeCache.clear();
  nativeCache.set(svg, out); return out;
}

export const Visual = memo(function Visual({ spec, xml, style, radius = 0 }) {
  const raw = xml || makeVisual(spec), svg = NATIVE ? forNative(raw) : raw;
  return (
    <View style={[{ aspectRatio: 640 / 400, width: '100%', overflow: 'hidden', borderRadius: radius, backgroundColor: '#050816' }, style]}>
      <SvgHtml xml={svg} />
    </View>
  );
}, (a, b) => a.xml === b.xml && JSON.stringify(a.spec) === JSON.stringify(b.spec) && a.radius === b.radius && a.style === b.style);

/* ---------- Bildirim (toast) ---------- */
export function Toast({ toast }) {
  const insets = useSafeAreaInsets();
  const a = useRef(new Animated.Value(0)).current;
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (toast) { setMsg(toast.msg); Animated.spring(a, { toValue: 1, useNativeDriver: true, friction: 7 }).start(); }
    else Animated.timing(a, { toValue: 0, duration: 180, useNativeDriver: true }).start();
  }, [toast, a]);
  return (
    <Animated.View pointerEvents="none" style={[s.toast, { bottom: insets.bottom + 96, opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }] }]}>
      <LinearGradient colors={GRAD.mint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.toastIn}>
        <Icon name="checkCircle" size={16} color="#fff" />
        <Text style={s.toastText}>{msg}</Text>
      </LinearGradient>
    </Animated.View>
  );
}

/* ---------- Kutu göstergesi (Leitner 1..5) ---------- */
export function BoxDots({ box = 1, color = C.primary }) {
  return (
    <View style={{ flexDirection: 'row', gap: 3 }}>
      {[1, 2, 3, 4, 5].map(i => <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: i <= box ? color : 'transparent', borderWidth: 1, borderColor: alpha(color, 0.6) }} />)}
    </View>
  );
}

export const s = StyleSheet.create({
  glass: { backgroundColor: C.surface, borderColor: C.border, borderWidth: 1, borderRadius: R.lg },
  btnGrad: { borderRadius: R.md },
  btnFlat: { borderRadius: R.md, backgroundColor: C.surfaceHi, borderWidth: 1, borderColor: C.border },
  btnRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  btnText: { fontFamily: F.semi, letterSpacing: 0.1 },
  iconBtn: { borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surfaceHi, borderWidth: 1, borderColor: C.border },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 7, paddingHorizontal: 11, borderRadius: 999, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  chipText: { color: C.textDim, fontFamily: F.medium, fontSize: 12 },
  chipCount: { color: C.faint, fontFamily: F.semi, fontSize: 11 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 3, paddingHorizontal: 8, borderRadius: 8, borderWidth: 1, maxWidth: '100%' },
  tagText: { fontFamily: F.semi, fontSize: 10.5 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionIcon: { width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  sectionText: { fontFamily: F.bold, fontSize: 12.5, letterSpacing: 0.2 },
  label: { color: C.textDim, fontFamily: F.semi, fontSize: 12 },
  input: { backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: C.border, borderRadius: R.md, paddingHorizontal: 12, paddingVertical: 10, color: C.text, fontFamily: F.regular, fontSize: 13.5 },
  selectRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  selectText: { flex: 1, color: C.text, fontFamily: F.medium, fontSize: 13.5 },
  selectBox: { backgroundColor: C.sheet, borderRadius: R.lg, borderWidth: 1, borderColor: C.borderHi, overflow: 'hidden', paddingBottom: 6 },
  selectItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14 },
  selectItemText: { flex: 1, color: C.textDim, fontFamily: F.medium, fontSize: 13.5 },
  scrim: { flex: 1, backgroundColor: 'rgba(5,3,18,0.72)', justifyContent: 'flex-end' },
  sheetWrap: { width: '100%', maxWidth: 820, alignSelf: 'center' },
  sheet: { backgroundColor: C.sheet, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, borderWidth: 1, borderColor: C.borderHi, overflow: 'hidden' },
  sheetGlow: { position: 'absolute', top: 0, left: 0, right: 0, height: 140 },
  grabber: { alignSelf: 'center', width: 42, height: 5, borderRadius: 3, backgroundColor: C.borderHi, marginTop: 8 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.border },
  sheetIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  sheetTitle: { color: C.text, fontFamily: F.brand, fontSize: 18, lineHeight: 23 },
  sheetSub: { color: C.muted, fontFamily: F.regular, fontSize: 11.5, marginTop: 2 },
  segment: { flexDirection: 'row', padding: 3, borderRadius: 13, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: C.border },
  segItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 7, borderRadius: 10 },
  segOn: { backgroundColor: alpha(C.primary, 0.5) },
  segText: { color: C.muted, fontFamily: F.semi, fontSize: 12 },
  toast: { position: 'absolute', left: 16, right: 16, alignItems: 'center', zIndex: 100 },
  toastIn: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 14, maxWidth: 520 },
  toastText: { color: '#fff', fontFamily: F.semi, fontSize: 12.5, flexShrink: 1 },
});
