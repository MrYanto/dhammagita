const spokes = [0, 45, 90, 135, 180, 225, 270, 315];

/** The Dhamma wheel. Its eight spokes stand for the Noble Eightfold Path. */
export function DhammaWheel({ className }: { className?: string }) {
  return (
    <svg viewBox="-50 -50 100 100" fill="currentColor" stroke="currentColor" aria-hidden className={className}>
      <circle r="34" fill="none" strokeWidth="9" />
      {spokes.map((angle) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <path d="M0 0V-32" strokeWidth="7" />
          <circle cy="-43.5" r="6" stroke="none" />
        </g>
      ))}
      <circle r="12" stroke="none" />
    </svg>
  );
}
