import type { ReactNode } from 'react';
import type { NewYearItemId } from '../../../shared/newYearCatalog';
import { Ground } from './shared';

export const FESTIVE_ART = {
  'ny-tree': (
    <>
      <Ground />
      <path fill="#A87A61" d="M28 42h9v13h-9z" />
      <path fill="#548777" d="M31 8q1-2 2 0l11 15-6-1 11 13-7-1 12 13q-19 6-43 0l12-14-7 1 11-13-6 2z" />
      <path fill="none" d="M21 36q11 6 22 1" stroke="#EAB95D" strokeWidth="2.2" />
      <circle cx="28" cy="27" r="2.4" fill="#ECA49B" stroke="none" />
      <circle cx="35" cy="42" r="2.4" fill="#C55D60" stroke="none" />
      <circle cx="39" cy="30" r="1.9" fill="#EAB95D" stroke="none" />
      <path fill="#EAB95D" d="m32 3 2 4 5 1-4 3 1 5-4-3-4 3 1-5-3-3 5-1z" strokeWidth="1.6" />
    </>
  ),
  'ny-bauble': (
    <>
      <Ground />
      <path fill="none" d="M29 13q-4-10 2-10 8 0 3 10" stroke="#473653" strokeWidth="2.3" />
      <path fill="#EAB95D" d="M26 13q6-2 12 0l2 7H24z" />
      <path fill="#C55D60" d="M26 19c-10 4-16 12-14 22 2 11 12 16 22 15 13-1 20-10 18-21-1-8-7-13-14-16z" />
      <path fill="#FFF4DB" d="M12 32q19 10 39 0l1 7q-20 11-40 0z" strokeWidth="1.6" />
      <path fill="none" d="M18 37l4-1 4 4 5-2 5 2 5-3 4 1" stroke="#A54E58" strokeWidth="1.8" />
      <path fill="none" d="M19 29q2-4 6-6" stroke="#FFF4DB" strokeWidth="2.2" />
      <circle cx="20" cy="46" r="1.7" fill="#ECA49B" stroke="none" />
    </>
  ),
  'ny-present': (
    <>
      <Ground />
      <path fill="#548777" d="M12 26h41l-2 27q-18 3-37-1z" />
      <path fill="#C55D60" d="M28 26h8v28h-8z" strokeWidth="1.8" />
      <path fill="#84A996" d="M10 22q22-2 44 0v9q-24 2-44-1z" />
      <path fill="#ECA49B" d="M28 21h8v11h-8z" strokeWidth="1.8" />
      <path fill="#C55D60" d="M32 21Q14 23 14 14c0-9 13-6 18 7zm0 0Q35 6 44 8c9 3 3 13-12 13z" />
      <path fill="none" d="M21 14q4 1 8 5m13-5-7 5" stroke="#ECA49B" strokeWidth="1.8" />
      <path fill="none" d="M17 35v9" stroke="#FFF4DB" strokeWidth="2.2" />
    </>
  ),
  'ny-snowflake': (
    <>
      <Ground />
      <g transform="rotate(0 32 31)">
      <path fill="none" d="M32 6v50 M24 12l8 7 8-7m-16 38 8-7 8 7" stroke="#473653" strokeWidth="6" />
      <path fill="none" d="M32 6v50 M24 12l8 7 8-7m-16 38 8-7 8 7" stroke="#CDE8E9" strokeWidth="3" />
      </g>
      <g transform="rotate(60 32 31)">
      <path fill="none" d="M32 6v50 M24 12l8 7 8-7m-16 38 8-7 8 7" stroke="#473653" strokeWidth="6" />
      <path fill="none" d="M32 6v50 M24 12l8 7 8-7m-16 38 8-7 8 7" stroke="#CDE8E9" strokeWidth="3" />
      </g>
      <g transform="rotate(120 32 31)">
      <path fill="none" d="M32 6v50 M24 12l8 7 8-7m-16 38 8-7 8 7" stroke="#473653" strokeWidth="6" />
      <path fill="none" d="M32 6v50 M24 12l8 7 8-7m-16 38 8-7 8 7" stroke="#CDE8E9" strokeWidth="3" />
      </g>
      <path fill="#85B8C6" d="m32 24 6 4v7l-6 4-6-4v-7z" strokeWidth="1.7" />
      <circle cx="32" cy="31.5" r="2" fill="#FFF4DB" stroke="none" />
    </>
  ),
  'ny-bell': (
    <>
      <Ground />
      <circle cx="35" cy="47" r="5" fill="#CF974D" />
      <path fill="#EAB95D" d="M11 45q5-6 7-16c2-9 9-16 18-15s15 8 14 18q-1 8 4 14-21 8-43-1z" />
      <path fill="#FFF4DB" d="M11 44q20 6 41 0l2 4q-22 8-45-1z" strokeWidth="1.8" />
      <path fill="#C55D60" d="M31 15q-13-1-12-8 7-4 15 6 5-12 12-9 3 6-10 12z" strokeWidth="2" />
      <path fill="none" d="M23 32q1-7 6-10" stroke="#FFF4DB" strokeWidth="2.7" />
      <path fill="none" d="M41 36l1 3" stroke="#CF974D" strokeWidth="2" />
    </>
  ),
  'ny-wreath': (
    <>
      <Ground />
      <path fill="#548777" d="M30 7q8-3 13 3 9 0 10 9 9 5 5 13 4 9-4 14-2 9-13 9-9 5-15-1-11 0-13-9-8-4-6-13-3-9 5-14 3-8 12-8z M32 20c-9 0-14 7-12 15 2 7 9 11 15 9 9-2 12-11 8-18-2-4-6-6-11-6z" fillRule="evenodd" />
      <path fill="none" d="m16 24 4-6m23 0 5 6m-2 21 5-6m-31 6-5-5" stroke="#B9D7BB" strokeWidth="2.1" />
      <circle cx="15" cy="31" r="2.2" fill="#ECA49B" stroke="none" />
      <circle cx="49" cy="31" r="2.2" fill="#ECA49B" stroke="none" />
      <path fill="#C55D60" d="m31 45-9-5q-5 3-3 11l10-2-4 8 7-4 6 4-2-8 9 2q2-7-2-11l-10 5z" strokeWidth="1.9" />
      <circle cx="32" cy="47" r="3" fill="#EAB95D" />
    </>
  ),
  'ny-stocking': (
    <>
      <Ground />
      <path fill="#C55D60" d="m27 15 22 6-7 23c-2 8-8 10-16 10l-12-1c-11-1-10-13 1-14l8-1z" />
      <path fill="#ECA49B" d="M17 39q6 4 5 14l-8-1c-10-1-9-11 0-13z" strokeWidth="1.6" />
      <path fill="#FFF4DB" d="m27 10 26 6-2 10q-2 2-5 0l-22-5z" />
      <path fill="none" d="m28 30 3 2 3-1 3 3 4-1" stroke="#FFF4DB" strokeWidth="2" />
      <path fill="none" d="M29 36l-1 4" stroke="#FFF4DB" strokeWidth="1.7" />
    </>
  ),
  'ny-lights': (
    <>
      <Ground />
      <path fill="none" d="M4 13q27 23 56-3" stroke="#473653" strokeWidth="3.3" />
      <g transform="translate(15 20) rotate(12)">
      <path fill="#78584F" d="M-3 0h6v7h-6z" strokeWidth="1.7" />
      <path fill="#C55D60" d="M-3 7c-5 3-5 12 0 18q3 4 6-1c4-7 3-14 0-17z" strokeWidth="2.1" />
      <path fill="none" d="M-2 12v4" stroke="#FFF4DB" strokeWidth="1.5" />
      </g>
      <g transform="translate(32 24) rotate(0)">
      <path fill="#78584F" d="M-3 0h6v7h-6z" strokeWidth="1.7" />
      <path fill="#EAB95D" d="M-3 7c-5 3-5 12 0 18q3 4 6-1c4-7 3-14 0-17z" strokeWidth="2.1" />
      <path fill="none" d="M-2 12v4" stroke="#FFF4DB" strokeWidth="1.5" />
      </g>
      <g transform="translate(49 18) rotate(-14)">
      <path fill="#78584F" d="M-3 0h6v7h-6z" strokeWidth="1.7" />
      <path fill="#548777" d="M-3 7c-5 3-5 12 0 18q3 4 6-1c4-7 3-14 0-17z" strokeWidth="2.1" />
      <path fill="none" d="M-2 12v4" stroke="#FFF4DB" strokeWidth="1.5" />
      </g>
    </>
  ),
  'ny-star': (
    <>
      <Ground />
      <path fill="#EAB95D" d="M30 8q2-4 4 0l6 13 15 2q4 0 1 4L45 38l2 14q1 5-3 3l-12-7-13 7q-4 2-3-3l3-14L8 27q-4-3 1-4l15-2z" />
      <path fill="none" d="m32 14-5 11-11 2" stroke="#FFF4DB" strokeWidth="2.6" />
      <circle cx="27" cy="33" r="1.5" fill="#473653" stroke="none" /><circle cx="37" cy="33" r="1.5" fill="#473653" stroke="none" />
      <path fill="none" d="M29 38q3 3 6 0" stroke="#473653" strokeWidth="1.6" />
      <circle cx="23" cy="36" r="2" fill="#ECA49B" stroke="none" />
      <circle cx="41" cy="36" r="2" fill="#ECA49B" stroke="none" />
      <path fill="#CF974D" d="M52 8 Q52 12 56 12 Q52 12 52 16 Q52 12 48 12 Q52 12 52 8Z" stroke="none" />
    </>
  ),
} satisfies Partial<Record<NewYearItemId, ReactNode>>;
