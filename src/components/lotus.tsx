const petal = (length: number, width: number) =>
  `M0 0C${-width} ${-length * 0.35} ${-width * 0.8} ${-length * 0.75} 0 ${-length}C${width * 0.8} ${-length * 0.75} ${width} ${-length * 0.35} 0 0Z`;

const layers = [
  { length: 300, width: 78, angles: [-78, -52, -26, 0, 26, 52, 78] },
  { length: 236, width: 62, angles: [-65, -39, -13, 13, 39, 65] },
  { length: 160, width: 44, angles: [-48, -24, 0, 24, 48] },
];

/** A thin line drawing of an open lotus, resting on two ripples of water. */
export function Lotus({ className }: { className?: string }) {
  return (
    <svg viewBox="-330 -320 660 380" fill="none" stroke="currentColor" aria-hidden className={className}>
      {layers.map(({ length, width, angles }) =>
        angles.map((angle) => (
          <path key={`${length}${angle}`} d={petal(length, width)} transform={`rotate(${angle})`} vectorEffect="non-scaling-stroke" />
        )),
      )}
      <path d="M-300 22Q-150 40 0 22T300 22M-200 44Q-100 56 0 44T200 44" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
