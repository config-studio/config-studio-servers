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

  const modalCtrl = window.ConfigStudio!.ui!.renderModal({
    title: 'Редактирование servers.yaml',
    size: 'lg',
    height: 'fixed',
    allowMaximize: true,
    showFooter: true,
    footerJustify: 'end'
  });

  const modal = modalCtrl.bodyEl;
  modal.style.padding = '16px';
  modal.innerHTML = `
      <textarea id="cs-fleet-yaml-textarea" class="cs-fleet-form-textarea" rows="18" style="font-family:monospace;font-size:12px;background:var(--cs-srv-bg-base);color:var(--cs-srv-text-primary);">${escapeHtml(
        rawContent
      )}</textarea>
  `;

  modalCtrl.footerEl.innerHTML = `
    <div style="display:flex;justify-content:flex-end;gap:8px;width:100%;">
      <button class="cs-fleet-btn-secondary" id="cs-fleet-yaml-cancel">Отмена</button>
      <button class="cs-fleet-btn-primary" id="cs-fleet-yaml-save">Сохранить YAML</button>
    </div>
  `;

  function closeModal() {
    modalCtrl.close();
  }
  modalCtrl.footerEl.querySelector('#cs-fleet-yaml-cancel')?.addEventListener('click', closeModal);

  modalCtrl.footerEl.querySelector('#cs-fleet-yaml-save')?.addEventListener('click', async () => {
    const newYaml = (modal.querySelector('#cs-fleet-yaml-textarea') as HTMLTextAreaElement).value;
    try {
      await saveRawYaml(newYaml);
      showToast('servers.yaml обновлен', 'success');
      closeModal();
      await fleet.loadAndSyncServers();
    } catch (err: any) {
      showToast(`Ошибка сохранения YAML: ${err.message}`, 'error');
    }
  });
}
