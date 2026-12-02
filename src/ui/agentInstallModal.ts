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
  let useSudoChecked = true;
  let sudoToggleCtrl: any = null;
  let serviceTypeDropdown: DropdownController | null = null;
  let termScrollCtrl: any = null;

  const modalCtrl = window.ConfigStudio!.ui!.renderModal({
    title: isUpgrade
      ? `1-Click Обновление Remote Agent на ${srv.name}`
      : `1-Click Установка Remote Agent на ${srv.name}`,
    size: 'lg',
    height: 'auto',
    allowMaximize: true,
    showFooter: true,
    footerJustify: 'end',
    onClose: () => {
      try { serviceTypeDropdown?.destroy(); } catch (_) {}
      try { sudoToggleCtrl?.destroy(); } catch (_) {}
      try { termScrollCtrl?.destroy(); } catch (_) {}
    }
  });

  const modal = modalCtrl.bodyEl;
  modal.style.padding = '16px 20px';
  modal.innerHTML = `
      <div style="background:var(--cs-srv-bg-subtle);border:1px solid var(--cs-srv-border);border-radius:10px;padding:14px;margin-bottom:14px;font-size:12px;color:var(--cs-srv-text-primary);">
        ${
          isUpgrade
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

      <div class="cs-fleet-form-grid" style="margin-bottom:12px;">
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">Порт агента</label>
          <input type="number" id="cs-install-port" class="cs-fleet-form-input" value="${srv.connection?.agent?.port || 8085}" />
        </div>
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">Система инициализации</label>
          <div id="cs-install-service-type-container"></div>
        </div>
      </div>

      <div id="cs-install-sudo-host" style="margin-bottom:10px;"></div>

      <div style="margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.02);border:1px solid var(--cs-srv-border);border-radius:8px;padding:8px 12px;font-size:11.5px;">
        <span style="color:var(--cs-srv-text-muted);">Агент уже запущен или нет прямого SSH-доступа?</span>
        <button type="button" id="cs-install-manual-btn" style="background:none;border:none;color:#38bdf8;cursor:pointer;padding:0;text-decoration:underline;font-size:11.5px;display:inline-flex;align-items:center;gap:4px;">
          <span>Ручная настройка (IP, порт, TOTP) →</span>
        </button>
      </div>

      <!-- Terminal Logs Window -->
      <div id="cs-install-terminal-host" style="background:var(--cs-srv-bg-base);border:1px solid var(--cs-srv-border);border-radius:8px;"></div>
  `;

  modalCtrl.footerEl.innerHTML = `
    <div style="display:flex;justify-content:flex-end;gap:8px;width:100%;">
      <button class="cs-fleet-btn-secondary" id="cs-install-cancel-btn">Закрыть</button>
      <button class="cs-fleet-btn-primary" id="cs-install-run-btn" style="display:inline-flex;align-items:center;gap:6px;">
        ${ICONS.agent} <span>${isUpgrade ? 'Обновить агент' : 'Начать установку'}</span>
      </button>
    </div>
  `;

  sudoToggleCtrl = window.ConfigStudio!.ui!.renderToggle(modal.querySelector('#cs-install-sudo-host') as HTMLElement, {
    checked: useSudoChecked,
    label: 'Использовать sudo для привилегированных команд',
    size: 'sm',
    onChange: (val: boolean) => { useSudoChecked = val; }
  });

  const serviceTypeContainer = modal.querySelector('#cs-install-service-type-container') as HTMLElement;
  if (serviceTypeContainer) {
    const svcOptions = [
      { value: 'auto', label: 'Автоопределение (systemd / OpenRC)', subtitle: 'Автоматический выбор', badge: 'AUTO', badgeColor: 'blue' },
      { value: 'systemd', label: 'systemd (/etc/systemd/system)', subtitle: 'Debian, Ubuntu, RHEL, CentOS, Fedora', badge: 'LINUX', badgeColor: 'purple' },
      { value: 'openrc', label: 'OpenRC (/etc/init.d)', subtitle: 'Alpine Linux, Gentoo', badge: 'ALPINE', badgeColor: 'green' },
      { value: 'none', label: 'Без службы (nohup фоновый процесс)', subtitle: 'Временный запуск без автозагрузки', badge: 'NOHUP', badgeColor: 'amber' }
    ];

    serviceTypeDropdown = window.ConfigStudio!.ui!.renderDropdown(serviceTypeContainer, {
      options: svcOptions,
      value: 'auto',
      placeholder: 'Выберите тип службы...'
    });
  }

  function closeModal() {
    modalCtrl.close();
  }

  modalCtrl.footerEl.querySelector('#cs-install-cancel-btn')?.addEventListener('click', closeModal);
  modal.querySelector('#cs-install-manual-btn')?.addEventListener('click', () => {
    closeModal();
    openManualAgentModal(srv);
  });

  const runBtn = modalCtrl.footerEl.querySelector('#cs-install-run-btn') as HTMLButtonElement;
  const termHost = modal.querySelector('#cs-install-terminal-host') as HTMLElement;
  termScrollCtrl = window.ConfigStudio!.ui!.renderScrollArea(termHost, {
    orientation: 'vertical',
    minHeight: '160px',
    maxHeight: '220px'
  });
  const termEl = termScrollCtrl.contentEl as HTMLElement;
  termEl.style.cssText = 'padding:12px;font-family:monospace;font-size:11px;display:flex;flex-direction:column;gap:4px;color:var(--cs-srv-accent);';
  termEl.innerHTML = `<div style="color:var(--cs-srv-text-muted);">${
    isUpgrade ? '[Готов к обновлению] Нажмите «Обновить агент»...' : '[Готов к установке] Нажмите «Начать установку»...'
  }</div>`;
  const portInput = modal.querySelector('#cs-install-port') as HTMLInputElement;

  runBtn?.addEventListener('click', async () => {
    const customPort = parseInt(portInput.value, 10) || 8085;
    const useSudo = useSudoChecked;
    const serviceType = (serviceTypeDropdown?.getValue?.() as string) || 'auto';

    runBtn.disabled = true;
    runBtn.innerHTML = `<span>⏳ ${isUpgrade ? 'Обновление...' : 'Установка...'}</span>`;
    termEl.innerHTML = `<div style="color:#e2e8f0;">[1/6] Запуск процесса ${isUpgrade ? 'обновления' : 'развертывания'} на ${escapeHtml(
      srv.connection?.ssh?.host || srv.host || ''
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
        runBtn.innerHTML = `<span>Готово</span>`;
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
      runBtn.disabled = false;
      runBtn.innerHTML = `<span>Повторить</span>`;
      showToast(`Ошибка: ${err.message}`, 'error');
    }
  });

}
