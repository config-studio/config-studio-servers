import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { FleetStore } from '../src/state';
import { ServerNode } from '../src/types';
import { syncSSHHost } from '../src/hostSync';

describe('FleetStore State Management', () => {
  let store: FleetStore;

  const mockServers: ServerNode[] = [
    { id: 'localhost', name: 'Localhost', group: 'local', tags: ['local'] },
    {
      id: 'web-prod-01',
      name: 'Web Prod 1',
      group: 'prod',
      tags: ['web', 'prod'],
      connection: { ssh: { host: '10.0.0.1' } }
    },
    { id: 'db-stage', name: 'DB Stage', group: 'stage', tags: ['db', 'staging'] }
  ];

  beforeEach(() => {
    store = new FleetStore();
    store.setServers(mockServers);
  });

  it('should filter servers by tag correctly', () => {
    store.setActiveTagFilter('prod');
    const filtered = store.filterServers();
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].id, 'web-prod-01');
  });

  it('should filter servers by search query (name, IP or id)', () => {
    store.setSearchQuery('10.0.0.1');
    const filtered = store.filterServers();
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].id, 'web-prod-01');
  });

  it('should return all unique sorted tags', () => {
    const tags = store.getDistinctTags();
    assert.deepEqual(tags, ['db', 'local', 'prod', 'staging', 'web']);
  });

  it('should resolve host for node bound via sshHostRef', () => {
    const node: ServerNode = {
      id: 'srv-ref',
      name: 'Referenced Node',
      sshHostRef: 'my-core-host'
    };
    const synced = syncSSHHost(node);
    assert.ok(synced);
    assert.equal(synced.id, 'my-core-host');
  });

  it('should reset stale activeTagFilter to all when tag disappears in setServers', () => {
    store.setActiveTagFilter('prod');
    assert.equal(store.getActiveTagFilter(), 'prod');

    store.setServers([
      { id: 'db-stage', name: 'DB Stage', group: 'stage', tags: ['db', 'staging'] }
    ]);
    assert.equal(store.getActiveTagFilter(), 'all');
  });

  it('should reuse existing core SSH host with original id without calling save', () => {
    const savedCalls: any[] = [];
    let lastActiveId = '';
    const prevCS = (globalThis as any).ConfigStudio;
    (globalThis as any).ConfigStudio = {
      ssh: {
        list: () => [
          { id: 'core-host-123', name: 'Core Prod', host: '10.0.0.55', port: 22, user: 'root' }
        ],
        save: (h: any) => savedCalls.push(h),
        setLastActiveHostId: (id: string) => { lastActiveId = id; }
      }
    };
    try {
      const res = syncSSHHost({
        id: 'plugin-node-id',
        name: 'Plugin Node',
        connection: { ssh: { host: '10.0.0.55', port: 22, user: 'root' } }
      });
      assert.ok(res);
      assert.equal(res.id, 'core-host-123');
      assert.equal(savedCalls.length, 0);
      assert.equal(lastActiveId, 'core-host-123');
    } finally {
      if (prevCS === undefined) delete (globalThis as any).ConfigStudio;
      else (globalThis as any).ConfigStudio = prevCS;
    }
  });

  it('should filter agent-only servers by connection.agent.host, agent.url, and group', () => {
    store.setServers([
      {
        id: 'ubuntu-agent',
        name: 'Ubuntu Agent',
        group: 'cloud-eu',
        tags: ['agent'],
        connection: {
          agent: {
            enabled: true,
            host: '192.168.0.234',
            url: 'http://192.168.0.234:8085',
            port: 8085
          }
        }
      },
      {
        id: 'https-agent',
        name: 'Remote HTTPS',
        group: 'dmz',
        connection: {
          agent: {
            enabled: true,
            url: 'https://edge.example.net:8443'
          }
        }
      }
    ]);

    store.setSearchQuery('0.234');
    assert.deepEqual(store.filterServers().map(s => s.id), ['ubuntu-agent']);

    store.setSearchQuery('edge.example.net');
    assert.deepEqual(store.filterServers().map(s => s.id), ['https-agent']);

    store.setSearchQuery('cloud-eu');
    assert.deepEqual(store.filterServers().map(s => s.id), ['ubuntu-agent']);
  });
});
