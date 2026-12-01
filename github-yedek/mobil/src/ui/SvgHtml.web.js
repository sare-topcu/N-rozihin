// Web: SVG metnini doğrudan tarayıcının SVG motoruna verir; filtreler, yazı tipleri ve HTML karakterleri web sürümündeki gibi çalışır.
import React from 'react';
export default function SvgHtml({ xml }) {
  return React.createElement('div', {
    style: { width: '100%', height: '100%', lineHeight: 0 },
    dangerouslySetInnerHTML: { __html: String(xml).replace('<svg ', '<svg width="100%" height="100%" preserveAspectRatio="xMidYMid slice" ') },
  });
}
export const NATIVE = false;
