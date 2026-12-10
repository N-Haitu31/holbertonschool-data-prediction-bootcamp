// Illustrations dessinées en SVG : aucune image à télécharger.
// aria-hidden : elles sont décoratives, les lecteurs d'écran les ignorent.

function Palm({ transform }) {
  return (
    <g transform={transform}>
      <path d="M0 0Q10 -80 34 -150" stroke="#7A4A22" strokeWidth="16" fill="none" strokeLinecap="round" />
      <g fill="#1F7A45">
        <path d="M34 -150Q-20 -195 -80 -160Q-20 -165 34 -150Z" />
        <path d="M34 -150Q-5 -230 -55 -232Q5 -205 34 -150Z" />
        <path d="M34 -150Q50 -230 110 -228Q60 -200 34 -150Z" />
        <path d="M34 -150Q95 -190 140 -140Q85 -165 34 -150Z" />
        <path d="M34 -150Q75 -135 90 -90Q55 -135 34 -150Z" />
      </g>
    </g>
  );
}

// Décor de l'en-tête : ciel, montagnes russes, dômes, collines et diplodocus
export function ParkScene() {
  return (
    <svg viewBox="0 0 1200 430" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4FA8F0" />
          <stop offset=".65" stopColor="#BDE3F7" />
          <stop offset="1" stopColor="#FFD9A0" />
        </linearGradient>
      </defs>
      <rect width="1200" height="430" fill="url(#ciel)" />
      <g fill="#FFFFFF" opacity=".85">
        <ellipse cx="190" cy="80" rx="90" ry="28" />
        <ellipse cx="250" cy="62" rx="55" ry="30" />
        <ellipse cx="780" cy="60" rx="80" ry="22" />
      </g>
      <path d="M850 330Q880 60 960 60T1040 220Q1070 330 1130 170T1230 130" stroke="#D6452B" strokeWidth="12" fill="none" strokeLinecap="round" />
      <path d="M884 170V340M960 62V340M1040 220V340M1130 170V340" stroke="#8E3B2C" strokeWidth="4" />
      <g fill="#9FD3E8" stroke="#3F7E9C" strokeWidth="4">
        <path d="M100 330A95 95 0 0 1 290 330Z" />
        <path d="M250 330A62 62 0 0 1 374 330Z" />
      </g>
      <path d="M0 430V320Q180 270 380 325T760 315T1200 300V430Z" fill="#3E9A55" />
      <path d="M0 430V385Q250 335 520 385T1200 365V430Z" fill="#1F6B40" />
      <path
        d="M960 385Q955 300 1010 285Q1060 272 1075 305Q1092 250 1092 190Q1095 150 1130 148Q1170 148 1172 170Q1170 186 1140 184Q1126 186 1124 205Q1122 290 1096 340L1100 385H1076L1068 345Q1040 355 1015 346L1012 385H988L990 340Q968 345 940 372Q935 355 960 330Z"
        fill="#5B8F3A"
      />
      <circle cx="1146" cy="162" r="6" fill="#FFFFFF" />
      <circle cx="1148" cy="163" r="3" fill="#1B1B1B" />
      <Palm transform="translate(60 400) scale(1.15)" />
      <Palm transform="translate(1190 420) scale(-1 1)" />
      <Palm transform="translate(190 420) scale(-0.7 0.7)" />
    </svg>
  );
}

function Scene({ children }) {
  return (
    <svg viewBox="0 0 300 140" preserveAspectRatio="xMidYMid slice" className="aspect-[15/7] w-full" aria-hidden="true">
      {children}
    </svg>
  );
}

function TRexArt() {
  return (
    <Scene>
      <rect width="300" height="140" fill="#F7A65A" />
      <path d="M0 140V100L50 55 90 100 130 70 190 140Z" fill="#9C3B22" />
      <path d="M165 140V92Q165 40 215 34H270Q288 38 286 58L240 62 282 74Q275 94 245 92L228 90Q222 112 240 140Z" fill="#5E2414" />
      <circle cx="232" cy="49" r="6" fill="#FFD23F" />
      <path d="M243 63l6 10 6-10 6 10 6-9 6 9 6-8" fill="#FFF6E0" />
    </Scene>
  );
}

function RiverArt() {
  return (
    <Scene>
      <rect width="300" height="140" fill="#8FD6F2" />
      <path d="M95 0H205V100H95Z" fill="#E8F8FF" />
      <path d="M0 0H95V140H0ZM205 0H300V140H205Z" fill="#2E7D4F" />
      <path d="M0 110Q40 88 75 110T150 110T225 110T300 108V140H0Z" fill="#1976A8" />
      <path d="M110 108H196L180 128H126Z" fill="#E8742A" />
      <g fill="#3B2314">
        <circle cx="132" cy="100" r="9" />
        <circle cx="154" cy="97" r="9" />
        <circle cx="176" cy="100" r="9" />
      </g>
    </Scene>
  );
}

function SafariArt() {
  return (
    <Scene>
      <rect width="300" height="140" fill="#BFE6F5" />
      <path d="M0 140V95Q80 65 160 95T300 85V140Z" fill="#5FA84B" />
      <path d="M200 108Q195 70 230 66Q248 64 252 76Q262 45 262 28Q266 16 282 18Q294 22 290 30L274 33Q272 70 262 90V108H250L247 90H218L214 108Z" fill="#3F6B3A" />
      <path d="M45 100V80H70L82 62H118L126 80H145V100Z" fill="#F2B418" />
      <path d="M85 68H112L118 80H78Z" fill="#CDEBFA" />
      <g fill="#222222">
        <circle cx="68" cy="102" r="13" />
        <circle cx="124" cy="102" r="13" />
      </g>
    </Scene>
  );
}

// Clés = attraction_id renvoyés par l'API
export const ATTRACTION_ART = {
  t_rex_escape: TRexArt,
  raptor_river: RiverArt,
  jurassic_safari: SafariArt,
};

const ICONS = {
  day: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  hour: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l4 2" />
    </>
  ),
  weather: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
    </>
  ),
  holiday: (
    <>
      <path d="M2 9l10-5 10 5-10 5z" />
      <path d="M6 11v5c3 3 9 3 12 0v-5" />
    </>
  ),
};

export function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="#FFD23F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6 shrink-0" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}
