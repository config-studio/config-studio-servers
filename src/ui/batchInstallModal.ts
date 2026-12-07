import { getCS } from '@config-studio/plugin-sdk';
import { BatchInstallEvent, DropdownController } from '../types';
import { store } from '../state';
import { fleet } from '../fleet';
import { ICONS } from '../constants';
import { escapeHtml, showToast } from './domUtils';
import { openBatchImportLinksModal } from './batchImportLinksModal';
import { openBatchInstallStream, saveServer } from '../api';
import { fetchCoreHosts } from '../hostSync';
import {
  BatchInstallTarget,
  coreHostToServerNode,
  mergeBatchInstallTargets
} from '../core/batchTargets';

/**
 * Fleet Batch Provisioning Modal
 * Manages parallel remote agent deployment over SSE streaming.
 */

export async function openBatchInstallModal(initialSelectedIds: string[] = []): Promise<void> {
  const cs = getCS();
  if (!cs?.ui) return;

  const [servers, coreHosts] = await Promise.all([
    Promise.resolve(store.getServers()),
    fetchCoreHosts().catch(() => [])
  ]);
  const targets = mergeBatchInstallTargets(servers, coreHosts);
  if (targets.length === 0) {
    showToast('В инвентаре и базе SSH нет удаленных серверов', 'warning');
    return;
  }

  let useSudoChecked = true;
  let skipHealthyChecked = true;
  const uiControllers: Array<{ destroy?: () => void }> = [];
  const rowCheckMap = new Map<string, { setChecked: (v: boolean) => void }>();
  const drawerScrollMap = new Map<string, { destroy?: () => void }>();
  const cleanup = () => {
    while (uiControllers.length > 0) uiControllers.pop()?.destroy?.();
    rowCheckMap.clear();
    drawerScrollMap.forEach(c => { try { c.destroy?.(); } catch (_) {} });
    drawerScrollMap.clear();
  };

  const modalCtrl = cs.ui.renderModal({
    title: 'Массовая установка агента (Fleet Batch Provisioning)',
    size: 'lg',
    height: 'fixed',
    allowMaximize: true,
    showFooter: true,
    onClose: cleanup
  });

  const modal = modalCtrl.bodyEl;
  modal.style.cssText = 'padding:16px 20px;display:flex;flex-direction:column;gap:14px;';

  const targetMap = new Map<string, BatchInstallTarget>(targets.map(t => [t.id, t]));
  const selectedMap = new Set<string>();
  if (initialSelectedIds && initialSelectedIds.length > 0) {
    initialSelectedIds.forEach(rawId => {
      const matched = targets.find(t => t.id === rawId || t.coreHost?.id === rawId);
      if (matched) selectedMap.add(matched.id);
    });
  } else {
    targets.forEach(t => {
      if (!t.hasAgent) {
        selectedMap.add(t.id);
      }
    });
    if (selectedMap.size === 0) {
      targets.forEach(t => selectedMap.add(t.id));
    }
  }

  let isRunning = false;
  let batchAbortCtrl: AbortController | null = null;

  modal.innerHTML = `
      <!-- Banner -->
      <div style="background:var(--cs-srv-bg-subtle);border:1px solid var(--cs-srv-border);border-radius:10px;padding:12px 14px;font-size:12px;color:var(--cs-srv-text-primary);line-height:1.5;">
        <div>
          Параллельное автоматическое развертывание <b>config-studio-agent</b> на выбранные серверы флота: автоопределение ОС и архитектуры, потоковая передача бинарника по SFTP, регистрация службы (systemd/OpenRC) и генерация уникальных TOTP-секретов в Core Vault.
        </div>
        <div style="margin-top:6px;font-size:11.5px;color:var(--cs-srv-text-muted);">
          Уже развернули агентов через Ansible, Bash или консоль?
          <a href="#" id="cs-batch-switch-to-links" style="color:var(--cs-srv-accent);text-decoration:underline;cursor:pointer;font-weight:600;">Импортировать готовые ссылки cs-agent:// пакетом</a>
        </div>
      </div>

      <!-- Deployment Settings Form -->
      <div id="cs-batch-settings-card" style="background:var(--cs-srv-bg-base);border:1px solid var(--cs-srv-border);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:12px;">
        <div class="cs-fleet-form-grid" style="grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));gap:10px;">
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">Порт агента</label>
            <div id="cs-batch-port-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">Параллелизм (потоки)</label>
            <div id="cs-batch-concurrency-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">Система службы</label>
            <div id="cs-batch-service-type-container"></div>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:16px;align-items:center;font-size:12px;color:var(--cs-srv-text-primary);">
          <div id="cs-batch-sudo-host"></div>
          <div id="cs-batch-skip-healthy-host"></div>
        </div>
      </div>

      <!-- Target Servers Header & Filters -->
      <div id="cs-batch-target-header" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <span style="font-weight:600;font-size:12px;color:var(--cs-srv-text-primary);">
          Целевые серверы: <span id="cs-batch-selected-count" style="color:var(--cs-srv-accent);font-weight:700;">${selectedMap.size}</span> из ${targets.length}
        </span>
        <div style="display:flex;gap:6px;">
          <div id="cs-batch-btn-no-agent-host"></div>
          <div id="cs-batch-btn-all-host"></div>
          <div id="cs-batch-btn-none-host"></div>
        </div>
      </div>

      <!-- Target Servers List -->
      <div id="cs-batch-target-list-host" style="border:1px solid var(--cs-srv-border);border-radius:8px;background:var(--cs-srv-bg-base);"></div>

      <!-- Execution Progress Section (Hidden initially) -->
      <div id="cs-batch-progress-section" style="display:none;flex-direction:column;gap:10px;border-top:1px solid var(--cs-srv-border);padding-top:12px;">
        <div id="cs-batch-progress-bar-host"></div>

        <!-- Live Host Execution Cards -->
        <div id="cs-batch-execution-list-host"></div>
      </div>
  `;

  modalCtrl.footerEl.innerHTML = `
      <div id="cs-batch-status-hint" style="font-size:11px;color:var(--cs-srv-text-muted);">
        Выберите целевые серверы и нажмите «Начать установку».
      </div>
      <div style="display:flex;gap:8px;">
        <div id="cs-batch-close-host"></div>
        <div id="cs-batch-run-host"></div>
      </div>
  `;

  const portCtrl = cs.ui.renderInput(modal.querySelector('#cs-batch-port-host') as HTMLElement, {
    type: 'number',
    value: '8085'
  });
  const concurrencyCtrl = cs.ui.renderInput(modal.querySelector('#cs-batch-concurrency-host') as HTMLElement, {
    type: 'number',
    value: '4'
  });

  uiControllers.push(
    portCtrl,
    concurrencyCtrl,
    cs.ui.renderToggle(modal.querySelector('#cs-batch-sudo-host') as HTMLElement, {
      checked: useSudoChecked,
      label: 'Использовать sudo',
      size: 'sm',
      onChange: (val: boolean) => { useSudoChecked = val; }
    }),
    cs.ui.renderCheckbox(modal.querySelector('#cs-batch-skip-healthy-host') as HTMLElement, {
      checked: skipHealthyChecked,
      label: 'Пропускать серверы с уже активным агентом',
      size: 'sm',
      onChange: (val: boolean) => { skipHealthyChecked = val; }
    })
  );

  // Dropdown for service type
  const serviceTypeContainer = modal.querySelector('#cs-batch-service-type-container') as HTMLElement;
  let serviceTypeDropdown: DropdownController | null = null;
  const svcOptions = [
    { value: 'auto', label: 'Автоопределение (systemd / OpenRC)', subtitle: 'Автоматический выбор', badge: 'AUTO', badgeColor: 'blue' },
    { value: 'systemd', label: 'systemd (/etc/systemd/system)', subtitle: 'Debian, Ubuntu, RHEL, CentOS', badge: 'LINUX', badgeColor: 'purple' },
    { value: 'openrc', label: 'OpenRC (/etc/init.d)', subtitle: 'Alpine Linux, Gentoo', badge: 'ALPINE', badgeColor: 'green' },
    { value: 'none', label: 'Без службы (nohup процесс)', subtitle: 'Временный запуск', badge: 'NOHUP', badgeColor: 'amber' }
  ];

  serviceTypeDropdown = cs.ui.renderDropdown(serviceTypeContainer, {
    options: svcOptions,
    value: 'auto',
    placeholder: 'Тип службы...'
  });
  uiControllers.push(serviceTypeDropdown);

  const targetScrollCtrl = cs.ui.renderScrollArea(
    modal.querySelector('#cs-batch-target-list-host') as HTMLElement,
    { orientation: 'vertical', maxHeight: '220px' }
  );
  uiControllers.push(targetScrollCtrl);
  const targetListEl = targetScrollCtrl.contentEl as HTMLElement;
  targetListEl.style.cssText = 'padding:6px;display:flex;flex-direction:column;gap:4px;';

  const selectedCountEl = modal.querySelector('#cs-batch-selected-count') as HTMLElement;
  const closeHost = modalCtrl.footerEl.querySelector('#cs-batch-close-host') as HTMLElement;
  const runHost = modalCtrl.footerEl.querySelector('#cs-batch-run-host') as HTMLElement;
  const progressSection = modal.querySelector('#cs-batch-progress-section') as HTMLElement;

  let finishedDone = false;
  const progressCtrl = cs.ui.renderProgressBar(
    modal.querySelector('#cs-batch-progress-bar-host') as HTMLElement,
    {
      value: 0,
      label: 'Выполнение развертывания...',
      valueLabel: `0 / ${selectedMap.size} (0%)`,
      showValue: true,
      variant: 'accent',
      size: 'sm'
    }
  );
  const closeBtnCtrl = cs.ui.renderButton(closeHost, {
    label: 'Закрыть',
    variant: 'secondary',
    size: 'sm',
    onClick: () => closeModal()
  });
  const runBtnCtrl = cs.ui.renderButton(runHost, {
    label: `Начать установку (${selectedMap.size})`,
    iconHtml: ICONS.agent,
    variant: 'primary',
    size: 'sm',
    disabled: selectedMap.size === 0,
    onClick: () => {
      if (finishedDone) {
        closeModal();
      } else {
        void startBatchInstall();
      }
    }
  });
  uiControllers.push(progressCtrl, closeBtnCtrl, runBtnCtrl);

  const execScrollCtrl = cs.ui.renderScrollArea(
    modal.querySelector('#cs-batch-execution-list-host') as HTMLElement,
    { orientation: 'vertical', maxHeight: '240px' }
  );
  uiControllers.push(execScrollCtrl);
  const executionListEl = execScrollCtrl.contentEl as HTMLElement;
  executionListEl.style.cssText = 'display:flex;flex-direction:column;gap:6px;padding-right:2px;';

  const statusHint = modalCtrl.footerEl.querySelector('#cs-batch-status-hint') as HTMLElement;

  function updateSelectionView() {
    selectedCountEl.textContent = String(selectedMap.size);
    runBtnCtrl.setLabel(`Начать установку (${selectedMap.size})`);
    runBtnCtrl.setDisabled(selectedMap.size === 0);

    modal.querySelectorAll('.cs-batch-host-item').forEach(row => {
      const id = row.getAttribute('data-id');
      const isSel = id ? selectedMap.has(id) : false;
      if (id) rowCheckMap.get(id)?.setChecked(isSel);
      row.classList.toggle('selected', isSel);
    });
  }

  function renderTargetList() {
    targetListEl.innerHTML = '';
    rowCheckMap.clear();
    targets.forEach(t => {
      const hostInfo = t.host
        ? `${t.user || 'root'}@${t.host}:${t.port || 22}`
        : t.id;
      const isSel = selectedMap.has(t.id);

      const row = document.createElement('div');
      row.className = `cs-batch-host-item ${isSel ? 'selected' : ''}`;
      row.setAttribute('data-id', t.id);
      row.innerHTML = `
        <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
          <div class="cs-batch-host-chk-host"></div>
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:center;gap:6px;">
              <span style="font-weight:600;font-size:12px;color:var(--cs-srv-text-primary);">${escapeHtml(t.name || t.id)}</span>
              <span style="font-size:10px;font-family:monospace;color:var(--cs-srv-text-muted);">${escapeHtml(t.id)}</span>
            </div>
            <div style="font-size:11px;font-family:monospace;color:var(--cs-srv-text-muted);margin-top:1px;">${escapeHtml(hostInfo)}</div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;shrink:0;">
          ${
            t.hasAgent
              ? '<span class="cs-batch-status-pill cs-batch-status-success">✓ Агент активен</span>'
              : t.isCoreHostOnly
                ? '<span class="cs-batch-status-pill cs-batch-status-pending">SSH ядра</span>'
                : '<span class="cs-batch-status-pill cs-batch-status-pending">Только SSH</span>'
          }
        </div>
      `;

      const chkCtrl = cs!.ui!.renderCheckbox(row.querySelector('.cs-batch-host-chk-host') as HTMLElement, {
        size: 'sm',
        checked: isSel,
        onChange: (checked: boolean) => {
          if (isRunning) {
            chkCtrl.setChecked(selectedMap.has(t.id));
            return;
          }
          if (checked) selectedMap.add(t.id);
          else selectedMap.delete(t.id);
          updateSelectionView();
        }
      });
      rowCheckMap.set(t.id, chkCtrl);
      uiControllers.push(chkCtrl);

      row.addEventListener('click', e => {
        if (isRunning) return;
        if ((e.target as HTMLElement).closest('.cs-batch-host-chk-host')) return;
        if (selectedMap.has(t.id)) selectedMap.delete(t.id);
        else selectedMap.add(t.id);
        updateSelectionView();
      });

      targetListEl.appendChild(row);
    });
  }

  renderTargetList();

  // Quick filter buttons
  uiControllers.push(
    cs.ui.renderButton(modal.querySelector('#cs-batch-btn-no-agent-host') as HTMLElement, {
      label: 'Без агента',
      variant: 'secondary',
      size: 'xs',
      onClick: () => {
        if (isRunning) return;
        selectedMap.clear();
        targets.filter(t => !t.hasAgent).forEach(t => selectedMap.add(t.id));
        updateSelectionView();
      }
    }),
    cs.ui.renderButton(modal.querySelector('#cs-batch-btn-all-host') as HTMLElement, {
      label: `Все (${targets.length})`,
      variant: 'secondary',
      size: 'xs',
      onClick: () => {
        if (isRunning) return;
        selectedMap.clear();
        targets.forEach(t => selectedMap.add(t.id));
        updateSelectionView();
      }
    }),
    cs.ui.renderButton(modal.querySelector('#cs-batch-btn-none-host') as HTMLElement, {
      label: 'Снять',
      variant: 'secondary',
      size: 'xs',
      onClick: () => {
        if (isRunning) return;
        selectedMap.clear();
        updateSelectionView();
      }
    })
  );

  function closeModal() {
    if (batchAbortCtrl) {
      try {
        batchAbortCtrl.abort();
      } catch (_) {}
      batchAbortCtrl = null;
    }
    modalCtrl.close();
  }

  modal.querySelector('#cs-batch-switch-to-links')?.addEventListener('click', (e) => {
    e.preventDefault();
    closeModal();
    openBatchImportLinksModal();
  });

  // Host status tracking for live execution
  const hostStatusMap = new Map<string, BatchInstallEvent>();

  function renderExecutionRow(st: BatchInstallEvent) {
    let card = executionListEl.querySelector(`[data-exec-id="${st.serverId}"]`) as HTMLElement;
    if (!card) {
      card = document.createElement('div');
      card.setAttribute('data-exec-id', st.serverId);
      card.style.cssText =
        'background:var(--cs-srv-bg-base);border:1px solid var(--cs-srv-border);border-radius:8px;padding:8px 12px;font-size:11.5px;';
      executionListEl.appendChild(card);
    }

    let pillClass = 'cs-batch-status-pending';
    let pillLabel = st.step || st.status || 'В очереди';
    if (st.status === 'connecting') {
      pillClass = 'cs-batch-status-connecting';
      pillLabel = `⏳ ${st.step || 'Подключение...'}`;
    } else if (st.status === 'installing') {
      pillClass = 'cs-batch-status-installing';
      pillLabel = `⚡ ${st.step || 'Установка...'}`;
    } else if (st.status === 'success') {
      pillClass = 'cs-batch-status-success';
      pillLabel = '✓ Успешно установлен';
    } else if (st.status === 'skipped') {
      pillClass = 'cs-batch-status-skipped';
      pillLabel = '✓ Пропущен (активен)';
    } else if (st.status === 'error') {
      pillClass = 'cs-batch-status-error';
      pillLabel = `✗ ${st.error || 'Ошибка'}`;
    }

    const hasLogs = st.logs && st.logs.length > 0;
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
          <span style="font-weight:600;color:var(--cs-srv-text-primary);">${escapeHtml(st.name || st.serverId)}</span>
          <span style="font-size:11px;font-family:monospace;color:var(--cs-srv-text-muted);">${escapeHtml(st.host || '')}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;shrink:0;">
          <span class="cs-batch-status-pill ${pillClass}">${escapeHtml(pillLabel)}</span>
          ${hasLogs ? `<button type="button" class="cs-batch-log-toggle" style="background:none;border:none;cursor:pointer;color:var(--cs-srv-accent);font-size:10.5px;text-decoration:underline;">Журнал (${st.logs!.length})</button>` : ''}
        </div>
      </div>
      ${
        hasLogs
          ? `<div class="cs-batch-log-drawer" style="display:none;margin-top:6px;background:#090d16;border-radius:6px;"></div>`
          : ''
      }
    `;

    drawerScrollMap.get(st.serverId)?.destroy?.();
    drawerScrollMap.delete(st.serverId);

    if (hasLogs) {
      const toggleBtn = card.querySelector('.cs-batch-log-toggle') as HTMLButtonElement;
      const drawer = card.querySelector('.cs-batch-log-drawer') as HTMLElement;
      if (toggleBtn && drawer) {
        const scrollCtrl = cs!.ui!.renderScrollArea(drawer, { orientation: 'vertical', maxHeight: '100px' });
        drawerScrollMap.set(st.serverId, scrollCtrl);
        scrollCtrl.contentEl.style.cssText = 'padding:8px;font-family:monospace;font-size:10.5px;color:#cbd5e1;line-height:1.4;';
        scrollCtrl.contentEl.innerHTML = st.logs!.map(l => `<div>${escapeHtml(l)}</div>`).join('');

        toggleBtn.addEventListener('click', e => {
          e.stopPropagation();
          const isOpen = drawer.style.display !== 'none';
          drawer.style.display = isOpen ? 'none' : 'block';
          toggleBtn.textContent = isOpen ? `Журнал (${st.logs!.length})` : 'Скрыть журнал';
        });
      }
    }
  }

      // Run Batch Install
  async function startBatchInstall() {
    if (selectedMap.size === 0 || isRunning) return;

    isRunning = true;
    runBtnCtrl.setDisabled(true);
    runBtnCtrl.setLoading(true);
    runBtnCtrl.setLabel('Установка...');
    statusHint.textContent = 'Выполняется параллельное развертывание агентов...';

    // Hide settings and target selection, show progress section
    (modal.querySelector('#cs-batch-settings-card') as HTMLElement).style.display = 'none';
    (modal.querySelector('#cs-batch-target-header') as HTMLElement).style.display = 'none';
    const targetHostEl = modal.querySelector('#cs-batch-target-list-host') as HTMLElement | null;
    if (targetHostEl) targetHostEl.style.display = 'none';
    progressSection.style.display = 'flex';

    const selectedIds = Array.from(selectedMap);
    const customPort = parseInt(portCtrl.getValue(), 10) || 8085;
    const concurrency = Math.max(1, Math.min(10, parseInt(concurrencyCtrl.getValue(), 10) || 4));
    const useSudo = useSudoChecked;
    const skipHealthy = skipHealthyChecked;
    const serviceType = String(serviceTypeDropdown?.getValue?.() || 'auto');

    const validTargetIds: string[] = [];
    let registeredAny = false;

    for (const id of selectedIds) {
      const target = targetMap.get(id);
      if (target?.isCoreHostOnly) {
        try {
          await saveServer(coreHostToServerNode(target, customPort));
          target.isCoreHostOnly = false;
          registeredAny = true;
          validTargetIds.push(id);
        } catch (err: any) {
          const msg = err?.message || String(err);
          const errStatus: BatchInstallEvent = {
            serverId: id,
            name: target.name || id,
            host: target.host || id,
            status: 'error',
            step: 'Ошибка сохранения в servers.yaml',
            error: msg,
            logs: [`[Ошибка] Не удалось сохранить узел в servers.yaml: ${msg}`]
          };
          hostStatusMap.set(id, errStatus);
          renderExecutionRow(errStatus);
        }
      } else {
        validTargetIds.push(id);
      }
    }

    if (registeredAny) {
      await fleet.loadAndSyncServers();
    }

    const latestServers = store.getServers();
    validTargetIds.forEach(id => {
      const srv = latestServers.find(s => s.id === id);
      const t = targetMap.get(id);
      const initStatus: BatchInstallEvent = {
        serverId: id,
        name: srv?.name || t?.name || id,
        host: srv?.connection?.ssh?.host || srv?.host || t?.host || id,
        status: 'pending',
        step: 'В очереди',
        logs: []
      };
      hostStatusMap.set(id, initStatus);
      renderExecutionRow(initStatus);
    });

    const totalCount = selectedIds.length;
    let completedCount = 0;

    function updateOverallProgress() {
      completedCount = 0;
      let successCount = 0;
      let errorCount = 0;
      let skippedCount = 0;

      for (const st of hostStatusMap.values()) {
        if (st.status === 'success') {
          completedCount++;
          successCount++;
        } else if (st.status === 'error') {
          completedCount++;
          errorCount++;
        } else if (st.status === 'skipped') {
          completedCount++;
          skippedCount++;
        }
      }

      const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
      progressCtrl.update({
        value: pct,
        valueLabel: `${completedCount} / ${totalCount} (${pct}%) • ✓ ${successCount} | ✗ ${errorCount} | — ${skippedCount}`,
        variant: errorCount > 0 ? 'warning' : 'accent'
      });
    }

    updateOverallProgress();

    if (validTargetIds.length === 0) {
      isRunning = false;
      finishedDone = true;
      runBtnCtrl.setLoading(false);
      runBtnCtrl.setDisabled(false);
      runBtnCtrl.setLabel('Готово (Закрыть)');
      statusHint.textContent = 'Не удалось подготовить ни одного узла для установки';
      return;
    }

    // Connect via SSE GET
    const params = new URLSearchParams();
    params.set('ids', validTargetIds.join(','));
    params.set('port', String(customPort));
    params.set('concurrency', String(concurrency));
    params.set('useSudo', useSudo ? 'true' : 'false');
    params.set('skipHealthy', skipHealthy ? 'true' : 'false');
    params.set('serviceType', serviceType);

    const url = `/api/servers/batch-install/stream?${params.toString()}`;
    batchAbortCtrl = new AbortController();
    let isDone = false;

    function handleProgressEvent(dataStr: string) {
      try {
        const st = JSON.parse(dataStr);
        const current = hostStatusMap.get(st.serverId) || { serverId: st.serverId, status: 'pending' };
        const merged: BatchInstallEvent = Object.assign(current, st);
        hostStatusMap.set(st.serverId, merged);
        renderExecutionRow(merged);
        updateOverallProgress();
      } catch (err) {
        console.warn('[BatchInstall] Error parsing progress event:', err);
      }
    }

    async function handleDoneEvent(dataStr: string) {
      if (isDone) return;
      isDone = true;
      try {
        const summary = JSON.parse(dataStr);
        progressCtrl.update({ value: 100, variant: summary.failed > 0 ? 'warning' : 'success' });
        closeHost.style.display = 'none';
        finishedDone = true;
        runBtnCtrl.setLoading(false);
        runBtnCtrl.setLabel('✓ Готово');
        runBtnCtrl.setDisabled(false);
        statusHint.textContent = `Готово! Успешно: ${summary.success}, Ошибок: ${summary.failed}, Пропущено: ${summary.skipped}`;
        showToast(
          `Массовая установка завершена! Успешно: ${summary.success}, Ошибок: ${summary.failed}`,
          summary.failed > 0 ? 'warning' : 'success'
        );
      } catch (_) {
        showToast('Массовая установка завершена!', 'success');
      }
      if (batchAbortCtrl) {
        try {
          batchAbortCtrl.abort();
        } catch (_) {}
        batchAbortCtrl = null;
      }
      isRunning = false;
      await fleet.loadAndSyncServers();
    }

    function handleStreamError() {
      if (isDone) return;
      if (batchAbortCtrl) {
        try {
          batchAbortCtrl.abort();
        } catch (_) {}
        batchAbortCtrl = null;
      }
      isRunning = false;
      closeHost.style.display = 'none';
      finishedDone = true;
      runBtnCtrl.setLoading(false);
      runBtnCtrl.setLabel('Закрыть');
      runBtnCtrl.setDisabled(false);
      statusHint.textContent = 'Связь с сервером завершена.';
      fleet.loadAndSyncServers();
    }

    // Stream with X-ConfigStudio-Web header
    (async () => {
      try {
        const streamRes = await openBatchInstallStream(url, batchAbortCtrl?.signal);
        if (!streamRes.body) throw new Error('ReadableStream not available');

        const reader = streamRes.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let currentEvent = 'message';
        let currentData = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) {
              if (currentData) {
                if (currentEvent === 'progress') handleProgressEvent(currentData);
                else if (currentEvent === 'done') await handleDoneEvent(currentData);
                currentEvent = 'message';
                currentData = '';
              }
              continue;
            }
            if (trimmed.startsWith('event:')) {
              currentEvent = trimmed.slice(6).trim();
            } else if (trimmed.startsWith('data:')) {
              currentData += (currentData ? '\n' : '') + trimmed.slice(5).trim();
            }
          }
        }
        if (currentData) {
          if (currentEvent === 'progress') handleProgressEvent(currentData);
          else if (currentEvent === 'done') await handleDoneEvent(currentData);
        }
        if (!isDone) {
          handleStreamError();
        }
      } catch (err) {
        if (!isDone && !batchAbortCtrl?.signal.aborted) {
          console.warn('[BatchInstall] Stream error:', err);
          handleStreamError();
        }
      }
    })();
  }
}
