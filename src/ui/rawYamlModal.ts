import { fleet } from '../fleet';
import { ICONS } from '../constants';
import { escapeHtml, showToast } from './domUtils';
import { fetchRawYaml, saveRawYaml } from '../api';

/**
 * Direct servers.yaml Raw Editor
 * Opens a native Monaco Editor tab via ConfigStudio.openCustomTab if supported,
 * or falls back to a clean modal textarea.
 */

export async function openRawYAMLModal(): Promise<void> {
  let rawContent = '';
  try {
    rawContent = await fetchRawYaml();
  } catch (e: any) {
    showToast('Ошибка загрузки servers.yaml: ' + e.message, 'error');
    return;
  }

  if (typeof window !== 'undefined' && window.ConfigStudio && typeof window.ConfigStudio.openCustomTab === 'function') {
    try {
      await window.ConfigStudio.openCustomTab({
        path: 'fleet://servers.yaml',
        name: 'servers.yaml',
        content: rawContent,
        language: 'yaml',
        badge: 'FLEET',
        onSave: async (newContent: string) => {
          await saveRawYaml(newContent);
          showToast('servers.yaml успешно сохранен', 'success');
          await fleet.loadAndSyncServers();
        }
      });
      return;
    } catch (err) {
      console.warn('[servers] openCustomTab failed, falling back to modal:', err);
    }
  }

  const controllers: Array<{ destroy?: () => void }> = [];
  const cleanup = () => {
    while (controllers.length > 0) controllers.pop()?.destroy?.();
  };

  const modalCtrl = window.ConfigStudio!.ui!.renderModal({
    title: 'Редактирование servers.yaml',
    size: 'lg',
    height: 'fixed',
    allowMaximize: true,
    showFooter: true,
    footerJustify: 'end',
    onClose: cleanup
  });

  const modal = modalCtrl.bodyEl;
  modal.style.padding = '16px';
  modal.innerHTML = `<div id="cs-fleet-yaml-host"></div>`;

  const yamlCtrl = window.ConfigStudio!.ui!.renderTextarea(modal.querySelector('#cs-fleet-yaml-host') as HTMLElement, {
    value: rawContent,
    rows: 18,
    className: 'font-mono text-xs'
  });
  controllers.push(yamlCtrl);

  modalCtrl.footerEl.innerHTML = `
    <div style="display:flex;justify-content:flex-end;gap:8px;width:100%;">
      <div id="cs-fleet-yaml-cancel-host"></div>
      <div id="cs-fleet-yaml-save-host"></div>
    </div>
  `;

  function closeModal() {
    modalCtrl.close();
  }

  controllers.push(
    window.ConfigStudio!.ui!.renderButton(modalCtrl.footerEl.querySelector('#cs-fleet-yaml-cancel-host') as HTMLElement, {
      label: 'Отмена',
      variant: 'secondary',
      size: 'sm',
      onClick: closeModal
    }),
    window.ConfigStudio!.ui!.renderButton(modalCtrl.footerEl.querySelector('#cs-fleet-yaml-save-host') as HTMLElement, {
      label: 'Сохранить YAML',
      variant: 'primary',
      size: 'sm',
      onClick: async () => {
        const newYaml = yamlCtrl.getValue();
        try {
          await saveRawYaml(newYaml);
          showToast('servers.yaml обновлен', 'success');
          closeModal();
          await fleet.loadAndSyncServers();
        } catch (err: any) {
          showToast(`Ошибка сохранения YAML: ${err.message}`, 'error');
        }
      }
    })
  );
}
