/**
 * Config Studio — Servers & Fleet Manager Official Plugin
 * Modular TypeScript Entry Point
 */

import { getCS } from '@config-studio/plugin-sdk';
import { store } from './state';
import { fleet } from './fleet';
import { PLUGIN_ID } from './constants';
import { apiFetch } from './api';
import { showToast } from './ui/domUtils';
import { registerHeaderSwitcher } from './ui/headerSwitcher';
import { registerSidebarPanel } from './ui/splitPanel';
import { openSendToFleetModal } from './ui/sendFileModal';
import { openBatchInstallModal } from './ui/batchInstallModal';
import type { ServerNode } from './types';

export function initServersPlugin(): void {
  const cs = getCS();
  if (!cs) {
    return;
  }

  // 1. Context Menu: Send File to Fleet Node («Отправить на узел флота...»)
  if (typeof cs.registerContextMenu === 'function') {
    cs.registerContextMenu({
      id: 'fleet-send-file',
      pluginId: PLUGIN_ID,
      label: 'Отправить на узел флота...',
      icon: 'send',
      group: 'tools',
      order: 15,
      onClick: async (target) => {
        const fileObj = typeof target === 'string'
          ? { path: target, name: target.split('/').pop() }
          : target;
        let filename = fileObj?.name || 'config.yaml';
        let content: string | undefined;

        const activeFile = cs.getActiveFile?.();
        if (activeFile && (!fileObj?.name || activeFile.name === fileObj.name)) {
          content = cs.getActiveContent?.() || activeFile.content || '';
          filename = activeFile.name;
        } else if (fileObj?.path) {
          try {
            const res = await fetch(`/api/fs/read?path=${encodeURIComponent(fileObj.path)}`, {
              headers: { 'X-ConfigStudio-Web': '1' }
            });
            if (res.ok) {
              const data = await res.json();
              content = data.content || '';
            } else {
              console.warn('[Fleet] Failed to read file for send:', res.statusText);
            }
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : String(err);
            console.warn('[Fleet] Error reading file for send:', err);
            showToast('Не удалось прочитать файл: ' + msg, 'warning');
          }
        }
        openSendToFleetModal(filename, content || '');
      }
    });
  }

  // 2. Register Header Switcher and Sidebar Panel
  registerHeaderSwitcher();
  registerSidebarPanel();

  // 3. Inter-Plugin Service Registration
  if (cs.services && typeof cs.services.register === 'function') {
    cs.services.register(
      'fleet-manager',
      {
        getServers: () => store.getServers(),
        getActiveServer: () => store.getActiveServer(),
        switchServer: (id: string) => {
          const target = store.getServers().find(s => s.id === id);
          if (target) fleet.selectServer(target);
        },
        pingServer: async (id: string) => {
          return await apiFetch(`/api/servers/ping/${encodeURIComponent(id)}`, { method: 'POST' });
        },
        openBatchInstall: (ids?: string[]) => {
          void openBatchInstallModal(ids);
        },
        openManualAgent: (server?: ServerNode) => {
          fleet.openManualAgentModal(server);
        },
        openBatchImportLinks: () => {
          fleet.openBatchImportLinksModal();
        }
      },
      PLUGIN_ID
    );
  }

  // 4. Initial server loading & pinging
  fleet.loadAndSyncServers();
}

// Auto-initialize when loaded in browser environment
if (typeof window !== 'undefined') {
  initServersPlugin();
}

export * from './types';
export * from './constants';
export * from './crypto';
export * from './api';
export * from './state';
export * from './hostSync';
export * from './yaml';
export * from './fleet';
export * from './ui/domUtils';
export * from './ui/serverCard';
export * from './ui/headerSwitcher';
export * from './ui/editServerModal';
export * from './ui/agentInstallModal';
export * from './ui/batchInstallModal';
export * from './ui/sendFileModal';
export * from './ui/tokensModal';
export * from './ui/rawYamlModal';
export * from './ui/splitPanel';
export * from './ui/manualAgentModal';
