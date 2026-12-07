import { getCS, type SSHHost } from '@config-studio/plugin-sdk';
import { ServerNode, CoreHost, VaultSecret } from './types';

/**
 * Synchronization layer with Core SSH Host Storage and Secrets Vault
 */

export function syncSSHHost(server: ServerNode): CoreHost | null {
  const sshCfg = server.connection?.ssh || (server.host ? {
    host: server.host,
    port: server.port || 22,
    user: server.user || 'root',
    identity: server.identity || ''
  } : null);

  const cs = getCS();
  if (cs?.ssh && typeof cs.ssh.list === 'function') {
    const existingHosts = (cs.ssh.list() || []) as CoreHost[];
    const targetHostNorm = (sshCfg?.host || '').trim().toLowerCase();
    const targetUserNorm = (sshCfg?.user || 'root').trim().toLowerCase();
    const targetPort = Number(sshCfg?.port) || 22;

    const existing =
      (server.sshHostRef ? existingHosts.find(h => h.id === server.sshHostRef) : undefined) ||
      existingHosts.find(h => h.id === server.id) ||
      (targetHostNorm
        ? existingHosts.find(h => {
            const hAddr = (h.host || h.address || '').trim().toLowerCase();
            const hUser = (h.user || h.username || 'root').trim().toLowerCase();
            const hPort = Number(h.port) || 22;
            return hAddr === targetHostNorm && hUser === targetUserNorm && hPort === targetPort;
          })
        : undefined);

    if (existing) {
      if (typeof cs.ssh.setLastActiveHostId === 'function') {
        cs.ssh.setLastActiveHostId(existing.id);
      }
      return existing;
    }
  }

  if (!sshCfg || !sshCfg.host) {
    if (server.sshHostRef) {
      return { id: server.sshHostRef, name: server.name || server.id, host: server.sshHostRef };
    }
    return null;
  }

  const hostObj: CoreHost & { port: number; user: string; name: string; host: string; authType: SSHHost['authType'] } = {
    id: server.sshHostRef || server.id,
    name: server.name || server.id,
    host: sshCfg.host,
    port: sshCfg.port || 22,
    user: sshCfg.user || 'root',
    identityId: sshCfg.identity || '',
    authType: sshCfg.identity ? 'vault' : 'private_key',
    createdAt: new Date().toISOString()
  };

  if (cs?.ssh && typeof cs.ssh.save === 'function') {
    try {
      cs.ssh.save(hostObj);
      if (typeof cs.ssh.setLastActiveHostId === 'function') {
        cs.ssh.setLastActiveHostId(hostObj.id);
      }
    } catch (err) {
      console.warn('[syncSSHHost error]', err);
    }
  } else if (typeof fetch !== 'undefined') {
    // Direct REST API sync to Core Host Storage
    fetch('/api/hosts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-ConfigStudio-Web': '1' },
      body: JSON.stringify(hostObj)
    }).catch(err => console.warn('[syncSSHHost API error]', err));
  }

  return hostObj;
}

export async function fetchCoreHosts(): Promise<CoreHost[]> {
  let coreHosts: CoreHost[] = [];
  const cs = getCS();

  if (cs?.ssh) {
    if (typeof cs.ssh.fetchFromServer === 'function') {
      try {
        const list = await cs.ssh.fetchFromServer();
        if (Array.isArray(list) && list.length > 0) {
          return list;
        }
      } catch (err) {
        console.warn('[fetchCoreHosts] Failed to load hosts via ssh service:', err);
      }
    }

    if (typeof cs.ssh.list === 'function') {
      const list = cs.ssh.list();
      if (Array.isArray(list) && list.length > 0) {
        return list;
      }
    }
  }

  if (typeof fetch !== 'undefined') {
    try {
      const res = await fetch('/api/hosts', { headers: { 'X-ConfigStudio-Web': '1' } });
      if (res.ok) {
        const data = await res.json();
        coreHosts = Array.isArray(data) ? data : (data.hosts || []);
      }
    } catch (err) {
      console.warn('[fetchCoreHosts] Failed to load core hosts via fetch:', err);
    }
  }

  return coreHosts;
}

export async function fetchVaultSecrets(): Promise<VaultSecret[]> {
  let vaultSecrets: VaultSecret[] = [];
  const cs = getCS();

  if (cs?.secrets && typeof cs.secrets.list === 'function') {
    try {
      const list = await cs.secrets.list();
      if (Array.isArray(list)) return list;
    } catch (err) {
      console.warn('[fetchVaultSecrets] Failed via bridge:', err);
    }
  }

  if (typeof fetch !== 'undefined') {
    try {
      const res = await fetch('/api/secrets', { headers: { 'X-ConfigStudio-Web': '1' } });
      if (res.ok) {
        const data = await res.json();
        vaultSecrets = Array.isArray(data) ? data : (data.secrets || []);
      }
    } catch (err) {
      console.warn('[fetchVaultSecrets] Failed to load secrets from Vault:', err);
    }
  }

  return vaultSecrets;
}
