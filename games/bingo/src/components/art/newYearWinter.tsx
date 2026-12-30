import type { ReactNode } from 'react';
import type { NewYearItemId } from '../../../shared/newYearCatalog';
import { Ground } from './shared';

export const WINTER_ART = {
  'ny-snowman': (
    <>
      <Ground />
      <path fill="none" d="M17 37l-9-9m4 5-6 1m40 2 9-9m-4 5 7 1" stroke="#78584F" strokeWidth="2.4" />
      <ellipse cx="32" cy="43" rx="16" ry="13" fill="#CDE8E9" />
      <ellipse cx="32" cy="24" rx="12" ry="11" fill="#FFFAF1" />
      <path fill="#C55D60" d="M20 31q11 6 23-1l1 5-6 2 4 9-6 2-4-10q-8 1-13-3z" strokeWidth="1.8" />
      <path fill="#668C9F" d="m23 15 1-10 15-1 2 10 5 1-1 3-26 1-1-3z" strokeWidth="2" />
      <circle cx="28" cy="23" r="1.5" fill="#473653" stroke="none" /><circle cx="37" cy="23" r="1.5" fill="#473653" stroke="none" />
      <path fill="#EF985C" d="m31 26 11 2-11 2z" strokeWidth="1.1" />
      <circle cx="30" cy="43" r="1.5" fill="#473653" stroke="none" />
      <circle cx="31" cy="49" r="1.4" fill="#473653" stroke="none" />
    </>
  ),
  'ny-mitten': (
    <>
      <Ground />
      <path fill="#C55D60" d="M19 48c-1-6-4-10-6-17-2-5 0-9 4-9q4-1 7 6l1-11c1-8 7-13 13-12 9 2 13 9 12 18-1 12-5 18-11 25z" />
      <path fill="#FFF4DB" d="m18 44 24 2-2 10-22-2z" />
      <path fill="none" d="M23 49v3m5-2v3m5-3v3" stroke="#A54E58" strokeWidth="1.8" />
      <path fill="none" d="M33 16q3-5 7-4" stroke="#ECA49B" strokeWidth="2.5" />
      <path fill="none" d="m30 30 9 3m-6-7 3 11m-7-2 10-8" stroke="#FFF4DB" strokeWidth="1.9" />
    </>
  ),
  'ny-scarf': (
    <>
      <Ground />
      <path fill="#548777" d="M28 13c-11 2-18 7-17 13 1 7 10 11 19 10l-6 15 11 4 9-25-3-14z" />
      <path fill="#84A996" d="M16 17q8-10 23-6c8 2 11 8 8 14l-11 18-12-5 11-16q-13-4-22 4-2-6 3-9z" />
      <path fill="none" d="M19 19q8-4 16-2" stroke="#B9D7BB" strokeWidth="2.5" />
      <path fill="none" d="m28 33 11 5m-13-1 11 5m-12 4 12 4" stroke="#FFF4DB" strokeWidth="2.8" />
      <path fill="none" d="m24 52-1 4m5-3-1 4m5-3-1 4m-7-19-2 3m5-1-2 3" stroke="#473653" strokeWidth="1.8" />
    </>
  ),
  'ny-hat': (
    <>
      <Ground />
      <path fill="#668C9F" d="M12 41c3-17 7-28 19-30 12-2 17 10 20 30z" />
      <path fill="#85B8C6" d="M9 38q21-2 45 2l-1 12q-23-4-44-2z" />
      <path fill="#FFF4DB" d="M25 10q-3-3-1-6 1-3 5-2 3-3 6 0 5 0 5 4 3 4-2 6-4 4-8 1-4 1-5-3z" strokeWidth="2" />
      <path fill="none" d="M24 33q1-12 6-18m10 19q1-10-5-18" stroke="#CDE8E9" strokeWidth="1.9" />
      <path fill="none" d="m16 42-1 5m8-5-1 5m8-5v5m7-5v5m7-4v5" stroke="#668C9F" strokeWidth="2" />
    </>
  ),
  'ny-boot': (
    <>
      <Ground />
      <path fill="#D7AE82" d="M17 11q10-2 21 1l-2 20 8 3c9 3 13 8 12 13q-2 6-18 7H14q-4-1-3-7l5-16z" />
      <path fill="#FFF4DB" d="M15 9q13-2 26 1l-1 9q-13-2-26 0z" />
      <path fill="#78584F" d="M12 47q21 4 43-2l1 6q-18 7-44 3z" strokeWidth="2" />
      <path fill="none" d="m20 25-2 13" stroke="#FFF4DB" strokeWidth="2.4" />
      <path fill="none" d="m34 40 4-3m0 6 5-4" stroke="#A87A61" strokeWidth="2" />
    </>
  ),
  'ny-skate': (
    <>
      <Ground />
      <path fill="#FFFAF1" d="M19 10q8 2 16-1l3 15 6 6 7 2q6 2 5 9-2 5-16 5H14q-5-3-4-8l5-13z" />
      <path fill="#668C9F" d="M16 9q9 3 19-1l2 5q-9 4-22 1z" strokeWidth="1.7" />
      <path fill="#CDE8E9" d="M10 40q20 6 44-1l1 5q-22 7-44 1z" strokeWidth="1.9" />
      <path fill="none" d="M19 47v6m25-8v7" stroke="#473653" strokeWidth="3.3" />
      <path fill="#85B8C6" d="M10 53q19 1 35-1 8 0 11-6 3 8-7 11-18 3-39 1z" strokeWidth="2" />
      <path fill="none" d="m28 20 8-2m-6 7 8-3m-5 8 8-3" stroke="#A54E58" strokeWidth="2.3" />
    </>
  ),
  'ny-sled': (
    <>
      <Ground />
      <path fill="none" d="M6 48q4 8 13 7l28-7q10-3 10-11" stroke="#473653" strokeWidth="5" />
      <path fill="none" d="M6 48q4 8 13 7l28-7q10-3 10-11" stroke="#85B8C6" strokeWidth="2.4" />
      <path fill="none" d="m12 35 6 18m23-24 5 18" stroke="#473653" strokeWidth="4" />
      <path fill="#C55D60" d="m8 31 32-13q5 0 10 5l-31 16q-7 0-11-8z" />
      <path fill="#ECA49B" d="m13 38 35-16 5 5-35 16z" strokeWidth="2" />
      <path fill="none" d="m16 30 23-9" stroke="#FFF4DB" strokeWidth="1.6" />
      <path fill="none" d="M49 22q4-13 9-8 4 7-4 16" stroke="#78584F" strokeWidth="1.8" />
    </>
  ),
  'ny-skis': (
    <>
      <Ground />
      <path fill="#C55D60" d="M10 53Q23 27 42 8q6-6 9-3 2 4-4 11L17 56q-5 4-7-3z" />
      <path fill="#548777" d="M49 56 14 14Q8 5 12 4q6-2 13 7l29 40q2 6-5 5z" />
      <path fill="none" d="m18 12 8 9" stroke="#B9D7BB" strokeWidth="2.1" />
      <path fill="none" d="m44 11-6 7" stroke="#ECA49B" strokeWidth="2.1" />
      <path fill="none" d="m25 31 5-4m-3 7 5-4" stroke="#FFF4DB" strokeWidth="2" />
      <path fill="none" d="M53 16 32 54m1-8 8 4" stroke="#78584F" strokeWidth="2.2" />
      <path fill="#D7AE82" d="m51 15 3-4 4 2-3 6z" strokeWidth="1.7" />
    </>
  ),
  'ny-snow-globe': (
    <>
      <Ground />
      <ellipse cx="32" cy="28" rx="21" ry="21" fill="#CDE8E9" />
      <path fill="#FFFAF1" d="M14 37q12-8 20-3 8-5 17-1-7 16-20 15-12-1-17-11z" strokeWidth="1.7" />
      <path fill="#548777" d="M31 17l7 10-3-1 5 8-4-1 4 6H21l5-8-3 1 5-8-3 1z" strokeWidth="1.6" />
      <path fill="#A87A61" d="m20 45 24 0 5 8q-17 6-34 0z" />
      <path fill="none" d="M17 23q1-6 6-9" stroke="#FFF4DB" strokeWidth="2.2" />
      <circle cx="41" cy="21" r="1.7" fill="#FFFAF1" stroke="none" />
      <circle cx="43" cy="29" r="1.3" fill="#FFFAF1" stroke="none" />
      <path fill="none" d="M23 50h17" stroke="#D7AE82" strokeWidth="1.8" />
    </>
  ),
} satisfies Partial<Record<NewYearItemId, ReactNode>>;
