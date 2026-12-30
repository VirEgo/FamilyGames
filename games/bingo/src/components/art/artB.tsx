import { CREAM, Ground, INK, type ArtMap } from './shared';

export const ART_B: ArtMap = {
  candle: (
    <>
      <Ground rx={18} />
      <ellipse cx="32" cy="53.5" rx="20" ry="5.5" fill="#D9C6EC" />
      <rect x="23" y="25" width="18" height="28" rx="5" fill="#FFF4E2" />
      <path d="M27 25v12c0 3.2 4 3.2 4 0V25ZM36 25v8c0 3.2 4 3.2 4 0v-8Z" fill="#FFF4E2" />
      <path d="M32 25v-4.5" fill="none" />
      <path d="M32 8c5 4.8 6.2 9 0 13.2C25.8 17 27 12.8 32 8Z" fill="#F8D071" />
      <path d="M32 13.2c2.2 2.3 2.6 4.4 0 6.6-2.6-2.2-2.2-4.3 0-6.6Z" fill="#FFF3CC" stroke="none" />
      <path d="M45 12l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" fill="#F8D071" strokeWidth="2" />
      <circle cx="19" cy="17" r="1.4" fill="#D9C6EC" stroke="none" />
    </>
  ),

  spider: (
    <>
      <Ground rx={15} cy={56.5} />
      <path d="M32 7v11" fill="none" strokeWidth="2.2" strokeDasharray="1 4" opacity=".55" />
      <path
        d="M26 30c-6-4-11-3-15-7M26 34c-7-1-10 1-15 0M27 38c-5 2-7 5-11 7M29 41c-3 4-4 7-4 11M38 30c6-4 11-3 15-7M38 34c7-1 10 1 15 0M37 38c5 2 7 5 11 7M35 41c3 4 4 7 4 11"
        fill="none"
        strokeWidth="2.4"
      />
      <ellipse cx="32" cy="37" rx="9.2" ry="10.5" fill="#6E588A" />
      <path d="M28 36c1 2.5 1 5 0 7.5" fill="none" stroke="#A992C4" strokeWidth="2.2" opacity=".7" />
      <circle cx="32" cy="25.5" r="6.8" fill="#7D669A" />
      <circle cx="29.5" cy="24.3" r="1.7" fill={CREAM} stroke="none" />
      <circle cx="34.5" cy="24.3" r="1.7" fill={CREAM} stroke="none" />
      <circle cx="29.9" cy="24.7" r=".7" fill={INK} stroke="none" />
      <circle cx="34.9" cy="24.7" r=".7" fill={INK} stroke="none" />
      <path d="M30.5 28.3c1 .9 2 .9 3 0" fill="none" strokeWidth="1.9" />
    </>
  ),

  web: (
    <>
      <g fill="none" strokeLinecap="round">
        <path
          d="M12 12V55M12 12H55M12 12L50.8 28.1M12 12L41.7 41.7M12 12L28.1 50.8"
          stroke="#A9BED8"
          strokeWidth="2.4"
        />
        <path
          d="M22 12A10 10 0 0 1 12 22M33 12A21 21 0 0 1 12 33M44 12A32 32 0 0 1 12 44M54 12A42 42 0 0 1 12 54"
          strokeWidth="2.6"
        />
        <path
          d="M27 14.5c-2.5 4.5-6.5 8.5-12.5 12.5M38 16.5c-3.5 7-8.5 13.5-19 21.5M47.5 15.5c-4 9.5-11 18-28 27.5"
          stroke="#8FA9CB"
          strokeWidth="2.1"
          opacity=".85"
        />
      </g>
      <circle cx="48" cy="14.5" r="2" fill={CREAM} opacity=".9" />
      <path d="M51 24l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z" fill="#F7DE9E" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
    </>
  ),

  owl: (
    <>
      <Ground rx={18} />
      <path d="M19 21l2-10 8.5 6.5ZM45 21l-2-10-8.5 6.5Z" fill="#C9A37A" />
      <path d="M15 35c-3.5 5-3.5 11-1 15 3.2-1 5.4-4 6.2-8M49 35c3.5 5 3.5 11 1 15-3.2-1-5.4-4-6.2-8" fill="#C49D76" />
      <path d="M32 10c-11 0-19 9-19 23 0 13.5 8 21.5 19 21.5s19-8 19-21.5c0-14-8-23-19-23Z" fill="#D9B78F" />
      <path d="M32 34c-7 0-12 6-12 12 0 5 5 8 12 8s12-3 12-8c0-6-5-12-12-12Z" fill="#FFF3DF" stroke="none" />
      <path d="M27 42c1.5 1.4 3.5 1.4 5 0M33 47c1.5 1.4 3.5 1.4 5 0M25 49c1.5 1.4 3.5 1.4 5 0" fill="none" strokeWidth="2" opacity=".45" />
      <circle cx="25" cy="27" r="7" fill="#FFF3DF" />
      <circle cx="39" cy="27" r="7" fill="#FFF3DF" />
      <circle cx="25" cy="27" r="3.4" fill={INK} stroke="none" />
      <circle cx="39" cy="27" r="3.4" fill={INK} stroke="none" />
      <circle cx="26.2" cy="25.7" r="1.2" fill={CREAM} stroke="none" />
      <circle cx="40.2" cy="25.7" r="1.2" fill={CREAM} stroke="none" />
      <path d="M32 29.5l4.3 5-4.3 4.2-4.3-4.2Z" fill="#F2A65A" />
      <path d="M26 58v3M26 61l-3 1.8M26 61l3 1.8M38 58v3M38 61l-3 1.8M38 61l3 1.8" fill="none" strokeWidth="2.2" />
    </>
  ),

  'black-cat': (
    <>
      <Ground rx={20} cy={57} />
      <path d="M43 49c9 2 15-4 11-11-1.6-3-5-3.8-6.6-1.2" fill="none" strokeWidth="7.2" />
      <path d="M43 49c9 2 15-4 11-11-1.6-3-5-3.8-6.6-1.2" fill="none" stroke="#6C5985" strokeWidth="3.2" />
      <path d="M17 54c0-10 5.5-19 15-19s15 9 15 19c0 3-2 4.5-5 4.5H22c-3 0-5-1.5-5-4.5Z" fill="#6C5985" />
      <path
        d="M21.5 20l-2-10 9.5 6.2c2-.8 4-1.2 6-1.2s4 .4 6 1.2L50.5 10l-2 10c2.2 2.8 3.5 6.2 3.5 10 0 7.4-7.4 12.5-18 12.5S16 36.4 16 30c0-3.8 1.2-7.2 3.5-10Z"
        fill="#77628F"
      />
      <path d="M22.5 16l-1.2-4.6 4.2 2.8ZM41.5 16l1.2-4.6-4.2 2.8Z" fill="#E7A9BC" strokeWidth="2" />
      <ellipse cx="26" cy="29" rx="3.1" ry="3.9" fill="#F8DE9E" stroke="none" />
      <ellipse cx="38" cy="29" rx="3.1" ry="3.9" fill="#F8DE9E" stroke="none" />
      <ellipse cx="26" cy="29" rx="1.1" ry="2.8" fill={INK} stroke="none" />
      <ellipse cx="38" cy="29" rx="1.1" ry="2.8" fill={INK} stroke="none" />
      <path d="M30.4 33.8h3.2L32 36Z" fill="#F2B6C4" strokeWidth="2" />
      <path d="M32 36v2c-1 1.5-2.5 1.5-3.5.5M32 38c1 1.5 2.5 1.5 3.5.5" fill="none" strokeWidth="1.9" />
      <path d="M22 34.5l-7.5-2M22 37.5l-7.5 1M42 34.5l7.5-2M42 37.5l7.5 1" fill="none" strokeWidth="1.8" opacity=".7" />
      <path d="M24 40.5c5 2.2 11 2.2 16 0" fill="none" stroke="#F3C879" strokeWidth="3.2" />
      <circle cx="32" cy="44.5" r="2.9" fill="#F7D98F" />
    </>
  ),

  broom: (
    <>
      <Ground rx={19} />
      <path d="M52 10 35 31" fill="none" strokeWidth="7.6" />
      <path d="M52 10 35 31" fill="none" stroke="#D9A96E" strokeWidth="3.4" />
      <path
        d="M37 28C27 32 18 42 12 53c5-2 9-2 13-1-1 3 0 5 2 6 8-3 14-9 16-17 1-4-1-8-6-13Z"
        fill="#F1D18B"
      />
      <path d="M31 33c-5 4-8 9-10 14M34 37c-5 4-8 7-11 9M36 42c-3 2-5 5-6 7" fill="none" strokeWidth="2" opacity=".55" />
      <path d="M29 25c1.5 5 5 9 10 11M25 29c1.5 5 5 9 10 11" fill="none" stroke="#F3B7C9" strokeWidth="3.2" />
      <path d="M46.5 27l1.1 2.9 2.9 1.1-2.9 1.1-1.1 2.9-1.1-2.9-2.9-1.1 2.9-1.1Z" fill="#F7DE9E" strokeWidth="2" />
    </>
  ),

  spellbook: (
    <>
      <Ground rx={20} />
      <g transform="rotate(-6 32 32)">
        <rect x="15" y="16" width="38" height="35" rx="4" fill="#FFF4E2" />
        <path d="M49 22h2.5M49 27h2.5M49 32h2.5M49 37h2.5M17 49.6h35" fill="none" strokeWidth="1.8" opacity=".45" />
        <path d="M38 45v14l3.2-2.8 3.2 2.8V45Z" fill="#F3B7C9" />
        <rect x="12" y="13" width="36" height="35" rx="4.5" fill="#8A73B0" />
        <path d="M12 17.5c0-2.5 2-4.5 4.5-4.5H20v35h-3.5c-2.5 0-4.5-2-4.5-4.5Z" fill="#6F5A92" />
        <path d="M15 22h2.5M15 27h2.5" fill="none" stroke="#D9C9F0" strokeWidth="1.8" opacity=".7" />
        <path
          d="M36.5 23.5c-5 1.2-8.6 5.2-8.6 10 0 5.4 4.6 9.6 10.2 9.6 1.7 0 3.3-.4 4.8-1.1-4-1.8-6.8-5.5-6.8-9.9 0-3.2 1.3-6.2 3.4-8.4-1-.1-2-.2-3-.2Z"
          fill="#F8DE9E"
        />
        <path d="M41.5 23.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z" fill={CREAM} strokeWidth="1.8" />
        <circle cx="44.3" cy="17.8" r="1.5" fill="#F6D88E" />
        <circle cx="44.3" cy="43.8" r="1.5" fill="#F6D88E" />
        <path d="M31 18c1.2-1 2.8-1.6 4.5-1.7" fill="none" stroke={CREAM} strokeWidth="2.2" opacity=".45" />
      </g>
    </>
  ),

  'crystal-ball': (
    <>
      <Ground rx={18} />
      <path d="M22 45c2 4 6 6 10 6s8-2 10-6l4 10c-4 2-9 3-14 3s-10-1-14-3Z" fill="#E9C088" />
      <circle cx="32" cy="29" r="18" fill="#C7D9EC" />
      <path d="M20 35c5 2 9-2 13-5 4-3 8-3 12 0" fill="none" stroke="#F6E3C2" strokeWidth="2.6" opacity=".9" />
      <path d="M27 20l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z" fill="#FFF6DC" stroke="none" />
      <path d="M40 30l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z" fill="#FFF6DC" stroke="none" />
      <path d="M21 24c2.2-5 6-8 10.5-9" fill="none" stroke={CREAM} strokeWidth="2.8" opacity=".85" />
      <path d="M48 12l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" fill="#F7DE9E" strokeWidth="2" />
      <circle cx="14" cy="17" r="1.5" fill="#C7D9EC" stroke="none" />
    </>
  ),

  key: (
    <>
      <Ground rx={17} />
      <g transform="rotate(-36 32 32)">
        <path d="M30 26h4v16h7v5h-7v2h9v5H30Z" fill="#F6D98F" />
        <path
          d="M32 7.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm0 5.7a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6Z"
          fill="#F6D98F"
          fillRule="evenodd"
        />
        <path d="M26.8 14c1.4-1.8 3.2-3 5.2-3.3" fill="none" stroke={CREAM} strokeWidth="2.2" opacity=".75" />
      </g>
      <path d="M50 13l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" fill="#F7DE9E" strokeWidth="2" />
      <circle cx="14" cy="49" r="1.7" fill="#F3B7C9" stroke="none" />
      <circle cx="53" cy="45" r="1.2" fill="#F7DE9E" stroke="none" />
    </>
  ),
};
