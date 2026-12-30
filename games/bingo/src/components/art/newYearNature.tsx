import type { ReactNode } from 'react';
import type { NewYearItemId } from '../../../shared/newYearCatalog';
import { Ground } from './shared';

export const NATURE_ART = {
  'ny-reindeer': (
    <>
      <Ground />
      <path fill="none" d="M25 25 20 14l-2-9m4 15-10-6-3-7m30 18 5-12 1-8m-3 15 11-7 2-6" stroke="#473653" strokeWidth="4.4" />
      <path fill="none" d="M25 25 20 14l-2-9m4 15-10-6-3-7m30 18 5-12 1-8m-3 15 11-7 2-6" stroke="#D7AE82" strokeWidth="1.8" />
      <path fill="#A87A61" d="M22 30q-11 0-13-10 9-1 16 6m14 4q12-1 15-11-9 0-17 8z" />
      <path fill="#D7AE82" d="M18 37c-1-11 5-16 13-16 10-1 17 6 16 16l-3 10q-5 9-13 9c-9 0-15-9-13-19z" />
      <ellipse cx="32" cy="46" rx="9" ry="7" fill="#FFF4DB" />
      <circle cx="25" cy="36" r="1.5" fill="#473653" stroke="none" /><circle cx="39" cy="36" r="1.5" fill="#473653" stroke="none" />
      <ellipse cx="32" cy="42" rx="5" ry="3.8" fill="#C55D60" />
      <circle cx="31" cy="40.5" r="1.1" fill="#ECA49B" stroke="none" />
    </>
  ),
  'ny-penguin': (
    <>
      <Ground />
      <path fill="#EAB95D" d="m19 49-6 7q8 3 15-2m9-4q5 1 11 6-7 3-14-1z" />
      <path fill="#668C9F" d="M12 46q-6 2 0-11l4-9c2-12 9-18 17-17 10 0 16 9 16 21q9 12 6 16-3 1-9-3-4 12-15 12-12 0-15-12z" />
      <path fill="#FFF4DB" d="M20 24q2-9 10-3l3 2q8-11 12-1 0 5-4 9 9 19-9 20-16 1-12-15l3-6q-4-1-3-6z" strokeWidth="1.7" />
      <circle cx="26" cy="25" r="1.5" fill="#473653" stroke="none" /><circle cx="39" cy="25" r="1.5" fill="#473653" stroke="none" />
      <path fill="#EAB95D" d="m28 29 9-1-4 5z" strokeWidth="1.4" />
      <path fill="#C55D60" d="M16 33q12 5 29 0l1 5-7 1 4 7-5 3-6-10q-9 0-16-2z" strokeWidth="1.7" />
    </>
  ),
  'ny-bear': (
    <>
      <Ground />
      <circle cx="18" cy="18" r="8" fill="#FFFAF1" />
      <circle cx="47" cy="18" r="8" fill="#FFFAF1" />
      <circle cx="18" cy="18" r="3.6" fill="#ECA49B" stroke="none" />
      <circle cx="47" cy="18" r="3.6" fill="#ECA49B" stroke="none" />
      <path fill="#FFFAF1" d="M12 32c2-13 10-18 20-18s18 6 20 18q7 15-8 20-12 5-25-1-12-5-7-19z" />
      <path fill="#85B8C6" d="M17 49q14 6 29-1l2 5q-5 3-10 3l1 5-7-1-1-4q-9 0-15-3z" strokeWidth="1.8" />
      <ellipse cx="32" cy="40" rx="9" ry="7" fill="#CDE8E9" />
      <circle cx="23" cy="33" r="1.5" fill="#473653" stroke="none" /><circle cx="41" cy="33" r="1.5" fill="#473653" stroke="none" />
      <path fill="#473653" d="M28 37q4-2 8 0-1 4-4 5-3-1-4-5z" stroke="none" />
      <path fill="none" d="M32 41v2m-4 1q2 2 4-1 2 3 4 1" stroke="#473653" strokeWidth="1.2" />
    </>
  ),
  'ny-bird': (
    <>
      <Ground />
      <path fill="none" d="M13 54q17 1 38-5" stroke="#78584F" strokeWidth="3" />
      <path fill="none" d="m28 45 1 8m5-7 2 6" stroke="#473653" strokeWidth="2.2" />
      <path fill="#668C9F" d="M21 25q0-12 12-15 12-1 16 10l8 3-8 4c1 10-6 20-17 21q-10 2-18-6l-9 2 7-12z" />
      <path fill="#C55D60" d="M32 22q6 5 16 2 4 15-11 22-13 5-20-4 10-4 15-20z" strokeWidth="1.7" />
      <path fill="#473653" d="M27 16q10-12 19-2l3 6q-4 5-12 3l-5-4-6-1z" strokeWidth="1.5" />
      <path fill="#85B8C6" d="M17 27q9-6 17-3c-3 10-12 15-22 16z" strokeWidth="1.8" />
      <path fill="none" d="m19 32 8-4" stroke="#FFF4DB" strokeWidth="1.7" />
      <circle cx="43" cy="18" r="1.3" fill="#FFFAF1" stroke="none" />
    </>
  ),
  'ny-fox': (
    <>
      <Ground />
      <path fill="#EF985C" d="M26 48C12 58 4 45 7 28q4 7 11 9 12 3 14 12z" />
      <path fill="#FFF4DB" d="M7 29q3 7 10 9l-3 3-1 4-6-3q-2-6 0-13z" strokeWidth="1.6" />
      <path fill="#EF985C" d="M23 32q-4 8-4 15-1 8 13 8 15 0 16-6-2-11-7-17z" />
      <path fill="#EF985C" d="M21 24 20 9l12 8 6-1 14-9-2 17 4 6-7 4-11 7q-10-2-18-9l-3-3z" />
      <path fill="#FFF4DB" d="M17 28q11 1 18 7 6-6 18-7l-6 6-11 7q-10-2-19-13z" strokeWidth="1.4" />
      <circle cx="28" cy="26" r="1.5" fill="#473653" stroke="none" /><circle cx="43" cy="26" r="1.5" fill="#473653" stroke="none" />
      <circle cx="35.5" cy="35" r="2.1" fill="#473653" stroke="none" />
      <path fill="none" d="m24 14 4 4m19-4-4 4" stroke="#ECA49B" strokeWidth="2.3" />
      <path fill="#FFF4DB" d="M32 42q3 2 7-1l1 8-5 3-5-3z" stroke="none" />
    </>
  ),
  'ny-hare': (
    <>
      <Ground />
      <path fill="#CDE8E9" d="M24 33C18 27 9 9 15 5c5-3 13 10 16 20 0-13 2-23 8-22 7 2 3 20-1 27z" />
      <path fill="none" d="M17 10q5 7 8 15m13-17-3 15" stroke="#ECA49B" strokeWidth="2.2" />
      <circle cx="47" cy="47" r="5" fill="#FFFAF1" />
      <path fill="#FFFAF1" d="M22 42q-3-9 3-14 8-7 17-3 8 4 6 12 0 5-4 8 7 11-10 11-13 0-16-7-2-3 4-7z" />
      <path fill="#ECA49B" d="m23 40 14 2 1 4-14-1-4 5-4-3z" strokeWidth="1.6" />
      <circle cx="27" cy="34" r="1.5" fill="#473653" stroke="none" /><circle cx="39" cy="34" r="1.5" fill="#473653" stroke="none" />
      <path fill="#ECA49B" d="m30 37 6-1-3 4z" strokeWidth="1" />
      <path fill="none" d="M37 50q-1 2-1 4" stroke="#85B8C6" strokeWidth="1.5" />
    </>
  ),
  'ny-owl': (
    <>
      <Ground />
      <path fill="#967FA5" d="M13 23 14 9l12 7q6-2 13 0l11-8 1 17q6 27-16 29-18 2-22-12-3-8 0-19z" />
      <path fill="#FFF4DB" d="M16 25q5-10 16-6 12-5 16 6 2 9-9 12-7 3-13 0-12-3-10-12z" strokeWidth="1.6" />
      <circle cx="24" cy="27" r="3" fill="#473653" stroke="none" />
      <circle cx="40" cy="27" r="3" fill="#473653" stroke="none" />
      <path fill="#EAB95D" d="m28 32 8 0-4 6z" strokeWidth="1.3" />
      <path fill="none" d="m23 42 3 3 3-3m4 0 3 3 3-3" stroke="#FFF4DB" strokeWidth="1.8" />
      <path fill="none" d="M8 54q22 3 47-3" stroke="#78584F" strokeWidth="3" />
      <path fill="none" d="m25 51 1 5m4-4v4m7-5 1 4m3-5 1 4" stroke="#CF974D" strokeWidth="2" />
    </>
  ),
  'ny-pinecone': (
    <>
      <Ground />
      <path fill="#A87A61" d="M24 14q-1-8 4-11l5 2-4 10z" strokeWidth="2" />
      <path fill="#D7AE82" d="M19 18c5-6 17-7 23-1s12 15 9 24q-3 12-19 17-12-5-19-18-6-14 6-22z" />
      <path fill="#A87A61" d="M16 25q7-7 14-7-2 9-9 12 8-4 16-4-2 10-10 14 8-5 17-4-3 11-13 16-15-10-16-21z" strokeWidth="1.8" />
      <path fill="none" d="M31 17q7 2 10 6l-9 5m9-4 6 8-8 4m8 2-9 9" stroke="#78584F" strokeWidth="1.7" />
      <path fill="none" d="m18 22 4-3m18 12 4-2m-21 7 4-3" stroke="#FFF4DB" strokeWidth="1.8" />
      <path fill="#548777" d="M27 12q-10-1-16 4 5-7 15-7z" strokeWidth="1.3" />
    </>
  ),
  'ny-holly': (
    <>
      <Ground />
      <path fill="#548777" d="M30 37Q8 38 6 18q5 2 9 0l-1-8q6 5 10 2 0 7 7 8-3 5 3 10z" />
      <path fill="#84A996" d="M34 33Q31 15 47 7l1 8 9-1-4 10 5 3q-8 1-10 8l-9-1z" />
      <path fill="none" d="m14 18 17 16m17-18-12 16" stroke="#FFF4DB" strokeWidth="1.8" />
      <circle cx="24" cy="40" r="7" fill="#C55D60" />
      <circle cx="38" cy="39" r="7" fill="#A54E58" />
      <circle cx="32" cy="48" r="7" fill="#C55D60" />
      <circle cx="22" cy="38" r="1.7" fill="#ECA49B" stroke="none" />
      <circle cx="36" cy="37" r="1.6" fill="#ECA49B" stroke="none" />
      <circle cx="30" cy="46" r="1.7" fill="#ECA49B" stroke="none" />
    </>
  ),
} satisfies Partial<Record<NewYearItemId, ReactNode>>;
