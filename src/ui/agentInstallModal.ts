import { getCS } from '@config-studio/plugin-sdk';
import { ServerNode, DropdownController } from '../types';
import { fleet } from '../fleet';
import { ICONS } from '../constants';
import { escapeHtml, showToast } from './domUtils';
import { installAgent } from '../api';
import { openManualAgentModal } from './manualAgentModal';

/**
 * 1-Click Remote Agent Installer / Upgrader Dialog
 */

export function openInstallAgentDialog(srv: ServerNode, isUpgrade: boolean = false): void {
  const cs = getCS();
  if (!cs?.ui) return;

  const hasSSH = Boolean(srv.connection?.ssh?.enabled || srv.connection?.ssh?.host || srv.host || srv.sshHostRef);
  const isRestUpgrade = isUpgrade && !hasSSH;
  const agentTargetLabel = srv.connection?.agent?.url || srv.connection?.agent?.host || srv.id;

  let useSudoChecked = !isRestUpgrade;
  const controllers: Array<{ destroy?: () => void }> = [];
  let serviceTypeDropdown: DropdownController | null = null;

  const modalCtrl = cs.ui.renderModal({
    title: isUpgrade
      ? `1-Click Обновление Remote Agent на ${srv.name}`
      : `1-Click Установка Remote Agent на ${srv.name}`,
    size: 'lg',
    height: 'auto',
    allowMaximize: true,
    showFooter: true,
    footerJustify: 'end',
    onClose: () => {
      while (controllers.length > 0) {
        try { controllers.pop()?.destroy?.(); } catch (_) {}
      }
    }
  });

  const modal = modalCtrl.bodyEl;
  modal.style.padding = '16px 20px';
  modal.innerHTML = `
      <div style="background:var(--cs-srv-bg-subtle);border:1px solid var(--cs-srv-border);border-radius:10px;padding:14px;margin-bottom:14px;font-size:12px;color:var(--cs-srv-text-primary);">
        ${
          isRestUpgrade
            ? `
          <div><b>Режим:</b> <span style="font-family:monospace;color:var(--cs-srv-accent);">Атомарное обновление через REST API (TOTP)</span></div>
          <div style="margin-top:4px;color:var(--cs-srv-text-muted);">Config Studio загрузит актуальный бинарник прямо на агент <span style="font-family:monospace;color:var(--cs-srv-accent);">${escapeHtml(
            agentTargetLabel
          )}</span> через защищённый endpoint <code>/api/agent/upgrade</code>, проверит SHA-256 и выполнит перезапуск без SSH.</div>
        `
            : isUpgrade
              ? `
          <div><b>Режим:</b> <span style="font-family:monospace;color:var(--cs-srv-accent);">Атомарное обновление бинарника (Upgrade)</span></div>
          <div style="margin-top:4px;color:var(--cs-srv-text-muted);">Config Studio подключится по SSH к <span style="font-family:monospace;color:var(--cs-srv-accent);">${escapeHtml(
            srv.connection?.ssh?.user || srv.user || 'root'
          )}@${escapeHtml(srv.connection?.ssh?.host || srv.host || '')}:${srv.connection?.ssh?.port || srv.port || 22}</span>, создаст резервную копию бинарника (.bak), установит новую версию, сохранит текущие ключи TOTP/Vault и перезапустит службу агента.</div>
        `
              : `
          <div><b>Целевой SSH сервер:</b> <span style="font-family:monospace;color:var(--cs-srv-accent);">${escapeHtml(
            srv.connection?.ssh?.user || srv.user || 'root'
          )}@${escapeHtml(srv.connection?.ssh?.host || srv.host || '')}:${srv.connection?.ssh?.port || srv.port || 22}</span></div>
          <div style="margin-top:4px;color:var(--cs-srv-text-muted);">Config Studio автоматически подключится по SSH, определит архитектуру (Linux x86_64/arm64), скопирует бинарник по SFTP, зарегистрирует и запустит службу демона (systemd/OpenRC) и переведет узел в гибридный режим.</div>
        `
        }
      </div>

      <div id="cs-install-form-grid" class="cs-fleet-form-grid" style="margin-bottom:12px;${isRestUpgrade ? 'display:none;' : ''}">
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">Порт агента</label>
          <div id="cs-install-port-host"></div>
        </div>
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">Система инициализации</label>
          <div id="cs-install-service-type-container"></div>
        </div>
      </div>

      <div id="cs-install-sudo-host" style="margin-bottom:10px;${isRestUpgrade ? 'display:none;' : ''}"></div>

      <div id="cs-install-manual-row" style="margin-bottom:12px;${isRestUpgrade ? 'display:none;' : 'display:flex;'}align-items:center;justify-content:space-between;background:rgba(255,255,255,0.02);border:1px solid var(--cs-srv-border);border-radius:8px;padding:8px 12px;font-size:11.5px;">
        <span style="color:var(--cs-srv-text-muted);">Агент уже запущен или нет прямого SSH-доступа?</span>
        <div id="cs-install-manual-host"></div>
      </div>

      <!-- Terminal Logs Window -->
      <div id="cs-install-terminal-host" style="background:var(--cs-srv-bg-base);border:1px solid var(--cs-srv-border);border-radius:8px;"></div>
  `;

  modalCtrl.footerEl.innerHTML = `
    <div style="display:flex;justify-content:flex-end;gap:8px;width:100%;">
      <div id="cs-install-cancel-host"></div>
      <div id="cs-install-run-host"></div>
    </div>
  `;

  const portCtrl = cs.ui.renderInput(modal.querySelector('#cs-install-port-host') as HTMLElement, {
    id: 'cs-install-port',
    type: 'number',
    value: String(srv.connection?.agent?.port || 8085)
  });
  const sudoToggleCtrl = cs.ui.renderToggle(modal.querySelector('#cs-install-sudo-host') as HTMLElement, {
    checked: useSudoChecked,
    label: 'Использовать sudo для привилегированных команд',
    size: 'sm',
    onChange: (val: boolean) => { useSudoChecked = val; }
  });
  controllers.push(portCtrl, sudoToggleCtrl);

  const serviceTypeContainer = modal.querySelector('#cs-install-service-type-container') as HTMLElement;
  if (serviceTypeContainer) {
    const svcOptions = [
      { value: 'auto', label: 'Автоопределение (systemd / OpenRC)', subtitle: 'Автоматический выбор', badge: 'AUTO', badgeColor: 'blue' },
      { value: 'systemd', label: 'systemd (/etc/systemd/system)', subtitle: 'Debian, Ubuntu, RHEL, CentOS, Fedora', badge: 'LINUX', badgeColor: 'purple' },
      { value: 'openrc', label: 'OpenRC (/etc/init.d)', subtitle: 'Alpine Linux, Gentoo', badge: 'ALPINE', badgeColor: 'green' },
      { value: 'none', label: 'Без службы (nohup фоновый процесс)', subtitle: 'Временный запуск без автозагрузки', badge: 'NOHUP', badgeColor: 'amber' }
    ];

    serviceTypeDropdown = cs.ui.renderDropdown(serviceTypeContainer, {
      options: svcOptions,
      value: 'auto',
      placeholder: 'Выберите тип службы...'
    });
    controllers.push(serviceTypeDropdown);
  }

  function closeModal() {
    modalCtrl.close();
  }

  const manualBtnCtrl = cs.ui.renderButton(modal.querySelector('#cs-install-manual-host') as HTMLElement, {
    label: 'Ручная настройка (IP, порт, TOTP) →',
    variant: 'ghost',
    size: 'xs',
    onClick: () => {
      closeModal();
      void openManualAgentModal(srv).catch((err: any) => {
        showToast(`Ошибка открытия ручной настройки: ${err?.message || err}`, 'error');
      });
    }
  });
  const cancelBtnCtrl = cs.ui.renderButton(modalCtrl.footerEl.querySelector('#cs-install-cancel-host') as HTMLElement, {
    label: 'Закрыть',
    variant: 'secondary',
    size: 'sm',
    onClick: closeModal
  });
  const termHost = modal.querySelector('#cs-install-terminal-host') as HTMLElement;
  const termScrollCtrl = cs.ui.renderScrollArea(termHost, {
    orientation: 'vertical',
    minHeight: '160px',
    maxHeight: '220px'
  });
  const termEl = termScrollCtrl.contentEl as HTMLElement;
  termEl.style.cssText = 'padding:12px;font-family:monospace;font-size:11px;display:flex;flex-direction:column;gap:4px;color:var(--cs-srv-accent);';
  termEl.innerHTML = `<div style="color:var(--cs-srv-text-muted);">${
    isUpgrade ? '[Готов к обновлению] Нажмите «Обновить агент»...' : '[Готов к установке] Нажмите «Начать установку»...'
  }</div>`;

  const runBtnCtrl = cs.ui.renderButton(modalCtrl.footerEl.querySelector('#cs-install-run-host') as HTMLElement, {
    label: isUpgrade ? 'Обновить агент' : 'Начать установку',
    iconHtml: ICONS.agent,
    variant: 'primary',
    size: 'sm',
    onClick: async () => {
      const customPort = parseInt(portCtrl.getValue(), 10) || 8085;
      const useSudo = useSudoChecked;
      const serviceType = String(serviceTypeDropdown?.getValue?.() || 'auto');

      runBtnCtrl.setDisabled(true);
      runBtnCtrl.setLoading(true);
      runBtnCtrl.setLabel(isUpgrade ? 'Обновление...' : 'Установка...');
      termEl.innerHTML = `<div style="color:#e2e8f0;">[1/6] Запуск процесса ${isUpgrade ? 'обновления' : 'развертывания'} на ${escapeHtml(
        isRestUpgrade ? agentTargetLabel : (srv.connection?.ssh?.host || srv.host || '')
      )}...</div>`;

      try {
        const res = await installAgent(srv.id, {
          port: customPort,
          useSudo: useSudo,
          serviceType: serviceType,
          upgradeOnly: isUpgrade
        });

        if (res.logs && res.logs.length > 0) {
          termEl.innerHTML = res.logs
            .map((line: string) => {
              const isSuccess = line.startsWith('✓');
              const isErr = line.toLowerCase().includes('ошибка') || line.toLowerCase().includes('error');
              const color = isSuccess ? '#34d399' : isErr ? '#f87171' : '#a5f3fc';
              return `<div style="color:${color};margin-bottom:2px;">${escapeHtml(line)}</div>`;
            })
            .join('');
        }

        if (res.success) {
          termEl.innerHTML += `<div style="color:#10b981;font-weight:700;margin-top:6px;">Успешно! Демон активен на ${escapeHtml(
            res.agentUrl
          )}. ${isUpgrade ? 'Агент успешно обновлен!' : 'Узел переведен в гибридный режим!'}</div>`;
          runBtnCtrl.setLoading(false);
          runBtnCtrl.setLabel('Готово');
          showToast(
            isUpgrade ? `Агент на ${srv.name} успешно обновлен!` : `Агент успешно установлен на ${srv.name}!`,
            'success'
          );
          await fleet.loadAndSyncServers();
          setTimeout(closeModal, 1800);
        } else {
          throw new Error(res.error || 'Сбой установки агента');
        }
      } catch (err: any) {
        termEl.innerHTML += `<div style="color:#ef4444;font-weight:700;margin-top:6px;">Ошибка: ${escapeHtml(err.message)}</div>`;
        runBtnCtrl.setLoading(false);
        runBtnCtrl.setDisabled(false);
        runBtnCtrl.setLabel('Повторить');
        showToast(`Ошибка: ${err.message}`, 'error');
      }
    }
  });
  controllers.push(manualBtnCtrl, cancelBtnCtrl, termScrollCtrl, runBtnCtrl);
}
