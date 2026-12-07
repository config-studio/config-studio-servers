import { getCS, requestJSON, requestText, type SecretCategory, type SecretItem } from '@config-studio/plugin-sdk';
import { ServerNode } from './types';

/**
 * REST and SSE API client layer for Config Studio Core & Servers Plugin
 */

export async function apiFetch<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  return requestJSON<T>(url, {
    ...options,
    headers: (options.headers as Record<string, string>) || undefined,
  });
}

export async function fetchServers(): Promise<ServerNode[]> {
  const data = await apiFetch<{ servers: ServerNode[] }>('/api/servers');
  return data.servers || [];
}

export async function saveServer(server: ServerNode): Promise<any> {
  return await apiFetch('/api/servers', {
    method: 'POST',
    body: JSON.stringify(server)
  });
}

export async function deleteServer(
  serverId: string,
  opts?: { deleteSecret?: boolean; deleteHost?: boolean }
): Promise<any> {
  const params = new URLSearchParams();
  if (opts?.deleteSecret === false) params.set('deleteSecret', 'false');
  if (opts?.deleteHost === true) params.set('deleteHost', 'true');
  const qs = params.toString();
  const url = `/api/servers/${encodeURIComponent(serverId)}${qs ? `?${qs}` : ''}`;
  return await apiFetch(url, {
    method: 'DELETE'
  });
}

export async function uninstallAgent(
  serverId: string,
  payload: { useSudo: boolean; removeConfig: boolean }
): Promise<{
  success: boolean;
  method?: string;
  logs?: string[];
  unsupported?: boolean;
  manualCmd?: string;
  error?: string;
}> {
  return await apiFetch(`/api/servers/uninstall-agent/${encodeURIComponent(serverId)}`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function pingServer(serverId: string): Promise<{ status: 'online' | 'offline' | 'warn'; latencyMs: number }> {
  return await apiFetch(`/api/servers/ping/${encodeURIComponent(serverId)}`, {
    method: 'POST'
  });
}

export async function fetchRawYaml(): Promise<string> {
  return requestText('/api/servers/raw');
}

export async function saveRawYaml(content: string): Promise<void> {
  await apiFetch('/api/servers/raw', {
    method: 'PUT',
    body: JSON.stringify({ content })
  });
}

export async function probeAgentEndpoint(
  url: string,
  headers: Record<string, string> = {},
  timeoutMs: number = 3500
): Promise<{ ok: boolean; status: number; data: any }> {
  const authorization = headers.Authorization || headers.authorization || '';
  const res = await apiFetch<{ ok: boolean; status: number; data: any; error?: string }>(
    '/api/servers/probe-agent',
    {
      method: 'POST',
      body: JSON.stringify({ url, authorization, timeoutMs })
    }
  );
  if (res.status === 0 && !res.ok && res.error) {
    throw new Error(res.error);
  }
  return { ok: Boolean(res.ok), status: Number(res.status || 0), data: res.data ?? null };
}

export async function saveCoreSshHost(host: Record<string, any>): Promise<void> {
  await apiFetch('/api/hosts', {
    method: 'POST',
    body: JSON.stringify(host),
  });
}

export async function fetchLocalDirTree(dirPath: string): Promise<{ items: Array<{ name: string; isDir: boolean }> }> {
  return apiFetch(`/api/fs/tree?path=${encodeURIComponent(dirPath)}`);
}

export async function fetchRemoteDirTree(
  agentUrl: string,
  token: string,
  dirPath: string
): Promise<{ items: Array<{ name: string; isDir: boolean }> }> {
  return apiFetch(`/api/remote-proxy/api/fs/tree?path=${encodeURIComponent(dirPath)}`, {
    headers: {
      'X-Remote-Target': agentUrl,
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function writeRemoteAgentFile(
  agentUrl: string,
  token: string,
  filePath: string,
  content: string
): Promise<void> {
  await apiFetch('/api/remote-proxy/api/fs/write', {
    method: 'POST',
    headers: {
      'X-Remote-Target': agentUrl,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ path: filePath, content }),
  });
}

export async function listRemoteTokens(agentUrl: string, token: string): Promise<{ tokens?: any[] }> {
  return apiFetch('/api/remote-proxy/api/tokens', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Remote-Target': agentUrl,
    },
  });
}

export async function deleteRemoteToken(agentUrl: string, token: string, tokenId: string): Promise<void> {
  await apiFetch(`/api/remote-proxy/api/tokens/${encodeURIComponent(tokenId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Remote-Target': agentUrl,
    },
  });
}

export async function createRemoteToken(
  agentUrl: string,
  token: string,
  payload: { id: string; description: string; topics: string[] }
): Promise<void> {
  await apiFetch('/api/remote-proxy/api/tokens', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'X-Remote-Target': agentUrl,
    },
    body: JSON.stringify(payload),
  });
}

export async function openBatchInstallStream(url: string, signal?: AbortSignal): Promise<Response> {
  const res = await fetch(url, {
    headers: {
      'X-ConfigStudio-Web': '1',
      Accept: 'text/event-stream',
    },
    signal,
  });
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const j = await res.json();
      if (j && j.error) msg = j.error;
    } catch {
      // ignore
    }
    throw new Error(`HTTP ${res.status}: ${msg}`);
  }
  return res;
}

export async function installAgent(
  serverId: string,
  payload: { port: number; useSudo: boolean; serviceType: string; upgradeOnly?: boolean }
): Promise<any> {
  return await apiFetch(`/api/servers/install-agent/${encodeURIComponent(serverId)}`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function saveVaultSecret(item: {
  id: string;
  title: string;
  type: string;
  scope?: string;
  pluginId?: string;
  value: string;
}): Promise<any> {
  const cs = getCS();
  if (cs?.secrets?.set) {
    try {
      const secretPayload: SecretItem & Record<string, any> = {
        id: item.id,
        label: item.title,
        category: item.type as SecretCategory,
        title: item.title,
        type: item.type,
        scope: item.scope || 'shared',
        pluginId: item.pluginId || 'servers',
        value: item.value
      };
      await cs.secrets.set(secretPayload);
      return { success: true };
    } catch (err) {
      console.warn('[saveVaultSecret] Bridge set failed, falling back to REST API:', err);
    }
  }

  return await apiFetch('/api/secrets/save', {
    method: 'POST',
    body: JSON.stringify({
      id: item.id,
      title: item.title,
      type: item.type,
      scope: item.scope || 'shared',
      pluginId: item.pluginId || 'servers',
      value: item.value
    })
  });
}

export async function getVaultSecret(id: string): Promise<any> {
  if (!id) return null;
  const cs = getCS();
  if (cs?.secrets?.get) {
    try {
      const val = await cs.secrets.get(id);
      if (val) return val;
    } catch (_) {}
  }

  try {
    const res = await apiFetch<{ id: string; value: string }>('/api/secrets/get', {
      method: 'POST',
      body: JSON.stringify({ id })
    });
    return res && res.value ? res.value : null;
  } catch (_) {
    return null;
  }
}
