import { CREAM, Ground, INK, type ArtMap } from './shared';

export const ART_D: ArtMap = {
  donut: (
    <>
      <Ground rx={20} />
      <g transform="rotate(-8 32 32)">
        <path
          d="M32 10a22 22 0 1 0 0 44 22 22 0 0 0 0-44Zm0 15a7 7 0 1 1 0 14 7 7 0 0 1 0-14Z"
          fill="#E8B77F"
          fillRule="evenodd"
        />
        <path
          d="M32 12.5a19.5 19.5 0 1 0 0 39 19.5 19.5 0 0 0 0-39Zm0 12.5a7 7 0 1 1 0 14 7 7 0 0 1 0-14Z"
          fill="#F3B7CA"
          fillRule="evenodd"
        />
        <g fill="none" strokeWidth="2.6" strokeLinecap="round">
          <path d="M22.5 21l2.3 1.3M30 16.6l2.4.6M40.5 18l1.6 2.3M46.5 26l-.3 2.7M45 38l-2.3 1.5M37 44.5l-1.6-1.8M27 45.5l-1.8-1.8M18.8 38l2.2-1.2M17.6 28.5l2 1.5M35.6 22l2.4-.6"
            stroke={CREAM}
          />
          <path d="M26 18.6l2.3 1.1M43 22.8l.8 2.5M42 41.5l-2.4.6M23 41.2l1 2.3M19.5 33.2l2.5.5"
            stroke="#B9A4DE"
          />
          <path d="M32 16.6l2.4.2M48.3 32.4l-1.2 2.2M33 47.3l-2.3-.3M15.8 30.4l1.4 2"
            stroke="#F7D98F"
          />
        </g>
        <path d="M18 22c2-5 6-8 10-9.5" fill="none" stroke={CREAM} strokeWidth="2.5" opacity=".7" />
      </g>
    </>
  ),

  star: (
    <>
      <Ground rx={16} />
      <path
        d="M32 9l6.2 14.5 15.7 1.4-11.9 10.3 3.5 15.4L32 42.5l-13.5 8.1 3.5-15.4L10.1 24.9l15.7-1.4Z"
        fill="#F7D98B"
      />
      <ellipse cx="27.5" cy="30.5" rx="1.6" ry="2" fill={INK} stroke="none" />
      <ellipse cx="36.5" cy="30.5" rx="1.6" ry="2" fill={INK} stroke="none" />
      <circle cx="28" cy="29.8" r=".6" fill={CREAM} stroke="none" />
      <circle cx="37" cy="29.8" r=".6" fill={CREAM} stroke="none" />
      <path d="M29 35c1.8 1.8 4.2 1.8 6 0" fill="none" strokeWidth="2.2" />
      <ellipse cx="22.5" cy="34" rx="3" ry="1.8" fill="#F4B6C2" stroke="none" opacity=".8" />
      <ellipse cx="41.5" cy="34" rx="3" ry="1.8" fill="#F4B6C2" stroke="none" opacity=".8" />
      <path d="M19 26c2.5-3 5.5-5 9-6" fill="none" stroke={CREAM} strokeWidth="2.4" opacity=".8" />
    </>
  ),

  leaf: (
    <>
      <Ground rx={16} />
      <g transform="rotate(-22 32 32)">
        <path
          d="M32 7C20 15 14 27 16 38c1.4 6.4 7.5 12.4 16 17 8.5-4.6 14.6-10.6 16-17 2-11-4-23-16-31Z"
          fill="#A9CDB7"
        />
        <path d="M32 54v6" fill="none" strokeWidth="3" />
        <path d="M32 15v39M32 25l-8-4M32 25l8-4M32 34l-10-4M32 34l10-4M32 43l-8-4M32 43l8-4" fill="none" strokeWidth="2.2" opacity=".65" />
        <path d="M22 26c-2 4-2 8-1 12" fill="none" stroke={CREAM} strokeWidth="2.4" opacity=".65" />
      </g>
    </>
  ),

  acorn: (
    <>
      <Ground rx={13} />
      <g transform="rotate(8 32 32)">
        <ellipse cx="32" cy="38" rx="13" ry="16" fill="#EDBF86" />
        <path d="M23 40c0 5 2 9 5 11" fill="none" stroke={CREAM} strokeWidth="2.4" opacity=".65" />
        <path d="M31 14c0-4 2-6.5 5.5-6.5" fill="none" strokeWidth="6.4" />
        <path d="M31 14c0-4 2-6.5 5.5-6.5" fill="none" stroke="#B98E62" strokeWidth="2.8" />
        <path
          d="M15 28c0-9 7.5-16 17-16s17 7 17 16c0 2-1.6 3.5-3.5 3.5h-27C16.6 31.5 15 30 15 28Z"
          fill="#8FB29B"
        />
        <path d="M20 25c8-3 16-3 24 0M18 29c9-2 19-2 28 0M25 18l14 7M39 18l-14 7" fill="none" strokeWidth="1.8" opacity=".4" />
      </g>
    </>
  ),

  latte: (
    <>
      <Ground rx={14} />
      <path d="M26 12c-2.5-3 2.5-5 0-9M37 12c-2.5-3 2.5-5 0-9" fill="none" strokeWidth="2.4" opacity=".5" />
      <path d="M16 24h32l-4 29c-.4 2.5-2.4 4-4.8 4H24.8c-2.4 0-4.4-1.5-4.8-4Z" fill="#FFF4E2" />
      <path d="M22.5 28l2.2 24" fill="none" stroke="#EADBC8" strokeWidth="2.2" />
      <path d="M18.5 33h27l-2.2 15h-22.6Z" fill="#F3B7C9" />
      <path d="M32 35.5l1.3 3.2 3.4.2-2.6 2.2.8 3.3-2.9-1.8-2.9 1.8.8-3.3-2.6-2.2 3.4-.2Z" fill="#FFF4E2" stroke="none" />
      <rect x="15" y="18" width="34" height="8" rx="4" fill="#E9C29A" />
      <rect x="22" y="14" width="20" height="6" rx="3" fill="#F3D3B4" />
    </>
  ),

  pie: (
    <>
      <Ground rx={24} cy={55.5} />
      <ellipse cx="32" cy="53" rx="25" ry="5.5" fill="#DCCBEA" />
      <path
        d="M10 42 44 27c3-1.4 6 .6 6 4v17c0 2.5-2 4.5-4.5 4.5h-31C11 52.5 8 47 10 42Z"
        fill="#F1A65B"
      />
      <path d="M42 28c5-2 9 1.5 9 6.5v12.5c0 4-3 6.5-6 6.5s-4-2-4-5V33c0-2-.8-3.4-2-4Z" fill="#E6B77C" />
      <path d="M47.5 36c1.5 0 2.5 1 2.5 2.5M47.5 43c1.5 0 2.5 1 2.5 2.5" fill="none" strokeWidth="2" opacity=".5" />
      <path d="M17 41c7-3.5 14-6.5 21-8.5" fill="none" stroke="#F9D7A6" strokeWidth="2.4" opacity=".8" />
      <path d="M22 25c-2-2.5 2-4 0-6.5M32 20c-2-2.5 2-4 0-6.5" fill="none" strokeWidth="2.2" opacity=".45" />
    </>
  ),

  sweets: (
    <>
      <Ground rx={17} />
      <path d="M22 17v10" fill="none" strokeWidth="4" />
      <circle cx="22" cy="19" r="6.5" fill="#F7D98F" />
      <path
        d="M22 19c.8-.8 2-.3 1.8.8-.3 1.4-2.2 1.8-3.2.5-1.3-1.6 0-3.8 2-4.3 2.7-.6 5.2 1.4 5.5 4.2"
        fill="none"
        stroke="#E7A74E"
        strokeWidth="2"
      />
      <path d="M27.5 21l-5.5-4.2v8.4ZM38.5 21l5.5-4.2v8.4Z" fill="#F3B7C9" />
      <ellipse cx="33" cy="21" rx="6.5" ry="5" fill="#B9A4DE" />
      <path d="M29.5 17.5c1.5 2.5 1.5 4.5 0 7" fill="none" stroke={CREAM} strokeWidth="1.8" opacity=".75" />
      <path d="M43 26l4-12 6 12Z" fill="#F6D06F" />
      <path d="M18 25h28l4 28c.3 2.3-1.5 4.5-4 4.5H18c-2.5 0-4.3-2.2-4-4.5Z" fill="#F3B7C9" />
      <path d="M17.5 30h29" fill="none" strokeWidth="2" opacity=".4" />
      <path d="M32 34.5l1.6 3.8 4 .4-3 2.6 1 3.9-3.6-2.2-3.6 2.2 1-3.9-3-2.6 4-.4Z" fill="#FFF4E2" stroke="none" />
      <path d="M21.5 42c1.5-3 4-5 6-6" fill="none" stroke={CREAM} strokeWidth="2.4" opacity=".65" />
    </>
  ),

  chocolate: (
    <>
      <Ground rx={17} />
      <g transform="rotate(-12 32 32)">
        <rect x="18" y="11" width="28" height="37" rx="3" fill="#8B6278" />
        <path d="M32 11v37M18 23.5h28M18 36h28" fill="none" strokeWidth="2.2" opacity=".5" />
        <path d="M21 14.5h7M21 27h7M35 27h8" fill="none" stroke={CREAM} strokeWidth="2" opacity=".2" />
        <path
          d="M16 39l4 3 4-3 4 3 4-3 4 3 4-3 4 3v10c0 2.2-1.8 4-4 4H20c-2.2 0-4-1.8-4-4Z"
          fill="#F7D98F"
        />
        <path d="M16.5 45.5h31" fill="none" strokeWidth="2" opacity=".35" />
        <path d="M32 44.6l1 2.4 2.5.3-1.8 1.7.5 2.4-2.2-1.3-2.2 1.3.5-2.4-1.8-1.7 2.5-.3Z" fill="#8B6278" stroke="none" />
      </g>
    </>
  ),

  mirror: (
    <>
      <Ground rx={17} />
      <ellipse cx="32" cy="56.8" rx="12" ry="3.6" fill="#E9BF86" />
      <path d="M29.5 48h5v10h-5Z" fill="#E9BF86" />
      <ellipse cx="32" cy="29" rx="19" ry="22" fill="#F0CC95" />
      <circle cx="32" cy="5.4" r="2.6" fill="#F0CC95" />
      <ellipse cx="32" cy="29" rx="14.2" ry="17.2" fill="#C9D9ED" />
      <path
        d="M21.5 24c2-5 5.8-8.2 10-9.3M21.5 30c.4 4 1.9 7 4.4 9.2"
        fill="none"
        stroke={CREAM}
        strokeWidth="2.6"
        opacity=".75"
      />
      <path d="M38.5 22l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z" fill="#FFF4E2" stroke="none" />
      <circle cx="19.4" cy="13.5" r="1.6" fill="#FFF1D2" />
      <circle cx="44.6" cy="13.5" r="1.6" fill="#FFF1D2" />
      <circle cx="15.2" cy="29" r="1.6" fill="#FFF1D2" />
      <circle cx="48.8" cy="29" r="1.6" fill="#FFF1D2" />
      <circle cx="32" cy="49.7" r="1.6" fill="#FFF1D2" />
    </>
  ),
};
