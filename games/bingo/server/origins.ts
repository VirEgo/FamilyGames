import type { IncomingMessage } from 'node:http';
import type { TLSSocket } from 'node:tls';
import { httpOrigin } from '../shared/httpOrigin';

export function allowedOrigins(input = ''): Set<string> {
  return new Set(input.split(',').filter((s) => s.trim()).map(httpOrigin));
}

// The provider's public URL is trusted startup configuration, not a forwarded header.
export function configuredOrigins(input = '', renderExternalUrl?: string): string {
  const origins = allowedOrigins(input);
  if (renderExternalUrl?.trim()) origins.add(httpOrigin(renderExternalUrl));
  return [...origins].join(',');
}

export function acceptsOrigin(request: IncomingMessage, allowed: ReadonlySet<string>): boolean {
  const origin = request.headers.origin;
  // Same-origin polling and non-browser clients may omit Origin.
  if (origin === undefined) return true;
  if (allowed.has(origin)) return true;
  const schema = (request.socket as TLSSocket).encrypted ? 'https' : 'http';
  return origin === `${schema}://${request.headers.host}`;
}
