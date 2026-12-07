/** The galvanic heartbeat line under the title: one pulse of current across a flat trace. */
export function Heartbeat({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 24"
      className={`galvanic-ecg block h-6 overflow-visible ${className}`}
      preserveAspectRatio="none"
      aria-hidden
    >
      <path
        className="ecg-line"
        d="M0 12 H220 L228 12 L233 4 L239 21 L245 1 L251 18 L256 12 H292 L560 12"
        fill="none"
        strokeWidth="1.5"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
