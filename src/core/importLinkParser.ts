export interface ParsedAgentEndpoint {
  tls: boolean;
  host: string;
  port: number;
}

/**
 * Normalizes an agent endpoint URL and derives TLS flag, host, and port.
 */
export function parseAgentEndpointUrl(rawUrl: string, defaultPort: number = 9443): ParsedAgentEndpoint | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    const tls = parsed.protocol === 'https:';
    const port = parsed.port ? parseInt(parsed.port, 10) : defaultPort;
    if (!parsed.hostname) return null;
    return { tls, host: parsed.hostname, port: Number.isFinite(port) && port > 0 ? port : defaultPort };
  } catch {
    return null;
  }
}

/**
 * Generates a safe slug ID from a server name or hostname.
 */
export function slugifyServerId(nameOrHost: string): string {
  return nameOrHost
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}
