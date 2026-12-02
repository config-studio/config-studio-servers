import { getCS, type VanillaButtonController, type VanillaInputController } from '@config-studio/plugin-sdk';
import { DropdownController, DropdownOption } from '../types';
import { store } from '../state';
import { ICONS } from '../constants';
import { escapeHtml, showToast } from './domUtils';
import { getAgentAuthToken } from '../crypto';
import { apiFetch } from '../api';

/**
 * Context Menu: Send File to Fleet Node Modal
 * Provides target node selection, interactive directory browsing, and file transmission.
 */

export async function openSendToFleetModal(filename: string, fileContent: string): Promise<void> {
  const cs = getCS();
  if (!cs?.ui) return;

  const servers = store.getServers();

  const targetOptions: DropdownOption[] = servers.map(s => {
    const isLocal = s.id === 'localhost';
    const hasAgent = Boolean(s.connection?.agent?.enabled);
    const hasSSH = Boolean(s.connection?.ssh?.enabled || s.host);
    let badge = 'LOCAL';
    let badgeColor = 'blue';
    if (!isLocal) {
      if (hasAgent && hasSSH) {
        badge = 'AGENT + SSH';
        badgeColor = 'green';
      } else if (hasAgent) {
        badge = 'AGENT';
        badgeColor = 'green';
      } else if (hasSSH) {
        badge = 'SSH';
        badgeColor = 'purple';
      }
    }
    const ping = store.getPingData(s.id);
    return {
      value: s.id,
      label: s.name,
      subtitle: isLocal ? 'Локальный хост' : s.connection?.ssh?.host || s.connection?.agent?.url || s.host || s.id,
      badge,
      badgeColor,
      statusDot: ping?.status === 'online' ? 'online' : 'offline',
      server: s
    };
  });

  let selectedTargetId = String(targetOptions[0]?.value || 'localhost');
  const controllers: Array<{ destroy?: () => void }> = [];

  const modalCtrl = cs.ui.renderModal({
    title: 'Отправить файл на узел флота',
    size: 'md',
    showFooter: true,
    footerJustify: 'end',
    onClose: () => {
      while (controllers.length > 0) {
        try { controllers.pop()?.destroy?.(); } catch (_) {}
      }
    }
  });

  const modal = modalCtrl.bodyEl;
  modal.style.cssText = 'padding:20px;display:flex;flex-direction:column;gap:14px;';
  modal.innerHTML = `
      <div class="cs-fleet-form-group">
        <label class="cs-fleet-form-label">Файл для отправки</label>
        <div id="fleet-send-filename-host"></div>
      </div>

      <div class="cs-fleet-form-group">
        <label class="cs-fleet-form-label">Целевой узел назначения</label>
        <div id="fleet-send-target-container"></div>
      </div>

      <div class="cs-fleet-form-group">
        <label class="cs-fleet-form-label" id="fleet-send-dest-dir-label">Рабочая папка назначения</label>
        <div style="display:flex;gap:8px;align-items:center;">
          <div id="fleet-send-dest-dir-host" style="flex:1;"></div>
          <div id="fleet-send-browse-host"></div>
        </div>
        <div id="fleet-send-folder-picker" style="display:none;" class="cs-remote-folder-picker">
          <div id="fleet-send-picker-crumbs" class="cs-remote-breadcrumbs"></div>
          <div id="fleet-send-picker-items-scroll"></div>
        </div>
      </div>

      <div class="cs-fleet-form-group">
        <label class="cs-fleet-form-label">Имя файла на целевом узле</label>
        <div id="fleet-send-dest-filename-host"></div>
      </div>
  `;

  modalCtrl.footerEl.innerHTML = `
    <div style="display:flex;justify-content:flex-end;gap:8px;width:100%;">
      <div id="fleet-send-cancel-host"></div>
      <div id="fleet-send-submit-host"></div>
    </div>
  `;

  const closeModal = () => {
    modalCtrl.close();
  };

  const targetContainer = modal.querySelector('#fleet-send-target-container') as HTMLElement;
  const destDirLabel = modal.querySelector('#fleet-send-dest-dir-label') as HTMLElement;
  const pickerContainer = modal.querySelector('#fleet-send-folder-picker') as HTMLElement;
  const pickerCrumbs = modal.querySelector('#fleet-send-picker-crumbs') as HTMLElement;
  const pickerScrollCtrl = cs.ui.renderScrollArea(modal.querySelector('#fleet-send-picker-items-scroll') as HTMLElement, {
    orientation: 'vertical',
    maxHeight: '140px'
  });
  controllers.push(pickerScrollCtrl);
  const pickerItems = pickerScrollCtrl.contentEl as HTMLElement;
  pickerItems.style.cssText = 'display:flex;flex-direction:column;gap:2px;';

  const fileCtrl = cs.ui.renderInput(modal.querySelector('#fleet-send-filename-host') as HTMLElement, {
    value: filename,
    readOnly: true,
    disabled: true
  });
  const destDirCtrl: VanillaInputController = cs.ui.renderInput(modal.querySelector('#fleet-send-dest-dir-host') as HTMLElement, {
    id: 'fleet-send-dest-dir',
    value: '/opt/test',
    placeholder: '/opt/test'
  });
  const destFilenameCtrl: VanillaInputController = cs.ui.renderInput(modal.querySelector('#fleet-send-dest-filename-host') as HTMLElement, {
    id: 'fleet-send-dest-filename',
    value: filename
  });
  controllers.push(fileCtrl, destDirCtrl, destFilenameCtrl);

  let pickerActive = false;
  const browseBtnCtrl: VanillaButtonController = cs.ui.renderButton(modal.querySelector('#fleet-send-browse-host') as HTMLElement, {
    label: 'Обзор...',
    iconHtml: ICONS.folder,
    variant: 'secondary',
    size: 'sm',
    onClick: () => {
      pickerActive = !pickerActive;
      pickerContainer.style.display = pickerActive ? 'flex' : 'none';
      if (pickerActive) {
        loadFolderPicker(destDirCtrl.getValue() || (selectedTargetId === 'localhost' ? '' : '/'));
      }
    }
  });
  const cancelBtnCtrl = cs.ui.renderButton(modalCtrl.footerEl.querySelector('#fleet-send-cancel-host') as HTMLElement, {
    label: 'Отмена',
    variant: 'secondary',
    size: 'sm',
    onClick: closeModal
  });
  controllers.push(browseBtnCtrl, cancelBtnCtrl);

  function updateTargetDirState(srvId: string) {
    selectedTargetId = srvId;
    const srv = servers.find(s => s.id === srvId);
    const destDirNative = modal.querySelector('#fleet-send-dest-dir') as HTMLInputElement | null;
    if (srvId === 'localhost') {
      destDirLabel.textContent = 'Рабочая папка на хосте (Localhost)';
      if (destDirNative) destDirNative.placeholder = 'Корень рабочей области (или подпапка)';
      destDirCtrl.setValue((typeof localStorage !== 'undefined' && localStorage.getItem('cs_last_dir_local')) || '');
    } else {
      destDirLabel.textContent = `Рабочая папка на ${srv?.name || srvId}`;
      if (destDirNative) destDirNative.placeholder = '/opt/test';
      destDirCtrl.setValue((typeof localStorage !== 'undefined' && localStorage.getItem(`cs_last_dir_${srvId}`)) || '/opt/test');
    }
    if (pickerActive) {
      loadFolderPicker(destDirCtrl.getValue() || (srvId === 'localhost' ? '' : '/'));
    }
  }

  let targetDropdownCtrl: DropdownController | null = null;
  if (targetContainer) {
    targetDropdownCtrl = cs.ui.renderDropdown(targetContainer, {
      options: targetOptions,
      value: selectedTargetId,
      placeholder: 'Выберите целевой узел...',
      searchable: targetOptions.length > 5,
      searchPlaceholder: 'Поиск узла...',
      onChange: (val: any) => updateTargetDirState(String(val))
    });
    controllers.push(targetDropdownCtrl);
  }

  async function loadFolderPicker(dirPath: string) {
    pickerItems.innerHTML = '<div style="color:#8b949e;padding:6px;font-size:11px;">⏳ Чтение каталога...</div>';
    renderBreadcrumbs(dirPath);

    const targetServer = servers.find(s => s.id === selectedTargetId);
    let items: Array<{ name: string; isDir: boolean }> = [];

    try {
      if (selectedTargetId === 'localhost') {
        const res = await fetch(`/api/fs/tree?path=${encodeURIComponent(dirPath)}`, {
          headers: { 'X-ConfigStudio-Web': '1' }
        });
        if (res.ok) {
          const data = await res.json();
          items = (data.items || []).filter((i: any) => i.isDir);
        }
      } else if (targetServer?.connection?.agent?.enabled && targetServer.connection.agent.url) {
        const token = await getAgentAuthToken(targetServer);
        const res = await fetch(`/api/remote-proxy/api/fs/tree?path=${encodeURIComponent(dirPath)}`, {
          headers: {
            'X-ConfigStudio-Web': '1',
            'X-Remote-Target': targetServer.connection.agent.url,
            Authorization: `Bearer ${token}`
          }
        });
        if (res.ok) {
          const data = await res.json();
          items = (data.items || []).filter((i: any) => i.isDir);
        }
      }
    } catch (err) {
      console.warn('[loadFolderPicker error]', err);
    }

    pickerItems.innerHTML = '';
    if (items.length === 0) {
      pickerItems.innerHTML = '<div style="color:#8b949e;padding:6px;font-size:11px;">(Нет доступных подпапок)</div>';
      return;
    }

    items.forEach(item => {
      const row = document.createElement('div');
      row.className = 'cs-remote-folder-item';
      row.innerHTML = `${ICONS.folder} <span>${escapeHtml(item.name)}</span>`;
      row.addEventListener('click', () => {
        let newPath = '';
        if (selectedTargetId === 'localhost') {
          newPath = dirPath ? `${dirPath.replace(/\/+$/, '')}/${item.name}` : item.name;
        } else {
          newPath = dirPath === '/' ? `/${item.name}` : `${dirPath.replace(/\/+$/, '')}/${item.name}`;
        }
        destDirCtrl.setValue(newPath);
        loadFolderPicker(newPath);
      });
      pickerItems.appendChild(row);
    });
  }

  function renderBreadcrumbs(dirPath: string) {
    pickerCrumbs.innerHTML = '';
    const isLocal = selectedTargetId === 'localhost';
    const rootCrumb = document.createElement('span');
    rootCrumb.className = 'cs-remote-crumb';
    rootCrumb.textContent = isLocal ? 'Корень' : '/';
    rootCrumb.addEventListener('click', () => {
      destDirCtrl.setValue(isLocal ? '' : '/');
      loadFolderPicker(isLocal ? '' : '/');
    });
    pickerCrumbs.appendChild(rootCrumb);

    if (!dirPath || dirPath === '/') return;
    const parts = dirPath.split('/').filter(Boolean);
    let cumulative = '';
    parts.forEach(part => {
      cumulative += '/' + part;
      const currentPath = isLocal ? cumulative.replace(/^\//, '') : cumulative;
      const c = document.createElement('span');
      c.className = 'cs-remote-crumb';
      c.textContent = part;
      c.addEventListener('click', () => {
        destDirCtrl.setValue(currentPath);
        loadFolderPicker(currentPath);
      });
      pickerCrumbs.appendChild(c);
    });
  }

  const submitBtnCtrl = cs.ui.renderButton(modalCtrl.footerEl.querySelector('#fleet-send-submit-host') as HTMLElement, {
    label: 'Отправить',
    iconHtml: ICONS.send,
    variant: 'primary',
    size: 'sm',
    onClick: async () => {
      const targetDir = destDirCtrl.getValue().trim();
      const targetFilename = destFilenameCtrl.getValue().trim() || filename;
      const targetServer = servers.find(s => s.id === selectedTargetId);

      submitBtnCtrl.setDisabled(true);
      submitBtnCtrl.setLoading(true);
      submitBtnCtrl.setLabel('Отправка...');

      try {
        if (selectedTargetId === 'localhost') {
          const fullPath = targetDir ? `${targetDir.replace(/\/+$/, '')}/${targetFilename}` : targetFilename;
          await apiFetch('/api/fs/write', {
            method: 'POST',
            body: JSON.stringify({ path: fullPath, content: fileContent })
          });
          if (typeof localStorage !== 'undefined') localStorage.setItem('cs_last_dir_local', targetDir);
        } else if (targetServer?.connection?.agent?.enabled && targetServer.connection.agent.url) {
          const token = await getAgentAuthToken(targetServer);
          const fullPath = targetDir ? `${targetDir.replace(/\/+$/, '')}/${targetFilename}` : `/${targetFilename}`;
          const res = await fetch(`/api/remote-proxy/api/fs/write`, {
            method: 'POST',
            headers: {
              'X-ConfigStudio-Web': '1',
              'X-Remote-Target': targetServer.connection.agent.url,
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ path: fullPath, content: fileContent })
          });
          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error || `HTTP ${res.status}`);
          }
          if (typeof localStorage !== 'undefined') localStorage.setItem(`cs_last_dir_${targetServer.id}`, targetDir);
        } else if (targetServer?.connection?.ssh?.enabled || targetServer?.host) {
          const sshHost = targetServer.connection?.ssh?.host || targetServer.host || '';
          const sshPort = targetServer.connection?.ssh?.port || targetServer.port || 22;
          const sshUser = targetServer.connection?.ssh?.user || targetServer.user || 'root';
          const sshIdentity = targetServer.connection?.ssh?.identity || targetServer.identity || '';

          const fullPath = targetDir ? `${targetDir.replace(/\/+$/, '')}/${targetFilename}` : `/root/${targetFilename}`;
          await apiFetch('/api/ssh/sftp/write', {
            method: 'POST',
            body: JSON.stringify({
              host: sshHost,
              port: sshPort,
              user: sshUser,
              identityId: sshIdentity,
              path: fullPath,
              content: fileContent
            })
          });
          if (typeof localStorage !== 'undefined') localStorage.setItem(`cs_last_dir_${targetServer.id}`, targetDir);
        }

        showToast(`Файл "${targetFilename}" успешно отправлен на ${targetServer?.name || 'Localhost'}!`, 'success');
        if (typeof cs.refreshFiles === 'function') {
          try {
            await cs.refreshFiles();
          } catch (_) {}
        }
        closeModal();
      } catch (err: any) {
        showToast(`Ошибка отправки: ${err.message}`, 'error');
        submitBtnCtrl.setLoading(false);
        submitBtnCtrl.setDisabled(false);
        submitBtnCtrl.setLabel('Отправить');
      }
    }
  });
  controllers.push(submitBtnCtrl);
}
