import type { ReactNode } from 'react';
import type { NewYearItemId } from '../../../shared/newYearCatalog';
import { Ground } from './shared';

export const TREATS_ART = {
  'ny-cocoa': (
    <>
      <Ground />
      <path fill="none" d="M22 18q-5-4-1-8m9 8q5-4 0-10m11 10q-4-4 0-7" stroke="#A87A61" strokeWidth="1.8" />
      <path fill="#C55D60" d="M45 25q12-4 13 5 1 11-13 12l-1-5q9-1 9-6 0-3-7-2z" />
      <path fill="#C55D60" d="M10 24q18-4 36 0l-2 19q-2 10-16 11-15-1-17-12z" />
      <ellipse cx="28" cy="24" rx="18" ry="4.7" fill="#78584F" />
      <path fill="#FFF4DB" d="m16 21 3-4 6 1 1 5-6 2z m15 2 1-5 5-1 3 4-2 4z" strokeWidth="1.3" />
      <path fill="#FFF4DB" d="M22 35q2-4 6 0 4-4 6 0 2 4-6 10-8-6-6-10z" strokeWidth="1.5" />
      <path fill="none" d="M15 31l1 7" stroke="#FFF4DB" strokeWidth="1.8" />
    </>
  ),
  'ny-gingerbread': (
    <>
      <Ground />
      <path fill="#D7AE82" d="M24 24q-6-4-5-10c1-8 9-11 15-10s11 7 11 13q0 5-5 8l8-2c7-2 11 6 4 10l-9 5 6 10c4 8-4 12-10 5l-7-8-8 9c-6 7-14 1-9-6l6-10-10-6c-6-5-2-12 5-9z" />
      <circle cx="28" cy="14" r="1.5" fill="#473653" stroke="none" /><circle cx="36" cy="14" r="1.5" fill="#473653" stroke="none" />
      <path fill="none" d="M28 19q4 4 8 0" stroke="#FFF4DB" strokeWidth="1.8" />
      <circle cx="32" cy="31" r="2.4" fill="#C55D60" stroke="none" />
      <circle cx="32" cy="38" r="2.2" fill="#548777" stroke="none" />
      <path fill="none" d="m11 26 1 4 3-1 1 4m34-7-1 4-3-1-1 4m-28 15 3 1 1 3 3-1m16-3 3 1 2-3" stroke="#FFF4DB" strokeWidth="2.2" />
    </>
  ),
  'ny-candy-cane': (
    <>
      <Ground />
      <path fill="#FFFAF1" d="M15 24C12 8 28 1 39 7c9 5 11 11 7 23L37 54c-2 6-12 2-10-4l10-25c3-8-3-13-8-12-5 1-6 5-5 9 2 6-7 9-9 2z" />
      <path fill="#C55D60" d="M15 17q4-3 9-2l3-4-2-5q-8 3-10 11zm20-4 8-4 4 6-8 3zm2 12 10-3-2 7-11 4zm-5 13 11-4-3 8-11 4zm-4 13 10-4-1 7q-2 5-7 2z" stroke="none" />
      <path fill="none" d="M17 23C14 9 29 3 38 8" stroke="#FFF4DB" strokeWidth="1.2" />
    </>
  ),
  'ny-tangerine': (
    <>
      <Ground />
      <path fill="#EF985C" d="M31 19c-10-5-20 1-23 13-3 12 5 22 17 24 6 2 8-1 13 0 12 1 19-9 18-21-1-11-9-21-21-16z" />
      <path fill="#548777" d="M31 19Q20 5 8 9q6 13 24 14z" strokeWidth="1.9" />
      <path fill="#84A996" d="M34 19q5-13 16-12-3 10-16 14z" strokeWidth="1.8" />
      <path fill="none" d="M33 21q-2-8 0-14" stroke="#78584F" strokeWidth="2.7" />
      <path fill="none" d="M15 34q1-5 5-7" stroke="#FFF4DB" strokeWidth="2.4" />
      <path fill="none" d="M26 23q4 3 11 1" stroke="#CF974D" strokeWidth="1.8" />
      <circle cx="47" cy="44" r="1" fill="#CF974D" stroke="none" />
      <circle cx="44" cy="48" r="1.3" fill="#CF974D" stroke="none" />
      <circle cx="49" cy="39" r="1" fill="#CF974D" stroke="none" />
    </>
  ),
  'ny-cookie-house': (
    <>
      <Ground />
      <path fill="#D7AE82" d="M13 29 32 11l19 18v24q-19 4-38 0z" />
      <path fill="#A54E58" d="M40 11h7v10h-7z" strokeWidth="1.8" />
      <path fill="#FFFAF1" d="M7 30 29 8q3-3 6 0l23 22q1 7-5 6l-4-4q-3 5-6 2l-4-7q-3 3-6 0l-3-6-13 13q-4 3-6-1-5 3-4-3z" />
      <path fill="#78584F" d="M27 54V42q0-7 6-7t6 7v12z" strokeWidth="1.9" />
      <path fill="#EAB95D" d="M17 36h7v8h-7zm25 0h6v8h-6z" strokeWidth="1.5" />
      <circle cx="35" cy="45" r="1.3" fill="#FFF4DB" stroke="none" />
      <circle cx="23" cy="19" r="1.9" fill="#ECA49B" stroke="none" />
      <circle cx="33" cy="13" r="1.9" fill="#EAB95D" stroke="none" />
      <circle cx="45" cy="24" r="1.8" fill="#548777" stroke="none" />
      <path fill="none" d="M16 50h6m20 1h5" stroke="#FFF4DB" strokeWidth="2" />
    </>
  ),
  'ny-candle': (
    <>
      <Ground />
      <path fill="#EAB95D" d="M33 3c1 6 9 10 5 16-3 6-12 4-12-3 0-5 5-8 7-13z" />
      <path fill="#EF985C" d="M32 13q6 6 1 7-4 1-1-7z" stroke="none" />
      <path fill="none" d="M32 19v7" stroke="#78584F" strokeWidth="2" />
      <path fill="#FFF4DB" d="M22 27q10-5 21 0v24H21z" />
      <path fill="#FFFAF1" d="M22 25q11-4 21 1v6q-3 5-5 0-1-3-2 1-1 8-5 5-2-2-1-6-4 4-8-1z" strokeWidth="1.7" />
      <path fill="#548777" d="M13 49q18 4 38-1l4 4q-20 9-46 1z" />
      <path fill="#84A996" d="M20 50Q10 51 9 43q7 1 11 7zm1 0q1-7 8-9 0 7-8 10z" strokeWidth="1.5" />
      <circle cx="21" cy="51" r="2.8" fill="#C55D60" />
    </>
  ),
  'ny-clock': (
    <>
      <Ground />
      <path fill="#A54E58" d="M11 45V23q0-13 15-17h11q15 4 16 17v22l3 7q-22 6-48 0z" />
      <ellipse cx="32" cy="29" rx="17.5" ry="17.5" fill="#FFF4DB" />
      <circle cx="32" cy="29" r="2.3" fill="#EAB95D" />
      <path fill="none" d="M32 28V18m0 11-5-7" stroke="#473653" strokeWidth="2.4" />
      <path fill="none" d="M32 14v2m14 13h-2m-12 14v-2m-14-12h2" stroke="#78584F" strokeWidth="1.8" />
      <circle cx="21" cy="19" r="1.1" fill="#CF974D" stroke="none" />
      <circle cx="42" cy="19" r="1.1" fill="#CF974D" stroke="none" />
      <circle cx="22" cy="39" r="1.1" fill="#CF974D" stroke="none" />
      <circle cx="42" cy="39" r="1.1" fill="#CF974D" stroke="none" />
      <path fill="none" d="M15 48q17 3 34-1" stroke="#ECA49B" strokeWidth="2.2" />
    </>
  ),
  'ny-postcard': (
    <>
      <Ground />
      <g transform="rotate(-10 32 32)">
      <path fill="#FFF4DB" d="M6 17q25-2 51 0l1 32q-26 3-52 0z" />
      <path fill="#C55D60" d="m7 18 8-1-6 6H7zm12 30 7-5 6 1-6 5zm21 1 7-6 6 1-6 5z" stroke="none" />
      <path fill="#B9D7BB" d="M41 20h12v10H41z" strokeWidth="1.4" />
      <path fill="#548777" d="m22 22 6 8-3-1 5 7H13l5-7-3 1z" strokeWidth="1.4" />
      <path fill="#A87A61" d="M20 36h4v4h-4z" stroke="none" />
      <path fill="none" d="M33 23v17m5-7h13m-13 4h10" stroke="#A87A61" strokeWidth="1.4" />
      </g>
    </>
  ),
  'ny-nutcracker': (
    <>
      <Ground />
      <path fill="#C55D60" d="M15 55q0-10 8-13l18 1q8 3 8 12z" />
      <path fill="#FFFAF1" d="M17 25q-5 3-4 10-3 5 1 8 0 7 7 6l4-12h15l4 12q7 0 6-7 3-5-1-9 1-7-5-10z" strokeWidth="1.9" />
      <path fill="#D7AE82" d="M19 24q13-4 26 0l-2 18q-11 8-21-1z" />
      <path fill="#668C9F" d="m19 5 26 0 1 17H18z" />
      <path fill="#EAB95D" d="M16 20h31v5H16z" strokeWidth="1.7" />
      <path fill="#EAB95D" d="m32 8 1.5 3 3 .3-2.5 2 .7 3-2.7-1.6-2.7 1.6 .7-3-2.3-2 3-.3z" strokeWidth="1" />
      <circle cx="26" cy="30" r="1.5" fill="#473653" stroke="none" /><circle cx="38" cy="30" r="1.5" fill="#473653" stroke="none" />
      <path fill="#473653" d="M31 35q-7-5-10 0 5 4 11 1 5 3 11-2-5-2-10 1z" stroke="none" />
      <path fill="#FFFAF1" d="M27 39h10v5H27z" strokeWidth="1.3" />
      <path fill="none" d="m31 39 0 4m3-4v4" stroke="#78584F" strokeWidth="1" />
      <path fill="#EAB95D" d="m16 48 7-3 1 4-9 3zm24-2 6 2 3 4-10-3z" strokeWidth="1.4" />
      <circle cx="32" cy="51" r="1.7" fill="#EAB95D" stroke="none" />
    </>
  ),
} satisfies Partial<Record<NewYearItemId, ReactNode>>;
