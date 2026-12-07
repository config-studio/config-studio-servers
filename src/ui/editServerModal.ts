import { getCS, type SSHHost, type VanillaInputController } from '@config-studio/plugin-sdk';
import { ServerNode } from '../types';
import { store } from '../state';
import { fleet } from '../fleet';
import { ICONS } from '../constants';
import { escapeHtml, showToast } from './domUtils';
import { fetchCoreHosts, fetchVaultSecrets } from '../hostSync';
import { saveServer, deleteServer, saveCoreSshHost } from '../api';
import { validateServerConfig } from '../yaml';
import { openInstallAgentDialog } from './agentInstallModal';
import { openManualAgentModal } from './manualAgentModal';

/**
 * Add / Edit Server Modal Dialog
 * Supports both Core SSH Host selection and manual SSH parameter inputs.
 */

export async function openEditModal(server: ServerNode | null): Promise<void> {
  const cs = getCS();
  if (!cs?.ui) return;

  const isNew = !server;
  const srv: ServerNode = isNew
    ? {
        id: '',
        name: '',
        group: 'default',
        tags: [],
        sshHostRef: '',
        connection: {
          agent: { enabled: false, port: 8085 }
        },
        rollout: { canary: false, order: 10 }
      }
    : JSON.parse(JSON.stringify(server));

  srv.connection = srv.connection || {};
  srv.connection.agent = srv.connection.agent || { enabled: false, port: 8085 };
  srv.rollout = srv.rollout || { canary: false, order: 10 };

  const coreHosts = await fetchCoreHosts();

  // Auto-link existing server if it matches a core host by host/id
  if (!srv.sshHostRef) {
    const targetHost = srv.host || srv.connection?.ssh?.host;
    if (targetHost) {
      const found = coreHosts.find(h => h.host === targetHost || h.address === targetHost || h.id === srv.id);
      if (found) srv.sshHostRef = found.id;
    }
  }

  const vaultSecrets = await fetchVaultSecrets();

  let activeDropdownControllers: Array<{ destroy?: () => void }> = [];
  let saveCoreChecked = true;
  let agentEnabledChecked = Boolean(srv.connection?.agent?.enabled);
  let canaryCheckedState = Boolean(srv.rollout?.canary);

  const modalCtrl = cs.ui.renderModal({
    title: isNew ? 'Добавить узел во флот' : `Настройка узла: ${srv.name || srv.id}`,
    size: 'md',
    height: 'auto',
    allowMaximize: true,
    showFooter: true,
    onClose: () => {
      activeDropdownControllers.forEach(c => { try { c.destroy?.(); } catch (_) {} });
      activeDropdownControllers = [];
    }
  });

  const modal = modalCtrl.bodyEl;
  modal.style.cssText = 'padding:20px;display:flex;flex-direction:column;gap:14px;';

  const isLocalhost = !isNew && srv.id === 'localhost';
  if (isLocalhost) {
    modal.innerHTML = `
      <div id="cs-fleet-validation-error"></div>
      <div class="cs-fleet-form-group">
        <label class="cs-fleet-form-label">Имя узла</label>
        <div id="srv-name-host"></div>
      </div>
      <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px;">
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">Группа / Окружение</label>
          <div id="srv-group-host"></div>
        </div>
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">Теги (через запятую)</label>
          <div id="srv-tags-host"></div>
        </div>
      </div>
    `;
    modalCtrl.footerEl.innerHTML = `
      <div></div>
      <div style="display:flex;gap:8px;">
        <div id="cs-fleet-cancel-host"></div>
        <div id="cs-fleet-save-host"></div>
      </div>
    `;
    const localNameCtrl = cs.ui.renderInput(modal.querySelector('#srv-name-host') as HTMLElement, {
      value: srv.name || 'Localhost (Этот ПК)',
      placeholder: 'Localhost (Этот ПК)'
    });
    const localGroupCtrl = cs.ui.renderInput(modal.querySelector('#srv-group-host') as HTMLElement, {
      value: srv.group || 'Local',
      placeholder: 'Local'
    });
    const localTagsCtrl = cs.ui.renderInput(modal.querySelector('#srv-tags-host') as HTMLElement, {
      value: (srv.tags || []).join(', '),
      placeholder: 'local'
    });
    activeDropdownControllers.push(
      localNameCtrl,
      localGroupCtrl,
      localTagsCtrl,
      cs.ui.renderButton(modalCtrl.footerEl.querySelector('#cs-fleet-cancel-host') as HTMLElement, {
        label: 'Отмена',
        variant: 'secondary',
        size: 'sm',
        onClick: () => modalCtrl.close()
      }),
      cs.ui.renderButton(modalCtrl.footerEl.querySelector('#cs-fleet-save-host') as HTMLElement, {
        label: 'Сохранить',
        variant: 'primary',
        size: 'sm',
        onClick: async () => {
          srv.id = 'localhost';
          srv.name = localNameCtrl.getValue().trim() || 'Localhost (Этот ПК)';
          srv.group = localGroupCtrl.getValue().trim() || 'Local';
          srv.tags = localTagsCtrl.getValue().split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean);
          try {
            await saveServer(srv);
            showToast(`Узел ${srv.name} сохранен`, 'success');
            modalCtrl.close();
            await fleet.loadAndSyncServers();
          } catch (err: any) {
            showToast(`Ошибка сохранения: ${err.message}`, 'error');
          }
        }
      })
    );
    return;
  }

  modal.innerHTML = `
      <div id="cs-fleet-validation-error"></div>

      ${isNew ? `
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">SSH-хост из базы ядра *</label>
          <div id="srv-host-picker-container"></div>
          <div id="srv-host-preview" style="display:none;margin-top:8px;"></div>
        </div>
      ` : `
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">Привязка к хосту ядра</label>
          ${srv.sshHostRef ? `
            <div class="cs-fleet-core-host-pill" style="display:flex;align-items:center;justify-content:space-between;">
              <div style="display:flex;align-items:center;gap:6px;">
                <span>🖥️</span>
                <span style="font-weight:600;">${escapeHtml(srv.sshHostRef)}</span>
                <span style="color:var(--cs-srv-text-muted);font-size:11px;">(${escapeHtml(srv.host || srv.connection?.ssh?.host || '')}:${srv.port || srv.connection?.ssh?.port || 22})</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="cs-fleet-badge hybrid" style="font-size:9px;">ЯДРО</span>
                <div id="srv-rebind-host-host"></div>
              </div>
            </div>
            <div id="srv-host-picker-container" style="display:none;margin-top:8px;"></div>
            <div id="srv-host-preview" style="display:none;margin-top:8px;"></div>
          ` : `
            <div id="srv-host-picker-container"></div>
            <div id="srv-host-preview" style="display:none;margin-top:8px;"></div>
          `}
        </div>
      `}

      <div id="srv-manual-ssh-container" style="display:none;background:rgba(255,255,255,0.02);border:1px solid var(--cs-srv-border);border-radius:8px;padding:12px;">
        <div style="font-size:11.5px;font-weight:600;margin-bottom:10px;color:var(--cs-srv-text-primary);display:flex;align-items:center;gap:6px;">
          <span>🔑</span>
          <span>Параметры прямого подключения SSH</span>
        </div>
        <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 2fr) 90px minmax(0, 1fr); gap: 10px;">
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">Хост / IP *</label>
            <div id="srv-manual-host-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">Порт</label>
            <div id="srv-manual-port-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">Пользователь</label>
            <div id="srv-manual-user-host"></div>
          </div>
        </div>
        <div class="cs-fleet-form-group" style="margin-top:10px;">
          <label class="cs-fleet-form-label">SSH-ключ из Vault</label>
          <div id="srv-manual-secret-container"></div>
        </div>
        <div id="srv-manual-save-core-host" style="margin-top:8px;"></div>
      </div>

      <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px;">
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">ID узла *</label>
          <div id="srv-id-host"></div>
        </div>
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">Имя узла</label>
          <div id="srv-name-host"></div>
        </div>
      </div>

      <div style="background:rgba(255,255,255,0.03);border:1px solid var(--cs-srv-border);border-radius:10px;padding:14px;">
        <div id="srv-agent-enabled-host"></div>
        <div id="srv-agent-details" style="${srv.connection?.agent?.enabled ? 'display:flex;' : 'display:none;'}margin-top:12px;flex-direction:column;gap:12px;">
          <div class="cs-fleet-form-grid" style="grid-template-columns: 130px minmax(0, 1fr); gap: 12px; align-items: start;">
            <div class="cs-fleet-form-group">
              <label class="cs-fleet-form-label" style="white-space: nowrap;">Порт агента</label>
              <div id="srv-agent-port-host"></div>
            </div>
            <div class="cs-fleet-form-group" style="min-width:0;">
              <label class="cs-fleet-form-label">Секрет Vault (TOTP)</label>
              <div id="srv-agent-secret-container"></div>
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:2px;">
            <div class="cs-fleet-form-help" id="srv-agent-url-hint" style="color:#38bdf8;margin:0;font-size:11.5px;">
              Динамический URL: http://{host}:${srv.connection?.agent?.port || 8085}
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <div id="cs-modal-manual-agent-host"></div>
              ${!isNew && (srv.sshHostRef || srv.connection?.ssh?.host) ? `<div id="cs-modal-install-agent-host"></div>` : ''}
            </div>
          </div>
        </div>
      </div>

      <div id="srv-extra-collapsible-host"></div>
  `;

  modalCtrl.footerEl.innerHTML = `
      <div id="cs-fleet-delete-host"></div>
      <div style="display:flex;gap:8px;">
        <div id="cs-fleet-cancel-host"></div>
        <div id="cs-fleet-save-host"></div>
      </div>
  `;

  const mHostCtrl: VanillaInputController = cs.ui.renderInput(modal.querySelector('#srv-manual-host-host') as HTMLElement, {
    value: srv.host || srv.connection?.ssh?.host || '',
    placeholder: '192.168.1.100'
  });
  const mPortCtrl: VanillaInputController = cs.ui.renderInput(modal.querySelector('#srv-manual-port-host') as HTMLElement, {
    type: 'number',
    value: String(srv.port || srv.connection?.ssh?.port || 22),
    placeholder: '22'
  });
  const mUserCtrl: VanillaInputController = cs.ui.renderInput(modal.querySelector('#srv-manual-user-host') as HTMLElement, {
    value: srv.user || srv.connection?.ssh?.user || 'root',
    placeholder: 'root'
  });
  const idCtrl: VanillaInputController = cs.ui.renderInput(modal.querySelector('#srv-id-host') as HTMLElement, {
    value: srv.id || '',
    disabled: !isNew,
    placeholder: 'alpine-01'
  });
  const nameCtrl: VanillaInputController = cs.ui.renderInput(modal.querySelector('#srv-name-host') as HTMLElement, {
    value: srv.name || '',
    placeholder: 'Production VPS'
  });
  const agentPortCtrl: VanillaInputController = cs.ui.renderInput(modal.querySelector('#srv-agent-port-host') as HTMLElement, {
    type: 'number',
    value: String(srv.connection?.agent?.port || 8085),
    className: 'font-mono',
    onChange: (val: string) => {
      const h = mHostCtrl.getValue().trim() || srv.connection?.ssh?.host || srv.host || '{host}';
      const urlHint = modal.querySelector('#srv-agent-url-hint');
      if (urlHint) urlHint.textContent = `Динамический URL: http://${h}:${val.trim() || '8085'}`;
    }
  });
  activeDropdownControllers.push(mHostCtrl, mPortCtrl, mUserCtrl, idCtrl, nameCtrl, agentPortCtrl);

  let groupCtrl: VanillaInputController | null = null;
  let tagsCtrl: VanillaInputController | null = null;
  let validationCallout: { destroy?: () => void } | null = null;
  const extraCollapsibleHost = modal.querySelector('#srv-extra-collapsible-host') as HTMLElement | null;
  if (extraCollapsibleHost) {
    const extraCtrl = cs.ui.renderCollapsible(extraCollapsibleHost, {
      title: 'Дополнительные параметры (группа, теги)',
      defaultOpen: false,
      variant: 'subtle',
      dense: true
    });
    activeDropdownControllers.push(extraCtrl);
    extraCtrl.contentEl.style.cssText = 'display:flex;flex-direction:column;gap:12px;';
    extraCtrl.contentEl.innerHTML = `
      <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px;">
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">Группа / Окружение</label>
          <div id="srv-group-host"></div>
        </div>
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">Теги (через запятую)</label>
          <div id="srv-tags-host"></div>
        </div>
      </div>
      <div id="srv-rollout-canary-host"></div>
    `;
    groupCtrl = cs.ui.renderInput(extraCtrl.contentEl.querySelector('#srv-group-host') as HTMLElement, {
      value: srv.group || 'default',
      placeholder: 'production'
    });
    tagsCtrl = cs.ui.renderInput(extraCtrl.contentEl.querySelector('#srv-tags-host') as HTMLElement, {
      value: (srv.tags || []).join(', '),
      placeholder: 'linux, web'
    });
    const canaryHost = extraCtrl.contentEl.querySelector('#srv-rollout-canary-host') as HTMLElement | null;
    if (canaryHost) {
      activeDropdownControllers.push(
        cs.ui.renderCheckbox(canaryHost, {
          checked: canaryCheckedState,
          label: 'Канареечный узел (Canary: первым получает конфиги)',
          size: 'sm',
          onChange: (val: boolean) => { canaryCheckedState = val; }
        })
      );
    }
    activeDropdownControllers.push(groupCtrl, tagsCtrl);
  }

  activeDropdownControllers.push(
    cs.ui.renderCheckbox(modal.querySelector('#srv-manual-save-core-host') as HTMLElement, {
      checked: saveCoreChecked,
      label: 'Сохранить этот хост в общую базу SSH ядра (/api/hosts)',
      size: 'sm',
      onChange: (val: boolean) => { saveCoreChecked = val; }
    }),
    cs.ui.renderToggle(modal.querySelector('#srv-agent-enabled-host') as HTMLElement, {
      checked: agentEnabledChecked,
      label: 'Подключить Remote Agent',
      size: 'sm',
      onChange: (checked: boolean) => {
        agentEnabledChecked = checked;
        const det = modal.querySelector('#srv-agent-details') as HTMLElement | null;
        if (det) det.style.display = checked ? 'flex' : 'none';
      }
    })
  );

  // Setup Host Picker and Manual SSH Container
  const hostPickerContainer = modal.querySelector('#srv-host-picker-container') as HTMLElement;
  const hostPreview = modal.querySelector('#srv-host-preview') as HTMLElement;
  const manualContainer = modal.querySelector('#srv-manual-ssh-container') as HTMLElement;
  const rebindHost = modal.querySelector('#srv-rebind-host-host') as HTMLElement | null;

  if (rebindHost && hostPickerContainer) {
    activeDropdownControllers.push(
      cs.ui.renderButton(rebindHost, {
        label: 'Сменить',
        variant: 'secondary',
        size: 'xs',
        onClick: () => {
          const pill = rebindHost.closest('.cs-fleet-core-host-pill') as HTMLElement;
          if (pill) pill.style.display = 'none';
          hostPickerContainer.style.display = 'block';
        }
      })
    );
  }

  let manualSecretVal = srv.identity || srv.connection?.ssh?.identity || '';
  const manualSecretContainer = modal.querySelector('#srv-manual-secret-container') as HTMLElement;
  if (manualSecretContainer) {
    const sshSecretOptions = [
      { value: '', label: '-- Без ключа (пароль / агент) --', badge: 'AUTH', badgeColor: 'default' },
      ...vaultSecrets.map(s => {
        const secType = s.type || s.category || 'secret';
        return {
          value: s.id,
          label: s.title || s.label || s.id,
          subtitle: secType,
          badge: secType.toUpperCase(),
          badgeColor: secType.includes('ssh') || secType.includes('key') ? 'blue' : 'default'
        };
      })
    ];
    const mCtrl = cs.ui.renderDropdown(manualSecretContainer, {
      options: sshSecretOptions,
      value: manualSecretVal,
      placeholder: 'Выберите SSH-ключ из Vault...',
      onChange: (val: string) => {
        manualSecretVal = val;
      }
    });
    activeDropdownControllers.push(mCtrl);
  }

  // If editing a node with direct SSH but no core host ref, open manual container
  if (!isNew && !srv.sshHostRef && (srv.host || srv.connection?.ssh?.host)) {
    if (manualContainer) manualContainer.style.display = 'block';
  }

  if (hostPickerContainer) {
    const options = [
      {
        value: '',
        label: '-- Выберите хост из базы ядра --',
        subtitle: coreHosts.length > 0 ? `Доступно в ядре: ${coreHosts.length} хост(ов)` : 'В базе ядра пока нет хостов',
        badge: 'CORE',
        badgeColor: 'default'
      },
      ...coreHosts.map(h => {
        const hostAddr = h.host || h.address || '';
        const hostUser = h.user || h.username || 'root';
        const hostPort = h.port || 22;
        const labelTitle = h.name ? `${h.name} (${h.id})` : h.id;
        return {
          value: h.id,
          label: labelTitle,
          subtitle: `${hostUser}@${hostAddr}:${hostPort}`,
          badge: (h.group || 'SSH').toUpperCase(),
          badgeColor: 'blue',
          statusDot: 'online' as const
        };
      }),
      {
        value: '__manual__',
        label: '+ Ввести параметры SSH вручную',
        subtitle: 'Указать IP, порт и ключ без привязки',
        badge: 'MANUAL',
        badgeColor: 'default'
      }
    ];

    const onHostChange = (val: string) => {
      if (!val) {
        if (hostPreview) hostPreview.style.display = 'none';
        if (manualContainer) manualContainer.style.display = 'none';
        srv.sshHostRef = '';
        return;
      }
      if (val === '__manual__') {
        if (hostPreview) hostPreview.style.display = 'none';
        if (manualContainer) manualContainer.style.display = 'block';
        srv.sshHostRef = '';
        return;
      }
      if (manualContainer) manualContainer.style.display = 'none';
      const selected = coreHosts.find(h => h.id === val);
      if (selected) {
        srv.sshHostRef = selected.id;
        const hostAddr = selected.host || selected.address || '';
        const hostUser = selected.user || selected.username || 'root';
        const hostPort = selected.port || 22;

        if (isNew) {
          const defaultId = (selected.name || selected.id).toLowerCase().replace(/[^a-z0-9_-]/g, '-');
          if (!idCtrl.getValue().trim() || idCtrl.getValue() === 'alpine-01') {
            idCtrl.setValue(defaultId);
          }
          if (!nameCtrl.getValue().trim() || nameCtrl.getValue() === 'Production VPS') {
            nameCtrl.setValue(selected.name || selected.id);
          }
          if (groupCtrl && (!groupCtrl.getValue().trim() || groupCtrl.getValue() === 'default')) {
            groupCtrl.setValue(selected.group || 'default');
          }
          if (tagsCtrl && !tagsCtrl.getValue().trim() && selected.tags) {
            tagsCtrl.setValue(selected.tags.join(', '));
          }

          srv.id = idCtrl.getValue().trim() || defaultId;
          srv.name = nameCtrl.getValue().trim() || selected.name || selected.id;
        }
        if (hostPreview) {
          hostPreview.style.display = 'block';
          hostPreview.innerHTML = `
            <div class="cs-fleet-core-host-pill" style="margin-top:8px;">
              <div style="display:flex;align-items:center;gap:6px;">
                <span>🖥️</span>
                <span style="font-weight:600;">${escapeHtml(hostUser)}@${escapeHtml(hostAddr)}:${hostPort}</span>
              </div>
              <span class="cs-fleet-badge hybrid" style="font-size:9px;">ЯДРО</span>
            </div>
          `;
        }
        const urlHint = modal.querySelector('#srv-agent-url-hint');
        const portVal = agentPortCtrl.getValue().trim() || '8085';
        if (urlHint && hostAddr) {
          urlHint.textContent = `Динамический URL: http://${hostAddr}:${portVal}`;
        }
      }
    };

    const ctrl = cs.ui.renderDropdown(hostPickerContainer, {
      options,
      value: srv.sshHostRef || '',
      placeholder: 'Выберите хост из ядра...',
      searchable: options.length > 4,
      searchPlaceholder: 'Поиск хоста...',
      onChange: onHostChange
    });
    activeDropdownControllers.push(ctrl);

    if (srv.sshHostRef) {
      onHostChange(srv.sshHostRef);
    }
  }

  const secretContainer = modal.querySelector('#srv-agent-secret-container') as HTMLElement;
  if (secretContainer) {
    const sortedSecrets = [...vaultSecrets].sort((a, b) => {
      const aType = a.type || a.category || '';
      const bType = b.type || b.category || '';
      const aIsAgent = aType === 'agent_credentials' || (a.id && a.id.startsWith('agent:'));
      const bIsAgent = bType === 'agent_credentials' || (b.id && b.id.startsWith('agent:'));
      if (aIsAgent && !bIsAgent) return -1;
      if (!aIsAgent && bIsAgent) return 1;
      return (a.title || a.label || a.id).localeCompare(b.title || b.label || b.id);
    });

    const secOptions = [
      {
        value: '',
        label: '(Без Vault секрета)',
        subtitle: 'Публичный или ручной токен',
        badge: 'NONE',
        badgeColor: 'default'
      },
      ...sortedSecrets.map(v => {
        const secType = v.type || v.category || 'secret';
        const isAgent = secType === 'agent_credentials' || (v.id && v.id.startsWith('agent:'));
        return {
          value: v.id,
          label: v.title || v.label || v.id,
          subtitle: `ID: ${v.id}`,
          badge: isAgent ? 'AGENT' : secType.toUpperCase(),
          badgeColor: isAgent ? 'cyan' : secType === 'token' ? 'purple' : secType === 'password' ? 'green' : 'blue',
          statusDot: 'online' as const
        };
      })
    ];

    const agentSecret =
      srv.connection?.agent?.vaultSecret ||
      srv.connection?.agent?.secretRef ||
      (vaultSecrets.find(v => v.id === `agent:${srv.id}`) ? `agent:${srv.id}` : '');

    const ctrl = cs.ui.renderDropdown(secretContainer, {
      options: secOptions,
      value: agentSecret,
      placeholder: 'Выберите секрет из Vault...',
      searchable: secOptions.length > 5,
      searchPlaceholder: 'Поиск секрета...',
      onChange: (val: string) => {
        srv.connection = srv.connection || {};
        srv.connection.agent = srv.connection.agent || {};
        srv.connection.agent.vaultSecret = val || '';
        delete srv.connection.agent.secretRef;
      }
    });
    activeDropdownControllers.push(ctrl);
  }

  const manualAgentHost = modal.querySelector('#cs-modal-manual-agent-host') as HTMLElement | null;
  if (manualAgentHost) {
    activeDropdownControllers.push(
      cs.ui.renderButton(manualAgentHost, {
        label: 'Ручная настройка...',
        iconHtml: ICONS.key,
        title: 'Ручная настройка IP, порта, API Key и TOTP секрета',
        variant: 'secondary',
        size: 'xs',
        onClick: () => {
          if (isNew) srv.id = idCtrl.getValue().trim();
          srv.name = nameCtrl.getValue().trim();
          const portNum = parseInt(agentPortCtrl.getValue(), 10) || 8085;
          srv.connection = srv.connection || {};
          srv.connection.agent = srv.connection.agent || {};
          srv.connection.agent.port = portNum;

          const isManual = manualContainer?.style.display === 'block';
          if (isManual) {
            const mHost = mHostCtrl.getValue().trim();
            const mPort = parseInt(mPortCtrl.getValue(), 10) || 22;
            const mUser = mUserCtrl.getValue().trim() || 'root';
            if (mHost) {
              srv.host = mHost;
              srv.port = mPort;
              srv.user = mUser;
              srv.connection.ssh = { enabled: true, host: mHost, port: mPort, user: mUser, identity: manualSecretVal };
            }
          } else if (srv.sshHostRef) {
            const selectedHost = coreHosts.find(h => h.id === srv.sshHostRef);
            if (selectedHost) {
              const hAddr = selectedHost.host || selectedHost.address || '';
              const hPort = selectedHost.port || 22;
              const hUser = selectedHost.user || selectedHost.username || 'root';
              const hIdent = selectedHost.identityId || '';
              srv.host = hAddr;
              srv.port = hPort;
              srv.user = hUser;
              srv.identity = hIdent;
              srv.connection.ssh = { enabled: true, host: hAddr, port: hPort, user: hUser, identity: hIdent };
            }
          }

          closeModal();
          void openManualAgentModal(srv).catch((err: any) => {
            showToast(`Ошибка открытия ручной настройки: ${err?.message || err}`, 'error');
          });
        }
      })
    );
  }

  const instBtnHost = modal.querySelector('#cs-modal-install-agent-host') as HTMLElement | null;
  if (instBtnHost) {
    activeDropdownControllers.push(
      cs.ui.renderButton(instBtnHost, {
        label: '1-Click Установить агент',
        iconHtml: ICONS.agent,
        variant: 'secondary',
        size: 'xs',
        onClick: () => {
          closeModal();
          openInstallAgentDialog(srv);
        }
      })
    );
  }

  function closeModal() {
    validationCallout?.destroy?.();
    validationCallout = null;
    modalCtrl.close();
  }

  activeDropdownControllers.push(
    cs.ui.renderButton(modalCtrl.footerEl.querySelector('#cs-fleet-cancel-host') as HTMLElement, {
      label: 'Отмена',
      variant: 'secondary',
      size: 'sm',
      onClick: closeModal
    }),
    cs.ui.renderButton(modalCtrl.footerEl.querySelector('#cs-fleet-save-host') as HTMLElement, {
      label: isNew ? 'Добавить узел' : 'Сохранить',
      variant: 'primary',
      size: 'sm',
      onClick: async () => {
    const agentEnabled = agentEnabledChecked;
    const agentPort = parseInt(agentPortCtrl.getValue(), 10) || 8085;
    const canaryChecked = canaryCheckedState;

    if (isNew) srv.id = idCtrl.getValue().trim();
    srv.name = nameCtrl.getValue().trim();
    if (groupCtrl) srv.group = groupCtrl.getValue().trim() || 'default';
    if (tagsCtrl) {
      srv.tags = tagsCtrl.getValue().split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean);
    }

    srv.connection = srv.connection || {};
    srv.connection.agent = srv.connection.agent || {};
    srv.connection.agent.enabled = agentEnabled;
    srv.connection.agent.port = agentPort;

    srv.rollout = srv.rollout || {};
    srv.rollout.canary = canaryChecked;

    const isManual = manualContainer?.style.display === 'block';
    if (isManual) {
      const mHost = mHostCtrl.getValue().trim();
      const mPort = parseInt(mPortCtrl.getValue(), 10) || 22;
      const mUser = mUserCtrl.getValue().trim() || 'root';
      const saveCore = saveCoreChecked;

      if (!mHost) {
        showToast('Укажите хост или IP для SSH', 'error');
        return;
      }

      srv.sshHostRef = '';
      srv.host = mHost;
      srv.port = mPort;
      srv.user = mUser;
      srv.identity = manualSecretVal;
      srv.connection = srv.connection || {};
      srv.connection.ssh = {
        enabled: true,
        host: mHost,
        port: mPort,
        user: mUser,
        identity: manualSecretVal
      };

      if (saveCore) {
        try {
          const newCoreHost: SSHHost = {
            id: srv.id,
            name: srv.name || srv.id,
            host: mHost,
            port: mPort,
            user: mUser,
            identityId: manualSecretVal,
            authType: manualSecretVal ? 'vault' : 'private_key',
            tags: srv.tags || []
          };
          if (cs.ssh?.save) {
            await cs.ssh.save(newCoreHost);
          } else {
            await saveCoreSshHost(newCoreHost);
          }
        } catch (e) {
          console.warn('[Fleet] Failed to sync manual host to core:', e);
        }
      }
    } else if (srv.sshHostRef) {
      const selectedHost = coreHosts.find(h => h.id === srv.sshHostRef);
      if (selectedHost) {
        const hAddr = selectedHost.host || selectedHost.address || '';
        const hPort = selectedHost.port || 22;
        const hUser = selectedHost.user || selectedHost.username || 'root';
        const hIdent = selectedHost.identityId || '';
        srv.connection = srv.connection || {};
        srv.connection.ssh = { enabled: true, host: hAddr, port: hPort, user: hUser, identity: hIdent };
        srv.host = hAddr;
        srv.port = hPort;
        srv.user = hUser;
        srv.identity = hIdent;
      }
    }

    if (agentEnabled && !srv.connection.agent?.url) {
      const h = srv.connection.ssh?.host || srv.host;
      if (h) {
        srv.connection = srv.connection || {};
        srv.connection.agent = srv.connection.agent || {};
        srv.connection.agent.url = `http://${h}:${agentPort}`;
      }
    }

    const validation = validateServerConfig(srv);
    if (!validation.valid) {
      const errBanner = modal.querySelector('#cs-fleet-validation-error') as HTMLElement | null;
      if (errBanner) {
        validationCallout?.destroy?.();
        validationCallout = cs.ui.renderCallout(errBanner, {
          variant: 'error',
          message: validation.error || 'Ошибка валидации'
        }) || null;
      }
      showToast(validation.error || 'Ошибка валидации', 'error');
      return;
    }

    if (!srv.name) srv.name = srv.id;

    try {
      await saveServer(srv);
      showToast(`Узел ${srv.name} сохранен`, 'success');
      closeModal();
      await fleet.loadAndSyncServers();
    } catch (err: any) {
      showToast(`Ошибка сохранения: ${err.message}`, 'error');
    }
      }
    })
  );

  // Delete action
  const delHost = modalCtrl.footerEl.querySelector('#cs-fleet-delete-host') as HTMLElement | null;
  if (delHost && !isNew && srv.id !== 'localhost') {
    activeDropdownControllers.push(
      cs.ui.renderButton(delHost, {
        label: 'Удалить',
        variant: 'danger',
        size: 'sm',
        onClick: async () => {
          const confirmed = await cs.ui.confirm({
            title: 'Удаление узла',
            message: `Вы действительно хотите удалить узел "${srv.name}" из servers.yaml?`,
            confirmText: 'Удалить',
            cancelText: 'Отмена',
            variant: 'danger'
          });
          if (!confirmed) return;
          try {
            await deleteServer(srv.id);
            showToast(`Узел ${srv.name} удален`, 'info');
            if (store.getActiveServerId() === srv.id) {
              fleet.selectServer({ id: 'localhost', name: 'Localhost' });
            }
            closeModal();
            await fleet.loadAndSyncServers();
          } catch (err: any) {
            showToast(`Ошибка удаления: ${err.message}`, 'error');
          }
        }
      })
    );
  }
}
