import { CREAM, Ground, INK, type ArtMap } from './shared';

const CORN_PATH =
  'M32 10c2.6 0 4.6 1.3 5.8 3.8l16 32.2c1.6 3.3-.6 6.5-4.3 6.5H14.5c-3.7 0-5.9-3.2-4.3-6.5l16-32.2C27.4 11.3 29.4 10 32 10Z';

export const ART_C: ArtMap = {
  mushroom: (
    <>
      <Ground rx={18} />
      <path d="M25 34h14v14c0 4 2 5 4 6-7 2-15 2-22 0 2-1 4-2 4-6Z" fill="#FFF4E2" />
      <path d="M10 35c0-13 9-23 22-23s22 10 22 23c0 3-3 4-6 4H16c-3 0-6-1-6-4Z" fill="#E99AAE" />
      <ellipse cx="23" cy="25" rx="4.2" ry="3.4" fill={CREAM} stroke="none" opacity=".95" />
      <ellipse cx="38" cy="20.5" rx="3.2" ry="2.7" fill={CREAM} stroke="none" opacity=".95" />
      <ellipse cx="43" cy="30.5" rx="2.6" ry="2.1" fill={CREAM} stroke="none" opacity=".95" />
      <ellipse cx="31" cy="30.5" rx="2.4" ry="1.9" fill={CREAM} stroke="none" opacity=".95" />
      <ellipse cx="16.5" cy="32.5" rx="1.8" ry="1.5" fill={CREAM} stroke="none" opacity=".95" />
      <path d="M18 29c2-4 5-7 9-9" fill="none" stroke={CREAM} strokeWidth="2.4" opacity=".6" />
      <path d="M15 55c2-3 4.5-4.5 7-4.5M49 55c-2-3-4.5-4.5-7-4.5" fill="none" stroke="#7EA089" strokeWidth="2.4" />
    </>
  ),

  lantern: (
    <>
      <Ground rx={14} />
      <path d="M24 21c0-9 16-9 16 0" fill="none" />
      <circle cx="32" cy="10.2" r="2.3" fill="#77618F" />
      <rect x="22" y="23" width="20" height="27" rx="5" fill="#F8DD9B" />
      <path d="M32 30c3.5 3.5 4 6.5 0 9.5-4-3-3.5-6 0-9.5Z" fill="#F2A65A" stroke="none" />
      <path d="M32 34c1.4 1.8 1.6 3.2 0 4.6-1.6-1.4-1.4-2.8 0-4.6Z" fill="#FFF3CC" stroke="none" />
      <path d="M26 23v27M38 23v27" fill="none" strokeWidth="2" opacity=".28" />
      <path d="M21 21h22l-3-7H24Z" fill="#77618F" />
      <rect x="20" y="48" width="24" height="6.5" rx="3.2" fill="#77618F" />
      <path d="M23.5 54.5v2M40.5 54.5v2" fill="none" />
      <path d="M11 35l3 1M53 35l-3 1M12 44l3-1M52 44l-3-1" fill="none" stroke="#E6B95F" strokeWidth="2.2" />
    </>
  ),

  skull: (
    <>
      <Ground rx={18} />
      <path
        d="M32 10c-12 0-21 8.5-21 20 0 7 3.5 12 9 14.8V51c0 2 1.5 3.5 3.5 3.5h17c2 0 3.5-1.5 3.5-3.5v-6.2C49.5 42 53 37 53 30c0-11.5-9-20-21-20Z"
        fill="#FFF5E6"
      />
      <path d="M27 47v7.5M32 47v7.5M37 47v7.5" fill="none" strokeWidth="2.2" />
      <path
        d="M19 29c0-4 3-6.8 6.5-6.8 3.4 0 5.8 2.7 5.8 6.3 0 3.6-2.4 6-5.8 6-3.7 0-6.5-2.2-6.5-5.5ZM32.7 29c0-3.6 2.4-6.3 5.8-6.3 3.5 0 6.5 2.8 6.5 6.8 0 3.3-2.8 5.5-6.5 5.5-3.4 0-5.8-2.4-5.8-6Z"
        fill="#6B587F"
        stroke="none"
      />
      <circle cx="23.5" cy="28.4" r="1.3" fill="#D9C7EE" stroke="none" opacity=".85" />
      <circle cx="36.6" cy="28.4" r="1.3" fill="#D9C7EE" stroke="none" opacity=".85" />
      <path d="M32 35.5l-3 4.8h6Z" fill="#6B587F" stroke="#6B587F" strokeWidth="2" />
      <ellipse cx="21.5" cy="39.5" rx="3" ry="1.8" fill="#F4B6C2" opacity=".6" stroke="none" />
      <ellipse cx="42.5" cy="39.5" rx="3" ry="1.8" fill="#F4B6C2" opacity=".6" stroke="none" />
      <path d="M22 18c2.5-2.5 6-4 9.5-4.5" fill="none" stroke={CREAM} strokeWidth="2.4" opacity=".85" />
    </>
  ),

  slime: (
    <>
      <Ground rx={22} cy={56.5} />
      <path
        d="M8 47c0-5 5-7.5 10.5-6.5 1-8.5 6.5-14.5 13.5-14.5 8 0 12.5 5.5 13.5 13 4.5-1.5 8.5.5 8.5 4.5 0 7-9 11-22 11S8 53.5 8 47Z"
        fill="#A9D5BD"
      />
      <path d="M19 43c1-5 4-9 8-11" fill="none" stroke={CREAM} strokeWidth="2.6" opacity=".7" />
      <circle cx="43.5" cy="31.5" r="1.7" fill={CREAM} stroke="none" opacity=".6" />
      <ellipse cx="26" cy="42" rx="2.2" ry="2.9" fill={INK} stroke="none" />
      <ellipse cx="38" cy="42" rx="2.2" ry="2.9" fill={INK} stroke="none" />
      <circle cx="26.8" cy="41" r=".8" fill={CREAM} stroke="none" />
      <circle cx="38.8" cy="41" r=".8" fill={CREAM} stroke="none" />
      <path d="M29 47c2 2 4 2 6 0" fill="none" strokeWidth="2.2" />
      <ellipse cx="21.5" cy="46.5" rx="2.6" ry="1.6" fill="#F4B6C2" stroke="none" opacity=".8" />
      <ellipse cx="42.5" cy="46.5" rx="2.6" ry="1.6" fill="#F4B6C2" stroke="none" opacity=".8" />
    </>
  ),

  eyeball: (
    <>
      <Ground rx={15} />
      <path d="M23 15l-2-4.5M32 12V6.5M41 15l2-4.5" fill="none" strokeWidth="2.4" />
      <circle cx="32" cy="32" r="18.5" fill="#FFF7EC" />
      <path
        d="M16.5 26c3 .2 5.5 1.4 7.5 3.5M16 37.5c3.2-.2 5.7-1.3 7.7-3.2M25 47c1-2.7 2.7-4.5 5.2-5.4M45.5 46c-1-2.5-2.5-4.3-5-5.2"
        fill="none"
        stroke="#E39AA9"
        strokeWidth="2"
      />
      <circle cx="34" cy="32" r="9.8" fill="#B6A0DB" />
      <circle cx="34" cy="32" r="4.8" fill={INK} stroke="none" />
      <circle cx="37.4" cy="28.4" r="2.3" fill={CREAM} stroke="none" />
      <circle cx="31" cy="34.5" r="1" fill={CREAM} stroke="none" opacity=".8" />
      <path d="M20 22c2.5-3.5 6-6 10-7" fill="none" stroke={CREAM} strokeWidth="2.6" opacity=".9" />
    </>
  ),

  bone: (
    <>
      <Ground rx={17} />
      <g transform="rotate(-35 32 32)">
        <g fill={INK} stroke={INK} strokeWidth="5">
          <rect x="19" y="28" width="26" height="8" rx="4" />
          <circle cx="18" cy="27" r="6" />
          <circle cx="18" cy="37" r="6" />
          <circle cx="46" cy="27" r="6" />
          <circle cx="46" cy="37" r="6" />
        </g>
        <g fill="#FFF4E2" stroke="none">
          <rect x="19" y="28" width="26" height="8" rx="4" />
          <circle cx="18" cy="27" r="6" />
          <circle cx="18" cy="37" r="6" />
          <circle cx="46" cy="27" r="6" />
          <circle cx="46" cy="37" r="6" />
        </g>
        <path d="M25 30.5c4.5-.8 9.5-.8 14 0" fill="none" stroke="#E4D2BC" strokeWidth="2.2" opacity=".8" />
      </g>
      <path d="M51 10l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" fill="#F7DE9E" strokeWidth="2" />
    </>
  ),

  raven: (
    <>
      <Ground rx={16} />
      <path d="M27 50v8M37 50v8M27 58l-3 2M27 58l3 2M37 58l-3 2M37 58l3 2" fill="none" strokeWidth="2.4" />
      <path d="M21 39C15 42 10 47 9 54c5-1 10-4 14-8Z" fill="#5F4D76" />
      <path d="M32 16c-8.5 0-14.5 10-14.5 22 0 9 6 15 14.5 15s14.5-6 14.5-15c0-12-6-22-14.5-22Z" fill="#6C5884" />
      <circle cx="38.5" cy="17.5" r="9" fill="#7B6594" />
      <path d="M46.5 15.5 57 20l-10.5 4.5Z" fill="#F2BE6E" />
      <circle cx="40.8" cy="15.6" r="2.6" fill="#F8E2A8" stroke="none" />
      <circle cx="41.3" cy="15.6" r="1.2" fill={INK} stroke="none" />
      <path
        d="M25 31c5.5 1.5 10 5.5 12 12.5 1 4 0 7-2 9-4.5-2.5-8.5-7.5-10.5-13.5-1-3-1-5.5.5-8Z"
        fill="#8A74A6"
      />
      <path d="M28 36c3 1.5 5.5 4 7 7.5M26.5 41c2.5 1.3 4.6 3.3 6 6" fill="none" strokeWidth="2" opacity=".6" />
      <path d="M24.5 25c1.5-2.5 4-4 6.8-4.5" fill="none" stroke={CREAM} strokeWidth="2.2" opacity=".35" />
    </>
  ),

  'candy-corn': (
    <>
      <Ground rx={17} />
      <defs>
        <clipPath id="tb-corn-clip">
          <path d={CORN_PATH} />
        </clipPath>
      </defs>
      <g transform="rotate(10 32 32)">
        <path d={CORN_PATH} fill="#F6D06F" />
        <g clipPath="url(#tb-corn-clip)" stroke="none">
          <rect x="8" y="8" width="48" height="13" fill={CREAM} />
          <rect x="8" y="21" width="48" height="12" fill="#F3A15F" />
          <rect x="8" y="33" width="48" height="25" fill="#F6D06F" />
        </g>
        <path d={CORN_PATH} fill="none" />
        <path d="M20 41c4 1.4 8 1.8 12 1.5" fill="none" stroke={CREAM} strokeWidth="2.4" opacity=".6" />
      </g>
      <path d="M50 12l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" fill="#F7DE9E" strokeWidth="2" />
    </>
  ),

  cupcake: (
    <>
      <Ground rx={16} />
      <path d="M18 36h28l-3.5 17c-.4 2-2 3-4 3H25.5c-2 0-3.6-1-4-3Z" fill="#B9D8C6" />
      <path d="M24 38l-2 16M32 38v18M40 38l2 16" fill="none" strokeWidth="2.2" opacity=".5" />
      <g fill={INK} stroke={INK} strokeWidth="5">
        <ellipse cx="23.5" cy="29" rx="9" ry="8" />
        <ellipse cx="32" cy="23" rx="10.5" ry="9" />
        <ellipse cx="41" cy="29" rx="8.5" ry="8" />
        <rect x="17" y="28" width="30" height="11" rx="5.5" />
      </g>
      <g fill="#F6C3D1" stroke="none">
        <ellipse cx="23.5" cy="29" rx="9" ry="8" />
        <ellipse cx="32" cy="23" rx="10.5" ry="9" />
        <ellipse cx="41" cy="29" rx="8.5" ry="8" />
        <rect x="17" y="28" width="30" height="11" rx="5.5" />
      </g>
      <path
        d="M21 30c1-4 4-6.5 7.5-6.5M30 24c1.5-3.5 4.5-5.2 7.5-4.5M39 26c2 1 3.4 2.8 3.8 5"
        fill="none"
        stroke={CREAM}
        strokeWidth="2.3"
        opacity=".7"
      />
      <circle cx="32" cy="12" r="4.5" fill="#E78693" />
      <path d="M32 8c.8-2.8 2.8-4 5-4" fill="none" strokeWidth="2.2" />
      <path d="M23 31l2 1M32.5 30l2 .8M39 32l1.8-1.2M27 35l2.2-.5M35 35.5l2-1" fill="none" strokeWidth="2.6" />
      <path d="M26 28l1.8 1M36 33l2 .8M22 34l1.8-.6" fill="none" stroke="#B9A4DE" strokeWidth="2.6" />
    </>
  ),
};
