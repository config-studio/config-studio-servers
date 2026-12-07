import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMockHost } from '@config-studio/plugin-sdk/testing';
import { parseAgentEndpointUrl, slugifyServerId } from '../src/core/importLinkParser';
import { buildAgentInstallCommand } from '../src/core/agentCommandBuilder';
import { validateServerForm } from '../src/core/serverFormValidator';
import { parseSseFrames } from '../src/core/batchInstallParser';
import { coreHostToServerNode, mergeBatchInstallTargets } from '../src/core/batchTargets';
import { deleteServer, probeAgentEndpoint, uninstallAgent } from '../src/api';
import { extractHostname } from '../src/ui/domUtils';

describe('config-studio-servers core modules', () => {
  it('parses agent endpoint URLs and generates safe IDs', () => {
    assert.deepEqual(parseAgentEndpointUrl('https://node-1.example.com:9443'), {
      tls: true,
      host: 'node-1.example.com',
      port: 9443,
    });
    assert.deepEqual(parseAgentEndpointUrl('10.0.0.5'), {
      tls: true,
      host: '10.0.0.5',
      port: 9443,
    });
    assert.equal(slugifyServerId('Prod Web #01!'), 'prod-web-01');
  });

  it('builds agent install commands cleanly', () => {
    assert.equal(
      buildAgentInstallCommand({ port: 9443, useSudo: true, roots: ['/etc/nginx', '/opt/app'] }),
      'sudo config-studio-agent --port 9443 --roots "/etc/nginx,/opt/app"'
    );
  });

  it('validates server form inputs', () => {
    assert.ok(validateServerForm({ id: '' }));
    assert.ok(validateServerForm({ id: 'bad id!' }));
    assert.ok(validateServerForm({ id: 'web-1', sshEnabled: true, sshHost: '' }));
    assert.equal(validateServerForm({ id: 'web-1', sshEnabled: true, sshHost: '1.2.3.4' }), null);
  });

  it('parses chunked SSE frames and preserves incomplete tail', () => {
    const { frames, rest } = parseSseFrames('event: step\ndata: {"ok":true}\n\nevent: log\ndata: part');
    assert.equal(frames.length, 1);
    assert.equal(frames[0].event, 'step');
    assert.equal(frames[0].data, '{"ok":true}');
    assert.equal(rest, 'event: log\ndata: part');
  });

  it('integrates cleanly with @config-studio/plugin-sdk/testing mock host', () => {
    const host = createMockHost();
    const cleanup = host.install();
    try {
      host.api.ui.toast('Fleet ready', 'success');
      assert.equal(host.calls.some((c) => c.method === 'ui.toast'), true);
    } finally {
      cleanup();
    }
  });

  it('merges inventory servers and core SSH hosts with deduplication', () => {
    const targets = mergeBatchInstallTargets(
      [
        { id: 'localhost', name: 'Localhost', tags: ['local'] },
        {
          id: 'web-1',
          name: 'Web 1',
          sshHostRef: 'core-web-1',
          connection: { ssh: { host: '10.0.0.10', port: 22, user: 'ubuntu' }, agent: { enabled: true } }
        }
      ],
      [
        { id: 'core-web-1', name: 'Core Web 1', host: '10.0.0.10' },
        { id: 'dup-by-ip', name: 'Dup IP', address: '10.0.0.10' },
        { id: 'no-host', name: 'Empty Host' },
        { id: 'db-1', name: 'DB One', address: '10.0.0.20', port: 2222, username: 'postgres', identityId: 'key-1', group: 'db', tags: ['pg'] }
      ]
    );

    assert.equal(targets.length, 2);
    assert.equal(targets[0].id, 'web-1');
    assert.equal(targets[0].isCoreHostOnly, false);
    assert.equal(targets[0].hasAgent, true);

    assert.equal(targets[1].id, 'db-1');
    assert.equal(targets[1].isCoreHostOnly, true);
    assert.equal(targets[1].host, '10.0.0.20');
    assert.equal(targets[1].port, 2222);
    assert.equal(targets[1].user, 'postgres');

    const node = coreHostToServerNode(targets[1], 8085);
    assert.equal(node.sshHostRef, 'db-1');
    assert.equal(node.connection?.ssh?.host, '10.0.0.20');
    assert.equal(node.connection?.ssh?.identity, 'key-1');
    assert.equal(node.connection?.agent?.enabled, false);
    assert.equal(node.connection?.agent?.port, 8085);
  });

  it('routes probeAgentEndpoint through backend POST /api/servers/probe-agent', async () => {
    const origFetch = globalThis.fetch;
    let capturedUrl = '';
    let capturedInit: RequestInit | undefined;
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedInit = init;
      return new Response(JSON.stringify({ ok: true, status: 200, data: { accessLevel: 'read_write' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }) as typeof fetch;

    try {
      const res = await probeAgentEndpoint(
        'http://192.168.0.234:8085/api/status',
        { Authorization: 'Bearer cs_key:123456' },
        3500
      );
      assert.equal(capturedUrl, '/api/servers/probe-agent');
      assert.equal(capturedInit?.method, 'POST');
      const body = JSON.parse(String(capturedInit?.body));
      assert.equal(body.url, 'http://192.168.0.234:8085/api/status');
      assert.equal(body.authorization, 'Bearer cs_key:123456');
      assert.equal(body.timeoutMs, 3500);
      assert.equal(res.ok, true);
      assert.equal(res.status, 200);
      assert.equal(res.data?.accessLevel, 'read_write');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it('extractHostname extracts clean hostname from URLs and keeps plain hosts intact', () => {
    assert.equal(extractHostname('http://192.168.0.234:8085'), '192.168.0.234');
    assert.equal(extractHostname('https://agent.local:8443/api'), 'agent.local');
    assert.equal(extractHostname('10.0.0.5'), '10.0.0.5');
    assert.equal(extractHostname(''), '');
  });

  it('deleteServer passes deleteSecret=false and uninstallAgent calls POST /api/servers/uninstall-agent/:id', async () => {
    const origFetch = globalThis.fetch;
    const calls: Array<{ url: string; method?: string; body?: string }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), method: init?.method, body: init?.body ? String(init.body) : undefined });
      return new Response(JSON.stringify({ success: true, method: 'rest' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }) as typeof fetch;

    try {
      await deleteServer('node-1', { deleteSecret: false });
      await uninstallAgent('node-1', { useSudo: false, removeConfig: true });

      assert.equal(calls[0].url, '/api/servers/node-1?deleteSecret=false');
      assert.equal(calls[0].method, 'DELETE');

      assert.equal(calls[1].url, '/api/servers/uninstall-agent/node-1');
      assert.equal(calls[1].method, 'POST');
      assert.deepEqual(JSON.parse(calls[1].body || '{}'), { useSudo: false, removeConfig: true });
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
