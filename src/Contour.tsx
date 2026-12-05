
import { memo, useMemo } from 'react';

type Props = {
  seed: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
  card: number;
};

const RINGS = 10;
const POINTS = 64;
const MAJOR_EVERY = 4;

const fmt = (n: number) => n.toFixed(1);

function getRingPath(
  seed: number,
  k: number,
  cx: number,
  cy: number,
  base: number
): string {
  const getPoint = (i: number) => {
    const a = (i / POINTS) * Math.PI * 2;

    const r =
      base *
      (1 +
        0.1 * Math.sin(a * 3 + seed + k * 0.4) +
        0.06 * Math.sin(a * 5 - seed * 1.3 + k * 0.25));

    return {
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r * 0.85,
    };
  };

  let d = '';

  for (let i = 0; i < POINTS; i++) {
    const p = getPoint(i);
    const q = getPoint((i + 1) % POINTS);

    const mx = (p.x + q.x) / 2;
    const my = (p.y + q.y) / 2;

    if (i === 0) {
      d = `M${fmt(mx)} ${fmt(my)}`;
    }

    d += `Q${fmt(p.x)} ${fmt(p.y)} ${fmt(mx)} ${fmt(my)}`;
  }

  return `${d}Z`;
}

function createRings(
  seed: number,
  width: number,
  height: number,
  cx: number,
  cy: number
) {
  const maxR = Math.hypot(width, height) * 0.55;

  return Array.from({ length: RINGS }, (_, i) => {
    const k = i + 1;
    const major = k % MAJOR_EVERY === 0;

    const opacity =
      0.12 + 0.3 * (1 - i / (RINGS - 1)) + (major ? 0.08 : 0);

    return {
      key: k,
      d: getRingPath(seed, k, cx, cy, maxR * (k / RINGS)),
      opacity,
      strokeWidth: major ? 0.9 : 0.55,
      transitionDelay: `${i * 70}ms`,
    };
  });
}

function Contour({
  seed,
  width,
  height,
  cx,
  cy,
  card,
}: Props) {
  const rings = useMemo(
    () => createRings(seed, width, height, cx, cy),
    [seed, width, height, cx, cy]
  );

  return (
    <svg
      className="contour"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {rings.map((ring) => (
        <path
          key={ring.key}
          d={ring.d}
          pathLength={1}
          strokeOpacity={ring.opacity}
          strokeWidth={ring.strokeWidth}
          style={{
            transitionDelay: `${card * 150 + ring.key * 70 - 70}ms`,
          }}
        />
      ))}
    </svg>
  );
}

export default memo(Contour);
