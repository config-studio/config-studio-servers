import { getCS, type VanillaButtonController, type VanillaInputController } from '@config-studio/plugin-sdk';
import { ServerNode } from '../types';
import { fleet } from '../fleet';
import { ICONS, DEFAULT_AGENT_PORT } from '../constants';
import { escapeHtml, showToast } from './domUtils';
import { saveVaultSecret, getVaultSecret, saveServer } from '../api';
import { openBatchImportLinksModal } from './batchImportLinksModal';
import {
  cleanBase32,
  isValidBase32,
  generateRandomBase32,
  generateRandomKeyId,
  generateTOTPWebCrypto,
  parseAgentConnectionLink,
  formatAgentConnectionLink
} from '../crypto';
import { sanitizeServerId } from '../yaml';

/**
 * Manual Remote Agent Configuration Dialog
 * Configures connection parameters (IP, port, HTTPS), API Key and TOTP Base32 secret.
 * Supports 1-Click Import and Export via standard cs-agent:// connection URLs (VLESS/Hysteria style),
 * multiple working directories (Allowed Roots), and secure Vault secret synchronization.
 */
export async function openManualAgentModal(
  srv?: ServerNode,
  onSaved?: (savedServer: ServerNode) => void
): Promise<void> {
  const cs = getCS();
  if (!cs?.ui) return;

  const isNew = !srv || !srv.id;
  const initialId = srv?.id || '';
  const initialName = srv?.name || '';
  const initialRoots = srv?.connection?.agent?.roots || [];

  // Extract initial host and port from agent URL or SSH host
  let initialHost = '';
  let initialPort = srv?.connection?.agent?.port || DEFAULT_AGENT_PORT;
  let initialHttps = false;

  if (srv?.connection?.agent?.url) {
    initialHttps = srv.connection.agent.url.startsWith('https://');
    const match = srv.connection.agent.url.match(/^https?:\/\/([^:/]+)(?::(\d+))?/i);
    if (match) {
      initialHost = match[1];
      if (match[2]) initialPort = parseInt(match[2], 10);
    }
  }

  if (!initialHost) {
    initialHost = srv?.connection?.ssh?.host || srv?.host || srv?.sshHostRef || '';
  }

  const initialVaultSecretId =
    srv?.connection?.agent?.vaultSecret ||
    srv?.connection?.agent?.secretRef ||
    (initialId ? `agent:${initialId}` : '');

  // Pre-load existing credentials from Vault if present
  let existingKeyId = generateRandomKeyId('cs_key');
  let existingSecret = '';

  if (initialVaultSecretId) {
    try {
      const rawVal = await getVaultSecret(initialVaultSecretId);
      if (rawVal) {
        if (typeof rawVal === 'object') {
          if (rawVal.keyId) existingKeyId = rawVal.keyId;
          if (rawVal.secret || rawVal.value) existingSecret = rawVal.secret || rawVal.value;
        } else if (typeof rawVal === 'string') {
          try {
            const parsed = JSON.parse(rawVal);
            if (parsed.keyId) existingKeyId = parsed.keyId;
            if (parsed.secret || parsed.value) existingSecret = parsed.secret || parsed.value;
          } catch (_) {
            if (rawVal.includes(':')) {
              const parts = rawVal.split(':');
              existingKeyId = parts[0];
              existingSecret = parts[1];
            } else if (isValidBase32(rawVal)) {
              existingSecret = rawVal.trim();
            }
          }
        }
      }
    } catch (err) {
      console.warn('[openManualAgentModal] Failed to load existing secret:', err);
    }
  }

  let isHttpsChecked = Boolean(initialHttps);
  let vaultEditedByUser = false;
  const controllers: Array<{ destroy?: () => void }> = [];

  const modalCtrl = cs.ui.renderModal({
    title: isNew ? 'Ручная настройка Remote Agent' : `Ручная настройка Remote Agent — ${srv.name || srv.id}`,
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
  modal.style.cssText = 'padding:16px 20px;display:flex;flex-direction:column;gap:14px;';
  modal.innerHTML = `
      <!-- Quick Import / Export Card (VLESS / Hysteria style URL) -->
      <div style="background:linear-gradient(135deg, rgba(56,189,248,0.08), rgba(99,102,241,0.08));border:1px solid rgba(56,189,248,0.3);border-radius:10px;padding:12px 14px;">
        <div style="font-size:12px;font-weight:600;margin-bottom:8px;color:var(--cs-srv-text-primary);display:flex;align-items:center;justify-content:space-between;">
          <div style="display:flex;align-items:center;gap:6px;">
            <span>⚡</span>
            <span>1-Click Импорт по ссылке агента (cs-agent://)</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <div id="cs-manual-copy-link-host"></div>
            <div id="cs-manual-switch-to-batch-host"></div>
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <div id="cs-manual-import-link-host" style="flex:1;"></div>
          <div id="cs-manual-import-btn-host"></div>
        </div>
        <div id="cs-manual-import-status" style="font-size:11px;margin-top:5px;color:var(--cs-srv-text-muted);">
          Скопируйте строку подключения прямо из консоли Remote Agent (команда: <code style="color:var(--cs-srv-accent);">config-studio-agent link</code>)
        </div>
      </div>

      <!-- Server Identity (editable if new) -->
      ${
        isNew
          ? `
        <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px;">
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">ID узла *</label>
            <div id="cs-manual-node-id-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">Имя узла</label>
            <div id="cs-manual-node-name-host"></div>
          </div>
        </div>
      `
          : `
        <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.02);border:1px solid var(--cs-srv-border);border-radius:8px;padding:8px 12px;">
          <div style="font-size:12px;">
            <span style="color:var(--cs-srv-text-muted);">Узел:</span> <b>${escapeHtml(srv.name || srv.id)}</b> <span style="font-family:monospace;color:var(--cs-srv-accent);font-size:11px;">(${escapeHtml(srv.id)})</span>
          </div>
        </div>
      `
      }

      <!-- Network parameters & Multi-Root Workspaces -->
      <div style="background:rgba(255,255,255,0.02);border:1px solid var(--cs-srv-border);border-radius:10px;padding:14px;">
        <div style="font-size:11.5px;font-weight:600;margin-bottom:10px;color:var(--cs-srv-text-primary);display:flex;align-items:center;gap:6px;">
          <span>🌐</span>
          <span>Сетевой адрес и рабочие каталоги</span>
        </div>
        <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 2fr) 110px minmax(0, 1fr); gap: 10px; align-items: start;">
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">Хост / IP-адрес агента *</label>
            <div id="cs-manual-host-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">Порт агента</label>
            <div id="cs-manual-port-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">Протокол</label>
            <div id="cs-manual-https-host" style="margin-top:6px;"></div>
          </div>
        </div>

        <!-- Multiple Working Directories (Allowed Roots) -->
        <div class="cs-fleet-form-group" style="margin-top:10px;">
          <label class="cs-fleet-form-label">Базовые рабочие папки (через запятую)</label>
          <div id="cs-manual-roots-host"></div>
          <div class="cs-fleet-form-help">Каталоги файловой системы агента для навигации и редактирования конфигураций</div>
        </div>

        <div style="margin-top:8px;font-size:11.5px;color:#38bdf8;font-family:monospace;" id="cs-manual-url-hint">
          URL: ${initialHttps ? 'https' : 'http'}://${initialHost || '127.0.0.1'}:${initialPort}
        </div>
      </div>

      <!-- Authentication & Vault -->
      <div style="background:rgba(255,255,255,0.02);border:1px solid var(--cs-srv-border);border-radius:10px;padding:14px;">
        <div style="font-size:11.5px;font-weight:600;margin-bottom:10px;color:var(--cs-srv-text-primary);display:flex;align-items:center;gap:6px;">
          <span>🔑</span>
          <span>Ключи аутентификации и хранилище Core Vault</span>
        </div>

        <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 12px; align-items: start;">
          <!-- API Token Key -->
          <div class="cs-fleet-form-group">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
              <label class="cs-fleet-form-label" style="margin-bottom:0;">Ключ API токена (cs_key_...) *</label>
              <div id="cs-manual-gen-key-host"></div>
            </div>
            <div id="cs-manual-key-id-host"></div>
            <div class="cs-fleet-form-help">Постоянный API-ключ агента из agent.yaml (cs_key_..., 32 hex-символа)</div>
          </div>

          <!-- TOTP Secret -->
          <div class="cs-fleet-form-group">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
              <label class="cs-fleet-form-label" style="margin-bottom:0;">TOTP Секрет (Base32) *</label>
              <div id="cs-manual-gen-secret-host"></div>
            </div>
            <div id="cs-manual-totp-secret-host"></div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:4px;">
              <div class="cs-fleet-form-help">Base32 секрет RFC 6238 для динамической генерации токена</div>
              <div id="cs-manual-totp-status" style="font-size:10.5px;color:var(--cs-srv-text-muted);"></div>
            </div>
          </div>
        </div>

        <!-- Vault Secret Reference ID -->
        <div class="cs-fleet-form-group" style="margin-top:12px;">
          <label class="cs-fleet-form-label">Идентификатор секрета в Core Vault</label>
          <div id="cs-manual-vault-id-host"></div>
          <div class="cs-fleet-form-help" style="margin-top:4px;color:var(--cs-srv-accent);">
            ✓ В <code>servers.yaml</code> запишется аккуратная ссылка: <span id="cs-manual-yaml-preview" style="font-weight:600;">vault_secret: ${escapeHtml(initialVaultSecretId || `agent:${initialId || 'node'}`)}</span>
          </div>
        </div>
      </div>

      <!-- Test Connection & Live Diagnostic Block -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--cs-srv-bg-base);border:1px solid var(--cs-srv-border);border-radius:8px;padding:10px 14px;">
        <div style="display:flex;align-items:center;gap:8px;font-size:11.5px;" id="cs-manual-test-status">
          <span style="color:var(--cs-srv-text-muted);">Нажмите «Проверить подключение» для проверки связи и TOTP токена...</span>
        </div>
        <div id="cs-manual-test-host"></div>
      </div>
  `;

  modalCtrl.footerEl.innerHTML = `
      <div style="display:flex;justify-content:flex-end;gap:8px;width:100%;">
        <div id="cs-manual-cancel-host"></div>
        <div id="cs-manual-save-host"></div>
      </div>
  `;

  function closeModal() {
    modalCtrl.close();
  }

  const importStatusEl = modal.querySelector('#cs-manual-import-status') as HTMLElement;
  const urlHintEl = modal.querySelector('#cs-manual-url-hint') as HTMLElement;
  const yamlPreviewEl = modal.querySelector('#cs-manual-yaml-preview') as HTMLElement;
  const totpStatusEl = modal.querySelector('#cs-manual-totp-status') as HTMLElement;
  const testStatusEl = modal.querySelector('#cs-manual-test-status') as HTMLElement;

  const nodeIdCtrl: VanillaInputController | null = isNew
    ? cs.ui.renderInput(modal.querySelector('#cs-manual-node-id-host') as HTMLElement, {
        value: initialId,
        placeholder: 'agent-vps-01',
        onChange: () => updateLivePreviews()
      })
    : null;
  const nodeNameCtrl: VanillaInputController | null = isNew
    ? cs.ui.renderInput(modal.querySelector('#cs-manual-node-name-host') as HTMLElement, {
        value: initialName,
        placeholder: 'Production VPS Agent'
      })
    : null;
  const hostCtrl = cs.ui.renderInput(modal.querySelector('#cs-manual-host-host') as HTMLElement, {
    value: initialHost,
    placeholder: '192.168.0.110 или agent.domain.com',
    onChange: () => updateLivePreviews()
  });
  const portCtrl = cs.ui.renderInput(modal.querySelector('#cs-manual-port-host') as HTMLElement, {
    type: 'number',
    value: String(initialPort),
    onChange: () => updateLivePreviews()
  });
  const httpsToggleCtrl = cs.ui.renderToggle(modal.querySelector('#cs-manual-https-host') as HTMLElement, {
    checked: isHttpsChecked,
    label: 'HTTPS (TLS)',
    size: 'sm',
    onChange: (checked: boolean) => {
      isHttpsChecked = checked;
      updateLivePreviews();
    }
  });
  const rootsCtrl = cs.ui.renderInput(modal.querySelector('#cs-manual-roots-host') as HTMLElement, {
    value: initialRoots.join(', '),
    placeholder: '/opt, /var/www, /etc',
    className: 'font-mono'
  });
  const keyIdCtrl = cs.ui.renderInput(modal.querySelector('#cs-manual-key-id-host') as HTMLElement, {
    value: existingKeyId,
    placeholder: 'cs_key_56643d5586e39415ec34721cfc1b31b6',
    className: 'font-mono'
  });
  const totpSecretCtrl = cs.ui.renderInput(modal.querySelector('#cs-manual-totp-secret-host') as HTMLElement, {
    type: 'password',
    peekable: true,
    value: existingSecret,
    placeholder: 'JBSWY3DPEHPK3PXP...',
    className: 'font-mono',
    onChange: () => updateLivePreviews()
  });
  const vaultIdCtrl = cs.ui.renderInput(modal.querySelector('#cs-manual-vault-id-host') as HTMLElement, {
    value: initialVaultSecretId || `agent:${initialId || 'node'}`,
    className: 'font-mono',
    onChange: () => {
      vaultEditedByUser = true;
      updateLivePreviews();
    }
  });
  const importCtrl = cs.ui.renderInput(modal.querySelector('#cs-manual-import-link-host') as HTMLElement, {
    placeholder: 'Вставьте ссылку: cs-agent://key:secret@host:port/?roots=/opt,/var#node-name',
    className: 'font-mono text-xs',
    onChange: (val: string) => {
      const trimmed = val.trim();
      if (trimmed.startsWith('cs-agent://') || trimmed.startsWith('csagent://') || trimmed.startsWith('cs://agent/')) {
        handleImportFromLink(trimmed);
      }
    }
  });

  if (nodeIdCtrl) controllers.push(nodeIdCtrl);
  if (nodeNameCtrl) controllers.push(nodeNameCtrl);
  controllers.push(hostCtrl, portCtrl, httpsToggleCtrl, rootsCtrl, keyIdCtrl, totpSecretCtrl, vaultIdCtrl, importCtrl);

  function updateLivePreviews() {
    const isHttps = isHttpsChecked;
    const proto = isHttps ? 'https' : 'http';
    const host = hostCtrl.getValue().trim() || '127.0.0.1';
    const port = portCtrl.getValue().trim() || '8085';
    urlHintEl.textContent = `URL: ${proto}://${host}:${port}`;

    const currentId = nodeIdCtrl ? sanitizeServerId(nodeIdCtrl.getValue()) : initialId;
    if (isNew && currentId && (!vaultEditedByUser || vaultIdCtrl.getValue().trim() === '')) {
      vaultIdCtrl.setValue(`agent:${currentId}`);
    }
    const vaultRef = vaultIdCtrl.getValue().trim() || `agent:${currentId || 'node'}`;
    yamlPreviewEl.textContent = `vault_secret: ${vaultRef}`;

    // Validate TOTP secret format
    const secret = cleanBase32(totpSecretCtrl.getValue());
    if (!secret) {
      totpStatusEl.textContent = '';
    } else if (isValidBase32(secret)) {
      totpStatusEl.textContent = `✓ Base32 (${secret.length} симв.)`;
      totpStatusEl.style.color = '#10b981';
    } else {
      totpStatusEl.textContent = `⚠ Слишком короткий (мин. 16 симв.)`;
      totpStatusEl.style.color = '#f59e0b';
    }
  }

  let testBtnCtrl: VanillaButtonController;

  async function runTestConnection() {
    const host = hostCtrl.getValue().trim();
    const port = parseInt(portCtrl.getValue().trim(), 10) || DEFAULT_AGENT_PORT;
    const isHttps = isHttpsChecked;
    const keyId = keyIdCtrl.getValue().trim();
    const secret = cleanBase32(totpSecretCtrl.getValue());

    if (!host) {
      testStatusEl.innerHTML = `<span style="color:#ef4444;">Укажите хост или IP агента</span>`;
      return;
    }

    testBtnCtrl.setDisabled(true);
    testBtnCtrl.setLoading(true);
    testStatusEl.innerHTML = `<span style="color:#38bdf8;">⏳ Проверка связи и генерация TOTP кода...</span>`;

    const start = performance.now();
    try {
      let otp = '';
      if (secret) {
        otp = await generateTOTPWebCrypto(secret);
      }
      const tokenHeader = otp ? `Bearer ${keyId}:${otp}` : (keyId ? `Bearer ${keyId}` : '');
      const testPath = tokenHeader ? '/api/status' : '/health';
      const testUrl = `${isHttps ? 'https' : 'http'}://${host}:${port}${testPath}`;

      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3500);

      const headers: Record<string, string> = {};
      if (tokenHeader) headers['Authorization'] = tokenHeader;

      const res = await fetch(testUrl, {
        method: 'GET',
        headers,
        signal: ctrl.signal
      }).catch(err => {
        throw new Error(err.name === 'AbortError' ? 'Превышен таймаут ответа (3.5с)' : err.message);
      });
      clearTimeout(timer);

      const ms = Math.round(performance.now() - start);
      if (res.ok) {
        let authNote = 'Хост доступен.';
        if (tokenHeader) {
          try {
            const data = await res.json();
            const level = data.accessLevel === 'read_write' ? 'Read/Write (TOTP подтвержден)' : (data.accessLevel || 'Подтверждено');
            authNote = `Авторизация: ${level}.`;
          } catch {
            authNote = 'Авторизация подтверждена.';
          }
        }
        testStatusEl.innerHTML = `<span style="color:#10b981;font-weight:600;">✓ Онлайн (${ms} ms)! Агент ответил HTTP ${res.status}. ${authNote}</span>`;
      } else {
        testStatusEl.innerHTML = `<span style="color:#f59e0b;">⚠ Агент ответил HTTP ${res.status} (${res.statusText || 'Статус не 200'}). Проверьте API токен и TOTP секрет.</span>`;
      }
    } catch (err: any) {
      testStatusEl.innerHTML = `<span style="color:#ef4444;">✕ Ошибка связи: ${escapeHtml(err.message)}</span>`;
    } finally {
      testBtnCtrl.setLoading(false);
      testBtnCtrl.setDisabled(false);
    }
  }

  function handleImportFromLink(linkStr: string): boolean {
    const raw = linkStr.trim();
    if (!raw) return false;

    try {
      const parsed = parseAgentConnectionLink(raw);
      hostCtrl.setValue(parsed.host);
      portCtrl.setValue(String(parsed.port));
      isHttpsChecked = Boolean(parsed.tls);
      httpsToggleCtrl.setChecked(isHttpsChecked);
      keyIdCtrl.setValue(parsed.keyId);
      totpSecretCtrl.setValue(parsed.secret);

      if (parsed.roots && parsed.roots.length > 0) {
        rootsCtrl.setValue(parsed.roots.join(', '));
      }

      if (nodeNameCtrl) {
        nodeNameCtrl.setValue(parsed.nodeName);
      }
      if (nodeIdCtrl && isNew) {
        nodeIdCtrl.setValue(parsed.nodeId);
      }

      vaultIdCtrl.setValue(`agent:${parsed.nodeId}`);
      updateLivePreviews();

      importStatusEl.innerHTML = `<span style="color:#10b981;font-weight:600;">✓ Ссылка успешно распознана: ${escapeHtml(parsed.nodeName)} (${escapeHtml(parsed.host)}:${parsed.port})</span>`;
      showToast(`Ссылка распознана: ${parsed.nodeName}`, 'success');

      setTimeout(() => void runTestConnection(), 100);
      return true;
    } catch (err: any) {
      importStatusEl.innerHTML = `<span style="color:#ef4444;">✕ Ошибка импорта ссылки: ${escapeHtml(err.message)}</span>`;
      return false;
    }
  }

  const copyLinkHost = modal.querySelector('#cs-manual-copy-link-host') as HTMLElement | null;
  const buildCurrentAgentLink = () => {
    const host = hostCtrl.getValue().trim() || '127.0.0.1';
    const port = parseInt(portCtrl.getValue().trim(), 10) || DEFAULT_AGENT_PORT;
    const isHttps = isHttpsChecked;
    const keyId = keyIdCtrl.getValue().trim() || generateRandomKeyId('cs_key');
    const secret = cleanBase32(totpSecretCtrl.getValue()) || 'JBSWY3DPEHPK3PXP';
    const rawRoots = rootsCtrl.getValue().split(',').map(r => r.trim()).filter(Boolean);
    const nodeName = nodeNameCtrl ? nodeNameCtrl.getValue().trim() : (srv?.name || host);
    const nodeId = nodeIdCtrl ? sanitizeServerId(nodeIdCtrl.getValue()) : (srv?.id || 'node');

    return formatAgentConnectionLink({
      keyId,
      secret,
      host,
      port,
      tls: isHttps,
      roots: rawRoots,
      nodeName,
      nodeId
    });
  };
  if (copyLinkHost && typeof cs.ui.renderCopyButton === 'function') {
    controllers.push(
      cs.ui.renderCopyButton(copyLinkHost, {
        value: () => buildCurrentAgentLink(),
        label: '📋 Скопировать ссылку cs-agent://',
        copiedLabel: '✓ Скопировано',
        title: 'Скопировать все параметры как ссылку подключения cs-agent://',
        variant: 'ghost',
        size: 'xs',
        onCopied: (link: string) => {
          showToast('Ссылка подключения cs-agent:// скопирована в буфер обмена!', 'success');
          importStatusEl.innerHTML = `<span style="color:#38bdf8;">✓ Скопировано: <code style="word-break:break-all;">${escapeHtml(link)}</code></span>`;
        }
      })
    );
  }

  controllers.push(
    cs.ui.renderButton(modal.querySelector('#cs-manual-switch-to-batch-host') as HTMLElement, {
      label: 'Пакетный импорт ссылок...',
      iconHtml: ICONS.link,
      title: 'Импортировать пачку ссылок cs-agent:// сразу',
      variant: 'ghost',
      size: 'xs',
      onClick: () => {
        closeModal();
        openBatchImportLinksModal();
      }
    }),
    cs.ui.renderButton(modal.querySelector('#cs-manual-import-btn-host') as HTMLElement, {
      label: 'Импорт',
      variant: 'secondary',
      size: 'sm',
      onClick: () => handleImportFromLink(importCtrl.getValue())
    }),
    cs.ui.renderButton(modal.querySelector('#cs-manual-gen-key-host') as HTMLElement, {
      label: '🎲 Сгенерировать',
      variant: 'ghost',
      size: 'xs',
      onClick: () => {
        keyIdCtrl.setValue(generateRandomKeyId('cs_key'));
        showToast('Сгенерирован новый Key ID (cs_key_...)', 'info');
      }
    }),
    cs.ui.renderButton(modal.querySelector('#cs-manual-gen-secret-host') as HTMLElement, {
      label: '🎲 Сгенерировать Base32',
      variant: 'ghost',
      size: 'xs',
      onClick: () => {
        totpSecretCtrl.setValue(generateRandomBase32(24));
        updateLivePreviews();
        showToast('Сгенерирован надежный 24-символьный Base32 секрет', 'info');
      }
    }),
    cs.ui.renderButton(modalCtrl.footerEl.querySelector('#cs-manual-cancel-host') as HTMLElement, {
      label: 'Отмена',
      variant: 'secondary',
      size: 'sm',
      onClick: closeModal
    })
  );

  testBtnCtrl = cs.ui.renderButton(modal.querySelector('#cs-manual-test-host') as HTMLElement, {
    label: '⚡ Проверить подключение',
    variant: 'secondary',
    size: 'sm',
    onClick: () => { void runTestConnection(); }
  });
  controllers.push(testBtnCtrl);

  updateLivePreviews();

  const saveBtnCtrl = cs.ui.renderButton(modalCtrl.footerEl.querySelector('#cs-manual-save-host') as HTMLElement, {
    label: '💾 Сохранить и привязать к Vault',
    variant: 'primary',
    size: 'sm',
    onClick: async () => {
      const rawId = nodeIdCtrl ? nodeIdCtrl.getValue().trim() : initialId;
      const sanitizedId = sanitizeServerId(rawId);
      const nodeName = nodeNameCtrl ? nodeNameCtrl.getValue().trim() || sanitizedId : initialName || sanitizedId;

      if (!sanitizedId) {
        showToast('Укажите корректный ID узла', 'error');
        return;
      }

      const host = hostCtrl.getValue().trim();
      if (!host) {
        showToast('Укажите хост или IP-адрес агента', 'error');
        hostCtrl.focus();
        return;
      }

      const port = parseInt(portCtrl.getValue().trim(), 10);
      if (isNaN(port) || port < 1 || port > 65535) {
        showToast('Укажите допустимый порт (1-65535)', 'error');
        portCtrl.focus();
        return;
      }

      const keyId = keyIdCtrl.getValue().trim() || generateRandomKeyId('cs_key');
      const secret = cleanBase32(totpSecretCtrl.getValue());

      if (totpSecretCtrl.getValue().trim() && !isValidBase32(secret)) {
        showToast('TOTP секрет должен содержать не менее 16 символов Base32 (A-Z, 2-7)', 'error');
        totpSecretCtrl.focus();
        return;
      }

      const vaultSecretId = vaultIdCtrl.getValue().trim() || `agent:${sanitizedId}`;
      const isHttps = isHttpsChecked;
      const agentUrl = `${isHttps ? 'https' : 'http'}://${host}:${port}`;
      const roots = rootsCtrl.getValue().split(',').map(r => r.trim()).filter(Boolean);

      saveBtnCtrl.setDisabled(true);
      saveBtnCtrl.setLoading(true);
      saveBtnCtrl.setLabel('Сохранение в Vault...');

      try {
        const credsValue = JSON.stringify({ keyId, secret });

        await saveVaultSecret({
          id: vaultSecretId,
          title: `Agent Credentials (${nodeName})`,
          type: 'agent_credentials',
          scope: 'shared',
          pluginId: 'servers',
          value: credsValue
        });

        const targetNode: ServerNode = srv ? { ...srv } : {
          id: sanitizedId,
          name: nodeName,
          group: 'default',
          tags: ['agent']
        };

        targetNode.id = sanitizedId;
        targetNode.name = nodeName;
        targetNode.connection = targetNode.connection || {};
        targetNode.connection.agent = {
          enabled: true,
          url: agentUrl,
          port,
          vaultSecret: vaultSecretId,
          tlsVerify: isHttps,
          roots
        };

        await saveServer(targetNode);
        await fleet.loadAndSyncServers();

        showToast(`Узел ${nodeName} настроен и безопасно привязан к Vault!`, 'success');
        onSaved?.(targetNode);
        closeModal();
      } catch (err: any) {
        console.error('[ManualAgentModal] Failed to save agent config:', err);
        showToast(`Ошибка сохранения: ${err.message}`, 'error');
        saveBtnCtrl.setLoading(false);
        saveBtnCtrl.setDisabled(false);
        saveBtnCtrl.setLabel('💾 Сохранить и привязать к Vault');
      }
    }
  });
  controllers.push(saveBtnCtrl);
}
