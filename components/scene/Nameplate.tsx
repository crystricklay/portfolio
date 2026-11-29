'use client';

import { RoundedBox, Text } from '@react-three/drei';
import { withBase } from '@/lib/config';
import { anodised } from './materials';

const FONT_TITLE = withBase('/fonts/geist-600.woff');
const FONT_META = withBase('/fonts/geist-500.woff');

interface NameplateProps {
  title: string;
  meta: string;
  width: number;
  height: number;
}

/**
 * Dark anodised plate with crisp MSDF text (troika via drei <Text>, self-hosted Geist — no CDN).
 * Origin is the plate centre; the face points to +Z.
 */
export function Nameplate({ title, meta, width, height }: NameplateProps) {
  const titleSize = Math.min(height * 0.34, (width * 0.86) / Math.max(8, title.length * 0.58));
  return (
    <group>
      <RoundedBox args={[width, height, 0.014]} radius={0.005} smoothness={3} material={anodised} />
      <Text
        font={FONT_TITLE}
        fontSize={titleSize}
        letterSpacing={0.01}
        color="#eef1f3"
        anchorX="center"
        anchorY="middle"
        position={[0, height * 0.14, 0.0085]}
        maxWidth={width * 0.9}
        textAlign="center"
      >
        {title}
      </Text>
      <Text
        font={FONT_META}
        fontSize={height * 0.17}
        letterSpacing={0.14}
        color="#9fb2bd"
        anchorX="center"
        anchorY="middle"
        position={[0, -height * 0.22, 0.0085]}
      >
        {meta.toUpperCase()}
      </Text>
    </group>
  );
}
