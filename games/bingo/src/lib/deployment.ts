import { useHref } from 'react-router-dom';
import { httpOrigin } from '@shared/httpOrigin';

export const isPagesBuild = import.meta.env.MODE === 'pages';
export const isFamilyBuild = import.meta.env.MODE === 'family';
export const familySocketPath = isFamilyBuild ? '/bingo/socket.io/' : '/socket.io/';
const configured = (import.meta.env.VITE_SERVER_URL as string | undefined)?.trim();
export const serverOrigin = !isFamilyBuild && configured ? httpOrigin(configured) : undefined;
export const initialConnectionMs = isFamilyBuild || (isPagesBuild && serverOrigin) ? 75_000 : 8000;
export const onlineUnavailable = isPagesBuild && !serverOrigin;

export function useRoomInviteUrl(code: string): string {
  const href = useHref(`/room/${encodeURIComponent(code)}`);
  // In hash mode, keep the frontend's Pages prefix, not its API origin or search parameters.
  return new URL(href, window.location.origin + window.location.pathname).href;
}
