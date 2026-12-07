import { CoreHost, ServerNode } from '../types';
import { slugifyServerId } from './importLinkParser';

export interface BatchInstallTarget {
  id: string;
  name: string;
  host: string;
  port: number;
  user: string;
  identity: string;
  hasAgent: boolean;
  isCoreHostOnly: boolean;
  server?: ServerNode;
  coreHost?: CoreHost;
}

function makeUniqueTargetId(baseRaw: string, knownIds: Set<string>): string {
  const base = slugifyServerId(baseRaw) || 'server';
  let candidate = base === 'localhost' ? 'server' : base;
  let suffix = 2;
  while (candidate === 'localhost' || knownIds.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix++;
  }
  return candidate;
}

/**
 * Merges remote nodes from fleet inventory (`servers.yaml`) and core SSH hosts (`/api/hosts`),
 * deduplicating by ID, `sshHostRef`, or host address, and skipping entries without an address.
 */
export function mergeBatchInstallTargets(
  servers: ServerNode[],
  coreHosts: CoreHost[]
): BatchInstallTarget[] {
  const knownIds = new Set<string>(['localhost']);
  const knownHosts = new Set<string>();
  const targets: BatchInstallTarget[] = [];

  for (const s of servers) {
    if (s.id) knownIds.add(s.id);
    if (s.sshHostRef) knownIds.add(s.sshHostRef);
    const addr = (s.connection?.ssh?.host || s.host || '').trim().toLowerCase();
    if (addr) knownHosts.add(addr);

    if (s.id === 'localhost') continue;

    targets.push({
      id: s.id,
      name: s.name || s.id,
      host: (s.connection?.ssh?.host || s.host || '').trim(),
      port: s.connection?.ssh?.port || s.port || 22,
      user: s.connection?.ssh?.user || s.user || 'root',
      identity: s.connection?.ssh?.identity || s.identity || '',
      hasAgent: Boolean(s.connection?.agent?.enabled),
      isCoreHostOnly: false,
      server: s
    });
  }

  for (const h of coreHosts) {
    const hAddr = (h.host || h.address || '').trim();
    if (!hAddr) continue;

    const normalizedAddr = hAddr.toLowerCase();
    if ((h.id && knownIds.has(h.id)) || knownHosts.has(normalizedAddr)) {
      continue;
    }

    const uniqueId = makeUniqueTargetId(h.id || h.name || hAddr, knownIds);
    knownIds.add(uniqueId);
    if (h.id) knownIds.add(h.id);
    knownHosts.add(normalizedAddr);

    targets.push({
      id: uniqueId,
      name: h.name || h.id || hAddr,
      host: hAddr,
      port: h.port || 22,
      user: h.user || h.username || 'root',
      identity: h.identityId || '',
      hasAgent: false,
      isCoreHostOnly: true,
      coreHost: h
    });
  }

  return targets;
}

/**
 * Converts a core-SSH-only batch target into a `ServerNode` payload for `POST /api/servers`.
 */
export function coreHostToServerNode(target: BatchInstallTarget, agentPort: number): ServerNode {
  const h = target.coreHost;
  const port = target.port || 22;
  const user = target.user || 'root';
  const identity = target.identity || '';

  return {
    id: target.id,
    name: target.name || target.id,
    sshHostRef: h?.id || target.id,
    group: h?.group || 'default',
    tags: Array.isArray(h?.tags) ? [...h.tags] : [],
    host: target.host,
    port,
    user,
    identity,
    connection: {
      ssh: {
        enabled: true,
        host: target.host,
        port,
        user,
        identity
      },
      agent: {
        enabled: false,
        port: agentPort
      }
    }
  };
}
