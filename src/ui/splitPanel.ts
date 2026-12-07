import { getCS } from '@config-studio/plugin-sdk';
import { store } from '../state';
import { ICONS, PLUGIN_ID } from '../constants';
import { createServerCard } from './serverCard';
import { openEditModal } from './editServerModal';
import { openBatchInstallModal } from './batchInstallModal';
import { openBatchImportLinksModal } from './batchImportLinksModal';

/**
 * Sidebar Split Panel Component
 * Registers the Fleet Manager panel in Config Studio's left sidebar.
 */

interface SidebarPanelContainer extends HTMLElement {
  _csUnsub?: () => void;
  _csScrollCtrl?: { destroy?: () => void };
  _csBtns?: Array<{ destroy?: () => void }>;
}

export function registerSidebarPanel(): void {
  const cs = getCS();
  if (!cs?.registerSplitPanel) {
    return;
  }

  cs.registerSplitPanel({
    id: 'fleet-sidebar-panel',
    pluginId: PLUGIN_ID,
    title: 'Флот серверов',
    icon: 'server',
    open: false,
    render: (container: HTMLElement) => {
      const hostEl = container as SidebarPanelContainer;
      hostEl._csUnsub?.();
      hostEl._csScrollCtrl?.destroy?.();
      (hostEl._csBtns || []).forEach(b => b?.destroy?.());
      container.innerHTML = '';
      const panel = document.createElement('div');
      panel.className = 'cs-fleet-sidebar-container';

      panel.innerHTML = `
        <div class="cs-fleet-sidebar-header">
          <span style="font-weight:700;font-size:12px;">Узлы инвентаря</span>
          <div style="display:flex;gap:6px;align-items:center;">
            <div id="cs-fleet-sidebar-import-host"></div>
            <div id="cs-fleet-sidebar-batch-host"></div>
            <div id="cs-fleet-sidebar-add-host"></div>
          </div>
        </div>
        <div class="flex-1 min-h-0" id="cs-fleet-sidebar-scroll-host"></div>
      `;

      const sidebarBtns: Array<{ destroy?: () => void }> = [];
      const importHost = panel.querySelector('#cs-fleet-sidebar-import-host') as HTMLElement | null;
      const batchHost = panel.querySelector('#cs-fleet-sidebar-batch-host') as HTMLElement | null;
      const addHost = panel.querySelector('#cs-fleet-sidebar-add-host') as HTMLElement | null;
      if (importHost && cs.ui?.renderButton) {
        sidebarBtns.push(
          cs.ui.renderButton(importHost, {
            label: 'Импорт',
            iconHtml: ICONS.link,
            title: 'Пакетный импорт ссылок cs-agent://',
            variant: 'secondary',
            size: 'xs',
            onClick: () => openBatchImportLinksModal()
          })
        );
      }
      if (batchHost && cs.ui?.renderButton) {
        sidebarBtns.push(
          cs.ui.renderButton(batchHost, {
            label: 'Массовая уст.',
            iconHtml: ICONS.agent,
            title: 'Массовая установка агента по SSH',
            variant: 'secondary',
            size: 'xs',
            onClick: () => { void openBatchInstallModal(); }
          })
        );
      }
      if (addHost && cs.ui?.renderButton) {
        sidebarBtns.push(
          cs.ui.renderButton(addHost, {
            label: 'Добавить',
            iconHtml: ICONS.plus,
            variant: 'primary',
            size: 'xs',
            onClick: () => openEditModal(null)
          })
        );
      }

      const scrollHost = panel.querySelector('#cs-fleet-sidebar-scroll-host') as HTMLElement;
      hostEl._csBtns = sidebarBtns;
      const scrollCtrl = cs.ui?.renderScrollArea?.(scrollHost, {
        orientation: 'vertical',
        fillHeight: true
      });
      hostEl._csScrollCtrl = scrollCtrl;
      const listEl = scrollCtrl ? scrollCtrl.contentEl : scrollHost;
      listEl.className = 'cs-fleet-sidebar-body';

      function updateCards() {
        listEl.innerHTML = '';
        const servers = store.getServers();
        servers.forEach(s => {
          const card = createServerCard(s, null);
          listEl.appendChild(card);
        });
      }

      updateCards();
      container.appendChild(panel);

      hostEl._csUnsub = store.subscribe(() => {
        updateCards();
      });
    }
  });
}
