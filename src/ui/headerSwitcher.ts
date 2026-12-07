import { getCS } from '@config-studio/plugin-sdk';
import { store } from '../state';
import { ICONS, PLUGIN_ID } from '../constants';
import { escapeHtml } from './domUtils';
import { createServerCard } from './serverCard';
import { openEditModal } from './editServerModal';
import { openBatchInstallModal } from './batchInstallModal';
import { openBatchImportLinksModal } from './batchImportLinksModal';
import { openRawYAMLModal } from './rawYamlModal';

/**
 * Universal Header Switcher Component
 * Registers the node switcher in Config Studio's top navigation bar.
 */

interface HeaderContainer extends HTMLElement {
  _csUnsub?: () => void;
  _csCleanup?: () => void;
}

export function registerHeaderSwitcher(): void {
  const cs = getCS();
  if (!cs?.registerHeaderItem) {
    return;
  }

  cs.registerHeaderItem({
    id: 'fleet-universal-switcher',
    pluginId: PLUGIN_ID,
    order: 5,
    render: (container: HTMLElement) => {
      const hostEl = container as HeaderContainer;
      hostEl._csUnsub?.();
      hostEl._csCleanup?.();
      container.innerHTML = '';
      const wrap = document.createElement('div');
      wrap.className = 'cs-fleet-header-container';

      let isDropdownOpen = false;
      let activeRenderCardsFn: (() => void) | null = null;
      const dropdownControllers: Array<{ destroy?: () => void }> = [];

      const destroyDropdownControllers = () => {
        while (dropdownControllers.length > 0) {
          try { dropdownControllers.pop()?.destroy?.(); } catch (_) {}
        }
      };

      const triggerBtn = document.createElement('button');
      triggerBtn.className = 'cs-fleet-header-btn';
      triggerBtn.title = 'Выбор рабочего узла и флота серверов';

      function renderTrigger() {
        const active = store.getActiveServer();
        const ping = store.getPingData(active.id);
        const hasAgent = Boolean(active.connection?.agent?.enabled);
        const hasSSH = Boolean(active.connection?.ssh?.enabled || active.host);

        let badgeType = 'local';
        let badgeLabel = 'LOCAL';
        if (hasAgent && hasSSH) {
          badgeType = 'hybrid';
          badgeLabel = 'AGENT + SSH';
        } else if (hasAgent) {
          badgeType = 'agent';
          badgeLabel = 'AGENT RW';
        } else if (hasSSH) {
          badgeType = 'ssh';
          badgeLabel = 'SSH ONLY';
        }

        const dotClass = ping.status === 'offline' ? 'offline' : ping.status === 'warn' ? 'warn' : 'online';
        const iconHtml = active.id === 'localhost' ? ICONS.host : ICONS.server;

        triggerBtn.innerHTML = `
          <span class="cs-fleet-status-dot ${dotClass}"></span>
          <span>${iconHtml}</span>
          <span class="cs-fleet-name">${escapeHtml(active.name)}</span>
          <span class="cs-fleet-badge ${badgeType}">${badgeLabel}</span>
          ${ICONS.chevron}
        `;
      }

      renderTrigger();

      // Dropdown Element
      const dropdown = document.createElement('div');
      dropdown.className = 'cs-fleet-dropdown';
      dropdown.style.display = 'none';

      function renderDropdown() {
        destroyDropdownControllers();
        dropdown.innerHTML = '';
        const servers = store.getServers();

        // 1. Header
        const header = document.createElement('div');
        header.className = 'cs-fleet-dropdown-header';
        header.innerHTML = `
          <div class="cs-fleet-dropdown-title">
            <span>Флот серверов (servers.yaml)</span>
            <span class="cs-fleet-count-pill">${servers.length} узлов</span>
          </div>
          <div id="cs-fleet-add-node-host" style="display:flex;gap:6px;"></div>
        `;
        dropdown.appendChild(header);

        const addNodeHost = header.querySelector('#cs-fleet-add-node-host') as HTMLElement | null;
        if (addNodeHost && cs?.ui?.renderButton) {
          addNodeHost.addEventListener('click', e => e.stopPropagation());
          dropdownControllers.push(
            cs.ui.renderButton(addNodeHost, {
              label: 'Узел',
              iconHtml: ICONS.plus,
              variant: 'primary',
              size: 'xs',
              onClick: () => {
                closeDropdown();
                openEditModal(null);
              }
            })
          );
        }

        // 2. Filter & Tags Bar (Core PillTabs + Search Input)
        const filterBar = document.createElement('div');
        filterBar.className = 'cs-fleet-filter-bar';
        filterBar.addEventListener('click', e => e.stopPropagation());

        const searchHost = document.createElement('div');
        filterBar.appendChild(searchHost);
        if (cs?.ui?.renderInput) {
          dropdownControllers.push(
            cs.ui.renderInput(searchHost, {
              type: 'search',
              value: store.getSearchQuery(),
              placeholder: 'Поиск по имени, IP или #тегу...',
              onChange: (val: string) => {
                store.setSearchQuery(val);
              }
            })
          );
        }

        const distinctTags = store.getDistinctTags();
        if (store.getActiveTagFilter() !== 'all' && !distinctTags.includes(store.getActiveTagFilter())) {
          store.setActiveTagFilter('all');
        }

        const showTagTabs = servers.length > 1 && distinctTags.length > 0;
        let tabsHost: HTMLDivElement | null = null;
        if (showTagTabs) {
          tabsHost = document.createElement('div');
          filterBar.appendChild(tabsHost);
        }
        dropdown.appendChild(filterBar);

        // 3. Servers List Container (Core ScrollArea)
        const listWrap = document.createElement('div');
        dropdown.appendChild(listWrap);

        let listContainer: HTMLElement = listWrap;
        if (cs?.ui?.renderScrollArea) {
          const listScrollCtrl = cs.ui.renderScrollArea(listWrap, {
            orientation: 'vertical',
            maxHeight: '380px'
          });
          dropdownControllers.push(listScrollCtrl);
          listContainer = listScrollCtrl.contentEl;
        }
        listContainer.className = 'cs-fleet-list';

        function renderCards() {
          listContainer.innerHTML = '';
          const filtered = store.filterServers();

          if (filtered.length === 0) {
            listContainer.innerHTML = `<div style="padding:16px;text-align:center;color:#64748b;font-size:11px;">Узлы не найдены</div>`;
            return;
          }

          filtered.forEach(s => {
            const card = createServerCard(s, () => {
              closeDropdown();
            });
            listContainer.appendChild(card);
          });
        }

        if (showTagTabs && tabsHost && cs?.ui?.renderPillTabs) {
          const tabItems = [
            { id: 'all', label: 'Все', badge: servers.length },
            ...distinctTags.map(tag => ({
              id: tag,
              label: `#${tag}`,
              badge: servers.filter(s => (s.tags || []).includes(tag)).length
            }))
          ];
          dropdownControllers.push(
            cs.ui.renderPillTabs(tabsHost, {
              items: tabItems,
              activeId: store.getActiveTagFilter(),
              variant: 'filters',
              size: 'sm',
              onChange: (id: string) => {
                if (store.getActiveTagFilter() === id) return;
                store.setActiveTagFilter(id);
                renderCards();
              }
            })
          );
        }

        renderCards();
        activeRenderCardsFn = renderCards;

        // 4. Footer
        const footer = document.createElement('div');
        footer.className = 'cs-fleet-dropdown-footer';
        footer.innerHTML = `
          <div style="display:flex;align-items:center;gap:6px;">
            <div id="cs-fleet-dropdown-import-host"></div>
            <div id="cs-fleet-dropdown-batch-host"></div>
          </div>
          <div id="cs-fleet-dropdown-raw-yaml-host"></div>
        `;
        footer.addEventListener('click', e => e.stopPropagation());

        const importHost = footer.querySelector('#cs-fleet-dropdown-import-host') as HTMLElement | null;
        const batchHost = footer.querySelector('#cs-fleet-dropdown-batch-host') as HTMLElement | null;
        const yamlHost = footer.querySelector('#cs-fleet-dropdown-raw-yaml-host') as HTMLElement | null;

        if (cs?.ui?.renderButton) {
          if (importHost) {
            dropdownControllers.push(
              cs.ui.renderButton(importHost, {
                label: 'Импорт ссылок',
                iconHtml: ICONS.link,
                variant: 'ghost',
                size: 'xs',
                onClick: () => {
                  closeDropdown();
                  openBatchImportLinksModal();
                }
              })
            );
          }
          if (batchHost) {
            dropdownControllers.push(
              cs.ui.renderButton(batchHost, {
                label: 'Массовая уст.',
                iconHtml: ICONS.agent,
                variant: 'ghost',
                size: 'xs',
                onClick: () => {
                  closeDropdown();
                  void openBatchInstallModal();
                }
              })
            );
          }
          if (yamlHost) {
            dropdownControllers.push(
              cs.ui.renderButton(yamlHost, {
                label: 'servers.yaml →',
                variant: 'ghost',
                size: 'xs',
                onClick: () => {
                  closeDropdown();
                  openRawYAMLModal();
                }
              })
            );
          }
        }

        dropdown.appendChild(footer);
      }

      function toggleDropdown() {
        isDropdownOpen = !isDropdownOpen;
        wrap.classList.toggle('open', isDropdownOpen);
        if (isDropdownOpen) {
          renderDropdown();
          dropdown.style.display = 'flex';
          setTimeout(() => {
            document.addEventListener('click', handleClickOutside);
          }, 0);
        } else {
          closeDropdown();
        }
      }

      function closeDropdown() {
        isDropdownOpen = false;
        activeRenderCardsFn = null;
        wrap.classList.remove('open');
        dropdown.style.display = 'none';
        document.removeEventListener('click', handleClickOutside);
        destroyDropdownControllers();
      }

      function handleClickOutside(e: MouseEvent) {
        if (!wrap.contains(e.target as Node)) {
          closeDropdown();
        }
      }

      triggerBtn.addEventListener('click', toggleDropdown);
      wrap.appendChild(triggerBtn);
      wrap.appendChild(dropdown);
      container.appendChild(wrap);

      hostEl._csCleanup = () => {
        document.removeEventListener('click', handleClickOutside);
        destroyDropdownControllers();
      };

      // Subscribe to reactive store changes (with cleanup)
      hostEl._csUnsub = store.subscribe(() => {
        renderTrigger();
        if (isDropdownOpen && activeRenderCardsFn) {
          activeRenderCardsFn();
        }
      });
    }
  });
}
