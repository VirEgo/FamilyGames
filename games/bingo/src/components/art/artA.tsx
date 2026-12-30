import { CREAM, Ground, INK, type ArtMap } from './shared';

export const ART_A: ArtMap = {
  pumpkin: (
    <>
      <Ground rx={20} />
      <path d="M29.5 22c-1.6-5-0.6-9 2.5-11 2.8 0 4.3 2.6 4.2 6.6Z" fill="#8FAE86" />
      <ellipse cx="32" cy="38" rx="21.5" ry="16.5" fill="#F6B26B" />
      <path d="M32 22c-9 5-10 25-2 32M32 22c9 5 10 25 2 32" fill="none" />
      <path d="M15 35c-1 4 0 7.5 2 10" fill="none" stroke={CREAM} strokeWidth="2.6" opacity=".7" />
      <path d="M42 22c3-2.5 7.5-2.5 10 0-2.5 2.8-7 3-10.5.8Z" fill="#8FAE86" />
    </>
  ),

  ghost: (
    <>
      <Ground rx={17} />
      <path d="M9 35c2.5-4 5.5-5 8-3.5V37c-2.4 2.4-5 1.8-8-2ZM55 35c-2.5-4-5.5-5-8-3.5V37c2.4 2.4 5 1.8 8-2Z" fill={CREAM} />
      <path
        d="M14 49V27C14 16 21 8 32 8s18 8 18 19v22c0 2.4-3 3.8-5 2.2l-3.2-2.5a3.6 3.6 0 0 0-4.6 0l-2.4 2a4 4 0 0 1-5 0l-2.4-2a3.6 3.6 0 0 0-4.6 0L19 51.2c-2 1.6-5 .2-5-2.2Z"
        fill={CREAM}
      />
      <ellipse cx="25" cy="29" rx="2.7" ry="3.7" fill={INK} stroke="none" />
      <ellipse cx="39" cy="29" rx="2.7" ry="3.7" fill={INK} stroke="none" />
      <circle cx="25.9" cy="27.8" r="1" fill={CREAM} stroke="none" />
      <circle cx="39.9" cy="27.8" r="1" fill={CREAM} stroke="none" />
      <ellipse cx="20" cy="35.5" rx="3.3" ry="2" fill="#F4B6C2" stroke="none" opacity=".85" />
      <ellipse cx="44" cy="35.5" rx="3.3" ry="2" fill="#F4B6C2" stroke="none" opacity=".85" />
      <path d="M30 34.5c1.2 1.5 2.8 1.5 4 0" fill="none" strokeWidth="2.2" />
    </>
  ),

  moon: (
    <>
      <Ground rx={16} />
      <path
        d="M41 9C29 11.5 20 21 20 32.5 20 44.5 30 53.5 42 53.5c3 0 5.8-.6 8.4-1.6-7.8-3.2-13.2-10.6-13.2-19.4 0-8.8 4.8-17 12-21.2-2.6-1-5.3-1.4-8.2-1.3Z"
        fill="#F7DE9E"
      />
      <path d="M25 29c.8-5 3.4-9 7-11.5" fill="none" stroke={CREAM} strokeWidth="2.6" opacity=".8" />
      <path d="M51 14l1.3 3.9 3.9 1.3-3.9 1.3L51 24.4l-1.3-3.9-3.9-1.3 3.9-1.3Z" fill={CREAM} strokeWidth="2" />
      <path d="M48 36l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9Z" fill="#F7DE9E" strokeWidth="2" />
      <circle cx="55" cy="29" r="1.3" fill={INK} stroke="none" opacity=".55" />
      <circle cx="45" cy="8.5" r="1.1" fill={INK} stroke="none" opacity=".45" />
    </>
  ),

  bat: (
    <>
      <Ground rx={18} />
      <path d="M27 22l-3-8 6.5 4.8ZM37 22l3-8-6.5 4.8Z" fill="#8D75B1" />
      <path
        d="M27.5 27C22 22 14 21 7 25c3.5 1 5 3 5.2 6 3-1.2 5.4-.2 7 2.2 2-3.5 4.8-4.7 8-4.2M36.5 27c5.5-5 13.5-6 20.5-2-3.5 1-5 3-5.2 6-3-1.2-5.4-.2-7 2.2-2-3.5-4.8-4.7-8-4.2"
        fill="#B39AD3"
      />
      <path d="M26 22c0-4.5 2.5-7.5 6-7.5s6 3 6 7.5v6c0 4.8-2.6 8-6 8s-6-3.2-6-8Z" fill="#8D75B1" />
      <circle cx="29.5" cy="27.2" r="1.35" fill={CREAM} stroke="none" />
      <circle cx="34.5" cy="27.2" r="1.35" fill={CREAM} stroke="none" />
      <path d="M29.5 31.5l1.2 2.3 1.3-2.3 1.3 2.3 1.2-2.3" fill="none" strokeWidth="1.9" />
    </>
  ),

  candy: (
    <>
      <Ground rx={18} />
      <g transform="rotate(-12 32 32)">
        <path d="M21 25 8 20l4 7-5 5 5 5-4 7 13-5ZM43 25l13-5-4 7 5 5-5 5 4 7-13-5Z" fill="#F3B7C9" />
        <ellipse cx="32" cy="32" rx="13" ry="11.5" fill="#F4B8C8" />
        <g clipPath="url(#tb-candy-clip)" stroke="none">
          <path d="M23 18c3 8 3 20-2 28h6c4-8 4-20 1-28ZM36 18c4 8 4 20 1 28h6c4-8 4-20-1-28Z" fill="#FFF1DE" />
          <path d="M29.5 18c3 8 3 20 0 28h4c3-8 3-20 0-28Z" fill="#B9A4DE" />
        </g>
        <ellipse cx="32" cy="32" rx="13" ry="11.5" fill="none" />
        <path d="M23.5 27c.8-2.6 2.7-4.6 5.3-5.5" fill="none" stroke={CREAM} strokeWidth="2.3" />
      </g>
      <defs>
        <clipPath id="tb-candy-clip">
          <ellipse cx="32" cy="32" rx="13" ry="11.5" />
        </clipPath>
      </defs>
    </>
  ),

  lollipop: (
    <>
      <Ground rx={16} />
      <path d="M39 37 49 55" fill="none" strokeWidth="7.5" />
      <path d="M39 37 49 55" fill="none" stroke="#F3D9A4" strokeWidth="3.4" />
      <circle cx="30" cy="26" r="15" fill="#F5B9C8" />
      <path
        d="M30 26c0-1.2 1.6-1.8 2.5-.9 1.4 1.4.7 3.7-1.1 4.4-2.4.9-5-.9-5-3.5 0-3.2 3-5.6 6.3-5.1 4.5.6 7.5 5 6.2 9.5-1.3 5.3-7.6 8.3-13 6.2"
        fill="none"
        stroke="#9A7FC0"
        strokeWidth="2.8"
      />
      <path d="M20.5 20c2-3 5-5 8.5-5.4" fill="none" stroke={CREAM} strokeWidth="2.5" opacity=".8" />
      <path d="M42 41c3-2 6-2 8 0-3 2-6 2-8 0Z" fill="#F7D98F" />
    </>
  ),

  'witch-hat': (
    <>
      <Ground rx={22} />
      <path
        d="M23 42C25 29 31 15 40 8c2-1.4 4 .2 3.2 2.6-1.3 3.2-1.2 6.5 0 9.8 2.4 6.6 4 13.5 4.6 20.6Z"
        fill="#8D76B0"
      />
      <ellipse cx="32" cy="44" rx="25.5" ry="7.2" fill="#8D76B0" />
      <path d="M24.5 34.5c6 2.5 12.5 2.1 19.5-.5l1.2 5.6c-7.2 2.7-14.5 2.9-21.8.3Z" fill="#F5C97B" />
      <rect x="28" y="34.6" width="7.5" height="6.4" rx="1.6" fill="#FFF1D2" />
      <rect x="30.6" y="36.6" width="2.4" height="2.4" rx=".6" fill="#8D76B0" stroke="none" />
      <path d="M34 18l1.2 2.8 2.9 1.1-2.9 1.1L34 25.8l-1.2-2.8-2.9-1.1 2.9-1.1Z" fill="#F7DE9E" />
      <path d="M28 39c1-5 3-10 6-14" fill="none" stroke={CREAM} strokeWidth="2.2" opacity=".55" />
    </>
  ),

  cauldron: (
    <>
      <Ground rx={21} />
      <path d="M21 49l-4 6M43 49l4 6M12 29c-4 0-6 3-4 6M52 29c4 0 6 3 4 6" fill="none" />
      <path d="M12 29h40v9c0 9.5-7.5 15.5-20 15.5S12 47.5 12 38Z" fill="#6B587F" />
      <path d="M19 39c.5 5 3.5 9 8 11" fill="none" stroke="#C9B8E0" strokeWidth="2.4" opacity=".75" />
      <rect x="8" y="22" width="48" height="8.5" rx="4.2" fill="#8B74A6" />
      <ellipse cx="32" cy="26" rx="19" ry="4.5" fill="#BFE0CC" />
      <circle cx="24" cy="24" r="3.2" fill="#F3B7C9" />
      <circle cx="35" cy="22.5" r="2.6" fill="#F7D98F" />
      <circle cx="42" cy="25" r="2.2" fill="#C9B8E8" />
      <path d="M26 15c-2.2-2.8 2.2-4.4 0-7.5M36 14c2-2.6-2-4 0-7" fill="none" strokeWidth="2.2" opacity=".5" />
    </>
  ),

  potion: (
    <>
      <Ground rx={15} />
      <path
        d="M27 14h10v8.5c5.5 2.6 9.5 8 9.5 13.5 0 8.3-6.7 14.5-14.5 14.5S17.5 44.3 17.5 36c0-5.5 4-10.9 9.5-13.5Z"
        fill={CREAM}
      />
      <g clipPath="url(#tb-potion-clip)" stroke="none">
        <path d="M12 34c6-3.5 12 3 18 0s11-3 17 0 8 1 9 0v22H12Z" fill="#B7A1DD" />
        <path d="M12 37c6-3 12 3 18 0s11-3 17 0 8 1 9 0" fill="none" stroke={CREAM} strokeWidth="2.2" opacity=".55" />
        <circle cx="26" cy="42" r="2.2" fill={CREAM} opacity=".7" />
        <circle cx="36" cy="46" r="1.5" fill="#F7D98F" opacity=".9" />
        <circle cx="39" cy="39" r="1.3" fill={CREAM} opacity=".6" />
      </g>
      <path
        d="M27 14h10v8.5c5.5 2.6 9.5 8 9.5 13.5 0 8.3-6.7 14.5-14.5 14.5S17.5 44.3 17.5 36c0-5.5 4-10.9 9.5-13.5Z"
        fill="none"
      />
      <rect x="27.5" y="6.5" width="9" height="8" rx="2.5" fill="#E7BE87" />
      <path d="M23 29c1.5-3 4-5.4 7-6.4" fill="none" stroke={CREAM} strokeWidth="2.5" opacity=".85" />
      <path d="M46 18l1.1 2.7 2.7 1.1-2.7 1.1L46 25.6l-1.1-2.7-2.7-1.1 2.7-1.1Z" fill="#F7DE9E" />
      <defs>
        <clipPath id="tb-potion-clip">
          <path d="M27 14h10v8.5c5.5 2.6 9.5 8 9.5 13.5 0 8.3-6.7 14.5-14.5 14.5S17.5 44.3 17.5 36c0-5.5 4-10.9 9.5-13.5Z" />
        </clipPath>
      </defs>
    </>
  ),
};
