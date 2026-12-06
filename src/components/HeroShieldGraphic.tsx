export function HeroShieldGraphic() {
  return (
    <div className="relative flex items-center justify-center w-64 h-64 lg:w-72 lg:h-72 select-none" aria-hidden="true">
      <svg viewBox="0 0 320 320" fill="none" className="w-full h-full overflow-visible">
        <defs>
          <radialGradient id="pv-hero-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#6d3ff0" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#1ec8e8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#060b1f" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="pv-shield-outer" x1="88" y1="52" x2="232" y2="262" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="48%" stopColor="#4f6df5" />
            <stop offset="100%" stopColor="#6d3ff0" />
          </linearGradient>

          <linearGradient id="pv-shield-inner" x1="100" y1="68" x2="220" y2="246" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#162859" />
            <stop offset="55%" stopColor="#111d42" />
            <stop offset="100%" stopColor="#1b1545" />
          </linearGradient>

          <linearGradient id="pv-shield-highlight" x1="160" y1="64" x2="160" y2="250" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.02" />
          </linearGradient>

          <linearGradient id="pv-orbit-grad" x1="35" y1="115" x2="285" y2="205" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.1" />
            <stop offset="35%" stopColor="#22d3ee" stopOpacity="0.85" />
            <stop offset="70%" stopColor="#6d3ff0" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.15" />
          </linearGradient>

          <linearGradient id="pv-lock-body" x1="134" y1="148" x2="186" y2="200" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#5b5bf0" />
          </linearGradient>

          <filter id="pv-soft-blur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>

        {/* Ambient glow backdrop */}
        <circle cx="160" cy="160" r="132" fill="url(#pv-hero-glow)" />

        {/* Soft pixel squares behind shield */}
        <g opacity="0.55">
          <rect x="44" y="64" width="14" height="14" rx="2" fill="#4f6df5" fillOpacity="0.35" />
          <rect x="64" y="48" width="10" height="10" rx="2" fill="#22d3ee" fillOpacity="0.45" />
          <rect x="242" y="54" width="16" height="16" rx="2.5" fill="#6d3ff0" fillOpacity="0.4" />
          <rect x="266" y="78" width="12" height="12" rx="2" fill="#22d3ee" fillOpacity="0.42" />
          <rect x="256" y="102" width="8" height="8" rx="1.5" fill="#4f6df5" fillOpacity="0.5" />
          <rect x="52" y="214" width="12" height="12" rx="2" fill="#22d3ee" fillOpacity="0.35" />
          <rect x="70" y="234" width="9" height="9" rx="1.5" fill="#6d3ff0" fillOpacity="0.4" />
          <rect x="236" y="220" width="14" height="14" rx="2" fill="#4f6df5" fillOpacity="0.38" />
          <rect x="256" y="200" width="10" height="10" rx="2" fill="#6d3ff0" fillOpacity="0.35" />
        </g>

        {/* Back part of cyan orbit ring */}
        <ellipse
          cx="160"
          cy="168"
          rx="126"
          ry="44"
          transform="rotate(-16 160 168)"
          stroke="url(#pv-orbit-grad)"
          strokeWidth="2"
          strokeDasharray="6 4"
          opacity="0.55"
        />

        {/* Glow behind shield */}
        <path
          d="M160 54L82 86V154C82 212 115 256 160 272C205 256 238 212 238 154V86L160 54Z"
          fill="url(#pv-shield-outer)"
          opacity="0.32"
          filter="url(#pv-soft-blur)"
        />

        {/* 3D-style bevelled outer shield */}
        <path
          d="M160 52L82 84V153C82 211 115 255 160 271C205 255 238 211 238 153V84L160 52Z"
          fill="url(#pv-shield-outer)"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth="1.5"
        />

        {/* Inner recessed face */}
        <path
          d="M160 66L95 93V152C95 202 123 240 160 255C197 240 225 202 225 152V93L160 66Z"
          fill="url(#pv-shield-inner)"
          stroke="rgba(34,211,238,0.35)"
          strokeWidth="1.2"
        />

        {/* Left glass bevel highlight */}
        <path
          d="M160 66L95 93V152C95 202 123 240 160 255V66Z"
          fill="url(#pv-shield-highlight)"
        />

        {/* Padlock shackle */}
        <path
          d="M142 150V133C142 123 150 115 160 115C170 115 178 123 178 133V150"
          stroke="#e8eefc"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d="M142 150V133C142 123 150 115 160 115C170 115 178 123 178 133V150"
          stroke="#22d3ee"
          strokeWidth="1.8"
          strokeLinecap="round"
          opacity="0.65"
        />

        {/* Padlock body */}
        <rect
          x="130"
          y="148"
          width="60"
          height="50"
          rx="10"
          fill="url(#pv-lock-body)"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.5"
        />
        {/* Keyhole */}
        <circle cx="160" cy="169" r="5.5" fill="#060b1f" />
        <path d="M157.5 172L156 184H164L162.5 172H157.5Z" fill="#060b1f" />

        {/* Front arc of cyan orbit ring */}
        <path
          d="M42 198 C84 224, 212 204, 278 144"
          stroke="#22d3ee"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.85"
        />
        <circle cx="278" cy="144" r="4" fill="#22d3ee" />
        <circle cx="42" cy="198" r="3" fill="#6d3ff0" />
      </svg>
    </div>
  );
}
