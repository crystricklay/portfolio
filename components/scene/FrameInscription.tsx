'use client';

import { Text } from '@react-three/drei';
import type { Vector3 } from 'three';
import { withBase } from '@/lib/config';
import { tokens } from '@/lib/tokens';
import type { FrameSize } from './layout';

const FONT = withBase('/fonts/geist-500.woff');

interface TextMesh {
  scale: Vector3;
  textRenderInfo: { visibleBounds: readonly [number, number, number, number] } | null;
}

/** A matte plate in the comb with text rendered on its front face. */
export function FrameInscription({ size: { width, height }, text }: { size: FrameSize; text: string }) {
  const paddingX = width * 0.09;
  const paddingY = Math.min(height * 0.12, width * 0.075);
  const textWidth = width - 2 * paddingX;
  const textHeight = height - 2 * paddingY;
  const fontSize = Math.min(
    textWidth * 0.21,
    textHeight * 0.55,
    Math.sqrt(textWidth * textHeight / (text.length * 0.72)),
  );

  return (
    <group>
      <mesh position-z={0.02}>
        <boxGeometry args={[width, height, 0.012]} />
        <meshBasicMaterial color="#e3ebef" toneMapped={false} />
      </mesh>
      <mesh position={[-width / 2 + paddingX * 0.48, 0, 0.027]}>
        <planeGeometry args={[0.006, textHeight]} />
        <meshBasicMaterial color="#79a4b6" toneMapped={false} />
      </mesh>
      <Text
        anchorX="left"
        anchorY="middle"
        position={[-width / 2 + paddingX, 0, 0.028]}
        font={FONT}
        fontSize={fontSize}
        maxWidth={textWidth}
        lineHeight={1.26}
        onSync={(mesh: TextMesh) => {
          const bounds = mesh.textRenderInfo?.visibleBounds;
          if (bounds) {
            const [left, bottom, right, top] = bounds;
            mesh.scale.setScalar(Math.min(1, textWidth / (right - left), textHeight / (top - bottom)));
          }
        }}
      >
        {text}
        <meshBasicMaterial color={tokens.ink} toneMapped={false} />
      </Text>
    </group>
  );
}
