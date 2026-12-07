import { getCS } from '@config-studio/plugin-sdk';
import { ServerNode } from '../types';
import { store } from '../state';
import { fleet } from '../fleet';
import { deleteServer, uninstallAgent } from '../api';
import { escapeHtml, showToast } from './domUtils';

/**
 * Unified Server Deletion & Agent Uninstallation Modal
 */
export function openDeleteServerModal(srv: ServerNode, onDeleted?: () => void): void {
  const cs = getCS();
  if (!cs?.ui || !srv || srv.id === 'localhost') return;

  const hasAgent = Boolean(srv.connection?.agent?.enabled);
  const hasSecret = Boolean(
    hasAgent || srv.connection?.agent?.vaultSecret || srv.connection?.agent?.secretRef
  );
  const hasSSH = Boolean(
    srv.connection?.ssh?.enabled || srv.connection?.ssh?.host || srv.host || srv.sshHostRef
  );

  let uninstallAgentChecked = false;
  let removeConfigChecked = false;
  let useSudoChecked = true;
  let deleteSecretChecked = true;
  let forceDeleteOnError = false;

  const controllers: Array<{ destroy?: () => void }> = [];
  let errorCallout: { destroy?: () => void } | null = null;

  const modalCtrl = cs.ui.renderModal({
    title: `Удаление узла: ${srv.name || srv.id}`,
    size: 'md',
    height: 'auto',
    showFooter: true,
    footerJustify: 'end',
    onClose: () => {
      errorCallout?.destroy?.();
      errorCallout = null;
      while (controllers.length > 0) {
        try {
          controllers.pop()?.destroy?.();
        } catch (_) {}
      }
    }
  });

  const modal = modalCtrl.bodyEl;
  modal.style.cssText = 'padding:18px 20px;display:flex;flex-direction:column;gap:14px;';

  const methodHint = hasSSH ? 'по SSH' : 'через REST API агента';
  modal.innerHTML = `
    <div style="font-size:12.5px;line-height:1.5;color:var(--cs-srv-text-primary);">
      Удалить узел <b>${escapeHtml(srv.name || srv.id)}</b> (<span style="font-family:monospace;">${escapeHtml(srv.id)}</span>) из инвентаря флота (<code>servers.yaml</code>)?
      <div style="margin-top:4px;font-size:11.5px;color:var(--cs-srv-text-muted);">
        Базовый SSH-хост в хранилище ядра (<code>/api/hosts</code>) сохранится.
      </div>
    </div>

    ${
      hasAgent
        ? `
      <div style="background:var(--cs-srv-bg-subtle);border:1px solid var(--cs-srv-border);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;">
        <div id="cs-del-uninstall-host"></div>
        <div id="cs-del-uninstall-sub" style="display:none;padding-left:22px;flex-direction:column;gap:8px;border-left:2px solid var(--cs-srv-border);margin-left:6px;">
          <div id="cs-del-remove-cfg-host"></div>
          ${hasSSH ? `<div id="cs-del-sudo-host"></div>` : ''}
        </div>
      </div>
    `
        : ''
    }

    ${
      hasSecret
        ? `<div id="cs-del-secret-host"></div>`
        : ''
    }

    <div id="cs-del-error-callout"></div>
    <div id="cs-del-manual-cmd-box" style="display:none;background:rgba(0,0,0,0.25);border:1px solid var(--cs-srv-border);border-radius:8px;padding:10px;font-size:11px;">
      <div style="color:var(--cs-srv-text-muted);margin-bottom:4px;">Выполните вручную на сервере:</div>
      <code id="cs-del-manual-cmd" style="display:block;font-family:monospace;color:var(--cs-srv-accent);word-break:break-all;user-select:all;"></code>
    </div>
  `;

  modalCtrl.footerEl.innerHTML = `
    <div style="display:flex;justify-content:flex-end;gap:8px;width:100%;">
      <div id="cs-del-cancel-host"></div>
      <div id="cs-del-force-host" style="display:none;"></div>
      <div id="cs-del-confirm-host"></div>
    </div>
  `;

  if (hasAgent) {
    const subBox = modal.querySelector('#cs-del-uninstall-sub') as HTMLElement | null;
    controllers.push(
      cs.ui.renderCheckbox(modal.querySelector('#cs-del-uninstall-host') as HTMLElement, {
        checked: uninstallAgentChecked,
        label: `Удалить Remote Agent с сервера (${methodHint})`,
        size: 'sm',
        onChange: (val: boolean) => {
          uninstallAgentChecked = val;
          if (subBox) subBox.style.display = val ? 'flex' : 'none';
        }
      }),
      cs.ui.renderCheckbox(modal.querySelector('#cs-del-remove-cfg-host') as HTMLElement, {
        checked: removeConfigChecked,
        label: 'Также удалить файл конфигурации (/etc/config-studio/agent.yaml)',
        size: 'sm',
        onChange: (val: boolean) => {
          removeConfigChecked = val;
        }
      })
    );
    if (hasSSH) {
      const sudoHost = modal.querySelector('#cs-del-sudo-host') as HTMLElement | null;
      if (sudoHost) {
        controllers.push(
          cs.ui.renderCheckbox(sudoHost, {
            checked: useSudoChecked,
            label: 'Использовать sudo',
            size: 'sm',
            onChange: (val: boolean) => {
              useSudoChecked = val;
            }
          })
        );
      }
    }
  }

  if (hasSecret) {
    const secHost = modal.querySelector('#cs-del-secret-host') as HTMLElement | null;
    if (secHost) {
      controllers.push(
        cs.ui.renderCheckbox(secHost, {
          checked: deleteSecretChecked,
          label: 'Удалить секрет авторизации из Core Vault',
          size: 'sm',
          onChange: (val: boolean) => {
            deleteSecretChecked = val;
          }
        })
      );
    }
  }

  const cancelBtnCtrl = cs.ui.renderButton(
    modalCtrl.footerEl.querySelector('#cs-del-cancel-host') as HTMLElement,
    {
      label: 'Отмена',
      variant: 'secondary',
      size: 'sm',
      onClick: () => modalCtrl.close()
    }
  );

  const forceHost = modalCtrl.footerEl.querySelector('#cs-del-force-host') as HTMLElement;
  const forceBtnCtrl = cs.ui.renderButton(forceHost, {
    label: 'Всё равно удалить из флота',
    variant: 'danger',
    size: 'sm',
    onClick: async () => {
      forceDeleteOnError = true;
      await performFleetDelete();
    }
  });

  const confirmBtnCtrl = cs.ui.renderButton(
    modalCtrl.footerEl.querySelector('#cs-del-confirm-host') as HTMLElement,
    {
      label: 'Удалить',
      variant: 'danger',
      size: 'sm',
      onClick: () => void handleDeleteClick()
    }
  );
  controllers.push(cancelBtnCtrl, forceBtnCtrl, confirmBtnCtrl);

  async function performFleetDelete() {
    confirmBtnCtrl.setDisabled(true);
    confirmBtnCtrl.setLoading(true);
    forceBtnCtrl.setDisabled(true);
    try {
      await deleteServer(srv.id, { deleteSecret: deleteSecretChecked });
      showToast(`Узел ${srv.name || srv.id} удалён`, 'info');
      if (store.getActiveServerId() === srv.id) {
        fleet.selectServer({ id: 'localhost', name: 'Localhost' });
      }
      modalCtrl.close();
      await fleet.loadAndSyncServers();
      onDeleted?.();
    } catch (err: any) {
      const msg = err?.message || String(err);
      showToast(`Ошибка удаления: ${msg}`, 'error');
      confirmBtnCtrl.setDisabled(false);
      confirmBtnCtrl.setLoading(false);
      if (forceDeleteOnError) forceBtnCtrl.setDisabled(false);
    }
  }

  async function handleDeleteClick() {
    confirmBtnCtrl.setDisabled(true);
    confirmBtnCtrl.setLoading(true);
    errorCallout?.destroy?.();
    errorCallout = null;
    const manualBox = modal.querySelector('#cs-del-manual-cmd-box') as HTMLElement | null;
    if (manualBox) manualBox.style.display = 'none';

    if (hasAgent && uninstallAgentChecked) {
      try {
        const res = await uninstallAgent(srv.id, {
          useSudo: useSudoChecked,
          removeConfig: removeConfigChecked
        });
        if (!res.success) {
          const calloutHost = modal.querySelector('#cs-del-error-callout') as HTMLElement | null;
          if (calloutHost) {
            errorCallout =
              cs!.ui!.renderCallout(calloutHost, {
                variant: 'error',
                message: res.error || 'Не удалось удалить Remote Agent с сервера'
              }) || null;
          }
          if (res.manualCmd && manualBox) {
            const cmdEl = modal.querySelector('#cs-del-manual-cmd') as HTMLElement | null;
            if (cmdEl) cmdEl.textContent = res.manualCmd;
            manualBox.style.display = 'block';
          }
          forceHost.style.display = 'block';
          confirmBtnCtrl.setLoading(false);
          confirmBtnCtrl.setDisabled(false);
          return;
        }
        showToast(`Remote Agent удалён с ${srv.name || srv.id}`, 'success');
      } catch (err: any) {
        const msg = err?.message || String(err);
        const calloutHost = modal.querySelector('#cs-del-error-callout') as HTMLElement | null;
        if (calloutHost) {
          errorCallout =
            cs!.ui!.renderCallout(calloutHost, {
              variant: 'error',
              message: `Ошибка деинсталляции агента: ${msg}`
            }) || null;
        }
        forceHost.style.display = 'block';
        confirmBtnCtrl.setLoading(false);
        confirmBtnCtrl.setDisabled(false);
        return;
      }
    }

    await performFleetDelete();
  }
}
