'use client';

import { RoundedBox, Text } from '@react-three/drei';
import { withBase } from '@/lib/config';
import { tokens } from '@/lib/tokens';
import { anodised } from './materials';

const FONT_TITLE = withBase('/fonts/geist-600.woff');
const FONT_META = withBase('/fonts/geist-500.woff');

interface NameplateProps {
  title: string;
  meta: string;
  width: number;
  height: number;
  currentWorkplace: boolean;
}

/**
 * Dark anodised plate with crisp MSDF text (troika via drei <Text>, self-hosted Geist — no CDN).
 * Origin is the plate centre; the face points to +Z.
 */
export function Nameplate({ title, meta, width, height, currentWorkplace }: NameplateProps) {
  const titleSize = Math.min(height * 0.43, (width * 0.86) / Math.max(5, title.length * 0.58));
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
        fontSize={height * 0.18}
        letterSpacing={0.08}
        color={currentWorkplace ? tokens.accent : '#a8bac4'}
        anchorX="center"
        anchorY="middle"
        position={[0, -height * 0.22, 0.0085]}
        maxWidth={width * 0.9}
      >
        {meta.toUpperCase()}
      </Text>
    </group>
  );
}
