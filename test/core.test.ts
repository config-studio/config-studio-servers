import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMockHost } from '@config-studio/plugin-sdk/testing';
import { parseAgentEndpointUrl, slugifyServerId } from '../src/core/importLinkParser';
import { buildAgentInstallCommand } from '../src/core/agentCommandBuilder';
import { validateServerForm } from '../src/core/serverFormValidator';
import { parseSseFrames } from '../src/core/batchInstallParser';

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
});
