import React from 'react';

export function UmaBackgroundShapes() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none select-none overflow-hidden z-0"
    >
      {/* Topo esquerdo: arcos concêntricos de pista + estrelas Tracen */}
      <svg
        viewBox="0 0 420 420"
        fill="none"
        className="absolute -top-24 -left-24 w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] opacity-80"
      >
        <circle
          cx="110"
          cy="110"
          r="180"
          stroke="var(--turf)"
          strokeOpacity="0.12"
          strokeWidth="1.5"
        />
        <circle
          cx="110"
          cy="110"
          r="142"
          stroke="var(--turf)"
          strokeOpacity="0.1"
          strokeWidth="1"
          strokeDasharray="8 10"
        />
        <circle
          cx="110"
          cy="110"
          r="98"
          stroke="var(--sky)"
          strokeOpacity="0.09"
          strokeWidth="1"
        />
        {/* Estrela de 4 pontas (brilho de corrida) */}
        <path
          d="M278 118l4 13 13 4-13 4-4 13-4-13-13-4 13-4 4-13z"
          fill="var(--gold)"
          fillOpacity="0.22"
          className="uma-bg-float"
        />
        <path
          d="M226 232l2.5 8 8 2.5-8 2.5-2.5 8-2.5-8-8-2.5 8-2.5 2.5-8z"
          fill="var(--turf)"
          fillOpacity="0.2"
        />
      </svg>

      {/* Topo direito: losangos geométricos + chevrons de velocidade (>>) */}
      <svg
        viewBox="0 0 440 360"
        fill="none"
        className="absolute top-12 -right-20 w-[320px] h-[260px] sm:w-[440px] sm:h-[360px] opacity-85"
      >
        {/* Losango grande vazado */}
        <rect
          x="230"
          y="46"
          width="112"
          height="112"
          rx="14"
          transform="rotate(45 286 102)"
          stroke="var(--sakura)"
          strokeOpacity="0.14"
          strokeWidth="1.5"
        />
        {/* Losango menor preenchido sutil */}
        <rect
          x="252"
          y="68"
          width="68"
          height="68"
          rx="10"
          transform="rotate(45 286 102)"
          fill="var(--sakura)"
          fillOpacity="0.05"
          stroke="var(--sky)"
          strokeOpacity="0.12"
          strokeWidth="1"
        />
        {/* Chevrons de corrida estilo menu Umamusume */}
        <path
          d="M96 92l18 18-18 18M118 92l18 18-18 18M140 92l18 18-18 18"
          stroke="var(--sky)"
          strokeOpacity="0.16"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M198 228l3.5 11 11 3.5-11 3.5-3.5 11-3.5-11-11-3.5 11-3.5 3.5-11z"
          fill="var(--sakura)"
          fillOpacity="0.22"
          className="uma-bg-float-slow"
        />
      </svg>

      {/* Meio esquerdo: losango sutil + pontos geométricos */}
      <svg
        viewBox="0 0 220 260"
        fill="none"
        className="hidden lg:block absolute top-[46%] -left-10 w-[200px] h-[240px] opacity-75"
      >
        <rect
          x="46"
          y="68"
          width="74"
          height="74"
          rx="10"
          transform="rotate(45 83 105)"
          stroke="var(--gold)"
          strokeOpacity="0.13"
          strokeWidth="1.4"
        />
        <rect
          x="62"
          y="84"
          width="42"
          height="42"
          rx="6"
          transform="rotate(45 83 105)"
          fill="var(--gold)"
          fillOpacity="0.045"
        />
        <circle cx="148" cy="186" r="4" fill="var(--turf)" fillOpacity="0.18" />
        <circle cx="164" cy="172" r="2.5" fill="var(--sakura)" fillOpacity="0.2" />
      </svg>

      {/* Base direita: arco de pista + cluster de losangos e estrela dourada */}
      <svg
        viewBox="0 0 460 360"
        fill="none"
        className="absolute -bottom-24 -right-24 w-[340px] h-[270px] sm:w-[460px] sm:h-[360px] opacity-80"
      >
        <circle
          cx="350"
          cy="280"
          r="210"
          stroke="var(--gold)"
          strokeOpacity="0.11"
          strokeWidth="1.5"
        />
        <circle
          cx="350"
          cy="280"
          r="164"
          stroke="var(--turf)"
          strokeOpacity="0.1"
          strokeWidth="1.2"
          strokeDasharray="6 10"
        />
        <rect
          x="148"
          y="168"
          width="54"
          height="54"
          rx="8"
          transform="rotate(45 175 195)"
          stroke="var(--turf)"
          strokeOpacity="0.15"
          strokeWidth="1.4"
        />
        <path
          d="M236 128l4 12 12 4-12 4-4 12-4-12-12-4 12-4 4-12z"
          fill="var(--gold)"
          fillOpacity="0.22"
          className="uma-bg-float"
        />
      </svg>
    </div>
  );
}

export default UmaBackgroundShapes;
