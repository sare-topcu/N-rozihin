// Yerel: SVG metnini react-native-svg ile çizer (bulanıklık filtreleri ucuz bir parıltıyla değiştirilmiş halde).
import React from 'react';
import { SvgXml } from 'react-native-svg';
export default function SvgHtml({ xml }) {
  return <SvgXml xml={xml} width="100%" height="100%" />;
}
export const NATIVE = true;
