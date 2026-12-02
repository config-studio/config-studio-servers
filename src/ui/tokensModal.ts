import { ServerNode } from '../types';
import { ICONS } from '../constants';
import { escapeHtml, showToast } from './domUtils';
import { getAgentAuthToken } from '../crypto';

/**
 * Scoped Monitoring Tokens Dialog
 * Manages Prometheus / Grafana telemetry tokens on a remote agent node.
 */

export async function openTokensModal(server: ServerNode): Promise<void> {
  if (!server.connection?.agent?.enabled || !server.connection.agent.url) {
    showToast('Агент не настроен для данного узла', 'error');
    return;
  }

  const agentUrl = server.connection.agent.url;

  let metricsChecked = true;
  let healthChecked = true;
  const controllers: Array<{ destroy?: () => void }> = [];
  const cleanup = () => {
    while (controllers.length > 0) controllers.pop()?.destroy?.();
  };

  const modalCtrl = window.ConfigStudio!.ui!.renderModal({
    title: `Токены мониторинга (${server.name})`,
    subtitle: 'Изолированные Read-Only токены для Prometheus, Grafana, Zabbix или CI/CD',
    size: 'md',
    showFooter: true,
    footerJustify: 'end',
    onClose: cleanup
  });

  const modal = modalCtrl.bodyEl;
  modal.style.cssText = 'padding:20px;display:flex;flex-direction:column;gap:14px;';
  modal.innerHTML = `
      <div style="padding:12px;background:rgba(0,0,0,0.3);border:1px solid #30363d;border-radius:10px;display:flex;flex-direction:column;gap:10px;">
        <div style="font-size:11px;font-weight:600;text-transform:uppercase;color:#00d2b4;">+ Создать токен мониторинга</div>
        <div style="display:flex;gap:8px;">
          <input type="text" id="cs-new-tok-id" class="cs-fleet-form-input" placeholder="ID (например: prometheus)" style="flex:1;" />
          <input type="text" id="cs-new-tok-desc" class="cs-fleet-form-input" placeholder="Описание" style="flex:1;" />
        </div>
        <div style="display:flex;gap:16px;font-size:12px;color:#c9d1d9;">
          <div id="top-metrics-host"></div>
          <div id="top-health-host"></div>
        </div>
        <button type="button" id="cs-btn-create-tok" class="cs-fleet-btn-primary" style="align-self:flex-start;padding:6px 12px;font-size:11px;">Сгенерировать токен</button>
      </div>

      <div id="cs-tokens-list-host"></div>
  `;

  modalCtrl.footerEl.innerHTML = `
    <div style="display:flex;justify-content:flex-end;width:100%;">
      <button class="cs-fleet-btn-secondary cs-fleet-modal-close">Закрыть</button>
    </div>
  `;

  controllers.push(
    window.ConfigStudio!.ui!.renderCheckbox(modal.querySelector('#top-metrics-host') as HTMLElement, {
      checked: metricsChecked,
      label: 'metrics (Prometheus)',
      size: 'sm',
      onChange: (val: boolean) => { metricsChecked = val; }
    }),
    window.ConfigStudio!.ui!.renderCheckbox(modal.querySelector('#top-health-host') as HTMLElement, {
      checked: healthChecked,
      label: 'health (Uptime)',
      size: 'sm',
      onChange: (val: boolean) => { healthChecked = val; }
    })
  );

  const closeModal = () => modalCtrl.close();
  modalCtrl.footerEl.querySelectorAll('.cs-fleet-modal-close').forEach(b => b.addEventListener('click', closeModal));

  const listHost = modal.querySelector('#cs-tokens-list-host') as HTMLElement;
  let errorText = '';
  const tokensListCtrl = window.ConfigStudio!.ui!.renderList(listHost, {
    variant: 'cards',
    dense: true,
    scrollable: true,
    maxHeight: '220px',
    loading: true,
    loadingText: 'Загрузка списка токенов...',
    emptyTitle: 'Нет созданных токенов мониторинга',
    items: []
  });
  controllers.push(tokensListCtrl);

  async function loadTokens() {
    errorText = '';
    tokensListCtrl.update({ loading: true, emptyTitle: 'Нет созданных токенов мониторинга' });
    try {
      const token = await getAgentAuthToken(server);
      const res = await fetch(`/api/remote-proxy/api/tokens`, {
        method: 'GET',
        headers: {
          'X-ConfigStudio-Web': '1',
          Authorization: `Bearer ${token}`,
          'X-Remote-Target': agentUrl
        }
      });

      if (res.ok) {
        const data = await res.json();
        renderTokens(data.tokens || []);
      } else {
        errorText = `Не удалось загрузить токены: HTTP ${res.status}`;
        tokensListCtrl.update({ loading: false, items: [], emptyTitle: errorText });
      }
    } catch (e: any) {
      errorText = `Ошибка связи: ${e.message}`;
      tokensListCtrl.update({ loading: false, items: [], emptyTitle: errorText });
    }
  }

  function renderTokens(tokens: any[]) {
    tokensListCtrl.update({
      loading: false,
      emptyTitle: errorText || 'Нет созданных токенов мониторинга',
      items: tokens.map(tok => ({
        id: tok.id,
        title: tok.id,
        badges: (tok.topics || []).length > 0
          ? [{ text: (tok.topics || []).join(', '), variant: 'info' as const, size: 'xs' as const }]
          : undefined,
        subtitleHtml: `<span style="font-family:monospace;">${escapeHtml(tok.token)}</span>`,
        actions: [
          {
            label: 'Копировать',
            variant: 'secondary' as const,
            size: 'xs' as const,
            onClick: () => {
              if (navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(tok.token);
                showToast('Токен скопирован в буфер обмена!', 'success');
              } else {
                prompt('Скопируйте токен:', tok.token);
              }
            }
          },
          {
            label: 'Удалить',
            variant: 'danger' as const,
            size: 'xs' as const,
            onClick: async () => {
              if (!confirm(`Удалить токен ${tok.id}?`)) return;
              const token = await getAgentAuthToken(server);
              await fetch(`/api/remote-proxy/api/tokens/${encodeURIComponent(tok.id)}`, {
                method: 'DELETE',
                headers: {
                  'X-ConfigStudio-Web': '1',
                  Authorization: `Bearer ${token}`,
                  'X-Remote-Target': agentUrl
                }
              });
              loadTokens();
            }
          }
        ]
      }))
    });
  }

  const createBtn = modal.querySelector('#cs-btn-create-tok') as HTMLButtonElement;
  createBtn.onclick = async () => {
    const idInp = modal.querySelector('#cs-new-tok-id') as HTMLInputElement;
    const descInp = modal.querySelector('#cs-new-tok-desc') as HTMLInputElement;
    const id = idInp.value.trim();
    const desc = descInp.value.trim();
    if (!id) {
      showToast('Введите ID токена', 'error');
      return;
    }

    const topics: string[] = [];
    if (metricsChecked) topics.push('metrics');
    if (healthChecked) topics.push('health');

    try {
      const token = await getAgentAuthToken(server);
      const res = await fetch(`/api/remote-proxy/api/tokens`, {
        method: 'POST',
        headers: {
          'X-ConfigStudio-Web': '1',
          Authorization: `Bearer ${token}`,
          'X-Remote-Target': agentUrl,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ id, description: desc, topics })
      });
      if (res.ok) {
        showToast(`Токен ${id} создан!`, 'success');
        idInp.value = '';
        descInp.value = '';
        loadTokens();
      } else {
        showToast(`Ошибка создания токена: HTTP ${res.status}`, 'error');
      }
    } catch (e: any) {
      showToast(`Ошибка: ${e.message}`, 'error');
    }
  };

  loadTokens();
}
