/**
 * Clean architectural parliamentary colonnade & dialogue arc line graphic.
 * Provides subtle editorial visual structure without flags or state emblems.
 */
export function CivicGraphic({ className = '' }) {
  return (
    <svg
      viewBox="0 0 360 120"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Concentric parliamentary semicircle arcs */}
      <path
        d="M30 105 A150 92 0 0 1 330 105"
        stroke="#14213D"
        strokeWidth="1.5"
        strokeOpacity="0.22"
      />
      <path
        d="M65 105 A115 70 0 0 1 295 105"
        stroke="#E99A35"
        strokeWidth="2"
        strokeOpacity="0.7"
      />
      <path
        d="M100 105 A80 48 0 0 1 260 105"
        stroke="#287A55"
        strokeWidth="1.5"
        strokeOpacity="0.55"
      />

      {/* Base architectural horizon line */}
      <line
        x1="12"
        y1="105"
        x2="348"
        y2="105"
        stroke="#14213D"
        strokeWidth="1.5"
        strokeOpacity="0.3"
      />

      {/* Central podium & columns */}
      <line x1="145" y1="68" x2="145" y2="105" stroke="#14213D" strokeWidth="2" strokeOpacity="0.45" />
      <line x1="168" y1="58" x2="168" y2="105" stroke="#14213D" strokeWidth="2" strokeOpacity="0.45" />
      <line x1="192" y1="58" x2="192" y2="105" stroke="#14213D" strokeWidth="2" strokeOpacity="0.45" />
      <line x1="215" y1="68" x2="215" y2="105" stroke="#14213D" strokeWidth="2" strokeOpacity="0.45" />

      {/* Accent nodes */}
      <circle cx="180" cy="35" r="4" fill="#E99A35" />
      <circle cx="96" cy="60" r="3" fill="#14213D" fillOpacity="0.45" />
      <circle cx="264" cy="60" r="3" fill="#287A55" fillOpacity="0.6" />
    </svg>
  );
}
