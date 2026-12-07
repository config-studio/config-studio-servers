"use strict";
var ConfigStudioServersPlugin = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/index.ts
  var index_exports = {};
  __export(index_exports, {
    DEFAULT_AGENT_PORT: () => DEFAULT_AGENT_PORT,
    FleetController: () => FleetController,
    FleetStore: () => FleetStore,
    ICONS: () => ICONS,
    PING_CONCURRENCY: () => PING_CONCURRENCY,
    PLUGIN_ID: () => PLUGIN_ID,
    TOTP_REFRESH_INTERVAL_MS: () => TOTP_REFRESH_INTERVAL_MS,
    TOTP_STEP_SECONDS: () => TOTP_STEP_SECONDS,
    apiFetch: () => apiFetch,
    base32Decode: () => base32Decode,
    cleanBase32: () => cleanBase32,
    createRemoteToken: () => createRemoteToken,
    createServerCard: () => createServerCard,
    deleteRemoteToken: () => deleteRemoteToken,
    deleteServer: () => deleteServer,
    escapeHtml: () => escapeHtml,
    extractHostname: () => extractHostname,
    fetchCoreHosts: () => fetchCoreHosts,
    fetchLocalDirTree: () => fetchLocalDirTree,
    fetchRawYaml: () => fetchRawYaml,
    fetchRemoteDirTree: () => fetchRemoteDirTree,
    fetchServers: () => fetchServers,
    fetchVaultSecrets: () => fetchVaultSecrets,
    fleet: () => fleet,
    formatAgentConnectionLink: () => formatAgentConnectionLink,
    formatYamlSummary: () => formatYamlSummary,
    generateRandomBase32: () => generateRandomBase32,
    generateRandomKeyId: () => generateRandomKeyId,
    generateTOTPWebCrypto: () => generateTOTPWebCrypto,
    getAgentAuthToken: () => getAgentAuthToken,
    getVaultSecret: () => getVaultSecret,
    initServersPlugin: () => initServersPlugin,
    installAgent: () => installAgent,
    isValidBase32: () => isValidBase32,
    listRemoteTokens: () => listRemoteTokens,
    openBatchInstallModal: () => openBatchInstallModal,
    openBatchInstallStream: () => openBatchInstallStream,
    openEditModal: () => openEditModal,
    openInstallAgentDialog: () => openInstallAgentDialog,
    openManualAgentModal: () => openManualAgentModal,
    openRawYAMLModal: () => openRawYAMLModal,
    openSendToFleetModal: () => openSendToFleetModal,
    openTokensModal: () => openTokensModal,
    parseAgentConnectionLink: () => parseAgentConnectionLink,
    parseMultipleAgentConnectionLinks: () => parseMultipleAgentConnectionLinks,
    pingServer: () => pingServer,
    probeAgentEndpoint: () => probeAgentEndpoint,
    registerHeaderSwitcher: () => registerHeaderSwitcher,
    registerSidebarPanel: () => registerSidebarPanel,
    sanitizeServerId: () => sanitizeServerId,
    saveCoreSshHost: () => saveCoreSshHost,
    saveRawYaml: () => saveRawYaml,
    saveServer: () => saveServer,
    saveVaultSecret: () => saveVaultSecret,
    showToast: () => showToast,
    store: () => store,
    syncSSHHost: () => syncSSHHost,
    uninstallAgent: () => uninstallAgent,
    validateServerConfig: () => validateServerConfig,
    writeRemoteAgentFile: () => writeRemoteAgentFile
  });

  // node_modules/@config-studio/plugin-sdk/dist/index.mjs
  function getCS() {
    if (typeof window !== "undefined" && window.ConfigStudio) {
      return window.ConfigStudio;
    }
    return globalThis.ConfigStudio;
  }
  function escapeHtml(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  async function requestJSON(url, options = {}) {
    const headers = {
      "X-ConfigStudio-Web": "1",
      "Content-Type": "application/json",
      ...options.headers || {}
    };
    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      let errMsg = res.statusText || `HTTP ${res.status}`;
      try {
        const j = await res.json();
        if (j && j.error) errMsg = j.error;
      } catch {
      }
      throw new Error(errMsg);
    }
    return await res.json();
  }
  async function requestText(url, options = {}) {
    const headers = {
      "X-ConfigStudio-Web": "1",
      ...options.headers || {}
    };
    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      let errMsg = res.statusText || `HTTP ${res.status}`;
      try {
        const j = await res.json();
        if (j && j.error) errMsg = j.error;
      } catch {
      }
      throw new Error(errMsg);
    }
    return await res.text();
  }

  // src/state.ts
  var FleetStore = class {
    constructor() {
      __publicField(this, "servers", []);
      __publicField(this, "activeServerId", "localhost");
      __publicField(this, "activeTagFilter", "all");
      __publicField(this, "searchQuery", "");
      __publicField(this, "pingData", {});
      __publicField(this, "listeners", /* @__PURE__ */ new Set());
      if (typeof localStorage !== "undefined") {
        this.activeServerId = localStorage.getItem("cs_active_server_id") || "localhost";
      }
    }
    subscribe(listener) {
      this.listeners.add(listener);
      return () => this.listeners.delete(listener);
    }
    notify() {
      for (const listener of this.listeners) {
        try {
          listener();
        } catch (err) {
          console.error("[FleetStore] Listener error:", err);
        }
      }
    }
    getServers() {
      return [...this.servers];
    }
    setServers(list) {
      this.servers = [...list];
      if (!this.servers.find((s) => s.id === "localhost")) {
        this.servers.unshift({
          id: "localhost",
          name: "Localhost (\u042D\u0442\u043E\u0442 \u041F\u041A)",
          group: "local",
          tags: ["local"]
        });
      }
      if (this.activeTagFilter !== "all" && !this.getDistinctTags().includes(this.activeTagFilter)) {
        this.activeTagFilter = "all";
      }
      this.notify();
    }
    getActiveServerId() {
      return this.activeServerId;
    }
    setActiveServerId(id) {
      this.activeServerId = id;
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("cs_active_server_id", id);
      }
      this.notify();
    }
    getActiveServer() {
      return this.servers.find((s) => s.id === this.activeServerId) || this.servers[0] || { id: "localhost", name: "Localhost" };
    }
    getActiveTagFilter() {
      return this.activeTagFilter;
    }
    setActiveTagFilter(tag) {
      this.activeTagFilter = tag;
      this.notify();
    }
    getSearchQuery() {
      return this.searchQuery;
    }
    setSearchQuery(query) {
      this.searchQuery = (query || "").toLowerCase().trim();
      this.notify();
    }
    getPingData(serverId) {
      if (serverId) {
        return this.pingData[serverId] || { status: "online", ms: serverId === "localhost" ? 0 : null };
      }
      return { ...this.pingData };
    }
    setPing(serverId, result) {
      this.pingData[serverId] = result;
      this.notify();
    }
    getDistinctTags() {
      const allTags = /* @__PURE__ */ new Set();
      for (const s of this.servers) {
        if (Array.isArray(s.tags)) {
          for (const t of s.tags) {
            if (t) allTags.add(t);
          }
        }
      }
      return Array.from(allTags).sort();
    }
    filterServers() {
      return this.servers.filter((s) => {
        if (this.activeTagFilter !== "all" && !(s.tags || []).includes(this.activeTagFilter)) {
          return false;
        }
        if (this.searchQuery) {
          const nameMatch = (s.name || "").toLowerCase().includes(this.searchQuery);
          const idMatch = (s.id || "").toLowerCase().includes(this.searchQuery);
          const groupMatch = (s.group || "").toLowerCase().includes(this.searchQuery);
          const hostMatch = (s.connection?.ssh?.host || s.host || "").toLowerCase().includes(this.searchQuery);
          const agentHostMatch = (s.connection?.agent?.host || "").toLowerCase().includes(this.searchQuery);
          const agentUrlMatch = (s.connection?.agent?.url || "").toLowerCase().includes(this.searchQuery);
          const tagMatch = (s.tags || []).some((t) => t.toLowerCase().includes(this.searchQuery));
          return nameMatch || idMatch || groupMatch || hostMatch || agentHostMatch || agentUrlMatch || tagMatch;
        }
        return true;
      });
    }
  };
  var store = new FleetStore();

  // src/constants.ts
  var PLUGIN_ID = "servers";
  var DEFAULT_AGENT_PORT = 8085;
  var TOTP_STEP_SECONDS = 30;
  var TOTP_REFRESH_INTERVAL_MS = 15e3;
  var PING_CONCURRENCY = 5;
  var ICONS = {
    server: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01"/></svg>',
    host: '<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>',
    agent: '<svg style="width:13px;height:13px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>',
    sftp: '<svg style="width:13px;height:13px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/></svg>',
    shell: '<svg style="width:13px;height:13px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>',
    chevron: '<svg class="cs-fleet-chevron" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>',
    plus: '<svg style="width:13px;height:13px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>',
    edit: '<svg style="width:12px;height:12px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>',
    trash: '<svg style="width:12px;height:12px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>',
    close: '<svg style="width:16px;height:16px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>',
    folder: '<svg style="width:14px;height:14px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/></svg>',
    send: '<svg style="width:14px;height:14px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>',
    shield: '<svg style="width:14px;height:14px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    check: '<svg style="width:14px;height:14px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/></svg>',
    search: '<svg style="width:13px;height:13px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>',
    key: '<svg style="width:13px;height:13px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"/></svg>',
    warning: '<svg style="width:13px;height:13px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>',
    link: '<svg style="width:13px;height:13px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/></svg>',
    arrowRight: '<svg style="width:12px;height:12px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>'
  };

  // src/crypto.ts
  function cleanBase32(secret) {
    if (!secret) return "";
    return secret.toUpperCase().replace(/[^A-Z2-7]/g, "");
  }
  function isValidBase32(secret) {
    const clean = cleanBase32(secret);
    return clean.length >= 16;
  }
  function generateRandomBase32(length = 24) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    let result = "";
    const cryptoObj = typeof window !== "undefined" && window.crypto ? window.crypto : globalThis.crypto;
    if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
      const bytes = new Uint8Array(length);
      cryptoObj.getRandomValues(bytes);
      for (let i = 0; i < length; i++) {
        result += alphabet[bytes[i] % alphabet.length];
      }
    } else {
      for (let i = 0; i < length; i++) {
        result += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }
    return result;
  }
  function generateRandomKeyId(prefix = "cs_key") {
    const bytes = new Uint8Array(16);
    const cryptoObj = typeof window !== "undefined" && window.crypto ? window.crypto : globalThis.crypto;
    if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
      cryptoObj.getRandomValues(bytes);
      const hex2 = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
      return `${prefix}_${hex2}`;
    }
    let hex = "";
    for (let i = 0; i < 32; i++) {
      hex += Math.floor(Math.random() * 16).toString(16);
    }
    return `${prefix}_${hex}`;
  }
  function parseAgentConnectionLink(raw) {
    let link = (raw || "").trim();
    if (!link) {
      throw new Error("\u041F\u0443\u0441\u0442\u0430\u044F \u0441\u0441\u044B\u043B\u043A\u0430 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F");
    }
    if (link.startsWith("csagent://")) {
      link = "cs-agent://" + link.slice("csagent://".length);
    } else if (link.startsWith("cs://agent/")) {
      link = "cs-agent://" + link.slice("cs://agent/".length);
    } else if (!link.startsWith("cs-agent://")) {
      throw new Error("\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u0430\u044F \u0441\u0445\u0435\u043C\u0430: \u0441\u0441\u044B\u043B\u043A\u0430 \u0434\u043E\u043B\u0436\u043D\u0430 \u043D\u0430\u0447\u0438\u043D\u0430\u0442\u044C\u0441\u044F \u0441 cs-agent://");
    }
    const httpEquivalent = "http://" + link.slice("cs-agent://".length);
    const u = new URL(httpEquivalent);
    const keyId = decodeURIComponent(u.username || "");
    const secret = decodeURIComponent(u.password || "");
    if (!keyId || !secret) {
      throw new Error("\u0412 \u0441\u0441\u044B\u043B\u043A\u0435 \u043E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u044E\u0442 \u0443\u0447\u0435\u0442\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435 (\u0444\u043E\u0440\u043C\u0430\u0442: cs-agent://keyId:secret@host:port)");
    }
    const host = u.hostname;
    if (!host) {
      throw new Error("\u0412 \u0441\u0441\u044B\u043B\u043A\u0435 \u043E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u0445\u043E\u0441\u0442 \u0438\u043B\u0438 IP-\u0430\u0434\u0440\u0435\u0441");
    }
    const port = u.port ? parseInt(u.port, 10) : 8085;
    const tls = u.searchParams.get("tls") === "1" || u.searchParams.get("tls") === "true";
    const rootsRaw = u.searchParams.get("roots") || u.searchParams.get("paths") || "";
    const roots = rootsRaw ? rootsRaw.split(",").map((r) => r.trim()).filter(Boolean) : [];
    let nodeName = u.hash ? decodeURIComponent(u.hash.replace(/^#/, "")) : "";
    if (!nodeName) {
      nodeName = u.searchParams.get("name") || host;
    }
    let nodeId = u.searchParams.get("id") || "";
    if (!nodeId) {
      nodeId = nodeName.toLowerCase().replace(/[^a-z0-9_-]/g, "-").replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "");
    }
    return {
      keyId,
      secret: secret.toUpperCase(),
      host,
      port,
      tls,
      roots,
      nodeName,
      nodeId: nodeId || "agent-node"
    };
  }
  function parseMultipleAgentConnectionLinks(rawText) {
    const result = {
      items: [],
      warnings: []
    };
    if (!rawText || !rawText.trim()) {
      return result;
    }
    const lines = rawText.split(/\r?\n/);
    const seenIds = /* @__PURE__ */ new Map();
    for (let i = 0; i < lines.length; i++) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();
      if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("//")) {
        continue;
      }
      const match = trimmed.match(/(?:cs-agent|csagent):\/\/[^\s"'<>\`]+|cs:\/\/agent\/[^\s"'<>\`]+/i);
      if (!match) {
        result.warnings.push({
          line: i + 1,
          text: trimmed.slice(0, 80),
          error: "\u0412 \u0441\u0442\u0440\u043E\u043A\u0435 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u0430 \u0441\u0441\u044B\u043B\u043A\u0430 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F cs-agent://"
        });
        continue;
      }
      const candidateLink = match[0];
      try {
        const parsed = parseAgentConnectionLink(candidateLink);
        let uniqueId = parsed.nodeId;
        if (seenIds.has(uniqueId)) {
          const count = seenIds.get(uniqueId) + 1;
          seenIds.set(uniqueId, count);
          uniqueId = `${uniqueId}-${count}`;
        } else {
          seenIds.set(uniqueId, 1);
        }
        result.items.push({
          ...parsed,
          nodeId: uniqueId,
          rawLink: candidateLink,
          lineNumber: i + 1
        });
      } catch (err) {
        result.warnings.push({
          line: i + 1,
          text: candidateLink.slice(0, 80),
          error: err.message || "\u041E\u0448\u0438\u0431\u043A\u0430 \u043F\u0430\u0440\u0441\u0438\u043D\u0433\u0430 \u0441\u0441\u044B\u043B\u043A\u0438"
        });
      }
    }
    return result;
  }
  function formatAgentConnectionLink(info) {
    const host = info.host || "127.0.0.1";
    const port = info.port || 8085;
    const keyId = encodeURIComponent(info.keyId || "cs_key");
    const secret = encodeURIComponent(cleanBase32(info.secret));
    const u = new URL(`http://${host}:${port}/`);
    if (info.roots && info.roots.length > 0) {
      u.searchParams.set("roots", info.roots.join(","));
    }
    if (info.tls) {
      u.searchParams.set("tls", "1");
    }
    if (info.nodeId) {
      u.searchParams.set("id", info.nodeId);
    }
    const name = info.nodeName || host;
    const queryPart = u.search ? u.search : "";
    return `cs-agent://${keyId}:${secret}@${host}:${port}/${queryPart}#${encodeURIComponent(name)}`;
  }
  function base32Decode(str) {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const cleanStr = (str || "").toUpperCase().replace(/=+$/, "");
    let bits = "";
    for (let i = 0; i < cleanStr.length; i++) {
      const val = alphabet.indexOf(cleanStr[i]);
      if (val === -1) continue;
      bits += val.toString(2).padStart(5, "0");
    }
    const bytes = new Uint8Array(new ArrayBuffer(Math.floor(bits.length / 8)));
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
    }
    return bytes;
  }
  async function generateTOTPWebCrypto(secret, timestampSeconds = Math.floor(Date.now() / 1e3)) {
    if (!secret) return "";
    try {
      const keyBytes = base32Decode(secret);
      if (keyBytes.length === 0) return "";
      const counter = Math.floor(timestampSeconds / TOTP_STEP_SECONDS);
      const buffer = new ArrayBuffer(8);
      const view = new DataView(buffer);
      view.setBigUint64(0, BigInt(counter), false);
      const cryptoSubtle = typeof window !== "undefined" && window.crypto?.subtle ? window.crypto.subtle : globalThis.crypto?.subtle;
      if (!cryptoSubtle) {
        console.warn("[TOTP] crypto.subtle is not available in current environment");
        return "";
      }
      const cryptoKey = await cryptoSubtle.importKey(
        "raw",
        keyBytes,
        { name: "HMAC", hash: { name: "SHA-1" } },
        false,
        ["sign"]
      );
      const signature = await cryptoSubtle.sign("HMAC", cryptoKey, buffer);
      const hmac = new Uint8Array(signature);
      const offset = hmac[hmac.length - 1] & 15;
      const code = (hmac[offset] & 127) << 24 | (hmac[offset + 1] & 255) << 16 | (hmac[offset + 2] & 255) << 8 | hmac[offset + 3] & 255;
      return (code % 1e6).toString().padStart(6, "0");
    } catch (err) {
      console.warn("[generateTOTPWebCrypto error]", err);
      return "";
    }
  }
  async function getAgentAuthToken(server) {
    if (!server.connection || !server.connection.agent) return "";
    const agentCfg = server.connection.agent;
    const secretId = agentCfg.vaultSecret || agentCfg.secretRef || "agent:" + server.id;
    let secretVal = null;
    try {
      const cs = getCS();
      if (cs?.secrets?.get) {
        secretVal = await cs.secrets.get(secretId);
      }
    } catch (err) {
      console.warn(`[getAgentAuthToken] Failed to read secret ${secretId} from bridge:`, err);
    }
    if (!secretVal && typeof fetch !== "undefined") {
      try {
        const res = await fetch(`/api/secrets/${encodeURIComponent(secretId)}`, {
          headers: { "X-ConfigStudio-Web": "1" }
        });
        if (res.ok) {
          const data = await res.json();
          secretVal = data && typeof data === "object" && !data.secret && !data.value ? data : data.secret || data.value || data;
        }
      } catch (err) {
        console.warn(`[getAgentAuthToken] Failed to fetch secret ${secretId} via REST API:`, err);
      }
    }
    if (!secretVal) {
      return secretId || "";
    }
    let keyId = "cs_key";
    let secret = "";
    if (typeof secretVal === "object") {
      keyId = secretVal.keyId || "cs_key";
      secret = secretVal.secret || secretVal.value || "";
    } else if (typeof secretVal === "string") {
      try {
        const parsed = JSON.parse(secretVal);
        keyId = parsed.keyId || "cs_key";
        secret = parsed.secret || parsed.value || "";
      } catch (_) {
        if (secretVal.includes(":")) {
          const parts = secretVal.split(":");
          keyId = parts[0];
          secret = parts[1];
        } else if (/^[A-Z2-7=]{16,}$/i.test(secretVal.trim())) {
          secret = secretVal.trim();
          keyId = "cs_key";
        } else {
          keyId = secretVal;
        }
      }
    }
    if (secret) {
      try {
        const otp = await generateTOTPWebCrypto(secret);
        return `${keyId}:${otp}`;
      } catch (err) {
        console.warn("[TOTP generation failed]", err);
        return keyId;
      }
    }
    return keyId;
  }

  // src/hostSync.ts
  function syncSSHHost(server) {
    const sshCfg = server.connection?.ssh || (server.host ? {
      host: server.host,
      port: server.port || 22,
      user: server.user || "root",
      identity: server.identity || ""
    } : null);
    const cs = getCS();
    if (cs?.ssh && typeof cs.ssh.list === "function") {
      const existingHosts = cs.ssh.list() || [];
      const targetHostNorm = (sshCfg?.host || "").trim().toLowerCase();
      const targetUserNorm = (sshCfg?.user || "root").trim().toLowerCase();
      const targetPort = Number(sshCfg?.port) || 22;
      const existing = (server.sshHostRef ? existingHosts.find((h) => h.id === server.sshHostRef) : void 0) || existingHosts.find((h) => h.id === server.id) || (targetHostNorm ? existingHosts.find((h) => {
        const hAddr = (h.host || h.address || "").trim().toLowerCase();
        const hUser = (h.user || h.username || "root").trim().toLowerCase();
        const hPort = Number(h.port) || 22;
        return hAddr === targetHostNorm && hUser === targetUserNorm && hPort === targetPort;
      }) : void 0);
      if (existing) {
        if (typeof cs.ssh.setLastActiveHostId === "function") {
          cs.ssh.setLastActiveHostId(existing.id);
        }
        return existing;
      }
    }
    if (!sshCfg || !sshCfg.host) {
      if (server.sshHostRef) {
        return { id: server.sshHostRef, name: server.name || server.id, host: server.sshHostRef };
      }
      return null;
    }
    const hostObj = {
      id: server.sshHostRef || server.id,
      name: server.name || server.id,
      host: sshCfg.host,
      port: sshCfg.port || 22,
      user: sshCfg.user || "root",
      identityId: sshCfg.identity || "",
      authType: sshCfg.identity ? "vault" : "private_key",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    if (cs?.ssh && typeof cs.ssh.save === "function") {
      try {
        cs.ssh.save(hostObj);
        if (typeof cs.ssh.setLastActiveHostId === "function") {
          cs.ssh.setLastActiveHostId(hostObj.id);
        }
      } catch (err) {
        console.warn("[syncSSHHost error]", err);
      }
    } else if (typeof fetch !== "undefined") {
      fetch("/api/hosts", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-ConfigStudio-Web": "1" },
        body: JSON.stringify(hostObj)
      }).catch((err) => console.warn("[syncSSHHost API error]", err));
    }
    return hostObj;
  }
  async function fetchCoreHosts() {
    let coreHosts = [];
    const cs = getCS();
    if (cs?.ssh) {
      if (typeof cs.ssh.fetchFromServer === "function") {
        try {
          const list = await cs.ssh.fetchFromServer();
          if (Array.isArray(list) && list.length > 0) {
            return list;
          }
        } catch (err) {
          console.warn("[fetchCoreHosts] Failed to load hosts via ssh service:", err);
        }
      }
      if (typeof cs.ssh.list === "function") {
        const list = cs.ssh.list();
        if (Array.isArray(list) && list.length > 0) {
          return list;
        }
      }
    }
    if (typeof fetch !== "undefined") {
      try {
        const res = await fetch("/api/hosts", { headers: { "X-ConfigStudio-Web": "1" } });
        if (res.ok) {
          const data = await res.json();
          coreHosts = Array.isArray(data) ? data : data.hosts || [];
        }
      } catch (err) {
        console.warn("[fetchCoreHosts] Failed to load core hosts via fetch:", err);
      }
    }
    return coreHosts;
  }
  async function fetchVaultSecrets() {
    let vaultSecrets = [];
    const cs = getCS();
    if (cs?.secrets && typeof cs.secrets.list === "function") {
      try {
        const list = await cs.secrets.list();
        if (Array.isArray(list)) return list;
      } catch (err) {
        console.warn("[fetchVaultSecrets] Failed via bridge:", err);
      }
    }
    if (typeof fetch !== "undefined") {
      try {
        const res = await fetch("/api/secrets", { headers: { "X-ConfigStudio-Web": "1" } });
        if (res.ok) {
          const data = await res.json();
          vaultSecrets = Array.isArray(data) ? data : data.secrets || [];
        }
      } catch (err) {
        console.warn("[fetchVaultSecrets] Failed to load secrets from Vault:", err);
      }
    }
    return vaultSecrets;
  }

  // src/api.ts
  async function apiFetch(url, options = {}) {
    return requestJSON(url, {
      ...options,
      headers: options.headers || void 0
    });
  }
  async function fetchServers() {
    const data = await apiFetch("/api/servers");
    return data.servers || [];
  }
  async function saveServer(server) {
    return await apiFetch("/api/servers", {
      method: "POST",
      body: JSON.stringify(server)
    });
  }
  async function deleteServer(serverId, opts) {
    const params = new URLSearchParams();
    if (opts?.deleteSecret === false) params.set("deleteSecret", "false");
    if (opts?.deleteHost === true) params.set("deleteHost", "true");
    const qs = params.toString();
    const url = `/api/servers/${encodeURIComponent(serverId)}${qs ? `?${qs}` : ""}`;
    return await apiFetch(url, {
      method: "DELETE"
    });
  }
  async function uninstallAgent(serverId, payload) {
    return await apiFetch(`/api/servers/uninstall-agent/${encodeURIComponent(serverId)}`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }
  async function pingServer(serverId) {
    return await apiFetch(`/api/servers/ping/${encodeURIComponent(serverId)}`, {
      method: "POST"
    });
  }
  async function fetchRawYaml() {
    return requestText("/api/servers/raw");
  }
  async function saveRawYaml(content) {
    await apiFetch("/api/servers/raw", {
      method: "PUT",
      body: JSON.stringify({ content })
    });
  }
  async function probeAgentEndpoint(url, headers = {}, timeoutMs = 3500) {
    const authorization = headers.Authorization || headers.authorization || "";
    const res = await apiFetch(
      "/api/servers/probe-agent",
      {
        method: "POST",
        body: JSON.stringify({ url, authorization, timeoutMs })
      }
    );
    if (res.status === 0 && !res.ok && res.error) {
      throw new Error(res.error);
    }
    return { ok: Boolean(res.ok), status: Number(res.status || 0), data: res.data ?? null };
  }
  async function saveCoreSshHost(host) {
    await apiFetch("/api/hosts", {
      method: "POST",
      body: JSON.stringify(host)
    });
  }
  async function fetchLocalDirTree(dirPath) {
    return apiFetch(`/api/fs/tree?path=${encodeURIComponent(dirPath)}`);
  }
  async function fetchRemoteDirTree(agentUrl, token, dirPath) {
    return apiFetch(`/api/remote-proxy/api/fs/tree?path=${encodeURIComponent(dirPath)}`, {
      headers: {
        "X-Remote-Target": agentUrl,
        Authorization: `Bearer ${token}`
      }
    });
  }
  async function writeRemoteAgentFile(agentUrl, token, filePath, content) {
    await apiFetch("/api/remote-proxy/api/fs/write", {
      method: "POST",
      headers: {
        "X-Remote-Target": agentUrl,
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ path: filePath, content })
    });
  }
  async function listRemoteTokens(agentUrl, token) {
    return apiFetch("/api/remote-proxy/api/tokens", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Remote-Target": agentUrl
      }
    });
  }
  async function deleteRemoteToken(agentUrl, token, tokenId) {
    await apiFetch(`/api/remote-proxy/api/tokens/${encodeURIComponent(tokenId)}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Remote-Target": agentUrl
      }
    });
  }
  async function createRemoteToken(agentUrl, token, payload) {
    await apiFetch("/api/remote-proxy/api/tokens", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "X-Remote-Target": agentUrl
      },
      body: JSON.stringify(payload)
    });
  }
  async function openBatchInstallStream(url, signal) {
    const res = await fetch(url, {
      headers: {
        "X-ConfigStudio-Web": "1",
        Accept: "text/event-stream"
      },
      signal
    });
    if (!res.ok) {
      let msg = res.statusText;
      try {
        const j = await res.json();
        if (j && j.error) msg = j.error;
      } catch {
      }
      throw new Error(`HTTP ${res.status}: ${msg}`);
    }
    return res;
  }
  async function installAgent(serverId, payload) {
    return await apiFetch(`/api/servers/install-agent/${encodeURIComponent(serverId)}`, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }
  async function saveVaultSecret(item) {
    const cs = getCS();
    if (cs?.secrets?.set) {
      try {
        const secretPayload = {
          id: item.id,
          label: item.title,
          category: item.type,
          title: item.title,
          type: item.type,
          scope: item.scope || "shared",
          pluginId: item.pluginId || "servers",
          value: item.value
        };
        await cs.secrets.set(secretPayload);
        return { success: true };
      } catch (err) {
        console.warn("[saveVaultSecret] Bridge set failed, falling back to REST API:", err);
      }
    }
    return await apiFetch("/api/secrets/save", {
      method: "POST",
      body: JSON.stringify({
        id: item.id,
        title: item.title,
        type: item.type,
        scope: item.scope || "shared",
        pluginId: item.pluginId || "servers",
        value: item.value
      })
    });
  }
  async function getVaultSecret(id) {
    if (!id) return null;
    const cs = getCS();
    if (cs?.secrets?.get) {
      try {
        const val = await cs.secrets.get(id);
        if (val) return val;
      } catch (_) {
      }
    }
    try {
      const res = await apiFetch("/api/secrets/get", {
        method: "POST",
        body: JSON.stringify({ id })
      });
      return res && res.value ? res.value : null;
    } catch (_) {
      return null;
    }
  }

  // src/ui/domUtils.ts
  function extractHostname(raw) {
    const val = (raw || "").trim();
    if (!val) return "";
    if (/^https?:\/\//i.test(val)) {
      try {
        return new URL(val).hostname || val;
      } catch {
        return val;
      }
    }
    return val;
  }
  function showToast(msg, type = "info") {
    try {
      const cs = getCS();
      if (cs) {
        if (typeof cs.showNotification === "function") {
          cs.showNotification(msg, type);
          return;
        }
        if (typeof cs.showToast === "function") {
          cs.showToast(msg, type);
          return;
        }
        if (cs.ui && typeof cs.ui.toast === "function") {
          cs.ui.toast(msg, type);
          return;
        }
      }
      console.log(`[Toast ${type}]`, msg);
    } catch (err) {
      console.warn("[Toast fallback]", msg, err);
    }
  }

  // src/ui/batchImportLinksModal.ts
  function openBatchImportLinksModal() {
    const cs = getCS();
    if (!cs?.ui) return;
    const existingServers = store.getServers();
    const existingIds = new Set(existingServers.map((s) => s.id));
    let conflictModeVal = "update";
    const controllers = [];
    const cleanup = () => {
      while (controllers.length > 0) controllers.pop()?.destroy?.();
    };
    let parsedItems = [];
    let isImporting = false;
    let isPinging = false;
    const modalCtrl = cs.ui.renderModal({
      title: "\u041F\u0430\u043A\u0435\u0442\u043D\u044B\u0439 \u0438\u043C\u043F\u043E\u0440\u0442 \u0430\u0433\u0435\u043D\u0442\u043E\u0432 \u043F\u043E \u0441\u0441\u044B\u043B\u043A\u0430\u043C (Batch Link Import)",
      size: "lg",
      height: "fixed",
      allowMaximize: true,
      showFooter: true,
      onClose: cleanup
    });
    const modal = modalCtrl.bodyEl;
    modal.style.cssText = "padding:16px 20px;display:flex;flex-direction:column;gap:14px;";
    modal.innerHTML = `
      <!-- Banner -->
      <div style="background:var(--cs-srv-bg-subtle);border:1px solid var(--cs-srv-border);border-radius:10px;padding:12px 14px;font-size:12px;color:var(--cs-srv-text-primary);line-height:1.5;">
        \u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u0441\u043F\u0438\u0441\u043E\u043A \u0441\u0441\u044B\u043B\u043E\u043A \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F <code>cs-agent://...</code> (\u043F\u043E\u043B\u0443\u0447\u0435\u043D\u043D\u044B\u0445 \u043F\u043E\u0441\u043B\u0435 \u0440\u0430\u0437\u0432\u0435\u0440\u0442\u044B\u0432\u0430\u043D\u0438\u044F \u0441\u043A\u0440\u0438\u043F\u0442\u043E\u043C, Ansible \u0438\u043B\u0438 \u0438\u0437 \u043A\u043E\u043D\u0441\u043E\u043B\u0438 \u0430\u0433\u0435\u043D\u0442\u043E\u0432).
        \u0421\u0438\u0441\u0442\u0435\u043C\u0430 \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438 \u0438\u0437\u0432\u043B\u0435\u0447\u0435\u0442 \u0441\u0435\u0442\u0435\u0432\u043E\u0439 \u0430\u0434\u0440\u0435\u0441, API \u0442\u043E\u043A\u0435\u043D, Base32 TOTP \u0441\u0435\u043A\u0440\u0435\u0442 \u0438 \u0440\u0430\u0431\u043E\u0447\u0438\u0435 \u043F\u0430\u043F\u043A\u0438, \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442 \u0443\u0447\u0435\u0442\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435 \u0432 <b>Core Vault</b> \u0438 \u0437\u0430\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u0443\u0435\u0442 \u0443\u0437\u043B\u044B \u0432 <b>servers.yaml</b>.
      </div>

      <!-- Links Input Area -->
      <div style="background:var(--cs-srv-bg-base);border:1px solid var(--cs-srv-border);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <label class="cs-fleet-form-label" style="font-weight:600;font-size:12px;">
            \u0421\u0441\u044B\u043B\u043A\u0438 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F (\u043F\u043E \u043E\u0434\u043D\u043E\u0439 \u043D\u0430 \u0441\u0442\u0440\u043E\u043A\u0443 \u0438\u043B\u0438 \u0444\u0440\u0430\u0433\u043C\u0435\u043D\u0442\u044B \u043B\u043E\u0433\u043E\u0432)
          </label>
          <div style="display:flex;gap:6px;">
            <div id="cs-batch-links-paste-host"></div>
            <div id="cs-batch-links-sample-host"></div>
            <div id="cs-batch-links-clear-host"></div>
          </div>
        </div>

        <div id="cs-batch-links-textarea-host"></div>

        <!-- Live Parse Summary Bar -->
        <div id="cs-batch-parse-summary" style="display:flex;align-items:center;justify-content:space-between;font-size:11px;color:var(--cs-srv-text-muted);">
          <span>\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0438\u043B\u0438 \u0432\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u0441\u0441\u044B\u043B\u043A\u0438 \u0434\u043B\u044F \u043F\u0440\u0435\u0434\u0432\u0430\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0433\u043E \u0430\u043D\u0430\u043B\u0438\u0437\u0430...</span>
          <span id="cs-batch-count-badge" style="font-weight:600;display:none;"></span>
        </div>
      </div>

      <!-- Batch Target Defaults (Group, Tags, Conflict Rule) -->
      <div style="background:var(--cs-srv-bg-base);border:1px solid var(--cs-srv-border);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:10px;">
        <div style="font-weight:600;font-size:12px;color:var(--cs-srv-text-primary);">\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0438\u043C\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0435\u043C\u043E\u0439 \u043F\u0430\u0440\u0442\u0438\u0438</div>
        <div class="cs-fleet-form-grid" style="grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));gap:10px;">
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">\u0413\u0440\u0443\u043F\u043F\u0430 \u0444\u043B\u043E\u0442\u0430</label>
            <div id="cs-batch-group-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">\u0422\u0435\u0433\u0438 \u0443\u0437\u043B\u043E\u0432 (\u0447\u0435\u0440\u0435\u0437 \u0437\u0430\u043F\u044F\u0442\u0443\u044E)</label>
            <div id="cs-batch-tags-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">\u041F\u0440\u0438 \u0441\u043E\u0432\u043F\u0430\u0434\u0435\u043D\u0438\u0438 ID \u0432 \u0438\u043D\u0432\u0435\u043D\u0442\u0430\u0440\u0435</label>
            <div id="cs-batch-conflict-mode-host"></div>
          </div>
        </div>
      </div>

      <!-- Preview Table Section -->
      <div id="cs-batch-preview-section" style="display:none;flex-direction:column;gap:8px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="font-weight:600;font-size:12px;color:var(--cs-srv-text-primary);">
            \u0420\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D\u043D\u044B\u0435 \u0441\u0435\u0440\u0432\u0435\u0440\u044B: <span id="cs-batch-selected-stat" style="color:var(--cs-srv-accent);font-weight:700;">0 / 0</span>
          </div>
          <div style="display:flex;gap:6px;">
            <div id="cs-batch-btn-select-all-host"></div>
            <div id="cs-batch-btn-deselect-all-host"></div>
            <div id="cs-batch-btn-ping-all-host"></div>
          </div>
        </div>

        <div id="cs-batch-preview-table-host"></div>
      </div>

      <!-- Execution Progress & Live Log -->
      <div id="cs-batch-progress-section" style="display:none;flex-direction:column;gap:8px;border-top:1px solid var(--cs-srv-border);padding-top:10px;">
        <div id="cs-batch-progress-bar-host"></div>
        <div id="cs-batch-log-console-host" style="background:#0d1117;border-radius:6px;"></div>
      </div>
  `;
    modalCtrl.footerEl.innerHTML = `
      <div style="font-size:11px;color:var(--cs-srv-text-muted);" id="cs-batch-footer-info">
        \u0413\u043E\u0442\u043E\u0432\u043E \u043A \u0438\u043C\u043F\u043E\u0440\u0442\u0443: 0 \u0443\u0437\u043B\u043E\u0432
      </div>
      <div style="display:flex;gap:8px;">
        <div id="cs-batch-links-cancel-host"></div>
        <div id="cs-batch-import-submit-host"></div>
      </div>
  `;
    const closeModal = async () => {
      if (isImporting) {
        const ok = await cs.ui.confirm({
          title: "\u041F\u0440\u0435\u0440\u0432\u0430\u0442\u044C \u0438\u043C\u043F\u043E\u0440\u0442?",
          message: "\u0418\u043C\u043F\u043E\u0440\u0442 \u0443\u0437\u043B\u043E\u0432 \u043D\u0430\u0445\u043E\u0434\u0438\u0442\u0441\u044F \u0432 \u043F\u0440\u043E\u0446\u0435\u0441\u0441\u0435 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u044F. \u041F\u0440\u0435\u0440\u0432\u0430\u0442\u044C \u0437\u0430\u043A\u0440\u044B\u0442\u0438\u0435?",
          confirmText: "\u041F\u0440\u0435\u0440\u0432\u0430\u0442\u044C",
          cancelText: "\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u044C",
          variant: "warning"
        });
        if (!ok) return;
      }
      modalCtrl.close();
    };
    controllers.push(
      cs.ui.renderButton(modalCtrl.footerEl.querySelector("#cs-batch-links-cancel-host"), {
        label: "\u041E\u0442\u043C\u0435\u043D\u0430",
        variant: "secondary",
        size: "sm",
        onClick: () => {
          void closeModal();
        }
      })
    );
    const textareaCtrl = cs.ui.renderTextarea(modal.querySelector("#cs-batch-links-textarea-host"), {
      rows: 4,
      className: "font-mono text-xs",
      placeholder: "cs-agent://cs_key_...:BASE32...@192.168.1.10:8085/?roots=/opt/projects#prod-web-01\ncs-agent://cs_key_...:BASE32...@192.168.1.11:8085/?roots=/opt/projects#prod-web-02",
      onChange: () => updateParsedView()
    });
    const groupCtrl = cs.ui.renderInput(modal.querySelector("#cs-batch-group-host"), {
      value: "Agents"
    });
    const tagsCtrl = cs.ui.renderInput(modal.querySelector("#cs-batch-tags-host"), {
      value: "agent, remote"
    });
    controllers.push(textareaCtrl, groupCtrl, tagsCtrl);
    const summaryEl = modal.querySelector("#cs-batch-parse-summary");
    const badgeEl = modal.querySelector("#cs-batch-count-badge");
    const previewSection = modal.querySelector("#cs-batch-preview-section");
    const previewTableHost = modal.querySelector("#cs-batch-preview-table-host");
    const selectedStatEl = modal.querySelector("#cs-batch-selected-stat");
    const footerInfoEl = modalCtrl.footerEl.querySelector("#cs-batch-footer-info");
    const progressCtrl = cs.ui.renderProgressBar(
      modal.querySelector("#cs-batch-progress-bar-host"),
      {
        value: 0,
        label: "\u0418\u043C\u043F\u043E\u0440\u0442 \u0443\u0437\u043B\u043E\u0432...",
        showValue: true,
        variant: "accent",
        size: "sm"
      }
    );
    controllers.push(progressCtrl);
    const submitBtnCtrl = cs.ui.renderButton(
      modalCtrl.footerEl.querySelector("#cs-batch-import-submit-host"),
      {
        label: "\u0418\u043C\u043F\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0432 \u0444\u043B\u043E\u0442",
        iconHtml: ICONS.check,
        variant: "primary",
        size: "sm",
        disabled: true,
        onClick: () => {
          void runBatchImport();
        }
      }
    );
    controllers.push(submitBtnCtrl);
    controllers.push(
      cs.ui.renderDropdown(modal.querySelector("#cs-batch-conflict-mode-host"), {
        size: "sm",
        value: conflictModeVal,
        options: [
          { value: "update", label: "\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0441\u0443\u0449\u0435\u0441\u0442\u0432\u0443\u044E\u0449\u0438\u0439 \u0443\u0437\u0435\u043B" },
          { value: "unique", label: "\u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0443\u043D\u0438\u043A\u0430\u043B\u044C\u043D\u044B\u0439 ID (-2, -3)" }
        ],
        onChange: (val) => {
          conflictModeVal = val || "update";
          updateParsedView();
        }
      })
    );
    const progressSection = modal.querySelector("#cs-batch-progress-section");
    const logScrollCtrl = cs.ui.renderScrollArea(
      modal.querySelector("#cs-batch-log-console-host"),
      { orientation: "vertical", maxHeight: "120px" }
    );
    controllers.push(logScrollCtrl);
    const logConsole = logScrollCtrl.contentEl;
    logConsole.style.cssText = "color:#c9d1d9;font-family:monospace;font-size:11px;padding:8px 10px;line-height:1.4;display:flex;flex-direction:column;gap:2px;";
    function addLog(msg, color = "#c9d1d9") {
      const time = (/* @__PURE__ */ new Date()).toLocaleTimeString();
      const line = document.createElement("div");
      line.style.color = color;
      line.textContent = `[${time}] ${msg}`;
      logConsole.appendChild(line);
      logConsole.scrollTop = logConsole.scrollHeight;
    }
    function updateParsedView() {
      const rawText = textareaCtrl.getValue().trim();
      if (!rawText) {
        parsedItems = [];
        previewSection.style.display = "none";
        badgeEl.style.display = "none";
        summaryEl.innerHTML = "<span>\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0438\u043B\u0438 \u0432\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u0441\u0441\u044B\u043B\u043A\u0438 \u0434\u043B\u044F \u043F\u0440\u0435\u0434\u0432\u0430\u0440\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0433\u043E \u0430\u043D\u0430\u043B\u0438\u0437\u0430...</span>";
        submitBtnCtrl.setDisabled(true);
        footerInfoEl.textContent = "\u0413\u043E\u0442\u043E\u0432\u043E \u043A \u0438\u043C\u043F\u043E\u0440\u0442\u0443: 0 \u0443\u0437\u043B\u043E\u0432";
        return;
      }
      const parseResult = parseMultipleAgentConnectionLinks(rawText);
      const conflictMode = conflictModeVal;
      parsedItems = parseResult.items.map((item) => {
        let finalId = item.nodeId;
        if (conflictMode === "unique" && existingIds.has(finalId)) {
          let counter = 2;
          while (existingIds.has(`${item.nodeId}-${counter}`)) {
            counter++;
          }
          finalId = `${item.nodeId}-${counter}`;
        }
        return {
          ...item,
          nodeId: finalId,
          selected: true,
          pingStatus: "\u041D\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043E",
          pingColor: "var(--cs-srv-text-muted)"
        };
      });
      badgeEl.style.display = "inline-block";
      if (parsedItems.length > 0) {
        badgeEl.style.color = "#10b981";
        badgeEl.textContent = `\u2713 \u041D\u0430\u0439\u0434\u0435\u043D\u043E: ${parsedItems.length}`;
        let warnText = "";
        if (parseResult.warnings.length > 0) {
          warnText = ` (\u043F\u0440\u043E\u043F\u0443\u0449\u0435\u043D\u043E \u043D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0445 \u0441\u0442\u0440\u043E\u043A: ${parseResult.warnings.length})`;
        }
        summaryEl.innerHTML = `<span style="color:#10b981;font-weight:600;">\u0420\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D\u043E ${parsedItems.length} \u0441\u0441\u044B\u043B\u043E\u043A${warnText}</span>`;
        previewSection.style.display = "flex";
      } else {
        badgeEl.style.color = "#ef4444";
        badgeEl.textContent = "0 \u0441\u0441\u044B\u043B\u043E\u043A";
        summaryEl.innerHTML = `<span style="color:#ef4444;">\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043D\u0430\u0439\u0442\u0438 \u0432\u0430\u043B\u0438\u0434\u043D\u044B\u0445 \u0441\u0441\u044B\u043B\u043E\u043A cs-agent://</span>`;
        previewSection.style.display = "none";
      }
      renderTable();
      updateSubmitState();
    }
    const previewTableCtrl = cs.ui.renderTable(previewTableHost, {
      dense: true,
      selectable: true,
      maxHeight: "230px",
      rowKey: (_item, idx) => String(idx),
      emptyTitle: "\u0421\u0441\u044B\u043B\u043A\u0438 \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B",
      onSelectionChange: (keys) => {
        const selectedSet = new Set(keys.map(String));
        parsedItems.forEach((item, idx) => {
          item.selected = selectedSet.has(String(idx));
        });
        updateSubmitState();
      },
      afterRender: (rootEl) => {
        rootEl.querySelectorAll(".cs-batch-item-name").forEach((inp) => {
          const inputEl = inp;
          inputEl.oninput = () => {
            const idx = Number(inputEl.getAttribute("data-idx"));
            if (parsedItems[idx]) {
              parsedItems[idx].nodeName = inputEl.value.trim() || parsedItems[idx].nodeId;
            }
          };
        });
      },
      columns: [
        {
          key: "nodeName",
          label: "\u0418\u043C\u044F \u0443\u0437\u043B\u0430",
          render: (item, idx) => ({
            html: `<input type="text" class="cs-batch-item-name" data-idx="${idx}" value="${escapeHtml(item.nodeName)}" />`
          })
        },
        {
          key: "nodeId",
          label: "ID \u0443\u0437\u043B\u0430",
          render: (item) => {
            const isExisting = existingIds.has(item.nodeId);
            const conflictBadge = isExisting ? `<span style="display:inline-block;padding:1px 4px;border-radius:4px;font-size:9px;background:#f59e0b22;color:#f59e0b;font-weight:600;margin-left:4px;">\u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435</span>` : `<span style="display:inline-block;padding:1px 4px;border-radius:4px;font-size:9px;background:#10b98122;color:#10b981;font-weight:600;margin-left:4px;">\u043D\u043E\u0432\u044B\u0439</span>`;
            return {
              html: `<span style="font-family:monospace;font-weight:600;color:var(--cs-srv-accent);">${escapeHtml(item.nodeId)}</span>${conflictBadge}`
            };
          }
        },
        {
          key: "host",
          label: "\u0410\u0434\u0440\u0435\u0441 \u0445\u043E\u0441\u0442\u0430",
          render: (item) => ({
            html: `<span style="font-family:monospace;">${escapeHtml(item.host)}:${item.port}${item.tls ? ' <span style="color:#10b981;font-size:9px;font-weight:700;">TLS</span>' : ""}</span>`
          })
        },
        {
          key: "roots",
          label: "\u0420\u0430\u0431\u043E\u0447\u0438\u0435 \u043F\u0430\u043F\u043A\u0438 (Roots)",
          hideBelow: "sm",
          render: (item) => {
            const rootsDisplay = item.roots && item.roots.length > 0 ? item.roots.join(", ") : "/";
            return {
              html: `<span style="font-size:10px;color:var(--cs-srv-text-muted);display:inline-block;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(rootsDisplay)}">${escapeHtml(rootsDisplay)}</span>`
            };
          }
        },
        {
          key: "keyId",
          label: "\u041A\u043B\u044E\u0447 / TOTP",
          hideBelow: "md",
          render: (item) => ({
            html: `<span style="font-family:monospace;font-size:10px;" title="${escapeHtml(item.keyId)}">${escapeHtml(item.keyId.slice(0, 10))}... <span style="color:var(--cs-srv-text-muted);">/ \u2022\u2022\u2022\u2022\u2022</span></span>`
          })
        },
        {
          key: "pingStatus",
          label: "\u0421\u0442\u0430\u0442\u0443\u0441 \u0441\u0432\u044F\u0437\u0438",
          width: "125px",
          render: (item) => ({
            html: `<span style="font-weight:600;font-size:10px;color:${item.pingColor || "var(--cs-srv-text-muted)"};">${escapeHtml(item.pingStatus || "\u041D\u0435 \u043F\u0440\u043E\u0432\u0435\u0440\u0435\u043D\u043E")}</span>`
          })
        }
      ],
      data: [],
      selectedKeys: []
    });
    controllers.push(previewTableCtrl);
    function renderTable() {
      previewTableCtrl.update({
        data: [...parsedItems],
        selectedKeys: parsedItems.map((item, idx) => item.selected ? String(idx) : "").filter(Boolean)
      });
    }
    function updateSubmitState() {
      const selectedCount = parsedItems.filter((i) => i.selected).length;
      selectedStatEl.textContent = `${selectedCount} / ${parsedItems.length}`;
      footerInfoEl.textContent = `\u0413\u043E\u0442\u043E\u0432\u043E \u043A \u0438\u043C\u043F\u043E\u0440\u0442\u0443: ${selectedCount} \u0443\u0437\u043B\u043E\u0432`;
      submitBtnCtrl.setDisabled(selectedCount === 0 || isImporting);
      submitBtnCtrl.setLabel(`\u0418\u043C\u043F\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C ${selectedCount} \u0443\u0437\u043B\u043E\u0432`);
    }
    async function pingItem(idx) {
      const item = parsedItems[idx];
      item.pingStatus = "\u231B \u0422\u0435\u0441\u0442...";
      item.pingColor = "var(--cs-srv-accent)";
      renderTable();
      const start = performance.now();
      try {
        const otp = await generateTOTPWebCrypto(item.secret);
        const testUrl = `${item.tls ? "https" : "http"}://${item.host}:${item.port}/api/status`;
        const probe = await probeAgentEndpoint(testUrl, { Authorization: `Bearer ${item.keyId}:${otp}` }, 3500);
        const ms = Math.round(performance.now() - start);
        if (probe.ok) {
          const level = probe.data?.accessLevel || "Read/Write";
          item.pingStatus = `\u2713 \u041E\u043D\u043B\u0430\u0439\u043D (${ms}ms) [${level}]`;
          item.pingColor = "#10b981";
        } else {
          item.pingStatus = `\u26A0 HTTP ${probe.status}`;
          item.pingColor = "#f59e0b";
        }
      } catch (err) {
        item.pingStatus = `\u2715 ${err.message || "\u0421\u0431\u043E\u0439"}`;
        item.pingColor = "#ef4444";
      }
      renderTable();
    }
    const pingBtnCtrl = cs.ui.renderButton(modal.querySelector("#cs-batch-btn-ping-all-host"), {
      label: "\u26A1 \u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0441\u0432\u044F\u0437\u044C",
      variant: "secondary",
      size: "xs",
      onClick: async () => {
        if (isPinging) return;
        isPinging = true;
        pingBtnCtrl.setDisabled(true);
        pingBtnCtrl.setLoading(true);
        pingBtnCtrl.setLabel("\u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430...");
        const selectedIndices = parsedItems.map((item, idx) => item.selected ? idx : -1).filter((i) => i >= 0);
        await Promise.allSettled(selectedIndices.map((idx) => pingItem(idx)));
        pingBtnCtrl.setLoading(false);
        pingBtnCtrl.setDisabled(false);
        pingBtnCtrl.setLabel("\u26A1 \u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0441\u0432\u044F\u0437\u044C");
        isPinging = false;
      }
    });
    controllers.push(
      pingBtnCtrl,
      cs.ui.renderButton(modal.querySelector("#cs-batch-btn-select-all-host"), {
        label: "\u0412\u044B\u0431\u0440\u0430\u0442\u044C \u0432\u0441\u0435",
        variant: "secondary",
        size: "xs",
        onClick: () => {
          parsedItems.forEach((i) => i.selected = true);
          renderTable();
          updateSubmitState();
        }
      }),
      cs.ui.renderButton(modal.querySelector("#cs-batch-btn-deselect-all-host"), {
        label: "\u0421\u043D\u044F\u0442\u044C",
        variant: "secondary",
        size: "xs",
        onClick: () => {
          parsedItems.forEach((i) => i.selected = false);
          renderTable();
          updateSubmitState();
        }
      }),
      cs.ui.renderButton(modal.querySelector("#cs-batch-links-paste-host"), {
        label: "\u{1F4CB} \u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C",
        variant: "secondary",
        size: "xs",
        onClick: async () => {
          try {
            const text = await navigator.clipboard.readText();
            if (text) {
              textareaCtrl.setValue(text);
              updateParsedView();
              showToast("\u0421\u0441\u044B\u043B\u043A\u0438 \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \u0438\u0437 \u0431\u0443\u0444\u0435\u0440\u0430 \u043E\u0431\u043C\u0435\u043D\u0430", "success");
            }
          } catch (err) {
            showToast("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u0434\u043E\u0441\u0442\u0443\u043F \u043A \u0431\u0443\u0444\u0435\u0440\u0443 \u043E\u0431\u043C\u0435\u043D\u0430. \u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u0432\u0440\u0443\u0447\u043D\u0443\u044E (Ctrl+V)", "warning");
          }
        }
      }),
      cs.ui.renderButton(modal.querySelector("#cs-batch-links-clear-host"), {
        label: "\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C",
        variant: "secondary",
        size: "xs",
        onClick: () => {
          textareaCtrl.setValue("");
          updateParsedView();
        }
      }),
      cs.ui.renderButton(modal.querySelector("#cs-batch-links-sample-host"), {
        label: "\u041F\u0440\u0438\u043C\u0435\u0440",
        variant: "secondary",
        size: "xs",
        onClick: () => {
          textareaCtrl.setValue(`# \u0414\u0435\u043C\u043E\u043D\u0441\u0442\u0440\u0430\u0446\u0438\u043E\u043D\u043D\u044B\u0439 \u0441\u043F\u0438\u0441\u043E\u043A \u0443\u0437\u043B\u043E\u0432 \u0430\u0433\u0435\u043D\u0442\u043E\u0432
cs-agent://cs_key_56643d5586e39415ec34721cfc1b31b6:JBSWY3DPEHPK3PXP@192.168.1.101:8085/?roots=/opt/projects,/var/www#prod-frontend-01
cs-agent://cs_key_77743d5586e39415ec34721cfc1b31b7:KRSXG5CTMVRXEZLU@192.168.1.102:8085/?roots=/opt/projects,/var/log#prod-backend-01
cs-agent://cs_key_88843d5586e39415ec34721cfc1b31b8:ORSXG5CTMVRXEZLV@192.168.1.103:9085/?roots=/data/db#prod-database-01`);
          updateParsedView();
        }
      })
    );
    async function runBatchImport() {
      const targets = parsedItems.filter((i) => i.selected);
      if (targets.length === 0 || isImporting) return;
      isImporting = true;
      submitBtnCtrl.setDisabled(true);
      submitBtnCtrl.setLoading(true);
      progressSection.style.display = "flex";
      logConsole.innerHTML = "";
      const targetGroup = groupCtrl.getValue().trim() || "Agents";
      const targetTags = tagsCtrl.getValue().split(",").map((t) => t.trim()).filter(Boolean);
      if (targetTags.length === 0) {
        targetTags.push("agent", "remote");
      }
      addLog(`\u0417\u0430\u043F\u0443\u0441\u043A \u043F\u0430\u043A\u0435\u0442\u043D\u043E\u0433\u043E \u0438\u043C\u043F\u043E\u0440\u0442\u0430: \u0446\u0435\u043B\u0435\u0432\u044B\u0445 \u0443\u0437\u043B\u043E\u0432: ${targets.length}, \u0433\u0440\u0443\u043F\u043F\u0430: "${targetGroup}"`, "#38bdf8");
      let successCount = 0;
      let failCount = 0;
      for (let i = 0; i < targets.length; i++) {
        const item = targets[i];
        const percent = Math.round((i + 1) / targets.length * 100);
        progressCtrl.update({
          value: percent,
          label: `\u0418\u043C\u043F\u043E\u0440\u0442 \u0443\u0437\u043B\u0430 ${i + 1} \u0438\u0437 ${targets.length}: ${item.nodeName}`
        });
        try {
          const vaultSecretId = `agent:${item.nodeId}`;
          const secretVal = JSON.stringify({
            keyId: item.keyId,
            secret: item.secret
          });
          await saveVaultSecret({
            id: vaultSecretId,
            title: `Agent Credentials (${item.nodeName})`,
            type: "agent_credentials",
            scope: "shared",
            pluginId: "servers",
            value: secretVal
          });
          addLog(`[${item.nodeId}] \u0421\u0435\u043A\u0440\u0435\u0442 Core Vault (${vaultSecretId}) \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D`, "#10b981");
          const serverNode = {
            id: item.nodeId,
            name: item.nodeName || item.nodeId,
            group: targetGroup,
            tags: targetTags,
            icon: "server",
            connection: {
              agent: {
                enabled: true,
                host: item.host,
                url: `${item.tls ? "https" : "http"}://${item.host}:${item.port}`,
                port: item.port,
                roots: item.roots && item.roots.length > 0 ? item.roots : ["/"],
                vaultSecret: vaultSecretId,
                tlsVerify: false
              }
            }
          };
          await saveServer(serverNode);
          addLog(`[${item.nodeId}] \u0423\u0437\u0435\u043B \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u0437\u0430\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u043E\u0432\u0430\u043D \u0432 servers.yaml (${item.host}:${item.port})`, "#10b981");
          successCount++;
        } catch (err) {
          addLog(`[${item.nodeId}] \u041E\u0448\u0438\u0431\u043A\u0430 \u0438\u043C\u043F\u043E\u0440\u0442\u0430: ${err.message || err}`, "#ef4444");
          failCount++;
        }
      }
      addLog(`\u041F\u0430\u043A\u0435\u0442\u043D\u044B\u0439 \u0438\u043C\u043F\u043E\u0440\u0442 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D: \u0443\u0441\u043F\u0435\u0448\u043D\u043E: ${successCount}, \u043E\u0448\u0438\u0431\u043E\u043A: ${failCount}`, successCount > 0 ? "#10b981" : "#ef4444");
      try {
        await fleet.loadAndSyncServers();
      } catch (_) {
      }
      showToast(`\u0418\u043C\u043F\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u043E ${successCount} \u0430\u0433\u0435\u043D\u0442\u043E\u0432 \u0432 \u0444\u043B\u043E\u0442!`, successCount > 0 ? "success" : "error");
      isImporting = false;
      submitBtnCtrl.setLoading(false);
      submitBtnCtrl.setLabel("\u0413\u043E\u0442\u043E\u0432\u043E");
      submitBtnCtrl.setDisabled(false);
      setTimeout(() => {
        if (failCount === 0) {
          void closeModal();
        }
      }, 1500);
    }
  }

  // src/yaml.ts
  function sanitizeServerId(raw) {
    if (!raw) return "";
    return raw.toLowerCase().trim().replace(/[^a-z0-9_-]/g, "-").replace(/-{2,}/g, "-").replace(/^-+|-+$/g, "");
  }
  function validateServerConfig(server) {
    if (!server.id || !server.id.trim()) {
      return { valid: false, error: "ID \u0443\u0437\u043B\u0430 \u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u0435\u043D" };
    }
    const sanitizedId = sanitizeServerId(server.id);
    if (!sanitizedId) {
      return { valid: false, error: "ID \u0443\u0437\u043B\u0430 \u0434\u043E\u043B\u0436\u0435\u043D \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u043B\u0430\u0442\u0438\u043D\u0441\u043A\u0438\u0435 \u0431\u0443\u043A\u0432\u044B, \u0446\u0438\u0444\u0440\u044B, \u0434\u0435\u0444\u0438\u0441 \u0438\u043B\u0438 \u043F\u043E\u0434\u0447\u0435\u0440\u043A\u0438\u0432\u0430\u043D\u0438\u0435" };
    }
    const hasHostRef = Boolean(server.sshHostRef && server.sshHostRef.trim());
    const hasDirectSsh = Boolean(server.connection?.ssh?.host && server.connection.ssh.host.trim());
    const hasLegacyHost = Boolean(server.host && server.host.trim());
    const hasAgentUrl = Boolean(server.connection?.agent?.url && server.connection.agent.url.trim());
    const hasAgentConfig = Boolean(
      server.connection?.agent?.enabled && (server.connection.agent.url || server.connection.agent.vaultSecret || server.connection.agent.secretRef)
    );
    if (server.id !== "localhost" && !hasHostRef && !hasDirectSsh && !hasLegacyHost && !hasAgentUrl && !hasAgentConfig) {
      return { valid: false, error: "\u041D\u0435\u043E\u0431\u0445\u043E\u0434\u0438\u043C\u043E \u0443\u043A\u0430\u0437\u0430\u0442\u044C \u0445\u043E\u0441\u0442 (\u043F\u0440\u0438\u0432\u044F\u0437\u043A\u0430 \u043A \u044F\u0434\u0440\u0443, \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B SSH \u0438\u043B\u0438 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u0430\u0433\u0435\u043D\u0442\u0430)" };
    }
    return { valid: true };
  }
  function formatYamlSummary(server) {
    const parts = [`ID: ${server.id}`, `\u0418\u043C\u044F: ${server.name}`];
    if (server.sshHostRef) parts.push(`Core Host: ${server.sshHostRef}`);
    if (server.connection?.ssh?.host) parts.push(`SSH: ${server.connection.ssh.host}`);
    if (server.connection?.agent?.enabled) parts.push(`Agent: port ${server.connection.agent.port || 8085}`);
    if (server.group) parts.push(`\u0413\u0440\u0443\u043F\u043F\u0430: ${server.group}`);
    return parts.join(" | ");
  }

  // src/ui/manualAgentModal.ts
  async function openManualAgentModal(srv, onSaved) {
    const cs = getCS();
    if (!cs?.ui) return;
    const isNew = !srv || !srv.id;
    const initialId = srv?.id || "";
    const initialName = srv?.name || "";
    const initialRoots = srv?.connection?.agent?.roots || [];
    let initialHost = "";
    let initialPort = srv?.connection?.agent?.port || DEFAULT_AGENT_PORT;
    let initialHttps = false;
    if (srv?.connection?.agent?.url) {
      initialHttps = srv.connection.agent.url.startsWith("https://");
      const match = srv.connection.agent.url.match(/^https?:\/\/([^:/]+)(?::(\d+))?/i);
      if (match) {
        initialHost = match[1];
        if (match[2]) initialPort = parseInt(match[2], 10);
      }
    }
    if (!initialHost) {
      initialHost = srv?.connection?.ssh?.host || srv?.host || srv?.sshHostRef || "";
    }
    const initialVaultSecretId = srv?.connection?.agent?.vaultSecret || srv?.connection?.agent?.secretRef || (initialId ? `agent:${initialId}` : "");
    let existingKeyId = generateRandomKeyId("cs_key");
    let existingSecret = "";
    if (initialVaultSecretId) {
      try {
        const rawVal = await getVaultSecret(initialVaultSecretId);
        if (rawVal) {
          if (typeof rawVal === "object") {
            if (rawVal.keyId) existingKeyId = rawVal.keyId;
            if (rawVal.secret || rawVal.value) existingSecret = rawVal.secret || rawVal.value;
          } else if (typeof rawVal === "string") {
            try {
              const parsed = JSON.parse(rawVal);
              if (parsed.keyId) existingKeyId = parsed.keyId;
              if (parsed.secret || parsed.value) existingSecret = parsed.secret || parsed.value;
            } catch (_) {
              if (rawVal.includes(":")) {
                const parts = rawVal.split(":");
                existingKeyId = parts[0];
                existingSecret = parts[1];
              } else if (isValidBase32(rawVal)) {
                existingSecret = rawVal.trim();
              }
            }
          }
        }
      } catch (err) {
        console.warn("[openManualAgentModal] Failed to load existing secret:", err);
      }
    }
    let isHttpsChecked = Boolean(initialHttps);
    let vaultEditedByUser = false;
    const controllers = [];
    const modalCtrl = cs.ui.renderModal({
      title: isNew ? "\u0420\u0443\u0447\u043D\u0430\u044F \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430 Remote Agent" : `\u0420\u0443\u0447\u043D\u0430\u044F \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430 Remote Agent \u2014 ${srv.name || srv.id}`,
      size: "lg",
      height: "auto",
      allowMaximize: true,
      showFooter: true,
      footerJustify: "end",
      onClose: () => {
        while (controllers.length > 0) {
          try {
            controllers.pop()?.destroy?.();
          } catch (_) {
          }
        }
      }
    });
    const modal = modalCtrl.bodyEl;
    modal.style.cssText = "padding:16px 20px;display:flex;flex-direction:column;gap:14px;";
    modal.innerHTML = `
      <!-- Quick Import / Export Card (VLESS / Hysteria style URL) -->
      <div style="background:linear-gradient(135deg, rgba(56,189,248,0.08), rgba(99,102,241,0.08));border:1px solid rgba(56,189,248,0.3);border-radius:10px;padding:12px 14px;">
        <div style="font-size:12px;font-weight:600;margin-bottom:8px;color:var(--cs-srv-text-primary);display:flex;align-items:center;justify-content:space-between;">
          <div style="display:flex;align-items:center;gap:6px;">
            <span>\u26A1</span>
            <span>1-Click \u0418\u043C\u043F\u043E\u0440\u0442 \u043F\u043E \u0441\u0441\u044B\u043B\u043A\u0435 \u0430\u0433\u0435\u043D\u0442\u0430 (cs-agent://)</span>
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
          \u0421\u043A\u043E\u043F\u0438\u0440\u0443\u0439\u0442\u0435 \u0441\u0442\u0440\u043E\u043A\u0443 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F \u043F\u0440\u044F\u043C\u043E \u0438\u0437 \u043A\u043E\u043D\u0441\u043E\u043B\u0438 Remote Agent (\u043A\u043E\u043C\u0430\u043D\u0434\u0430: <code style="color:var(--cs-srv-accent);">config-studio-agent link</code>)
        </div>
      </div>

      <!-- Server Identity (editable if new) -->
      ${isNew ? `
        <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px;">
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">ID \u0443\u0437\u043B\u0430 *</label>
            <div id="cs-manual-node-id-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">\u0418\u043C\u044F \u0443\u0437\u043B\u0430</label>
            <div id="cs-manual-node-name-host"></div>
          </div>
        </div>
      ` : `
        <div style="display:flex;align-items:center;justify-content:space-between;background:rgba(255,255,255,0.02);border:1px solid var(--cs-srv-border);border-radius:8px;padding:8px 12px;">
          <div style="font-size:12px;">
            <span style="color:var(--cs-srv-text-muted);">\u0423\u0437\u0435\u043B:</span> <b>${escapeHtml(srv.name || srv.id)}</b> <span style="font-family:monospace;color:var(--cs-srv-accent);font-size:11px;">(${escapeHtml(srv.id)})</span>
          </div>
        </div>
      `}

      <!-- Network parameters & Multi-Root Workspaces -->
      <div style="background:rgba(255,255,255,0.02);border:1px solid var(--cs-srv-border);border-radius:10px;padding:14px;">
        <div style="font-size:11.5px;font-weight:600;margin-bottom:10px;color:var(--cs-srv-text-primary);display:flex;align-items:center;gap:6px;">
          <span>\u{1F310}</span>
          <span>\u0421\u0435\u0442\u0435\u0432\u043E\u0439 \u0430\u0434\u0440\u0435\u0441 \u0438 \u0440\u0430\u0431\u043E\u0447\u0438\u0435 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0438</span>
        </div>
        <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 2fr) 110px minmax(0, 1fr); gap: 10px; align-items: start;">
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">\u0425\u043E\u0441\u0442 / IP-\u0430\u0434\u0440\u0435\u0441 \u0430\u0433\u0435\u043D\u0442\u0430 *</label>
            <div id="cs-manual-host-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">\u041F\u043E\u0440\u0442 \u0430\u0433\u0435\u043D\u0442\u0430</label>
            <div id="cs-manual-port-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">\u041F\u0440\u043E\u0442\u043E\u043A\u043E\u043B</label>
            <div id="cs-manual-https-host" style="margin-top:6px;"></div>
          </div>
        </div>

        <!-- Multiple Working Directories (Allowed Roots) -->
        <div class="cs-fleet-form-group" style="margin-top:10px;">
          <label class="cs-fleet-form-label">\u0411\u0430\u0437\u043E\u0432\u044B\u0435 \u0440\u0430\u0431\u043E\u0447\u0438\u0435 \u043F\u0430\u043F\u043A\u0438 (\u0447\u0435\u0440\u0435\u0437 \u0437\u0430\u043F\u044F\u0442\u0443\u044E)</label>
          <div id="cs-manual-roots-host"></div>
          <div class="cs-fleet-form-help">\u041A\u0430\u0442\u0430\u043B\u043E\u0433\u0438 \u0444\u0430\u0439\u043B\u043E\u0432\u043E\u0439 \u0441\u0438\u0441\u0442\u0435\u043C\u044B \u0430\u0433\u0435\u043D\u0442\u0430 \u0434\u043B\u044F \u043D\u0430\u0432\u0438\u0433\u0430\u0446\u0438\u0438 \u0438 \u0440\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u044F \u043A\u043E\u043D\u0444\u0438\u0433\u0443\u0440\u0430\u0446\u0438\u0439</div>
        </div>

        <div style="margin-top:8px;font-size:11.5px;color:#38bdf8;font-family:monospace;" id="cs-manual-url-hint">
          URL: ${initialHttps ? "https" : "http"}://${initialHost || "127.0.0.1"}:${initialPort}
        </div>
      </div>

      <!-- Authentication & Vault -->
      <div style="background:rgba(255,255,255,0.02);border:1px solid var(--cs-srv-border);border-radius:10px;padding:14px;">
        <div style="font-size:11.5px;font-weight:600;margin-bottom:10px;color:var(--cs-srv-text-primary);display:flex;align-items:center;gap:6px;">
          <span>\u{1F511}</span>
          <span>\u041A\u043B\u044E\u0447\u0438 \u0430\u0443\u0442\u0435\u043D\u0442\u0438\u0444\u0438\u043A\u0430\u0446\u0438\u0438 \u0438 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435 Core Vault</span>
        </div>

        <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 12px; align-items: start;">
          <!-- API Token Key -->
          <div class="cs-fleet-form-group">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
              <label class="cs-fleet-form-label" style="margin-bottom:0;">\u041A\u043B\u044E\u0447 API \u0442\u043E\u043A\u0435\u043D\u0430 (cs_key_...) *</label>
              <div id="cs-manual-gen-key-host"></div>
            </div>
            <div id="cs-manual-key-id-host"></div>
            <div class="cs-fleet-form-help">\u041F\u043E\u0441\u0442\u043E\u044F\u043D\u043D\u044B\u0439 API-\u043A\u043B\u044E\u0447 \u0430\u0433\u0435\u043D\u0442\u0430 \u0438\u0437 agent.yaml (cs_key_..., 32 hex-\u0441\u0438\u043C\u0432\u043E\u043B\u0430)</div>
          </div>

          <!-- TOTP Secret -->
          <div class="cs-fleet-form-group">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
              <label class="cs-fleet-form-label" style="margin-bottom:0;">TOTP \u0421\u0435\u043A\u0440\u0435\u0442 (Base32) *</label>
              <div id="cs-manual-gen-secret-host"></div>
            </div>
            <div id="cs-manual-totp-secret-host"></div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:4px;">
              <div class="cs-fleet-form-help">Base32 \u0441\u0435\u043A\u0440\u0435\u0442 RFC 6238 \u0434\u043B\u044F \u0434\u0438\u043D\u0430\u043C\u0438\u0447\u0435\u0441\u043A\u043E\u0439 \u0433\u0435\u043D\u0435\u0440\u0430\u0446\u0438\u0438 \u0442\u043E\u043A\u0435\u043D\u0430</div>
              <div id="cs-manual-totp-status" style="font-size:10.5px;color:var(--cs-srv-text-muted);"></div>
            </div>
          </div>
        </div>

        <!-- Vault Secret Reference ID -->
        <div class="cs-fleet-form-group" style="margin-top:12px;">
          <label class="cs-fleet-form-label">\u0418\u0434\u0435\u043D\u0442\u0438\u0444\u0438\u043A\u0430\u0442\u043E\u0440 \u0441\u0435\u043A\u0440\u0435\u0442\u0430 \u0432 Core Vault</label>
          <div id="cs-manual-vault-id-host"></div>
          <div class="cs-fleet-form-help" style="margin-top:4px;color:var(--cs-srv-accent);">
            \u2713 \u0412 <code>servers.yaml</code> \u0437\u0430\u043F\u0438\u0448\u0435\u0442\u0441\u044F \u0430\u043A\u043A\u0443\u0440\u0430\u0442\u043D\u0430\u044F \u0441\u0441\u044B\u043B\u043A\u0430: <span id="cs-manual-yaml-preview" style="font-weight:600;">vault_secret: ${escapeHtml(initialVaultSecretId || `agent:${initialId || "node"}`)}</span>
          </div>
        </div>
      </div>

      <!-- Test Connection & Live Diagnostic Block -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;background:var(--cs-srv-bg-base);border:1px solid var(--cs-srv-border);border-radius:8px;padding:10px 14px;">
        <div style="display:flex;align-items:center;gap:8px;font-size:11.5px;" id="cs-manual-test-status">
          <span style="color:var(--cs-srv-text-muted);">\u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435\xBB \u0434\u043B\u044F \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0438 \u0441\u0432\u044F\u0437\u0438 \u0438 TOTP \u0442\u043E\u043A\u0435\u043D\u0430...</span>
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
    const importStatusEl = modal.querySelector("#cs-manual-import-status");
    const urlHintEl = modal.querySelector("#cs-manual-url-hint");
    const yamlPreviewEl = modal.querySelector("#cs-manual-yaml-preview");
    const totpStatusEl = modal.querySelector("#cs-manual-totp-status");
    const testStatusEl = modal.querySelector("#cs-manual-test-status");
    const nodeIdCtrl = isNew ? cs.ui.renderInput(modal.querySelector("#cs-manual-node-id-host"), {
      value: initialId,
      placeholder: "agent-vps-01",
      onChange: () => updateLivePreviews()
    }) : null;
    const nodeNameCtrl = isNew ? cs.ui.renderInput(modal.querySelector("#cs-manual-node-name-host"), {
      value: initialName,
      placeholder: "Production VPS Agent"
    }) : null;
    const hostCtrl = cs.ui.renderInput(modal.querySelector("#cs-manual-host-host"), {
      value: initialHost,
      placeholder: "192.168.0.110 \u0438\u043B\u0438 agent.domain.com",
      onChange: () => updateLivePreviews()
    });
    const portCtrl = cs.ui.renderInput(modal.querySelector("#cs-manual-port-host"), {
      type: "number",
      value: String(initialPort),
      onChange: () => updateLivePreviews()
    });
    const httpsToggleCtrl = cs.ui.renderToggle(modal.querySelector("#cs-manual-https-host"), {
      checked: isHttpsChecked,
      label: "HTTPS (TLS)",
      size: "sm",
      onChange: (checked) => {
        isHttpsChecked = checked;
        updateLivePreviews();
      }
    });
    const rootsCtrl = cs.ui.renderInput(modal.querySelector("#cs-manual-roots-host"), {
      value: initialRoots.join(", "),
      placeholder: "/opt, /var/www, /etc",
      className: "font-mono"
    });
    const keyIdCtrl = cs.ui.renderInput(modal.querySelector("#cs-manual-key-id-host"), {
      value: existingKeyId,
      placeholder: "cs_key_56643d5586e39415ec34721cfc1b31b6",
      className: "font-mono"
    });
    const totpSecretCtrl = cs.ui.renderInput(modal.querySelector("#cs-manual-totp-secret-host"), {
      type: "password",
      peekable: true,
      value: existingSecret,
      placeholder: "JBSWY3DPEHPK3PXP...",
      className: "font-mono",
      onChange: () => updateLivePreviews()
    });
    const vaultIdCtrl = cs.ui.renderInput(modal.querySelector("#cs-manual-vault-id-host"), {
      value: initialVaultSecretId || `agent:${initialId || "node"}`,
      className: "font-mono",
      onChange: () => {
        vaultEditedByUser = true;
        updateLivePreviews();
      }
    });
    const importCtrl = cs.ui.renderInput(modal.querySelector("#cs-manual-import-link-host"), {
      placeholder: "\u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u0441\u0441\u044B\u043B\u043A\u0443: cs-agent://key:secret@host:port/?roots=/opt,/var#node-name",
      className: "font-mono text-xs",
      onChange: (val) => {
        const trimmed = val.trim();
        if (trimmed.startsWith("cs-agent://") || trimmed.startsWith("csagent://") || trimmed.startsWith("cs://agent/")) {
          handleImportFromLink(trimmed);
        }
      }
    });
    if (nodeIdCtrl) controllers.push(nodeIdCtrl);
    if (nodeNameCtrl) controllers.push(nodeNameCtrl);
    controllers.push(hostCtrl, portCtrl, httpsToggleCtrl, rootsCtrl, keyIdCtrl, totpSecretCtrl, vaultIdCtrl, importCtrl);
    function updateLivePreviews() {
      const isHttps = isHttpsChecked;
      const proto = isHttps ? "https" : "http";
      const host = hostCtrl.getValue().trim() || "127.0.0.1";
      const port = portCtrl.getValue().trim() || "8085";
      urlHintEl.textContent = `URL: ${proto}://${host}:${port}`;
      const currentId = nodeIdCtrl ? sanitizeServerId(nodeIdCtrl.getValue()) : initialId;
      if (isNew && currentId && (!vaultEditedByUser || vaultIdCtrl.getValue().trim() === "")) {
        vaultIdCtrl.setValue(`agent:${currentId}`);
      }
      const vaultRef = vaultIdCtrl.getValue().trim() || `agent:${currentId || "node"}`;
      yamlPreviewEl.textContent = `vault_secret: ${vaultRef}`;
      const secret = cleanBase32(totpSecretCtrl.getValue());
      if (!secret) {
        totpStatusEl.textContent = "";
      } else if (isValidBase32(secret)) {
        totpStatusEl.textContent = `\u2713 Base32 (${secret.length} \u0441\u0438\u043C\u0432.)`;
        totpStatusEl.style.color = "#10b981";
      } else {
        totpStatusEl.textContent = `\u26A0 \u0421\u043B\u0438\u0448\u043A\u043E\u043C \u043A\u043E\u0440\u043E\u0442\u043A\u0438\u0439 (\u043C\u0438\u043D. 16 \u0441\u0438\u043C\u0432.)`;
        totpStatusEl.style.color = "#f59e0b";
      }
    }
    let testBtnCtrl;
    async function runTestConnection() {
      const host = hostCtrl.getValue().trim();
      const port = parseInt(portCtrl.getValue().trim(), 10) || DEFAULT_AGENT_PORT;
      const isHttps = isHttpsChecked;
      const keyId = keyIdCtrl.getValue().trim();
      const secret = cleanBase32(totpSecretCtrl.getValue());
      if (!host) {
        testStatusEl.innerHTML = `<span style="color:#ef4444;">\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0445\u043E\u0441\u0442 \u0438\u043B\u0438 IP \u0430\u0433\u0435\u043D\u0442\u0430</span>`;
        return;
      }
      testBtnCtrl.setDisabled(true);
      testBtnCtrl.setLoading(true);
      testStatusEl.innerHTML = `<span style="color:#38bdf8;">\u23F3 \u041F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u0441\u0432\u044F\u0437\u0438 \u0438 \u0433\u0435\u043D\u0435\u0440\u0430\u0446\u0438\u044F TOTP \u043A\u043E\u0434\u0430...</span>`;
      const start = performance.now();
      try {
        let otp = "";
        if (secret) {
          otp = await generateTOTPWebCrypto(secret);
        }
        const tokenHeader = otp ? `Bearer ${keyId}:${otp}` : keyId ? `Bearer ${keyId}` : "";
        const testPath = tokenHeader ? "/api/status" : "/health";
        const testUrl = `${isHttps ? "https" : "http"}://${host}:${port}${testPath}`;
        const headers = {};
        if (tokenHeader) headers["Authorization"] = tokenHeader;
        const probe = await probeAgentEndpoint(testUrl, headers, 3500);
        const ms = Math.round(performance.now() - start);
        if (probe.ok) {
          let authNote = "\u0425\u043E\u0441\u0442 \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D.";
          if (tokenHeader) {
            const level = probe.data?.accessLevel === "read_write" ? "Read/Write (TOTP \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D)" : probe.data?.accessLevel || "\u041F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u043E";
            authNote = `\u0410\u0432\u0442\u043E\u0440\u0438\u0437\u0430\u0446\u0438\u044F: ${level}.`;
          }
          testStatusEl.innerHTML = `<span style="color:#10b981;font-weight:600;">\u2713 \u041E\u043D\u043B\u0430\u0439\u043D (${ms} ms)! \u0410\u0433\u0435\u043D\u0442 \u043E\u0442\u0432\u0435\u0442\u0438\u043B HTTP ${probe.status}. ${authNote}</span>`;
        } else {
          testStatusEl.innerHTML = `<span style="color:#f59e0b;">\u26A0 \u0410\u0433\u0435\u043D\u0442 \u043E\u0442\u0432\u0435\u0442\u0438\u043B HTTP ${probe.status}. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 API \u0442\u043E\u043A\u0435\u043D \u0438 TOTP \u0441\u0435\u043A\u0440\u0435\u0442.</span>`;
        }
      } catch (err) {
        testStatusEl.innerHTML = `<span style="color:#ef4444;">\u2715 \u041E\u0448\u0438\u0431\u043A\u0430 \u0441\u0432\u044F\u0437\u0438: ${escapeHtml(err.message)}</span>`;
      } finally {
        testBtnCtrl.setLoading(false);
        testBtnCtrl.setDisabled(false);
      }
    }
    function handleImportFromLink(linkStr) {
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
          rootsCtrl.setValue(parsed.roots.join(", "));
        }
        if (nodeNameCtrl) {
          nodeNameCtrl.setValue(parsed.nodeName);
        }
        if (nodeIdCtrl && isNew) {
          nodeIdCtrl.setValue(parsed.nodeId);
        }
        vaultIdCtrl.setValue(`agent:${parsed.nodeId}`);
        updateLivePreviews();
        importStatusEl.innerHTML = `<span style="color:#10b981;font-weight:600;">\u2713 \u0421\u0441\u044B\u043B\u043A\u0430 \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D\u0430: ${escapeHtml(parsed.nodeName)} (${escapeHtml(parsed.host)}:${parsed.port})</span>`;
        showToast(`\u0421\u0441\u044B\u043B\u043A\u0430 \u0440\u0430\u0441\u043F\u043E\u0437\u043D\u0430\u043D\u0430: ${parsed.nodeName}`, "success");
        setTimeout(() => void runTestConnection(), 100);
        return true;
      } catch (err) {
        importStatusEl.innerHTML = `<span style="color:#ef4444;">\u2715 \u041E\u0448\u0438\u0431\u043A\u0430 \u0438\u043C\u043F\u043E\u0440\u0442\u0430 \u0441\u0441\u044B\u043B\u043A\u0438: ${escapeHtml(err.message)}</span>`;
        return false;
      }
    }
    const copyLinkHost = modal.querySelector("#cs-manual-copy-link-host");
    const buildCurrentAgentLink = () => {
      const host = hostCtrl.getValue().trim() || "127.0.0.1";
      const port = parseInt(portCtrl.getValue().trim(), 10) || DEFAULT_AGENT_PORT;
      const isHttps = isHttpsChecked;
      const keyId = keyIdCtrl.getValue().trim() || generateRandomKeyId("cs_key");
      const secret = cleanBase32(totpSecretCtrl.getValue()) || "JBSWY3DPEHPK3PXP";
      const rawRoots = rootsCtrl.getValue().split(",").map((r) => r.trim()).filter(Boolean);
      const nodeName = nodeNameCtrl ? nodeNameCtrl.getValue().trim() : srv?.name || host;
      const nodeId = nodeIdCtrl ? sanitizeServerId(nodeIdCtrl.getValue()) : srv?.id || "node";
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
    if (copyLinkHost && typeof cs.ui.renderCopyButton === "function") {
      controllers.push(
        cs.ui.renderCopyButton(copyLinkHost, {
          value: () => buildCurrentAgentLink(),
          label: "\u{1F4CB} \u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0443 cs-agent://",
          copiedLabel: "\u2713 \u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043E",
          title: "\u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0432\u0441\u0435 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u043A\u0430\u043A \u0441\u0441\u044B\u043B\u043A\u0443 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F cs-agent://",
          variant: "ghost",
          size: "xs",
          onCopied: (link) => {
            showToast("\u0421\u0441\u044B\u043B\u043A\u0430 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F cs-agent:// \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u0430 \u0432 \u0431\u0443\u0444\u0435\u0440 \u043E\u0431\u043C\u0435\u043D\u0430!", "success");
            importStatusEl.innerHTML = `<span style="color:#38bdf8;">\u2713 \u0421\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D\u043E: <code style="word-break:break-all;">${escapeHtml(link)}</code></span>`;
          }
        })
      );
    }
    controllers.push(
      cs.ui.renderButton(modal.querySelector("#cs-manual-switch-to-batch-host"), {
        label: "\u041F\u0430\u043A\u0435\u0442\u043D\u044B\u0439 \u0438\u043C\u043F\u043E\u0440\u0442 \u0441\u0441\u044B\u043B\u043E\u043A...",
        iconHtml: ICONS.link,
        title: "\u0418\u043C\u043F\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u043F\u0430\u0447\u043A\u0443 \u0441\u0441\u044B\u043B\u043E\u043A cs-agent:// \u0441\u0440\u0430\u0437\u0443",
        variant: "ghost",
        size: "xs",
        onClick: () => {
          closeModal();
          openBatchImportLinksModal();
        }
      }),
      cs.ui.renderButton(modal.querySelector("#cs-manual-import-btn-host"), {
        label: "\u0418\u043C\u043F\u043E\u0440\u0442",
        variant: "secondary",
        size: "sm",
        onClick: () => handleImportFromLink(importCtrl.getValue())
      }),
      cs.ui.renderButton(modal.querySelector("#cs-manual-gen-key-host"), {
        label: "\u{1F3B2} \u0421\u0433\u0435\u043D\u0435\u0440\u0438\u0440\u043E\u0432\u0430\u0442\u044C",
        variant: "ghost",
        size: "xs",
        onClick: () => {
          keyIdCtrl.setValue(generateRandomKeyId("cs_key"));
          showToast("\u0421\u0433\u0435\u043D\u0435\u0440\u0438\u0440\u043E\u0432\u0430\u043D \u043D\u043E\u0432\u044B\u0439 Key ID (cs_key_...)", "info");
        }
      }),
      cs.ui.renderButton(modal.querySelector("#cs-manual-gen-secret-host"), {
        label: "\u{1F3B2} \u0421\u0433\u0435\u043D\u0435\u0440\u0438\u0440\u043E\u0432\u0430\u0442\u044C Base32",
        variant: "ghost",
        size: "xs",
        onClick: () => {
          totpSecretCtrl.setValue(generateRandomBase32(24));
          updateLivePreviews();
          showToast("\u0421\u0433\u0435\u043D\u0435\u0440\u0438\u0440\u043E\u0432\u0430\u043D \u043D\u0430\u0434\u0435\u0436\u043D\u044B\u0439 24-\u0441\u0438\u043C\u0432\u043E\u043B\u044C\u043D\u044B\u0439 Base32 \u0441\u0435\u043A\u0440\u0435\u0442", "info");
        }
      }),
      cs.ui.renderButton(modalCtrl.footerEl.querySelector("#cs-manual-cancel-host"), {
        label: "\u041E\u0442\u043C\u0435\u043D\u0430",
        variant: "secondary",
        size: "sm",
        onClick: closeModal
      })
    );
    testBtnCtrl = cs.ui.renderButton(modal.querySelector("#cs-manual-test-host"), {
      label: "\u26A1 \u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435",
      variant: "secondary",
      size: "sm",
      onClick: () => {
        void runTestConnection();
      }
    });
    controllers.push(testBtnCtrl);
    updateLivePreviews();
    const saveBtnCtrl = cs.ui.renderButton(modalCtrl.footerEl.querySelector("#cs-manual-save-host"), {
      label: "\u{1F4BE} \u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0438 \u043F\u0440\u0438\u0432\u044F\u0437\u0430\u0442\u044C \u043A Vault",
      variant: "primary",
      size: "sm",
      onClick: async () => {
        const rawId = nodeIdCtrl ? nodeIdCtrl.getValue().trim() : initialId;
        const sanitizedId = sanitizeServerId(rawId);
        const nodeName = nodeNameCtrl ? nodeNameCtrl.getValue().trim() || sanitizedId : initialName || sanitizedId;
        if (!sanitizedId) {
          showToast("\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 ID \u0443\u0437\u043B\u0430", "error");
          return;
        }
        const host = hostCtrl.getValue().trim();
        if (!host) {
          showToast("\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0445\u043E\u0441\u0442 \u0438\u043B\u0438 IP-\u0430\u0434\u0440\u0435\u0441 \u0430\u0433\u0435\u043D\u0442\u0430", "error");
          hostCtrl.focus();
          return;
        }
        const port = parseInt(portCtrl.getValue().trim(), 10);
        if (isNaN(port) || port < 1 || port > 65535) {
          showToast("\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 \u043F\u043E\u0440\u0442 (1-65535)", "error");
          portCtrl.focus();
          return;
        }
        const keyId = keyIdCtrl.getValue().trim() || generateRandomKeyId("cs_key");
        const secret = cleanBase32(totpSecretCtrl.getValue());
        if (totpSecretCtrl.getValue().trim() && !isValidBase32(secret)) {
          showToast("TOTP \u0441\u0435\u043A\u0440\u0435\u0442 \u0434\u043E\u043B\u0436\u0435\u043D \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u043D\u0435 \u043C\u0435\u043D\u0435\u0435 16 \u0441\u0438\u043C\u0432\u043E\u043B\u043E\u0432 Base32 (A-Z, 2-7)", "error");
          totpSecretCtrl.focus();
          return;
        }
        const vaultSecretId = vaultIdCtrl.getValue().trim() || `agent:${sanitizedId}`;
        const isHttps = isHttpsChecked;
        const agentUrl = `${isHttps ? "https" : "http"}://${host}:${port}`;
        const roots = rootsCtrl.getValue().split(",").map((r) => r.trim()).filter(Boolean);
        saveBtnCtrl.setDisabled(true);
        saveBtnCtrl.setLoading(true);
        saveBtnCtrl.setLabel("\u0421\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u0435 \u0432 Vault...");
        try {
          const credsValue = JSON.stringify({ keyId, secret });
          await saveVaultSecret({
            id: vaultSecretId,
            title: `Agent Credentials (${nodeName})`,
            type: "agent_credentials",
            scope: "shared",
            pluginId: "servers",
            value: credsValue
          });
          const targetNode = srv ? { ...srv } : {
            id: sanitizedId,
            name: nodeName,
            group: "default",
            tags: ["agent"]
          };
          targetNode.id = sanitizedId;
          targetNode.name = nodeName;
          targetNode.connection = targetNode.connection || {};
          targetNode.connection.agent = {
            enabled: true,
            host,
            url: agentUrl,
            port,
            vaultSecret: vaultSecretId,
            tlsVerify: isHttps,
            roots
          };
          await saveServer(targetNode);
          await fleet.loadAndSyncServers();
          showToast(`\u0423\u0437\u0435\u043B ${nodeName} \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D \u0438 \u0431\u0435\u0437\u043E\u043F\u0430\u0441\u043D\u043E \u043F\u0440\u0438\u0432\u044F\u0437\u0430\u043D \u043A Vault!`, "success");
          onSaved?.(targetNode);
          closeModal();
        } catch (err) {
          console.error("[ManualAgentModal] Failed to save agent config:", err);
          showToast(`\u041E\u0448\u0438\u0431\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F: ${err.message}`, "error");
          saveBtnCtrl.setLoading(false);
          saveBtnCtrl.setDisabled(false);
          saveBtnCtrl.setLabel("\u{1F4BE} \u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0438 \u043F\u0440\u0438\u0432\u044F\u0437\u0430\u0442\u044C \u043A Vault");
        }
      }
    });
    controllers.push(saveBtnCtrl);
  }

  // src/fleet.ts
  var FleetController = class {
    constructor() {
      __publicField(this, "totpInterval", null);
    }
    async loadAndSyncServers() {
      try {
        const serverList = await fetchServers();
        store.setServers(serverList);
        this.pingAllServers();
      } catch (err) {
        console.error("[Fleet] Failed to load servers:", err);
      }
    }
    async pingAllServers() {
      const servers = store.getServers();
      const nonLocal = servers.filter((s) => {
        if (s.id === "localhost") {
          store.setPing("localhost", { status: "online", ms: 0 });
          return false;
        }
        return true;
      });
      for (let i = 0; i < nonLocal.length; i += PING_CONCURRENCY) {
        const chunk = nonLocal.slice(i, i + PING_CONCURRENCY);
        await Promise.allSettled(
          chunk.map(async (s) => {
            try {
              const res = await pingServer(s.id);
              store.setPing(s.id, { status: res.status, ms: res.latencyMs });
            } catch (e) {
              store.setPing(s.id, { status: "offline", ms: null, error: e?.message });
            }
          })
        );
      }
    }
    async selectServer(server, protocolMode = "auto") {
      store.setActiveServerId(server.id);
      if (server.id === "localhost") {
        this.clearTotpTimer();
        const cs = getCS();
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("cs:switch-sidebar-tab", { detail: "workspaces" }));
        }
        if (typeof cs?.setRemoteEndpoint === "function") {
          cs.setRemoteEndpoint(null);
        }
        if (cs?.sysinfo?.setActiveNode) {
          cs.sysinfo.setActiveNode("localhost", "Localhost");
        }
        if (typeof cs?.refreshFiles === "function") {
          try {
            await cs.refreshFiles();
          } catch (_) {
          }
        }
        showToast("\u041F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0435\u043D\u043E \u043D\u0430 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u0438\u043D\u0441\u0442\u0430\u043D\u0441", "info");
        return;
      }
      const hasAgent = Boolean(server.connection?.agent?.enabled);
      const hasSSH = Boolean(server.connection?.ssh?.enabled || server.connection?.ssh?.host || server.host || server.sshHostRef);
      if (protocolMode === "agent" || protocolMode === "auto" && hasAgent) {
        await this.connectAgent(server);
      } else if (protocolMode === "sftp" || protocolMode === "auto" && hasSSH) {
        await this.openSFTP(server);
      } else {
        showToast(`\u0423\u0437\u0435\u043B ${server.name} \u0432\u044B\u0431\u0440\u0430\u043D`, "info");
      }
    }
    async connectAgent(server) {
      if (!server.connection || !server.connection.agent) return;
      const agentCfg = server.connection.agent;
      let url = agentCfg.url;
      if (!url) {
        const fallbackHost = server.connection?.ssh?.host || server.host || server.sshHostRef;
        if (fallbackHost) {
          url = `http://${fallbackHost}:${agentCfg.port || 8085}`;
        }
      }
      if (!url) {
        showToast(`URL \u0430\u0433\u0435\u043D\u0442\u0430 \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D \u0434\u043B\u044F ${server.name}`, "warning");
        return;
      }
      this.clearTotpTimer();
      const cs = getCS();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("cs:switch-sidebar-tab", { detail: "workspaces" }));
      }
      if (cs) {
        const initialToken = await getAgentAuthToken(server);
        if (typeof cs.setRemoteEndpoint === "function") {
          cs.setRemoteEndpoint(url, initialToken);
        }
        if (cs.sysinfo?.setActiveNode) {
          cs.sysinfo.setActiveNode(server.id, server.name);
        }
        this.totpInterval = setInterval(async () => {
          if (store.getActiveServerId() !== server.id) {
            this.clearTotpTimer();
            return;
          }
          try {
            const freshToken = await getAgentAuthToken(server);
            if (freshToken && typeof cs.setRemoteEndpoint === "function") {
              cs.setRemoteEndpoint(url, freshToken);
            }
          } catch (err) {
            console.warn("[Fleet] TOTP interval refresh error:", err);
          }
        }, TOTP_REFRESH_INTERVAL_MS);
        if (typeof cs.refreshFiles === "function") {
          try {
            await cs.refreshFiles();
          } catch (_) {
          }
        }
      }
      showToast(`\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u043E \u043A \u0410\u0433\u0435\u043D\u0442\u0443: ${server.name}`, "success");
    }
    async openSFTP(server) {
      const hasSSH = Boolean(server.connection?.ssh || server.host || server.sshHostRef);
      if (!hasSSH) return;
      const hostObj = syncSSHHost(server);
      this.clearTotpTimer();
      const cs = getCS();
      if (typeof cs?.setRemoteEndpoint === "function") {
        cs.setRemoteEndpoint(null);
      }
      const payload = hostObj || server.connection?.ssh;
      if (typeof cs?.openSftp === "function") {
        cs.openSftp(payload);
      } else if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("cs:open-sftp-host", { detail: payload }));
      }
      showToast(`\u041E\u0442\u043A\u0440\u044B\u0442 SFTP \u043F\u0440\u043E\u0432\u043E\u0434\u043D\u0438\u043A: ${server.name}`, "info");
    }
    async launchShell(server) {
      const hasSSH = Boolean(server.connection?.ssh || server.host || server.sshHostRef);
      if (!hasSSH) {
        showToast(`SSH \u043D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D \u0434\u043B\u044F ${server.name}`, "error");
        return;
      }
      const hostObj = syncSSHHost(server);
      const cs = getCS();
      const payload = hostObj || server.connection?.ssh;
      if (typeof cs?.openTerminal === "function") {
        cs.openTerminal(payload);
      } else if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("cs:open-ssh-terminal", { detail: payload }));
      }
      showToast(`\u0417\u0430\u043F\u0443\u0441\u043A SSH \u0448\u0435\u043B\u043B\u0430 \u043A ${server.name}...`, "info");
    }
    async openManualAgentModal(server) {
      return openManualAgentModal(server);
    }
    openBatchImportLinksModal() {
      openBatchImportLinksModal();
    }
    clearTotpTimer() {
      if (this.totpInterval) {
        clearInterval(this.totpInterval);
        this.totpInterval = null;
      }
    }
  };
  var fleet = new FleetController();

  // src/ui/agentInstallModal.ts
  function openInstallAgentDialog(srv, isUpgrade = false) {
    const cs = getCS();
    if (!cs?.ui) return;
    const hasSSH = Boolean(srv.connection?.ssh?.enabled || srv.connection?.ssh?.host || srv.host || srv.sshHostRef);
    const isRestUpgrade = isUpgrade && !hasSSH;
    const agentTargetLabel = srv.connection?.agent?.url || srv.connection?.agent?.host || srv.id;
    let useSudoChecked = !isRestUpgrade;
    const controllers = [];
    let serviceTypeDropdown = null;
    const modalCtrl = cs.ui.renderModal({
      title: isUpgrade ? `1-Click \u041E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 Remote Agent \u043D\u0430 ${srv.name}` : `1-Click \u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 Remote Agent \u043D\u0430 ${srv.name}`,
      size: "lg",
      height: "auto",
      allowMaximize: true,
      showFooter: true,
      footerJustify: "end",
      onClose: () => {
        while (controllers.length > 0) {
          try {
            controllers.pop()?.destroy?.();
          } catch (_) {
          }
        }
      }
    });
    const modal = modalCtrl.bodyEl;
    modal.style.padding = "16px 20px";
    modal.innerHTML = `
      <div style="background:var(--cs-srv-bg-subtle);border:1px solid var(--cs-srv-border);border-radius:10px;padding:14px;margin-bottom:14px;font-size:12px;color:var(--cs-srv-text-primary);">
        ${isRestUpgrade ? `
          <div><b>\u0420\u0435\u0436\u0438\u043C:</b> <span style="font-family:monospace;color:var(--cs-srv-accent);">\u0410\u0442\u043E\u043C\u0430\u0440\u043D\u043E\u0435 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \u0447\u0435\u0440\u0435\u0437 REST API (TOTP)</span></div>
          <div style="margin-top:4px;color:var(--cs-srv-text-muted);">Config Studio \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442 \u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u044B\u0439 \u0431\u0438\u043D\u0430\u0440\u043D\u0438\u043A \u043F\u0440\u044F\u043C\u043E \u043D\u0430 \u0430\u0433\u0435\u043D\u0442 <span style="font-family:monospace;color:var(--cs-srv-accent);">${escapeHtml(
      agentTargetLabel
    )}</span> \u0447\u0435\u0440\u0435\u0437 \u0437\u0430\u0449\u0438\u0449\u0451\u043D\u043D\u044B\u0439 endpoint <code>/api/agent/upgrade</code>, \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442 SHA-256 \u0438 \u0432\u044B\u043F\u043E\u043B\u043D\u0438\u0442 \u043F\u0435\u0440\u0435\u0437\u0430\u043F\u0443\u0441\u043A \u0431\u0435\u0437 SSH.</div>
        ` : isUpgrade ? `
          <div><b>\u0420\u0435\u0436\u0438\u043C:</b> <span style="font-family:monospace;color:var(--cs-srv-accent);">\u0410\u0442\u043E\u043C\u0430\u0440\u043D\u043E\u0435 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \u0431\u0438\u043D\u0430\u0440\u043D\u0438\u043A\u0430 (Upgrade)</span></div>
          <div style="margin-top:4px;color:var(--cs-srv-text-muted);">Config Studio \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u0441\u044F \u043F\u043E SSH \u043A <span style="font-family:monospace;color:var(--cs-srv-accent);">${escapeHtml(
      srv.connection?.ssh?.user || srv.user || "root"
    )}@${escapeHtml(srv.connection?.ssh?.host || srv.host || "")}:${srv.connection?.ssh?.port || srv.port || 22}</span>, \u0441\u043E\u0437\u0434\u0430\u0441\u0442 \u0440\u0435\u0437\u0435\u0440\u0432\u043D\u0443\u044E \u043A\u043E\u043F\u0438\u044E \u0431\u0438\u043D\u0430\u0440\u043D\u0438\u043A\u0430 (.bak), \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442 \u043D\u043E\u0432\u0443\u044E \u0432\u0435\u0440\u0441\u0438\u044E, \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442 \u0442\u0435\u043A\u0443\u0449\u0438\u0435 \u043A\u043B\u044E\u0447\u0438 TOTP/Vault \u0438 \u043F\u0435\u0440\u0435\u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442 \u0441\u043B\u0443\u0436\u0431\u0443 \u0430\u0433\u0435\u043D\u0442\u0430.</div>
        ` : `
          <div><b>\u0426\u0435\u043B\u0435\u0432\u043E\u0439 SSH \u0441\u0435\u0440\u0432\u0435\u0440:</b> <span style="font-family:monospace;color:var(--cs-srv-accent);">${escapeHtml(
      srv.connection?.ssh?.user || srv.user || "root"
    )}@${escapeHtml(srv.connection?.ssh?.host || srv.host || "")}:${srv.connection?.ssh?.port || srv.port || 22}</span></div>
          <div style="margin-top:4px;color:var(--cs-srv-text-muted);">Config Studio \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u0441\u044F \u043F\u043E SSH, \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0438\u0442 \u0430\u0440\u0445\u0438\u0442\u0435\u043A\u0442\u0443\u0440\u0443 (Linux x86_64/arm64), \u0441\u043A\u043E\u043F\u0438\u0440\u0443\u0435\u0442 \u0431\u0438\u043D\u0430\u0440\u043D\u0438\u043A \u043F\u043E SFTP, \u0437\u0430\u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0438\u0440\u0443\u0435\u0442 \u0438 \u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442 \u0441\u043B\u0443\u0436\u0431\u0443 \u0434\u0435\u043C\u043E\u043D\u0430 (systemd/OpenRC) \u0438 \u043F\u0435\u0440\u0435\u0432\u0435\u0434\u0435\u0442 \u0443\u0437\u0435\u043B \u0432 \u0433\u0438\u0431\u0440\u0438\u0434\u043D\u044B\u0439 \u0440\u0435\u0436\u0438\u043C.</div>
        `}
      </div>

      <div id="cs-install-form-grid" class="cs-fleet-form-grid" style="margin-bottom:12px;${isRestUpgrade ? "display:none;" : ""}">
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">\u041F\u043E\u0440\u0442 \u0430\u0433\u0435\u043D\u0442\u0430</label>
          <div id="cs-install-port-host"></div>
        </div>
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">\u0421\u0438\u0441\u0442\u0435\u043C\u0430 \u0438\u043D\u0438\u0446\u0438\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u0438</label>
          <div id="cs-install-service-type-container"></div>
        </div>
      </div>

      <div id="cs-install-sudo-host" style="margin-bottom:10px;${isRestUpgrade ? "display:none;" : ""}"></div>

      <div id="cs-install-manual-row" style="margin-bottom:12px;${isRestUpgrade ? "display:none;" : "display:flex;"}align-items:center;justify-content:space-between;background:rgba(255,255,255,0.02);border:1px solid var(--cs-srv-border);border-radius:8px;padding:8px 12px;font-size:11.5px;">
        <span style="color:var(--cs-srv-text-muted);">\u0410\u0433\u0435\u043D\u0442 \u0443\u0436\u0435 \u0437\u0430\u043F\u0443\u0449\u0435\u043D \u0438\u043B\u0438 \u043D\u0435\u0442 \u043F\u0440\u044F\u043C\u043E\u0433\u043E SSH-\u0434\u043E\u0441\u0442\u0443\u043F\u0430?</span>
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
    const portCtrl = cs.ui.renderInput(modal.querySelector("#cs-install-port-host"), {
      id: "cs-install-port",
      type: "number",
      value: String(srv.connection?.agent?.port || 8085)
    });
    const sudoToggleCtrl = cs.ui.renderToggle(modal.querySelector("#cs-install-sudo-host"), {
      checked: useSudoChecked,
      label: "\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C sudo \u0434\u043B\u044F \u043F\u0440\u0438\u0432\u0438\u043B\u0435\u0433\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0445 \u043A\u043E\u043C\u0430\u043D\u0434",
      size: "sm",
      onChange: (val) => {
        useSudoChecked = val;
      }
    });
    controllers.push(portCtrl, sudoToggleCtrl);
    const serviceTypeContainer = modal.querySelector("#cs-install-service-type-container");
    if (serviceTypeContainer) {
      const svcOptions = [
        { value: "auto", label: "\u0410\u0432\u0442\u043E\u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u0438\u0435 (systemd / OpenRC)", subtitle: "\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0432\u044B\u0431\u043E\u0440", badge: "AUTO", badgeColor: "blue" },
        { value: "systemd", label: "systemd (/etc/systemd/system)", subtitle: "Debian, Ubuntu, RHEL, CentOS, Fedora", badge: "LINUX", badgeColor: "purple" },
        { value: "openrc", label: "OpenRC (/etc/init.d)", subtitle: "Alpine Linux, Gentoo", badge: "ALPINE", badgeColor: "green" },
        { value: "none", label: "\u0411\u0435\u0437 \u0441\u043B\u0443\u0436\u0431\u044B (nohup \u0444\u043E\u043D\u043E\u0432\u044B\u0439 \u043F\u0440\u043E\u0446\u0435\u0441\u0441)", subtitle: "\u0412\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u0439 \u0437\u0430\u043F\u0443\u0441\u043A \u0431\u0435\u0437 \u0430\u0432\u0442\u043E\u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438", badge: "NOHUP", badgeColor: "amber" }
      ];
      serviceTypeDropdown = cs.ui.renderDropdown(serviceTypeContainer, {
        options: svcOptions,
        value: "auto",
        placeholder: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0442\u0438\u043F \u0441\u043B\u0443\u0436\u0431\u044B..."
      });
      controllers.push(serviceTypeDropdown);
    }
    function closeModal() {
      modalCtrl.close();
    }
    const manualBtnCtrl = cs.ui.renderButton(modal.querySelector("#cs-install-manual-host"), {
      label: "\u0420\u0443\u0447\u043D\u0430\u044F \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430 (IP, \u043F\u043E\u0440\u0442, TOTP) \u2192",
      variant: "ghost",
      size: "xs",
      onClick: () => {
        closeModal();
        void openManualAgentModal(srv).catch((err) => {
          showToast(`\u041E\u0448\u0438\u0431\u043A\u0430 \u043E\u0442\u043A\u0440\u044B\u0442\u0438\u044F \u0440\u0443\u0447\u043D\u043E\u0439 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438: ${err?.message || err}`, "error");
        });
      }
    });
    const cancelBtnCtrl = cs.ui.renderButton(modalCtrl.footerEl.querySelector("#cs-install-cancel-host"), {
      label: "\u0417\u0430\u043A\u0440\u044B\u0442\u044C",
      variant: "secondary",
      size: "sm",
      onClick: closeModal
    });
    const termHost = modal.querySelector("#cs-install-terminal-host");
    const termScrollCtrl = cs.ui.renderScrollArea(termHost, {
      orientation: "vertical",
      minHeight: "160px",
      maxHeight: "220px"
    });
    const termEl = termScrollCtrl.contentEl;
    termEl.style.cssText = "padding:12px;font-family:monospace;font-size:11px;display:flex;flex-direction:column;gap:4px;color:var(--cs-srv-accent);";
    termEl.innerHTML = `<div style="color:var(--cs-srv-text-muted);">${isUpgrade ? "[\u0413\u043E\u0442\u043E\u0432 \u043A \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044E] \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0430\u0433\u0435\u043D\u0442\xBB..." : "[\u0413\u043E\u0442\u043E\u0432 \u043A \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0435] \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041D\u0430\u0447\u0430\u0442\u044C \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0443\xBB..."}</div>`;
    const runBtnCtrl = cs.ui.renderButton(modalCtrl.footerEl.querySelector("#cs-install-run-host"), {
      label: isUpgrade ? "\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0430\u0433\u0435\u043D\u0442" : "\u041D\u0430\u0447\u0430\u0442\u044C \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0443",
      iconHtml: ICONS.agent,
      variant: "primary",
      size: "sm",
      onClick: async () => {
        const customPort = parseInt(portCtrl.getValue(), 10) || 8085;
        const useSudo = useSudoChecked;
        const serviceType = String(serviceTypeDropdown?.getValue?.() || "auto");
        runBtnCtrl.setDisabled(true);
        runBtnCtrl.setLoading(true);
        runBtnCtrl.setLabel(isUpgrade ? "\u041E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435..." : "\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430...");
        termEl.innerHTML = `<div style="color:#e2e8f0;">[1/6] \u0417\u0430\u043F\u0443\u0441\u043A \u043F\u0440\u043E\u0446\u0435\u0441\u0441\u0430 ${isUpgrade ? "\u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u044F" : "\u0440\u0430\u0437\u0432\u0435\u0440\u0442\u044B\u0432\u0430\u043D\u0438\u044F"} \u043D\u0430 ${escapeHtml(
          isRestUpgrade ? agentTargetLabel : srv.connection?.ssh?.host || srv.host || ""
        )}...</div>`;
        try {
          const res = await installAgent(srv.id, {
            port: customPort,
            useSudo,
            serviceType,
            upgradeOnly: isUpgrade
          });
          if (res.logs && res.logs.length > 0) {
            termEl.innerHTML = res.logs.map((line) => {
              const isSuccess = line.startsWith("\u2713");
              const isErr = line.toLowerCase().includes("\u043E\u0448\u0438\u0431\u043A\u0430") || line.toLowerCase().includes("error");
              const color = isSuccess ? "#34d399" : isErr ? "#f87171" : "#a5f3fc";
              return `<div style="color:${color};margin-bottom:2px;">${escapeHtml(line)}</div>`;
            }).join("");
          }
          if (res.success) {
            termEl.innerHTML += `<div style="color:#10b981;font-weight:700;margin-top:6px;">\u0423\u0441\u043F\u0435\u0448\u043D\u043E! \u0414\u0435\u043C\u043E\u043D \u0430\u043A\u0442\u0438\u0432\u0435\u043D \u043D\u0430 ${escapeHtml(
              res.agentUrl
            )}. ${isUpgrade ? "\u0410\u0433\u0435\u043D\u0442 \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D!" : "\u0423\u0437\u0435\u043B \u043F\u0435\u0440\u0435\u0432\u0435\u0434\u0435\u043D \u0432 \u0433\u0438\u0431\u0440\u0438\u0434\u043D\u044B\u0439 \u0440\u0435\u0436\u0438\u043C!"}</div>`;
            runBtnCtrl.setLoading(false);
            runBtnCtrl.setLabel("\u0413\u043E\u0442\u043E\u0432\u043E");
            showToast(
              isUpgrade ? `\u0410\u0433\u0435\u043D\u0442 \u043D\u0430 ${srv.name} \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D!` : `\u0410\u0433\u0435\u043D\u0442 \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D \u043D\u0430 ${srv.name}!`,
              "success"
            );
            await fleet.loadAndSyncServers();
            setTimeout(closeModal, 1800);
          } else {
            throw new Error(res.error || "\u0421\u0431\u043E\u0439 \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0438 \u0430\u0433\u0435\u043D\u0442\u0430");
          }
        } catch (err) {
          termEl.innerHTML += `<div style="color:#ef4444;font-weight:700;margin-top:6px;">\u041E\u0448\u0438\u0431\u043A\u0430: ${escapeHtml(err.message)}</div>`;
          runBtnCtrl.setLoading(false);
          runBtnCtrl.setDisabled(false);
          runBtnCtrl.setLabel("\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C");
          showToast(`\u041E\u0448\u0438\u0431\u043A\u0430: ${err.message}`, "error");
        }
      }
    });
    controllers.push(manualBtnCtrl, cancelBtnCtrl, termScrollCtrl, runBtnCtrl);
  }

  // src/ui/deleteServerModal.ts
  function openDeleteServerModal(srv, onDeleted) {
    const cs = getCS();
    if (!cs?.ui || !srv || srv.id === "localhost") return;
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
    const controllers = [];
    let errorCallout = null;
    const modalCtrl = cs.ui.renderModal({
      title: `\u0423\u0434\u0430\u043B\u0435\u043D\u0438\u0435 \u0443\u0437\u043B\u0430: ${srv.name || srv.id}`,
      size: "md",
      height: "auto",
      showFooter: true,
      footerJustify: "end",
      onClose: () => {
        errorCallout?.destroy?.();
        errorCallout = null;
        while (controllers.length > 0) {
          try {
            controllers.pop()?.destroy?.();
          } catch (_) {
          }
        }
      }
    });
    const modal = modalCtrl.bodyEl;
    modal.style.cssText = "padding:18px 20px;display:flex;flex-direction:column;gap:14px;";
    const methodHint = hasSSH ? "\u043F\u043E SSH" : "\u0447\u0435\u0440\u0435\u0437 REST API \u0430\u0433\u0435\u043D\u0442\u0430";
    modal.innerHTML = `
    <div style="font-size:12.5px;line-height:1.5;color:var(--cs-srv-text-primary);">
      \u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0443\u0437\u0435\u043B <b>${escapeHtml(srv.name || srv.id)}</b> (<span style="font-family:monospace;">${escapeHtml(srv.id)}</span>) \u0438\u0437 \u0438\u043D\u0432\u0435\u043D\u0442\u0430\u0440\u044F \u0444\u043B\u043E\u0442\u0430 (<code>servers.yaml</code>)?
      <div style="margin-top:4px;font-size:11.5px;color:var(--cs-srv-text-muted);">
        \u0411\u0430\u0437\u043E\u0432\u044B\u0439 SSH-\u0445\u043E\u0441\u0442 \u0432 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435 \u044F\u0434\u0440\u0430 (<code>/api/hosts</code>) \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u0441\u044F.
      </div>
    </div>

    ${hasAgent ? `
      <div style="background:var(--cs-srv-bg-subtle);border:1px solid var(--cs-srv-border);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;">
        <div id="cs-del-uninstall-host"></div>
        <div id="cs-del-uninstall-sub" style="display:none;padding-left:22px;flex-direction:column;gap:8px;border-left:2px solid var(--cs-srv-border);margin-left:6px;">
          <div id="cs-del-remove-cfg-host"></div>
          ${hasSSH ? `<div id="cs-del-sudo-host"></div>` : ""}
        </div>
      </div>
    ` : ""}

    ${hasSecret ? `<div id="cs-del-secret-host"></div>` : ""}

    <div id="cs-del-error-callout"></div>
    <div id="cs-del-manual-cmd-box" style="display:none;background:rgba(0,0,0,0.25);border:1px solid var(--cs-srv-border);border-radius:8px;padding:10px;font-size:11px;">
      <div style="color:var(--cs-srv-text-muted);margin-bottom:4px;">\u0412\u044B\u043F\u043E\u043B\u043D\u0438\u0442\u0435 \u0432\u0440\u0443\u0447\u043D\u0443\u044E \u043D\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u0435:</div>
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
      const subBox = modal.querySelector("#cs-del-uninstall-sub");
      controllers.push(
        cs.ui.renderCheckbox(modal.querySelector("#cs-del-uninstall-host"), {
          checked: uninstallAgentChecked,
          label: `\u0423\u0434\u0430\u043B\u0438\u0442\u044C Remote Agent \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u0430 (${methodHint})`,
          size: "sm",
          onChange: (val) => {
            uninstallAgentChecked = val;
            if (subBox) subBox.style.display = val ? "flex" : "none";
          }
        }),
        cs.ui.renderCheckbox(modal.querySelector("#cs-del-remove-cfg-host"), {
          checked: removeConfigChecked,
          label: "\u0422\u0430\u043A\u0436\u0435 \u0443\u0434\u0430\u043B\u0438\u0442\u044C \u0444\u0430\u0439\u043B \u043A\u043E\u043D\u0444\u0438\u0433\u0443\u0440\u0430\u0446\u0438\u0438 (/etc/config-studio/agent.yaml)",
          size: "sm",
          onChange: (val) => {
            removeConfigChecked = val;
          }
        })
      );
      if (hasSSH) {
        const sudoHost = modal.querySelector("#cs-del-sudo-host");
        if (sudoHost) {
          controllers.push(
            cs.ui.renderCheckbox(sudoHost, {
              checked: useSudoChecked,
              label: "\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C sudo",
              size: "sm",
              onChange: (val) => {
                useSudoChecked = val;
              }
            })
          );
        }
      }
    }
    if (hasSecret) {
      const secHost = modal.querySelector("#cs-del-secret-host");
      if (secHost) {
        controllers.push(
          cs.ui.renderCheckbox(secHost, {
            checked: deleteSecretChecked,
            label: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0441\u0435\u043A\u0440\u0435\u0442 \u0430\u0432\u0442\u043E\u0440\u0438\u0437\u0430\u0446\u0438\u0438 \u0438\u0437 Core Vault",
            size: "sm",
            onChange: (val) => {
              deleteSecretChecked = val;
            }
          })
        );
      }
    }
    const cancelBtnCtrl = cs.ui.renderButton(
      modalCtrl.footerEl.querySelector("#cs-del-cancel-host"),
      {
        label: "\u041E\u0442\u043C\u0435\u043D\u0430",
        variant: "secondary",
        size: "sm",
        onClick: () => modalCtrl.close()
      }
    );
    const forceHost = modalCtrl.footerEl.querySelector("#cs-del-force-host");
    const forceBtnCtrl = cs.ui.renderButton(forceHost, {
      label: "\u0412\u0441\u0451 \u0440\u0430\u0432\u043D\u043E \u0443\u0434\u0430\u043B\u0438\u0442\u044C \u0438\u0437 \u0444\u043B\u043E\u0442\u0430",
      variant: "danger",
      size: "sm",
      onClick: async () => {
        forceDeleteOnError = true;
        await performFleetDelete();
      }
    });
    const confirmBtnCtrl = cs.ui.renderButton(
      modalCtrl.footerEl.querySelector("#cs-del-confirm-host"),
      {
        label: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C",
        variant: "danger",
        size: "sm",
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
        showToast(`\u0423\u0437\u0435\u043B ${srv.name || srv.id} \u0443\u0434\u0430\u043B\u0451\u043D`, "info");
        if (store.getActiveServerId() === srv.id) {
          fleet.selectServer({ id: "localhost", name: "Localhost" });
        }
        modalCtrl.close();
        await fleet.loadAndSyncServers();
        onDeleted?.();
      } catch (err) {
        const msg = err?.message || String(err);
        showToast(`\u041E\u0448\u0438\u0431\u043A\u0430 \u0443\u0434\u0430\u043B\u0435\u043D\u0438\u044F: ${msg}`, "error");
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
      const manualBox = modal.querySelector("#cs-del-manual-cmd-box");
      if (manualBox) manualBox.style.display = "none";
      if (hasAgent && uninstallAgentChecked) {
        try {
          const res = await uninstallAgent(srv.id, {
            useSudo: useSudoChecked,
            removeConfig: removeConfigChecked
          });
          if (!res.success) {
            const calloutHost = modal.querySelector("#cs-del-error-callout");
            if (calloutHost) {
              errorCallout = cs.ui.renderCallout(calloutHost, {
                variant: "error",
                message: res.error || "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0443\u0434\u0430\u043B\u0438\u0442\u044C Remote Agent \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u0430"
              }) || null;
            }
            if (res.manualCmd && manualBox) {
              const cmdEl = modal.querySelector("#cs-del-manual-cmd");
              if (cmdEl) cmdEl.textContent = res.manualCmd;
              manualBox.style.display = "block";
            }
            forceHost.style.display = "block";
            confirmBtnCtrl.setLoading(false);
            confirmBtnCtrl.setDisabled(false);
            return;
          }
          showToast(`Remote Agent \u0443\u0434\u0430\u043B\u0451\u043D \u0441 ${srv.name || srv.id}`, "success");
        } catch (err) {
          const msg = err?.message || String(err);
          const calloutHost = modal.querySelector("#cs-del-error-callout");
          if (calloutHost) {
            errorCallout = cs.ui.renderCallout(calloutHost, {
              variant: "error",
              message: `\u041E\u0448\u0438\u0431\u043A\u0430 \u0434\u0435\u0438\u043D\u0441\u0442\u0430\u043B\u043B\u044F\u0446\u0438\u0438 \u0430\u0433\u0435\u043D\u0442\u0430: ${msg}`
            }) || null;
          }
          forceHost.style.display = "block";
          confirmBtnCtrl.setLoading(false);
          confirmBtnCtrl.setDisabled(false);
          return;
        }
      }
      await performFleetDelete();
    }
  }

  // src/ui/editServerModal.ts
  async function openEditModal(server) {
    const cs = getCS();
    if (!cs?.ui) return;
    const isNew = !server;
    const srv = isNew ? {
      id: "",
      name: "",
      group: "default",
      tags: [],
      sshHostRef: "",
      connection: {
        agent: { enabled: false, port: 8085 }
      },
      rollout: { canary: false, order: 10 }
    } : JSON.parse(JSON.stringify(server));
    srv.connection = srv.connection || {};
    srv.connection.agent = srv.connection.agent || { enabled: false, port: 8085 };
    srv.rollout = srv.rollout || { canary: false, order: 10 };
    const coreHosts = await fetchCoreHosts();
    if (!srv.sshHostRef) {
      const targetHost = srv.host || srv.connection?.ssh?.host;
      if (targetHost) {
        const found = coreHosts.find((h) => h.host === targetHost || h.address === targetHost || h.id === srv.id);
        if (found) srv.sshHostRef = found.id;
      }
    }
    const vaultSecrets = await fetchVaultSecrets();
    let activeDropdownControllers = [];
    let saveCoreChecked = true;
    let agentEnabledChecked = Boolean(srv.connection?.agent?.enabled);
    let canaryCheckedState = Boolean(srv.rollout?.canary);
    const modalCtrl = cs.ui.renderModal({
      title: isNew ? "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0443\u0437\u0435\u043B \u0432\u043E \u0444\u043B\u043E\u0442" : `\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430 \u0443\u0437\u043B\u0430: ${srv.name || srv.id}`,
      size: "md",
      height: "auto",
      allowMaximize: true,
      showFooter: true,
      onClose: () => {
        activeDropdownControllers.forEach((c) => {
          try {
            c.destroy?.();
          } catch (_) {
          }
        });
        activeDropdownControllers = [];
      }
    });
    const modal = modalCtrl.bodyEl;
    modal.style.cssText = "padding:20px;display:flex;flex-direction:column;gap:14px;";
    const isLocalhost = !isNew && srv.id === "localhost";
    if (isLocalhost) {
      modal.innerHTML = `
      <div id="cs-fleet-validation-error"></div>
      <div class="cs-fleet-form-group">
        <label class="cs-fleet-form-label">\u0418\u043C\u044F \u0443\u0437\u043B\u0430</label>
        <div id="srv-name-host"></div>
      </div>
      <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px;">
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">\u0413\u0440\u0443\u043F\u043F\u0430 / \u041E\u043A\u0440\u0443\u0436\u0435\u043D\u0438\u0435</label>
          <div id="srv-group-host"></div>
        </div>
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">\u0422\u0435\u0433\u0438 (\u0447\u0435\u0440\u0435\u0437 \u0437\u0430\u043F\u044F\u0442\u0443\u044E)</label>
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
      const localNameCtrl = cs.ui.renderInput(modal.querySelector("#srv-name-host"), {
        value: srv.name || "Localhost (\u042D\u0442\u043E\u0442 \u041F\u041A)",
        placeholder: "Localhost (\u042D\u0442\u043E\u0442 \u041F\u041A)"
      });
      const localGroupCtrl = cs.ui.renderInput(modal.querySelector("#srv-group-host"), {
        value: srv.group || "Local",
        placeholder: "Local"
      });
      const localTagsCtrl = cs.ui.renderInput(modal.querySelector("#srv-tags-host"), {
        value: (srv.tags || []).join(", "),
        placeholder: "local"
      });
      activeDropdownControllers.push(
        localNameCtrl,
        localGroupCtrl,
        localTagsCtrl,
        cs.ui.renderButton(modalCtrl.footerEl.querySelector("#cs-fleet-cancel-host"), {
          label: "\u041E\u0442\u043C\u0435\u043D\u0430",
          variant: "secondary",
          size: "sm",
          onClick: () => modalCtrl.close()
        }),
        cs.ui.renderButton(modalCtrl.footerEl.querySelector("#cs-fleet-save-host"), {
          label: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C",
          variant: "primary",
          size: "sm",
          onClick: async () => {
            srv.id = "localhost";
            srv.name = localNameCtrl.getValue().trim() || "Localhost (\u042D\u0442\u043E\u0442 \u041F\u041A)";
            srv.group = localGroupCtrl.getValue().trim() || "Local";
            srv.tags = localTagsCtrl.getValue().split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean);
            try {
              await saveServer(srv);
              showToast(`\u0423\u0437\u0435\u043B ${srv.name} \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D`, "success");
              modalCtrl.close();
              await fleet.loadAndSyncServers();
            } catch (err) {
              showToast(`\u041E\u0448\u0438\u0431\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F: ${err.message}`, "error");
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
          <label class="cs-fleet-form-label">SSH-\u0445\u043E\u0441\u0442 \u0438\u0437 \u0431\u0430\u0437\u044B \u044F\u0434\u0440\u0430 *</label>
          <div id="srv-host-picker-container"></div>
          <div id="srv-host-preview" style="display:none;margin-top:8px;"></div>
        </div>
      ` : `
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">\u041F\u0440\u0438\u0432\u044F\u0437\u043A\u0430 \u043A \u0445\u043E\u0441\u0442\u0443 \u044F\u0434\u0440\u0430</label>
          ${srv.sshHostRef ? `
            <div class="cs-fleet-core-host-pill" style="display:flex;align-items:center;justify-content:space-between;">
              <div style="display:flex;align-items:center;gap:6px;">
                <span>\u{1F5A5}\uFE0F</span>
                <span style="font-weight:600;">${escapeHtml(srv.sshHostRef)}</span>
                <span style="color:var(--cs-srv-text-muted);font-size:11px;">(${escapeHtml(srv.host || srv.connection?.ssh?.host || "")}:${srv.port || srv.connection?.ssh?.port || 22})</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="cs-fleet-badge hybrid" style="font-size:9px;">\u042F\u0414\u0420\u041E</span>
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
          <span>\u{1F511}</span>
          <span>\u041F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u043F\u0440\u044F\u043C\u043E\u0433\u043E \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u044F SSH</span>
        </div>
        <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 2fr) 90px minmax(0, 1fr); gap: 10px;">
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">\u0425\u043E\u0441\u0442 / IP *</label>
            <div id="srv-manual-host-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">\u041F\u043E\u0440\u0442</label>
            <div id="srv-manual-port-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">\u041F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C</label>
            <div id="srv-manual-user-host"></div>
          </div>
        </div>
        <div class="cs-fleet-form-group" style="margin-top:10px;">
          <label class="cs-fleet-form-label">SSH-\u043A\u043B\u044E\u0447 \u0438\u0437 Vault</label>
          <div id="srv-manual-secret-container"></div>
        </div>
        <div id="srv-manual-save-core-host" style="margin-top:8px;"></div>
      </div>

      <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px;">
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">ID \u0443\u0437\u043B\u0430 *</label>
          <div id="srv-id-host"></div>
        </div>
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">\u0418\u043C\u044F \u0443\u0437\u043B\u0430</label>
          <div id="srv-name-host"></div>
        </div>
      </div>

      <div style="background:rgba(255,255,255,0.03);border:1px solid var(--cs-srv-border);border-radius:10px;padding:14px;">
        <div id="srv-agent-enabled-host"></div>
        <div id="srv-agent-details" style="${srv.connection?.agent?.enabled ? "display:flex;" : "display:none;"}margin-top:12px;flex-direction:column;gap:12px;">
          <div class="cs-fleet-form-grid" style="grid-template-columns: 130px minmax(0, 1fr); gap: 12px; align-items: start;">
            <div class="cs-fleet-form-group">
              <label class="cs-fleet-form-label" style="white-space: nowrap;">\u041F\u043E\u0440\u0442 \u0430\u0433\u0435\u043D\u0442\u0430</label>
              <div id="srv-agent-port-host"></div>
            </div>
            <div class="cs-fleet-form-group" style="min-width:0;">
              <label class="cs-fleet-form-label">\u0421\u0435\u043A\u0440\u0435\u0442 Vault (TOTP)</label>
              <div id="srv-agent-secret-container"></div>
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:2px;">
            <div class="cs-fleet-form-help" id="srv-agent-url-hint" style="color:#38bdf8;margin:0;font-size:11.5px;">
              \u0414\u0438\u043D\u0430\u043C\u0438\u0447\u0435\u0441\u043A\u0438\u0439 URL: http://{host}:${srv.connection?.agent?.port || 8085}
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <div id="cs-modal-manual-agent-host"></div>
              ${!isNew && (srv.sshHostRef || srv.connection?.ssh?.host) ? `<div id="cs-modal-install-agent-host"></div>` : ""}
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
    const mHostCtrl = cs.ui.renderInput(modal.querySelector("#srv-manual-host-host"), {
      value: srv.host || srv.connection?.ssh?.host || "",
      placeholder: "192.168.1.100"
    });
    const mPortCtrl = cs.ui.renderInput(modal.querySelector("#srv-manual-port-host"), {
      type: "number",
      value: String(srv.port || srv.connection?.ssh?.port || 22),
      placeholder: "22"
    });
    const mUserCtrl = cs.ui.renderInput(modal.querySelector("#srv-manual-user-host"), {
      value: srv.user || srv.connection?.ssh?.user || "root",
      placeholder: "root"
    });
    const idCtrl = cs.ui.renderInput(modal.querySelector("#srv-id-host"), {
      value: srv.id || "",
      disabled: !isNew,
      placeholder: "alpine-01"
    });
    const nameCtrl = cs.ui.renderInput(modal.querySelector("#srv-name-host"), {
      value: srv.name || "",
      placeholder: "Production VPS"
    });
    const agentPortCtrl = cs.ui.renderInput(modal.querySelector("#srv-agent-port-host"), {
      type: "number",
      value: String(srv.connection?.agent?.port || 8085),
      className: "font-mono",
      onChange: (val) => {
        const h = mHostCtrl.getValue().trim() || srv.connection?.ssh?.host || srv.host || "{host}";
        const urlHint = modal.querySelector("#srv-agent-url-hint");
        if (urlHint) urlHint.textContent = `\u0414\u0438\u043D\u0430\u043C\u0438\u0447\u0435\u0441\u043A\u0438\u0439 URL: http://${h}:${val.trim() || "8085"}`;
      }
    });
    activeDropdownControllers.push(mHostCtrl, mPortCtrl, mUserCtrl, idCtrl, nameCtrl, agentPortCtrl);
    let groupCtrl = null;
    let tagsCtrl = null;
    let validationCallout = null;
    const extraCollapsibleHost = modal.querySelector("#srv-extra-collapsible-host");
    if (extraCollapsibleHost) {
      const extraCtrl = cs.ui.renderCollapsible(extraCollapsibleHost, {
        title: "\u0414\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0435 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B (\u0433\u0440\u0443\u043F\u043F\u0430, \u0442\u0435\u0433\u0438)",
        defaultOpen: false,
        variant: "subtle",
        dense: true
      });
      activeDropdownControllers.push(extraCtrl);
      extraCtrl.contentEl.style.cssText = "display:flex;flex-direction:column;gap:12px;";
      extraCtrl.contentEl.innerHTML = `
      <div class="cs-fleet-form-grid" style="grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px;">
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">\u0413\u0440\u0443\u043F\u043F\u0430 / \u041E\u043A\u0440\u0443\u0436\u0435\u043D\u0438\u0435</label>
          <div id="srv-group-host"></div>
        </div>
        <div class="cs-fleet-form-group">
          <label class="cs-fleet-form-label">\u0422\u0435\u0433\u0438 (\u0447\u0435\u0440\u0435\u0437 \u0437\u0430\u043F\u044F\u0442\u0443\u044E)</label>
          <div id="srv-tags-host"></div>
        </div>
      </div>
      <div id="srv-rollout-canary-host"></div>
    `;
      groupCtrl = cs.ui.renderInput(extraCtrl.contentEl.querySelector("#srv-group-host"), {
        value: srv.group || "default",
        placeholder: "production"
      });
      tagsCtrl = cs.ui.renderInput(extraCtrl.contentEl.querySelector("#srv-tags-host"), {
        value: (srv.tags || []).join(", "),
        placeholder: "linux, web"
      });
      const canaryHost = extraCtrl.contentEl.querySelector("#srv-rollout-canary-host");
      if (canaryHost) {
        activeDropdownControllers.push(
          cs.ui.renderCheckbox(canaryHost, {
            checked: canaryCheckedState,
            label: "\u041A\u0430\u043D\u0430\u0440\u0435\u0435\u0447\u043D\u044B\u0439 \u0443\u0437\u0435\u043B (Canary: \u043F\u0435\u0440\u0432\u044B\u043C \u043F\u043E\u043B\u0443\u0447\u0430\u0435\u0442 \u043A\u043E\u043D\u0444\u0438\u0433\u0438)",
            size: "sm",
            onChange: (val) => {
              canaryCheckedState = val;
            }
          })
        );
      }
      activeDropdownControllers.push(groupCtrl, tagsCtrl);
    }
    activeDropdownControllers.push(
      cs.ui.renderCheckbox(modal.querySelector("#srv-manual-save-core-host"), {
        checked: saveCoreChecked,
        label: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u044D\u0442\u043E\u0442 \u0445\u043E\u0441\u0442 \u0432 \u043E\u0431\u0449\u0443\u044E \u0431\u0430\u0437\u0443 SSH \u044F\u0434\u0440\u0430 (/api/hosts)",
        size: "sm",
        onChange: (val) => {
          saveCoreChecked = val;
        }
      }),
      cs.ui.renderToggle(modal.querySelector("#srv-agent-enabled-host"), {
        checked: agentEnabledChecked,
        label: "\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u044C Remote Agent",
        size: "sm",
        onChange: (checked) => {
          agentEnabledChecked = checked;
          const det = modal.querySelector("#srv-agent-details");
          if (det) det.style.display = checked ? "flex" : "none";
        }
      })
    );
    const hostPickerContainer = modal.querySelector("#srv-host-picker-container");
    const hostPreview = modal.querySelector("#srv-host-preview");
    const manualContainer = modal.querySelector("#srv-manual-ssh-container");
    const rebindHost = modal.querySelector("#srv-rebind-host-host");
    if (rebindHost && hostPickerContainer) {
      activeDropdownControllers.push(
        cs.ui.renderButton(rebindHost, {
          label: "\u0421\u043C\u0435\u043D\u0438\u0442\u044C",
          variant: "secondary",
          size: "xs",
          onClick: () => {
            const pill = rebindHost.closest(".cs-fleet-core-host-pill");
            if (pill) pill.style.display = "none";
            hostPickerContainer.style.display = "block";
          }
        })
      );
    }
    let manualSecretVal = srv.identity || srv.connection?.ssh?.identity || "";
    const manualSecretContainer = modal.querySelector("#srv-manual-secret-container");
    if (manualSecretContainer) {
      const sshSecretOptions = [
        { value: "", label: "-- \u0411\u0435\u0437 \u043A\u043B\u044E\u0447\u0430 (\u043F\u0430\u0440\u043E\u043B\u044C / \u0430\u0433\u0435\u043D\u0442) --", badge: "AUTH", badgeColor: "default" },
        ...vaultSecrets.map((s) => {
          const secType = s.type || s.category || "secret";
          return {
            value: s.id,
            label: s.title || s.label || s.id,
            subtitle: secType,
            badge: secType.toUpperCase(),
            badgeColor: secType.includes("ssh") || secType.includes("key") ? "blue" : "default"
          };
        })
      ];
      const mCtrl = cs.ui.renderDropdown(manualSecretContainer, {
        options: sshSecretOptions,
        value: manualSecretVal,
        placeholder: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 SSH-\u043A\u043B\u044E\u0447 \u0438\u0437 Vault...",
        onChange: (val) => {
          manualSecretVal = val;
        }
      });
      activeDropdownControllers.push(mCtrl);
    }
    if (!isNew && !srv.sshHostRef && (srv.host || srv.connection?.ssh?.host)) {
      if (manualContainer) manualContainer.style.display = "block";
    }
    if (hostPickerContainer) {
      const options = [
        {
          value: "",
          label: "-- \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0445\u043E\u0441\u0442 \u0438\u0437 \u0431\u0430\u0437\u044B \u044F\u0434\u0440\u0430 --",
          subtitle: coreHosts.length > 0 ? `\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u043E \u0432 \u044F\u0434\u0440\u0435: ${coreHosts.length} \u0445\u043E\u0441\u0442(\u043E\u0432)` : "\u0412 \u0431\u0430\u0437\u0435 \u044F\u0434\u0440\u0430 \u043F\u043E\u043A\u0430 \u043D\u0435\u0442 \u0445\u043E\u0441\u0442\u043E\u0432",
          badge: "CORE",
          badgeColor: "default"
        },
        ...coreHosts.map((h) => {
          const hostAddr = h.host || h.address || "";
          const hostUser = h.user || h.username || "root";
          const hostPort = h.port || 22;
          const labelTitle = h.name ? `${h.name} (${h.id})` : h.id;
          return {
            value: h.id,
            label: labelTitle,
            subtitle: `${hostUser}@${hostAddr}:${hostPort}`,
            badge: (h.group || "SSH").toUpperCase(),
            badgeColor: "blue",
            statusDot: "online"
          };
        }),
        {
          value: "__manual__",
          label: "+ \u0412\u0432\u0435\u0441\u0442\u0438 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B SSH \u0432\u0440\u0443\u0447\u043D\u0443\u044E",
          subtitle: "\u0423\u043A\u0430\u0437\u0430\u0442\u044C IP, \u043F\u043E\u0440\u0442 \u0438 \u043A\u043B\u044E\u0447 \u0431\u0435\u0437 \u043F\u0440\u0438\u0432\u044F\u0437\u043A\u0438",
          badge: "MANUAL",
          badgeColor: "default"
        }
      ];
      const onHostChange = (val) => {
        if (!val) {
          if (hostPreview) hostPreview.style.display = "none";
          if (manualContainer) manualContainer.style.display = "none";
          srv.sshHostRef = "";
          return;
        }
        if (val === "__manual__") {
          if (hostPreview) hostPreview.style.display = "none";
          if (manualContainer) manualContainer.style.display = "block";
          srv.sshHostRef = "";
          return;
        }
        if (manualContainer) manualContainer.style.display = "none";
        const selected = coreHosts.find((h) => h.id === val);
        if (selected) {
          srv.sshHostRef = selected.id;
          const hostAddr = selected.host || selected.address || "";
          const hostUser = selected.user || selected.username || "root";
          const hostPort = selected.port || 22;
          if (isNew) {
            const defaultId = (selected.name || selected.id).toLowerCase().replace(/[^a-z0-9_-]/g, "-");
            if (!idCtrl.getValue().trim() || idCtrl.getValue() === "alpine-01") {
              idCtrl.setValue(defaultId);
            }
            if (!nameCtrl.getValue().trim() || nameCtrl.getValue() === "Production VPS") {
              nameCtrl.setValue(selected.name || selected.id);
            }
            if (groupCtrl && (!groupCtrl.getValue().trim() || groupCtrl.getValue() === "default")) {
              groupCtrl.setValue(selected.group || "default");
            }
            if (tagsCtrl && !tagsCtrl.getValue().trim() && selected.tags) {
              tagsCtrl.setValue(selected.tags.join(", "));
            }
            srv.id = idCtrl.getValue().trim() || defaultId;
            srv.name = nameCtrl.getValue().trim() || selected.name || selected.id;
          }
          if (hostPreview) {
            hostPreview.style.display = "block";
            hostPreview.innerHTML = `
            <div class="cs-fleet-core-host-pill" style="margin-top:8px;">
              <div style="display:flex;align-items:center;gap:6px;">
                <span>\u{1F5A5}\uFE0F</span>
                <span style="font-weight:600;">${escapeHtml(hostUser)}@${escapeHtml(hostAddr)}:${hostPort}</span>
              </div>
              <span class="cs-fleet-badge hybrid" style="font-size:9px;">\u042F\u0414\u0420\u041E</span>
            </div>
          `;
          }
          const urlHint = modal.querySelector("#srv-agent-url-hint");
          const portVal = agentPortCtrl.getValue().trim() || "8085";
          if (urlHint && hostAddr) {
            urlHint.textContent = `\u0414\u0438\u043D\u0430\u043C\u0438\u0447\u0435\u0441\u043A\u0438\u0439 URL: http://${hostAddr}:${portVal}`;
          }
        }
      };
      const ctrl = cs.ui.renderDropdown(hostPickerContainer, {
        options,
        value: srv.sshHostRef || "",
        placeholder: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0445\u043E\u0441\u0442 \u0438\u0437 \u044F\u0434\u0440\u0430...",
        searchable: options.length > 4,
        searchPlaceholder: "\u041F\u043E\u0438\u0441\u043A \u0445\u043E\u0441\u0442\u0430...",
        onChange: onHostChange
      });
      activeDropdownControllers.push(ctrl);
      if (srv.sshHostRef) {
        onHostChange(srv.sshHostRef);
      }
    }
    const secretContainer = modal.querySelector("#srv-agent-secret-container");
    if (secretContainer) {
      const sortedSecrets = [...vaultSecrets].sort((a, b) => {
        const aType = a.type || a.category || "";
        const bType = b.type || b.category || "";
        const aIsAgent = aType === "agent_credentials" || a.id && a.id.startsWith("agent:");
        const bIsAgent = bType === "agent_credentials" || b.id && b.id.startsWith("agent:");
        if (aIsAgent && !bIsAgent) return -1;
        if (!aIsAgent && bIsAgent) return 1;
        return (a.title || a.label || a.id).localeCompare(b.title || b.label || b.id);
      });
      const secOptions = [
        {
          value: "",
          label: "(\u0411\u0435\u0437 Vault \u0441\u0435\u043A\u0440\u0435\u0442\u0430)",
          subtitle: "\u041F\u0443\u0431\u043B\u0438\u0447\u043D\u044B\u0439 \u0438\u043B\u0438 \u0440\u0443\u0447\u043D\u043E\u0439 \u0442\u043E\u043A\u0435\u043D",
          badge: "NONE",
          badgeColor: "default"
        },
        ...sortedSecrets.map((v) => {
          const secType = v.type || v.category || "secret";
          const isAgent = secType === "agent_credentials" || v.id && v.id.startsWith("agent:");
          return {
            value: v.id,
            label: v.title || v.label || v.id,
            subtitle: `ID: ${v.id}`,
            badge: isAgent ? "AGENT" : secType.toUpperCase(),
            badgeColor: isAgent ? "cyan" : secType === "token" ? "purple" : secType === "password" ? "green" : "blue",
            statusDot: "online"
          };
        })
      ];
      const agentSecret = srv.connection?.agent?.vaultSecret || srv.connection?.agent?.secretRef || (vaultSecrets.find((v) => v.id === `agent:${srv.id}`) ? `agent:${srv.id}` : "");
      const ctrl = cs.ui.renderDropdown(secretContainer, {
        options: secOptions,
        value: agentSecret,
        placeholder: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u0435\u043A\u0440\u0435\u0442 \u0438\u0437 Vault...",
        searchable: secOptions.length > 5,
        searchPlaceholder: "\u041F\u043E\u0438\u0441\u043A \u0441\u0435\u043A\u0440\u0435\u0442\u0430...",
        onChange: (val) => {
          srv.connection = srv.connection || {};
          srv.connection.agent = srv.connection.agent || {};
          srv.connection.agent.vaultSecret = val || "";
          delete srv.connection.agent.secretRef;
        }
      });
      activeDropdownControllers.push(ctrl);
    }
    const manualAgentHost = modal.querySelector("#cs-modal-manual-agent-host");
    if (manualAgentHost) {
      activeDropdownControllers.push(
        cs.ui.renderButton(manualAgentHost, {
          label: "\u0420\u0443\u0447\u043D\u0430\u044F \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430...",
          iconHtml: ICONS.key,
          title: "\u0420\u0443\u0447\u043D\u0430\u044F \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430 IP, \u043F\u043E\u0440\u0442\u0430, API Key \u0438 TOTP \u0441\u0435\u043A\u0440\u0435\u0442\u0430",
          variant: "secondary",
          size: "xs",
          onClick: () => {
            if (isNew) srv.id = idCtrl.getValue().trim();
            srv.name = nameCtrl.getValue().trim();
            const portNum = parseInt(agentPortCtrl.getValue(), 10) || 8085;
            srv.connection = srv.connection || {};
            srv.connection.agent = srv.connection.agent || {};
            srv.connection.agent.port = portNum;
            const isManual = manualContainer?.style.display === "block";
            if (isManual) {
              const mHost = mHostCtrl.getValue().trim();
              const mPort = parseInt(mPortCtrl.getValue(), 10) || 22;
              const mUser = mUserCtrl.getValue().trim() || "root";
              if (mHost) {
                srv.host = mHost;
                srv.port = mPort;
                srv.user = mUser;
                srv.connection.ssh = { enabled: true, host: mHost, port: mPort, user: mUser, identity: manualSecretVal };
              }
            } else if (srv.sshHostRef) {
              const selectedHost = coreHosts.find((h) => h.id === srv.sshHostRef);
              if (selectedHost) {
                const hAddr = selectedHost.host || selectedHost.address || "";
                const hPort = selectedHost.port || 22;
                const hUser = selectedHost.user || selectedHost.username || "root";
                const hIdent = selectedHost.identityId || "";
                srv.host = hAddr;
                srv.port = hPort;
                srv.user = hUser;
                srv.identity = hIdent;
                srv.connection.ssh = { enabled: true, host: hAddr, port: hPort, user: hUser, identity: hIdent };
              }
            }
            closeModal();
            void openManualAgentModal(srv).catch((err) => {
              showToast(`\u041E\u0448\u0438\u0431\u043A\u0430 \u043E\u0442\u043A\u0440\u044B\u0442\u0438\u044F \u0440\u0443\u0447\u043D\u043E\u0439 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438: ${err?.message || err}`, "error");
            });
          }
        })
      );
    }
    const instBtnHost = modal.querySelector("#cs-modal-install-agent-host");
    if (instBtnHost) {
      activeDropdownControllers.push(
        cs.ui.renderButton(instBtnHost, {
          label: "1-Click \u0423\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0430\u0433\u0435\u043D\u0442",
          iconHtml: ICONS.agent,
          variant: "secondary",
          size: "xs",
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
      cs.ui.renderButton(modalCtrl.footerEl.querySelector("#cs-fleet-cancel-host"), {
        label: "\u041E\u0442\u043C\u0435\u043D\u0430",
        variant: "secondary",
        size: "sm",
        onClick: closeModal
      }),
      cs.ui.renderButton(modalCtrl.footerEl.querySelector("#cs-fleet-save-host"), {
        label: isNew ? "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0443\u0437\u0435\u043B" : "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C",
        variant: "primary",
        size: "sm",
        onClick: async () => {
          const agentEnabled = agentEnabledChecked;
          const agentPort = parseInt(agentPortCtrl.getValue(), 10) || 8085;
          const canaryChecked = canaryCheckedState;
          if (isNew) srv.id = idCtrl.getValue().trim();
          srv.name = nameCtrl.getValue().trim();
          if (groupCtrl) srv.group = groupCtrl.getValue().trim() || "default";
          if (tagsCtrl) {
            srv.tags = tagsCtrl.getValue().split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean);
          }
          srv.connection = srv.connection || {};
          srv.connection.agent = srv.connection.agent || {};
          srv.connection.agent.enabled = agentEnabled;
          srv.connection.agent.port = agentPort;
          srv.rollout = srv.rollout || {};
          srv.rollout.canary = canaryChecked;
          const isManual = manualContainer?.style.display === "block";
          if (isManual) {
            const mHost = mHostCtrl.getValue().trim();
            const mPort = parseInt(mPortCtrl.getValue(), 10) || 22;
            const mUser = mUserCtrl.getValue().trim() || "root";
            const saveCore = saveCoreChecked;
            if (!mHost) {
              showToast("\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u0445\u043E\u0441\u0442 \u0438\u043B\u0438 IP \u0434\u043B\u044F SSH", "error");
              return;
            }
            srv.sshHostRef = "";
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
                const newCoreHost = {
                  id: srv.id,
                  name: srv.name || srv.id,
                  host: mHost,
                  port: mPort,
                  user: mUser,
                  identityId: manualSecretVal,
                  authType: manualSecretVal ? "vault" : "private_key",
                  tags: srv.tags || []
                };
                if (cs.ssh?.save) {
                  await cs.ssh.save(newCoreHost);
                } else {
                  await saveCoreSshHost(newCoreHost);
                }
              } catch (e) {
                console.warn("[Fleet] Failed to sync manual host to core:", e);
              }
            }
          } else if (srv.sshHostRef) {
            const selectedHost = coreHosts.find((h) => h.id === srv.sshHostRef);
            if (selectedHost) {
              const hAddr = selectedHost.host || selectedHost.address || "";
              const hPort = selectedHost.port || 22;
              const hUser = selectedHost.user || selectedHost.username || "root";
              const hIdent = selectedHost.identityId || "";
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
            const errBanner = modal.querySelector("#cs-fleet-validation-error");
            if (errBanner) {
              validationCallout?.destroy?.();
              validationCallout = cs.ui.renderCallout(errBanner, {
                variant: "error",
                message: validation.error || "\u041E\u0448\u0438\u0431\u043A\u0430 \u0432\u0430\u043B\u0438\u0434\u0430\u0446\u0438\u0438"
              }) || null;
            }
            showToast(validation.error || "\u041E\u0448\u0438\u0431\u043A\u0430 \u0432\u0430\u043B\u0438\u0434\u0430\u0446\u0438\u0438", "error");
            return;
          }
          if (!srv.name) srv.name = srv.id;
          try {
            await saveServer(srv);
            showToast(`\u0423\u0437\u0435\u043B ${srv.name} \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D`, "success");
            closeModal();
            await fleet.loadAndSyncServers();
          } catch (err) {
            showToast(`\u041E\u0448\u0438\u0431\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F: ${err.message}`, "error");
          }
        }
      })
    );
    const delHost = modalCtrl.footerEl.querySelector("#cs-fleet-delete-host");
    if (delHost && !isNew && srv.id !== "localhost") {
      activeDropdownControllers.push(
        cs.ui.renderButton(delHost, {
          label: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C",
          variant: "danger",
          size: "sm",
          onClick: () => {
            openDeleteServerModal(srv, () => closeModal());
          }
        })
      );
    }
  }

  // src/ui/serverCard.ts
  function createServerCard(s, onActionClose) {
    const card = document.createElement("div");
    const isActive = s.id === store.getActiveServerId();
    card.className = `cs-fleet-card ${isActive ? "active" : ""}`;
    const ping = store.getPingData(s.id);
    const dotClass = ping.status === "offline" ? "offline" : ping.status === "warn" ? "warn" : "online";
    const pingText = ping.ms !== null ? `${ping.ms} ms` : ping.status === "offline" ? "\u043E\u0444\u0444\u043B\u0430\u0439\u043D" : "\u2014";
    const hasAgent = Boolean(s.connection?.agent?.enabled);
    const hasSSH = Boolean(s.connection?.ssh?.enabled || s.connection?.ssh?.host || s.host || s.sshHostRef);
    const hostInfo = s.id === "localhost" ? "127.0.0.1 \u2022 Localhost" : s.connection?.ssh?.host || s.connection?.agent?.host || extractHostname(s.connection?.agent?.url) || s.host || s.id;
    let badgeLabel = "LOCAL";
    let badgeType = "local";
    if (s.id !== "localhost") {
      if (hasAgent && hasSSH) {
        badgeLabel = "AGENT + SSH";
        badgeType = "hybrid";
      } else if (hasAgent) {
        badgeLabel = "AGENT";
        badgeType = "agent";
      } else if (hasSSH) {
        badgeLabel = "SSH";
        badgeType = "ssh";
      } else {
        badgeLabel = "OFFLINE";
        badgeType = "local";
      }
    }
    card.innerHTML = `
    <div class="cs-fleet-card-top">
      <div class="cs-fleet-card-title-group">
        <span class="cs-fleet-status-dot ${dotClass}"></span>
        <span class="cs-fleet-card-name">${escapeHtml(s.name)}</span>
        <span class="cs-fleet-card-ping">${pingText}</span>
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        <span class="cs-fleet-badge ${badgeType}">${badgeLabel}</span>
        <button class="cs-fleet-edit-btn" title="\u041D\u0430\u0441\u0442\u0440\u043E\u0438\u0442\u044C">${ICONS.edit}</button>
        ${s.id !== "localhost" ? `<button class="cs-fleet-delete-btn" title="\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0443\u0437\u0435\u043B">${ICONS.trash}</button>` : ""}
      </div>
    </div>
    <div class="cs-fleet-card-meta">
      <div class="cs-fleet-card-host">${escapeHtml(hostInfo)}</div>
      ${s.group ? `<div class="cs-fleet-card-group-pill">[${escapeHtml(s.group)}]</div>` : ""}
    </div>
  `;
    const editBtn = card.querySelector(".cs-fleet-edit-btn");
    if (editBtn) {
      editBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (onActionClose) onActionClose();
        openEditModal(s);
      });
    }
    const delBtn = card.querySelector(".cs-fleet-delete-btn");
    if (delBtn) {
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (onActionClose) onActionClose();
        openDeleteServerModal(s);
      });
    }
    const actionsRow = document.createElement("div");
    if (s.id === "localhost") {
      actionsRow.className = "cs-fleet-card-actions cols-1";
      actionsRow.innerHTML = `
      <button class="cs-fleet-btn-action cs-fleet-btn-local">
        ${ICONS.host} <span>\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0435 \u0444\u0430\u0439\u043B\u044B</span>
      </button>
    `;
      actionsRow.querySelector("button")?.addEventListener("click", (e) => {
        e.stopPropagation();
        fleet.selectServer(s);
        if (onActionClose) onActionClose();
      });
    } else if (hasAgent && hasSSH) {
      actionsRow.className = "cs-fleet-card-actions cols-4";
      actionsRow.innerHTML = `
      <button class="cs-fleet-btn-action cs-fleet-btn-agent" title="\u0424\u0430\u0439\u043B\u044B \u0447\u0435\u0440\u0435\u0437 Remote Agent (\u0431\u044B\u0441\u0442\u0440\u044B\u0439 REST API \u0441 TOTP)">
        ${ICONS.agent} <span>\u0410\u0433\u0435\u043D\u0442</span>
      </button>
      <button class="cs-fleet-btn-action cs-fleet-btn-sftp" title="\u0414\u0435\u0440\u0435\u0432\u043E \u0434\u0438\u0440\u0435\u043A\u0442\u043E\u0440\u0438\u0439 SFTP (\u043D\u0430\u0442\u0438\u0432\u043D\u044B\u0439 SSH SFTP \u043A\u043B\u0438\u0435\u043D\u0442)">
        ${ICONS.sftp} <span>SFTP</span>
      </button>
      <button class="cs-fleet-btn-action cs-fleet-btn-shell" title="\u041E\u0442\u043A\u0440\u044B\u0442\u044C SSH PTY \u0442\u0435\u0440\u043C\u0438\u043D\u0430\u043B \u043A \u0443\u0437\u043B\u0443">
        ${ICONS.shell} <span>\u0428\u0435\u043B\u043B</span>
      </button>
      <button class="cs-fleet-btn-action cs-fleet-btn-upgrade" title="1-Click \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C Remote Agent \u043F\u043E SSH">
        <span>\u27F3</span>
      </button>
    `;
      actionsRow.querySelector(".cs-fleet-btn-agent")?.addEventListener("click", (e) => {
        e.stopPropagation();
        fleet.selectServer(s, "agent");
        if (onActionClose) onActionClose();
      });
      actionsRow.querySelector(".cs-fleet-btn-sftp")?.addEventListener("click", (e) => {
        e.stopPropagation();
        fleet.selectServer(s, "sftp");
        if (onActionClose) onActionClose();
      });
      actionsRow.querySelector(".cs-fleet-btn-shell")?.addEventListener("click", (e) => {
        e.stopPropagation();
        fleet.launchShell(s);
        if (onActionClose) onActionClose();
      });
      actionsRow.querySelector(".cs-fleet-btn-upgrade")?.addEventListener("click", (e) => {
        e.stopPropagation();
        if (onActionClose) onActionClose();
        openInstallAgentDialog(s, true);
      });
    } else if (hasSSH && !hasAgent) {
      actionsRow.className = "cs-fleet-card-actions";
      actionsRow.innerHTML = `
      <button class="cs-fleet-btn-action cs-fleet-btn-sftp" title="SFTP \u043F\u0440\u043E\u0432\u043E\u0434\u043D\u0438\u043A">
        ${ICONS.sftp} <span>SFTP</span>
      </button>
      <button class="cs-fleet-btn-action cs-fleet-btn-shell" title="SSH \u0428\u0435\u043B\u043B">
        ${ICONS.shell} <span>\u0428\u0435\u043B\u043B</span>
      </button>
      <button class="cs-fleet-btn-action cs-fleet-btn-agent" style="border-style:dashed;" title="1-Click \u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u0430\u0433\u0435\u043D\u0442\u0430 Config Studio \u043F\u043E SSH">
        ${ICONS.agent} <span>+\u0410\u0433\u0435\u043D\u0442</span>
      </button>
    `;
      actionsRow.querySelector(".cs-fleet-btn-sftp")?.addEventListener("click", (e) => {
        e.stopPropagation();
        fleet.selectServer(s, "sftp");
        if (onActionClose) onActionClose();
      });
      actionsRow.querySelector(".cs-fleet-btn-shell")?.addEventListener("click", (e) => {
        e.stopPropagation();
        fleet.launchShell(s);
        if (onActionClose) onActionClose();
      });
      actionsRow.querySelector(".cs-fleet-btn-agent")?.addEventListener("click", (e) => {
        e.stopPropagation();
        if (onActionClose) onActionClose();
        openInstallAgentDialog(s);
      });
    } else if (hasAgent && !hasSSH) {
      actionsRow.className = "cs-fleet-card-actions cols-agent-only";
      actionsRow.innerHTML = `
      <button class="cs-fleet-btn-action cs-fleet-btn-agent" title="\u0424\u0430\u0439\u043B\u044B \u0447\u0435\u0440\u0435\u0437 \u0430\u0433\u0435\u043D\u0442">
        ${ICONS.agent} <span>\u0410\u0433\u0435\u043D\u0442</span>
      </button>
      <button class="cs-fleet-btn-action cs-fleet-btn-upgrade" title="1-Click \u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C Remote Agent \u0447\u0435\u0440\u0435\u0437 REST API">
        \u27F3
      </button>
    `;
      actionsRow.querySelector(".cs-fleet-btn-agent")?.addEventListener("click", (e) => {
        e.stopPropagation();
        fleet.selectServer(s, "agent");
        if (onActionClose) onActionClose();
      });
      actionsRow.querySelector(".cs-fleet-btn-upgrade")?.addEventListener("click", (e) => {
        e.stopPropagation();
        if (onActionClose) onActionClose();
        openInstallAgentDialog(s, true);
      });
    }
    card.appendChild(actionsRow);
    card.addEventListener("click", () => {
      fleet.selectServer(s, "auto");
      if (onActionClose) onActionClose();
    });
    return card;
  }

  // src/core/importLinkParser.ts
  function slugifyServerId(nameOrHost) {
    return nameOrHost.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  }

  // src/core/batchTargets.ts
  function makeUniqueTargetId(baseRaw, knownIds) {
    const base = slugifyServerId(baseRaw) || "server";
    let candidate = base === "localhost" ? "server" : base;
    let suffix = 2;
    while (candidate === "localhost" || knownIds.has(candidate)) {
      candidate = `${base}-${suffix}`;
      suffix++;
    }
    return candidate;
  }
  function mergeBatchInstallTargets(servers, coreHosts) {
    const knownIds = /* @__PURE__ */ new Set(["localhost"]);
    const knownHosts = /* @__PURE__ */ new Set();
    const targets = [];
    for (const s of servers) {
      if (s.id) knownIds.add(s.id);
      if (s.sshHostRef) knownIds.add(s.sshHostRef);
      const addr = (s.connection?.ssh?.host || s.host || "").trim().toLowerCase();
      if (addr) knownHosts.add(addr);
      if (s.id === "localhost") continue;
      targets.push({
        id: s.id,
        name: s.name || s.id,
        host: (s.connection?.ssh?.host || s.host || "").trim(),
        port: s.connection?.ssh?.port || s.port || 22,
        user: s.connection?.ssh?.user || s.user || "root",
        identity: s.connection?.ssh?.identity || s.identity || "",
        hasAgent: Boolean(s.connection?.agent?.enabled),
        isCoreHostOnly: false,
        server: s
      });
    }
    for (const h of coreHosts) {
      const hAddr = (h.host || h.address || "").trim();
      if (!hAddr) continue;
      const normalizedAddr = hAddr.toLowerCase();
      if (h.id && knownIds.has(h.id) || knownHosts.has(normalizedAddr)) {
        continue;
      }
      const uniqueId = makeUniqueTargetId(h.id || h.name || hAddr, knownIds);
      knownIds.add(uniqueId);
      if (h.id) knownIds.add(h.id);
      knownHosts.add(normalizedAddr);
      targets.push({
        id: uniqueId,
        name: h.name || h.id || hAddr,
        host: hAddr,
        port: h.port || 22,
        user: h.user || h.username || "root",
        identity: h.identityId || "",
        hasAgent: false,
        isCoreHostOnly: true,
        coreHost: h
      });
    }
    return targets;
  }
  function coreHostToServerNode(target, agentPort) {
    const h = target.coreHost;
    const port = target.port || 22;
    const user = target.user || "root";
    const identity = target.identity || "";
    return {
      id: target.id,
      name: target.name || target.id,
      sshHostRef: h?.id || target.id,
      group: h?.group || "default",
      tags: Array.isArray(h?.tags) ? [...h.tags] : [],
      host: target.host,
      port,
      user,
      identity,
      connection: {
        ssh: {
          enabled: true,
          host: target.host,
          port,
          user,
          identity
        },
        agent: {
          enabled: false,
          port: agentPort
        }
      }
    };
  }

  // src/ui/batchInstallModal.ts
  async function openBatchInstallModal(initialSelectedIds = []) {
    const cs = getCS();
    if (!cs?.ui) return;
    const [servers, coreHosts] = await Promise.all([
      Promise.resolve(store.getServers()),
      fetchCoreHosts().catch(() => [])
    ]);
    const targets = mergeBatchInstallTargets(servers, coreHosts);
    if (targets.length === 0) {
      showToast("\u0412 \u0438\u043D\u0432\u0435\u043D\u0442\u0430\u0440\u0435 \u0438 \u0431\u0430\u0437\u0435 SSH \u043D\u0435\u0442 \u0443\u0434\u0430\u043B\u0435\u043D\u043D\u044B\u0445 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u0432", "warning");
      return;
    }
    let useSudoChecked = true;
    let skipHealthyChecked = true;
    const uiControllers = [];
    const rowCheckMap = /* @__PURE__ */ new Map();
    const drawerScrollMap = /* @__PURE__ */ new Map();
    const cleanup = () => {
      while (uiControllers.length > 0) uiControllers.pop()?.destroy?.();
      rowCheckMap.clear();
      drawerScrollMap.forEach((c) => {
        try {
          c.destroy?.();
        } catch (_) {
        }
      });
      drawerScrollMap.clear();
    };
    const modalCtrl = cs.ui.renderModal({
      title: "\u041C\u0430\u0441\u0441\u043E\u0432\u0430\u044F \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u0430\u0433\u0435\u043D\u0442\u0430 (Fleet Batch Provisioning)",
      size: "lg",
      height: "fixed",
      allowMaximize: true,
      showFooter: true,
      onClose: cleanup
    });
    const modal = modalCtrl.bodyEl;
    modal.style.cssText = "padding:16px 20px;display:flex;flex-direction:column;gap:14px;";
    const targetMap = new Map(targets.map((t) => [t.id, t]));
    const selectedMap = /* @__PURE__ */ new Set();
    if (initialSelectedIds && initialSelectedIds.length > 0) {
      initialSelectedIds.forEach((rawId) => {
        const matched = targets.find((t) => t.id === rawId || t.coreHost?.id === rawId);
        if (matched) selectedMap.add(matched.id);
      });
    } else {
      targets.forEach((t) => {
        if (!t.hasAgent) {
          selectedMap.add(t.id);
        }
      });
      if (selectedMap.size === 0) {
        targets.forEach((t) => selectedMap.add(t.id));
      }
    }
    let isRunning = false;
    let batchAbortCtrl = null;
    modal.innerHTML = `
      <!-- Banner -->
      <div style="background:var(--cs-srv-bg-subtle);border:1px solid var(--cs-srv-border);border-radius:10px;padding:12px 14px;font-size:12px;color:var(--cs-srv-text-primary);line-height:1.5;">
        <div>
          \u041F\u0430\u0440\u0430\u043B\u043B\u0435\u043B\u044C\u043D\u043E\u0435 \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u0440\u0430\u0437\u0432\u0435\u0440\u0442\u044B\u0432\u0430\u043D\u0438\u0435 <b>config-studio-agent</b> \u043D\u0430 \u0432\u044B\u0431\u0440\u0430\u043D\u043D\u044B\u0435 \u0441\u0435\u0440\u0432\u0435\u0440\u044B \u0444\u043B\u043E\u0442\u0430: \u0430\u0432\u0442\u043E\u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u0438\u0435 \u041E\u0421 \u0438 \u0430\u0440\u0445\u0438\u0442\u0435\u043A\u0442\u0443\u0440\u044B, \u043F\u043E\u0442\u043E\u043A\u043E\u0432\u0430\u044F \u043F\u0435\u0440\u0435\u0434\u0430\u0447\u0430 \u0431\u0438\u043D\u0430\u0440\u043D\u0438\u043A\u0430 \u043F\u043E SFTP, \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0430\u0446\u0438\u044F \u0441\u043B\u0443\u0436\u0431\u044B (systemd/OpenRC) \u0438 \u0433\u0435\u043D\u0435\u0440\u0430\u0446\u0438\u044F \u0443\u043D\u0438\u043A\u0430\u043B\u044C\u043D\u044B\u0445 TOTP-\u0441\u0435\u043A\u0440\u0435\u0442\u043E\u0432 \u0432 Core Vault.
        </div>
        <div style="margin-top:6px;font-size:11.5px;color:var(--cs-srv-text-muted);">
          \u0423\u0436\u0435 \u0440\u0430\u0437\u0432\u0435\u0440\u043D\u0443\u043B\u0438 \u0430\u0433\u0435\u043D\u0442\u043E\u0432 \u0447\u0435\u0440\u0435\u0437 Ansible, Bash \u0438\u043B\u0438 \u043A\u043E\u043D\u0441\u043E\u043B\u044C?
          <a href="#" id="cs-batch-switch-to-links" style="color:var(--cs-srv-accent);text-decoration:underline;cursor:pointer;font-weight:600;">\u0418\u043C\u043F\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0433\u043E\u0442\u043E\u0432\u044B\u0435 \u0441\u0441\u044B\u043B\u043A\u0438 cs-agent:// \u043F\u0430\u043A\u0435\u0442\u043E\u043C</a>
        </div>
      </div>

      <!-- Deployment Settings Form -->
      <div id="cs-batch-settings-card" style="background:var(--cs-srv-bg-base);border:1px solid var(--cs-srv-border);border-radius:10px;padding:12px 14px;display:flex;flex-direction:column;gap:12px;">
        <div class="cs-fleet-form-grid" style="grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));gap:10px;">
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">\u041F\u043E\u0440\u0442 \u0430\u0433\u0435\u043D\u0442\u0430</label>
            <div id="cs-batch-port-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">\u041F\u0430\u0440\u0430\u043B\u043B\u0435\u043B\u0438\u0437\u043C (\u043F\u043E\u0442\u043E\u043A\u0438)</label>
            <div id="cs-batch-concurrency-host"></div>
          </div>
          <div class="cs-fleet-form-group">
            <label class="cs-fleet-form-label">\u0421\u0438\u0441\u0442\u0435\u043C\u0430 \u0441\u043B\u0443\u0436\u0431\u044B</label>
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
          \u0426\u0435\u043B\u0435\u0432\u044B\u0435 \u0441\u0435\u0440\u0432\u0435\u0440\u044B: <span id="cs-batch-selected-count" style="color:var(--cs-srv-accent);font-weight:700;">${selectedMap.size}</span> \u0438\u0437 ${targets.length}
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
        \u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0446\u0435\u043B\u0435\u0432\u044B\u0435 \u0441\u0435\u0440\u0432\u0435\u0440\u044B \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u041D\u0430\u0447\u0430\u0442\u044C \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0443\xBB.
      </div>
      <div style="display:flex;gap:8px;">
        <div id="cs-batch-close-host"></div>
        <div id="cs-batch-run-host"></div>
      </div>
  `;
    const portCtrl = cs.ui.renderInput(modal.querySelector("#cs-batch-port-host"), {
      type: "number",
      value: "8085"
    });
    const concurrencyCtrl = cs.ui.renderInput(modal.querySelector("#cs-batch-concurrency-host"), {
      type: "number",
      value: "4"
    });
    uiControllers.push(
      portCtrl,
      concurrencyCtrl,
      cs.ui.renderToggle(modal.querySelector("#cs-batch-sudo-host"), {
        checked: useSudoChecked,
        label: "\u0418\u0441\u043F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u044C sudo",
        size: "sm",
        onChange: (val) => {
          useSudoChecked = val;
        }
      }),
      cs.ui.renderCheckbox(modal.querySelector("#cs-batch-skip-healthy-host"), {
        checked: skipHealthyChecked,
        label: "\u041F\u0440\u043E\u043F\u0443\u0441\u043A\u0430\u0442\u044C \u0441\u0435\u0440\u0432\u0435\u0440\u044B \u0441 \u0443\u0436\u0435 \u0430\u043A\u0442\u0438\u0432\u043D\u044B\u043C \u0430\u0433\u0435\u043D\u0442\u043E\u043C",
        size: "sm",
        onChange: (val) => {
          skipHealthyChecked = val;
        }
      })
    );
    const serviceTypeContainer = modal.querySelector("#cs-batch-service-type-container");
    let serviceTypeDropdown = null;
    const svcOptions = [
      { value: "auto", label: "\u0410\u0432\u0442\u043E\u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u0438\u0435 (systemd / OpenRC)", subtitle: "\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u0432\u044B\u0431\u043E\u0440", badge: "AUTO", badgeColor: "blue" },
      { value: "systemd", label: "systemd (/etc/systemd/system)", subtitle: "Debian, Ubuntu, RHEL, CentOS", badge: "LINUX", badgeColor: "purple" },
      { value: "openrc", label: "OpenRC (/etc/init.d)", subtitle: "Alpine Linux, Gentoo", badge: "ALPINE", badgeColor: "green" },
      { value: "none", label: "\u0411\u0435\u0437 \u0441\u043B\u0443\u0436\u0431\u044B (nohup \u043F\u0440\u043E\u0446\u0435\u0441\u0441)", subtitle: "\u0412\u0440\u0435\u043C\u0435\u043D\u043D\u044B\u0439 \u0437\u0430\u043F\u0443\u0441\u043A", badge: "NOHUP", badgeColor: "amber" }
    ];
    serviceTypeDropdown = cs.ui.renderDropdown(serviceTypeContainer, {
      options: svcOptions,
      value: "auto",
      placeholder: "\u0422\u0438\u043F \u0441\u043B\u0443\u0436\u0431\u044B..."
    });
    uiControllers.push(serviceTypeDropdown);
    const targetScrollCtrl = cs.ui.renderScrollArea(
      modal.querySelector("#cs-batch-target-list-host"),
      { orientation: "vertical", maxHeight: "220px" }
    );
    uiControllers.push(targetScrollCtrl);
    const targetListEl = targetScrollCtrl.contentEl;
    targetListEl.style.cssText = "padding:6px;display:flex;flex-direction:column;gap:4px;";
    const selectedCountEl = modal.querySelector("#cs-batch-selected-count");
    const closeHost = modalCtrl.footerEl.querySelector("#cs-batch-close-host");
    const runHost = modalCtrl.footerEl.querySelector("#cs-batch-run-host");
    const progressSection = modal.querySelector("#cs-batch-progress-section");
    let finishedDone = false;
    const progressCtrl = cs.ui.renderProgressBar(
      modal.querySelector("#cs-batch-progress-bar-host"),
      {
        value: 0,
        label: "\u0412\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0435 \u0440\u0430\u0437\u0432\u0435\u0440\u0442\u044B\u0432\u0430\u043D\u0438\u044F...",
        valueLabel: `0 / ${selectedMap.size} (0%)`,
        showValue: true,
        variant: "accent",
        size: "sm"
      }
    );
    const closeBtnCtrl = cs.ui.renderButton(closeHost, {
      label: "\u0417\u0430\u043A\u0440\u044B\u0442\u044C",
      variant: "secondary",
      size: "sm",
      onClick: () => closeModal()
    });
    const runBtnCtrl = cs.ui.renderButton(runHost, {
      label: `\u041D\u0430\u0447\u0430\u0442\u044C \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0443 (${selectedMap.size})`,
      iconHtml: ICONS.agent,
      variant: "primary",
      size: "sm",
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
      modal.querySelector("#cs-batch-execution-list-host"),
      { orientation: "vertical", maxHeight: "240px" }
    );
    uiControllers.push(execScrollCtrl);
    const executionListEl = execScrollCtrl.contentEl;
    executionListEl.style.cssText = "display:flex;flex-direction:column;gap:6px;padding-right:2px;";
    const statusHint = modalCtrl.footerEl.querySelector("#cs-batch-status-hint");
    function updateSelectionView() {
      selectedCountEl.textContent = String(selectedMap.size);
      runBtnCtrl.setLabel(`\u041D\u0430\u0447\u0430\u0442\u044C \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0443 (${selectedMap.size})`);
      runBtnCtrl.setDisabled(selectedMap.size === 0);
      modal.querySelectorAll(".cs-batch-host-item").forEach((row) => {
        const id = row.getAttribute("data-id");
        const isSel = id ? selectedMap.has(id) : false;
        if (id) rowCheckMap.get(id)?.setChecked(isSel);
        row.classList.toggle("selected", isSel);
      });
    }
    function renderTargetList() {
      targetListEl.innerHTML = "";
      rowCheckMap.clear();
      targets.forEach((t) => {
        const hostInfo = t.host ? `${t.user || "root"}@${t.host}:${t.port || 22}` : t.id;
        const isSel = selectedMap.has(t.id);
        const row = document.createElement("div");
        row.className = `cs-batch-host-item ${isSel ? "selected" : ""}`;
        row.setAttribute("data-id", t.id);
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
          ${t.hasAgent ? '<span class="cs-batch-status-pill cs-batch-status-success">\u2713 \u0410\u0433\u0435\u043D\u0442 \u0430\u043A\u0442\u0438\u0432\u0435\u043D</span>' : t.isCoreHostOnly ? '<span class="cs-batch-status-pill cs-batch-status-pending">SSH \u044F\u0434\u0440\u0430</span>' : '<span class="cs-batch-status-pill cs-batch-status-pending">\u0422\u043E\u043B\u044C\u043A\u043E SSH</span>'}
        </div>
      `;
        const chkCtrl = cs.ui.renderCheckbox(row.querySelector(".cs-batch-host-chk-host"), {
          size: "sm",
          checked: isSel,
          onChange: (checked) => {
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
        row.addEventListener("click", (e) => {
          if (isRunning) return;
          if (e.target.closest(".cs-batch-host-chk-host")) return;
          if (selectedMap.has(t.id)) selectedMap.delete(t.id);
          else selectedMap.add(t.id);
          updateSelectionView();
        });
        targetListEl.appendChild(row);
      });
    }
    renderTargetList();
    uiControllers.push(
      cs.ui.renderButton(modal.querySelector("#cs-batch-btn-no-agent-host"), {
        label: "\u0411\u0435\u0437 \u0430\u0433\u0435\u043D\u0442\u0430",
        variant: "secondary",
        size: "xs",
        onClick: () => {
          if (isRunning) return;
          selectedMap.clear();
          targets.filter((t) => !t.hasAgent).forEach((t) => selectedMap.add(t.id));
          updateSelectionView();
        }
      }),
      cs.ui.renderButton(modal.querySelector("#cs-batch-btn-all-host"), {
        label: `\u0412\u0441\u0435 (${targets.length})`,
        variant: "secondary",
        size: "xs",
        onClick: () => {
          if (isRunning) return;
          selectedMap.clear();
          targets.forEach((t) => selectedMap.add(t.id));
          updateSelectionView();
        }
      }),
      cs.ui.renderButton(modal.querySelector("#cs-batch-btn-none-host"), {
        label: "\u0421\u043D\u044F\u0442\u044C",
        variant: "secondary",
        size: "xs",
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
        } catch (_) {
        }
        batchAbortCtrl = null;
      }
      modalCtrl.close();
    }
    modal.querySelector("#cs-batch-switch-to-links")?.addEventListener("click", (e) => {
      e.preventDefault();
      closeModal();
      openBatchImportLinksModal();
    });
    const hostStatusMap = /* @__PURE__ */ new Map();
    function renderExecutionRow(st) {
      let card = executionListEl.querySelector(`[data-exec-id="${st.serverId}"]`);
      if (!card) {
        card = document.createElement("div");
        card.setAttribute("data-exec-id", st.serverId);
        card.style.cssText = "background:var(--cs-srv-bg-base);border:1px solid var(--cs-srv-border);border-radius:8px;padding:8px 12px;font-size:11.5px;";
        executionListEl.appendChild(card);
      }
      let pillClass = "cs-batch-status-pending";
      let pillLabel = st.step || st.status || "\u0412 \u043E\u0447\u0435\u0440\u0435\u0434\u0438";
      if (st.status === "connecting") {
        pillClass = "cs-batch-status-connecting";
        pillLabel = `\u23F3 ${st.step || "\u041F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0435..."}`;
      } else if (st.status === "installing") {
        pillClass = "cs-batch-status-installing";
        pillLabel = `\u26A1 ${st.step || "\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430..."}`;
      } else if (st.status === "success") {
        pillClass = "cs-batch-status-success";
        pillLabel = "\u2713 \u0423\u0441\u043F\u0435\u0448\u043D\u043E \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D";
      } else if (st.status === "skipped") {
        pillClass = "cs-batch-status-skipped";
        pillLabel = "\u2713 \u041F\u0440\u043E\u043F\u0443\u0449\u0435\u043D (\u0430\u043A\u0442\u0438\u0432\u0435\u043D)";
      } else if (st.status === "error") {
        pillClass = "cs-batch-status-error";
        pillLabel = `\u2717 ${st.error || "\u041E\u0448\u0438\u0431\u043A\u0430"}`;
      }
      const hasLogs = st.logs && st.logs.length > 0;
      card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
          <span style="font-weight:600;color:var(--cs-srv-text-primary);">${escapeHtml(st.name || st.serverId)}</span>
          <span style="font-size:11px;font-family:monospace;color:var(--cs-srv-text-muted);">${escapeHtml(st.host || "")}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;shrink:0;">
          <span class="cs-batch-status-pill ${pillClass}">${escapeHtml(pillLabel)}</span>
          ${hasLogs ? `<button type="button" class="cs-batch-log-toggle" style="background:none;border:none;cursor:pointer;color:var(--cs-srv-accent);font-size:10.5px;text-decoration:underline;">\u0416\u0443\u0440\u043D\u0430\u043B (${st.logs.length})</button>` : ""}
        </div>
      </div>
      ${hasLogs ? `<div class="cs-batch-log-drawer" style="display:none;margin-top:6px;background:#090d16;border-radius:6px;"></div>` : ""}
    `;
      drawerScrollMap.get(st.serverId)?.destroy?.();
      drawerScrollMap.delete(st.serverId);
      if (hasLogs) {
        const toggleBtn = card.querySelector(".cs-batch-log-toggle");
        const drawer = card.querySelector(".cs-batch-log-drawer");
        if (toggleBtn && drawer) {
          const scrollCtrl = cs.ui.renderScrollArea(drawer, { orientation: "vertical", maxHeight: "100px" });
          drawerScrollMap.set(st.serverId, scrollCtrl);
          scrollCtrl.contentEl.style.cssText = "padding:8px;font-family:monospace;font-size:10.5px;color:#cbd5e1;line-height:1.4;";
          scrollCtrl.contentEl.innerHTML = st.logs.map((l) => `<div>${escapeHtml(l)}</div>`).join("");
          toggleBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const isOpen = drawer.style.display !== "none";
            drawer.style.display = isOpen ? "none" : "block";
            toggleBtn.textContent = isOpen ? `\u0416\u0443\u0440\u043D\u0430\u043B (${st.logs.length})` : "\u0421\u043A\u0440\u044B\u0442\u044C \u0436\u0443\u0440\u043D\u0430\u043B";
          });
        }
      }
    }
    async function startBatchInstall() {
      if (selectedMap.size === 0 || isRunning) return;
      isRunning = true;
      runBtnCtrl.setDisabled(true);
      runBtnCtrl.setLoading(true);
      runBtnCtrl.setLabel("\u0423\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430...");
      statusHint.textContent = "\u0412\u044B\u043F\u043E\u043B\u043D\u044F\u0435\u0442\u0441\u044F \u043F\u0430\u0440\u0430\u043B\u043B\u0435\u043B\u044C\u043D\u043E\u0435 \u0440\u0430\u0437\u0432\u0435\u0440\u0442\u044B\u0432\u0430\u043D\u0438\u0435 \u0430\u0433\u0435\u043D\u0442\u043E\u0432...";
      modal.querySelector("#cs-batch-settings-card").style.display = "none";
      modal.querySelector("#cs-batch-target-header").style.display = "none";
      const targetHostEl = modal.querySelector("#cs-batch-target-list-host");
      if (targetHostEl) targetHostEl.style.display = "none";
      progressSection.style.display = "flex";
      const selectedIds = Array.from(selectedMap);
      const customPort = parseInt(portCtrl.getValue(), 10) || 8085;
      const concurrency = Math.max(1, Math.min(10, parseInt(concurrencyCtrl.getValue(), 10) || 4));
      const useSudo = useSudoChecked;
      const skipHealthy = skipHealthyChecked;
      const serviceType = String(serviceTypeDropdown?.getValue?.() || "auto");
      const validTargetIds = [];
      let registeredAny = false;
      for (const id of selectedIds) {
        const target = targetMap.get(id);
        if (target?.isCoreHostOnly) {
          try {
            await saveServer(coreHostToServerNode(target, customPort));
            target.isCoreHostOnly = false;
            registeredAny = true;
            validTargetIds.push(id);
          } catch (err) {
            const msg = err?.message || String(err);
            const errStatus = {
              serverId: id,
              name: target.name || id,
              host: target.host || id,
              status: "error",
              step: "\u041E\u0448\u0438\u0431\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F \u0432 servers.yaml",
              error: msg,
              logs: [`[\u041E\u0448\u0438\u0431\u043A\u0430] \u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C \u0443\u0437\u0435\u043B \u0432 servers.yaml: ${msg}`]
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
      validTargetIds.forEach((id) => {
        const srv = latestServers.find((s) => s.id === id);
        const t = targetMap.get(id);
        const initStatus = {
          serverId: id,
          name: srv?.name || t?.name || id,
          host: srv?.connection?.ssh?.host || srv?.host || t?.host || id,
          status: "pending",
          step: "\u0412 \u043E\u0447\u0435\u0440\u0435\u0434\u0438",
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
          if (st.status === "success") {
            completedCount++;
            successCount++;
          } else if (st.status === "error") {
            completedCount++;
            errorCount++;
          } else if (st.status === "skipped") {
            completedCount++;
            skippedCount++;
          }
        }
        const pct = totalCount > 0 ? Math.round(completedCount / totalCount * 100) : 0;
        progressCtrl.update({
          value: pct,
          valueLabel: `${completedCount} / ${totalCount} (${pct}%) \u2022 \u2713 ${successCount} | \u2717 ${errorCount} | \u2014 ${skippedCount}`,
          variant: errorCount > 0 ? "warning" : "accent"
        });
      }
      updateOverallProgress();
      if (validTargetIds.length === 0) {
        isRunning = false;
        finishedDone = true;
        runBtnCtrl.setLoading(false);
        runBtnCtrl.setDisabled(false);
        runBtnCtrl.setLabel("\u0413\u043E\u0442\u043E\u0432\u043E (\u0417\u0430\u043A\u0440\u044B\u0442\u044C)");
        statusHint.textContent = "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u0438\u0442\u044C \u043D\u0438 \u043E\u0434\u043D\u043E\u0433\u043E \u0443\u0437\u043B\u0430 \u0434\u043B\u044F \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0438";
        return;
      }
      const params = new URLSearchParams();
      params.set("ids", validTargetIds.join(","));
      params.set("port", String(customPort));
      params.set("concurrency", String(concurrency));
      params.set("useSudo", useSudo ? "true" : "false");
      params.set("skipHealthy", skipHealthy ? "true" : "false");
      params.set("serviceType", serviceType);
      const url = `/api/servers/batch-install/stream?${params.toString()}`;
      batchAbortCtrl = new AbortController();
      let isDone = false;
      function handleProgressEvent(dataStr) {
        try {
          const st = JSON.parse(dataStr);
          const current = hostStatusMap.get(st.serverId) || { serverId: st.serverId, status: "pending" };
          const merged = Object.assign(current, st);
          hostStatusMap.set(st.serverId, merged);
          renderExecutionRow(merged);
          updateOverallProgress();
        } catch (err) {
          console.warn("[BatchInstall] Error parsing progress event:", err);
        }
      }
      async function handleDoneEvent(dataStr) {
        if (isDone) return;
        isDone = true;
        try {
          const summary = JSON.parse(dataStr);
          progressCtrl.update({ value: 100, variant: summary.failed > 0 ? "warning" : "success" });
          closeHost.style.display = "none";
          finishedDone = true;
          runBtnCtrl.setLoading(false);
          runBtnCtrl.setLabel("\u2713 \u0413\u043E\u0442\u043E\u0432\u043E");
          runBtnCtrl.setDisabled(false);
          statusHint.textContent = `\u0413\u043E\u0442\u043E\u0432\u043E! \u0423\u0441\u043F\u0435\u0448\u043D\u043E: ${summary.success}, \u041E\u0448\u0438\u0431\u043E\u043A: ${summary.failed}, \u041F\u0440\u043E\u043F\u0443\u0449\u0435\u043D\u043E: ${summary.skipped}`;
          showToast(
            `\u041C\u0430\u0441\u0441\u043E\u0432\u0430\u044F \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430! \u0423\u0441\u043F\u0435\u0448\u043D\u043E: ${summary.success}, \u041E\u0448\u0438\u0431\u043E\u043A: ${summary.failed}`,
            summary.failed > 0 ? "warning" : "success"
          );
        } catch (_) {
          showToast("\u041C\u0430\u0441\u0441\u043E\u0432\u0430\u044F \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430!", "success");
        }
        if (batchAbortCtrl) {
          try {
            batchAbortCtrl.abort();
          } catch (_) {
          }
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
          } catch (_) {
          }
          batchAbortCtrl = null;
        }
        isRunning = false;
        closeHost.style.display = "none";
        finishedDone = true;
        runBtnCtrl.setLoading(false);
        runBtnCtrl.setLabel("\u0417\u0430\u043A\u0440\u044B\u0442\u044C");
        runBtnCtrl.setDisabled(false);
        statusHint.textContent = "\u0421\u0432\u044F\u0437\u044C \u0441 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u043C \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430.";
        fleet.loadAndSyncServers();
      }
      (async () => {
        try {
          const streamRes = await openBatchInstallStream(url, batchAbortCtrl?.signal);
          if (!streamRes.body) throw new Error("ReadableStream not available");
          const reader = streamRes.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let currentEvent = "message";
          let currentData = "";
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed) {
                if (currentData) {
                  if (currentEvent === "progress") handleProgressEvent(currentData);
                  else if (currentEvent === "done") await handleDoneEvent(currentData);
                  currentEvent = "message";
                  currentData = "";
                }
                continue;
              }
              if (trimmed.startsWith("event:")) {
                currentEvent = trimmed.slice(6).trim();
              } else if (trimmed.startsWith("data:")) {
                currentData += (currentData ? "\n" : "") + trimmed.slice(5).trim();
              }
            }
          }
          if (currentData) {
            if (currentEvent === "progress") handleProgressEvent(currentData);
            else if (currentEvent === "done") await handleDoneEvent(currentData);
          }
          if (!isDone) {
            handleStreamError();
          }
        } catch (err) {
          if (!isDone && !batchAbortCtrl?.signal.aborted) {
            console.warn("[BatchInstall] Stream error:", err);
            handleStreamError();
          }
        }
      })();
    }
  }

  // src/ui/rawYamlModal.ts
  async function openRawYAMLModal() {
    const cs = getCS();
    let rawContent = "";
    try {
      rawContent = await fetchRawYaml();
    } catch (e) {
      showToast("\u041E\u0448\u0438\u0431\u043A\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438 servers.yaml: " + e.message, "error");
      return;
    }
    if (typeof cs?.openCustomTab === "function") {
      try {
        await cs.openCustomTab({
          path: "fleet://servers.yaml",
          name: "servers.yaml",
          content: rawContent,
          language: "yaml",
          badge: "FLEET",
          onSave: async (newContent) => {
            await saveRawYaml(newContent);
            showToast("servers.yaml \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D", "success");
            await fleet.loadAndSyncServers();
          }
        });
        return;
      } catch (err) {
        console.warn("[servers] openCustomTab failed, falling back to modal:", err);
      }
    }
    if (!cs?.ui) return;
    const controllers = [];
    const cleanup = () => {
      while (controllers.length > 0) controllers.pop()?.destroy?.();
    };
    const modalCtrl = cs.ui.renderModal({
      title: "\u0420\u0435\u0434\u0430\u043A\u0442\u0438\u0440\u043E\u0432\u0430\u043D\u0438\u0435 servers.yaml",
      size: "lg",
      height: "fixed",
      allowMaximize: true,
      showFooter: true,
      footerJustify: "end",
      onClose: cleanup
    });
    const modal = modalCtrl.bodyEl;
    modal.style.padding = "16px";
    modal.innerHTML = `<div id="cs-fleet-yaml-host"></div>`;
    const yamlCtrl = cs.ui.renderTextarea(modal.querySelector("#cs-fleet-yaml-host"), {
      value: rawContent,
      rows: 18,
      className: "font-mono text-xs"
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
      cs.ui.renderButton(modalCtrl.footerEl.querySelector("#cs-fleet-yaml-cancel-host"), {
        label: "\u041E\u0442\u043C\u0435\u043D\u0430",
        variant: "secondary",
        size: "sm",
        onClick: closeModal
      }),
      cs.ui.renderButton(modalCtrl.footerEl.querySelector("#cs-fleet-yaml-save-host"), {
        label: "\u0421\u043E\u0445\u0440\u0430\u043D\u0438\u0442\u044C YAML",
        variant: "primary",
        size: "sm",
        onClick: async () => {
          const newYaml = yamlCtrl.getValue();
          try {
            await saveRawYaml(newYaml);
            showToast("servers.yaml \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D", "success");
            closeModal();
            await fleet.loadAndSyncServers();
          } catch (err) {
            showToast(`\u041E\u0448\u0438\u0431\u043A\u0430 \u0441\u043E\u0445\u0440\u0430\u043D\u0435\u043D\u0438\u044F YAML: ${err.message}`, "error");
          }
        }
      })
    );
  }

  // src/ui/headerSwitcher.ts
  function registerHeaderSwitcher() {
    const cs = getCS();
    if (!cs?.registerHeaderItem) {
      return;
    }
    cs.registerHeaderItem({
      id: "fleet-universal-switcher",
      pluginId: PLUGIN_ID,
      order: 5,
      render: (container) => {
        const hostEl = container;
        hostEl._csUnsub?.();
        hostEl._csCleanup?.();
        container.innerHTML = "";
        const wrap = document.createElement("div");
        wrap.className = "cs-fleet-header-container";
        let isDropdownOpen = false;
        let activeRenderCardsFn = null;
        const dropdownControllers = [];
        const destroyDropdownControllers = () => {
          while (dropdownControllers.length > 0) {
            try {
              dropdownControllers.pop()?.destroy?.();
            } catch (_) {
            }
          }
        };
        const triggerBtn = document.createElement("button");
        triggerBtn.className = "cs-fleet-header-btn";
        triggerBtn.title = "\u0412\u044B\u0431\u043E\u0440 \u0440\u0430\u0431\u043E\u0447\u0435\u0433\u043E \u0443\u0437\u043B\u0430 \u0438 \u0444\u043B\u043E\u0442\u0430 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u0432";
        function renderTrigger() {
          const active = store.getActiveServer();
          const ping = store.getPingData(active.id);
          const hasAgent = Boolean(active.connection?.agent?.enabled);
          const hasSSH = Boolean(active.connection?.ssh?.enabled || active.host);
          let badgeType = "local";
          let badgeLabel = "LOCAL";
          if (hasAgent && hasSSH) {
            badgeType = "hybrid";
            badgeLabel = "AGENT + SSH";
          } else if (hasAgent) {
            badgeType = "agent";
            badgeLabel = "AGENT RW";
          } else if (hasSSH) {
            badgeType = "ssh";
            badgeLabel = "SSH ONLY";
          }
          const dotClass = ping.status === "offline" ? "offline" : ping.status === "warn" ? "warn" : "online";
          const iconHtml = active.id === "localhost" ? ICONS.host : ICONS.server;
          triggerBtn.innerHTML = `
          <span class="cs-fleet-status-dot ${dotClass}"></span>
          <span>${iconHtml}</span>
          <span class="cs-fleet-name">${escapeHtml(active.name)}</span>
          <span class="cs-fleet-badge ${badgeType}">${badgeLabel}</span>
          ${ICONS.chevron}
        `;
        }
        renderTrigger();
        const dropdown = document.createElement("div");
        dropdown.className = "cs-fleet-dropdown";
        dropdown.style.display = "none";
        function renderDropdown() {
          destroyDropdownControllers();
          dropdown.innerHTML = "";
          const servers = store.getServers();
          const header = document.createElement("div");
          header.className = "cs-fleet-dropdown-header";
          header.innerHTML = `
          <div class="cs-fleet-dropdown-title">
            <span>\u0424\u043B\u043E\u0442 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u0432 (servers.yaml)</span>
            <span class="cs-fleet-count-pill">${servers.length} \u0443\u0437\u043B\u043E\u0432</span>
          </div>
          <div id="cs-fleet-add-node-host" style="display:flex;gap:6px;"></div>
        `;
          dropdown.appendChild(header);
          const addNodeHost = header.querySelector("#cs-fleet-add-node-host");
          if (addNodeHost && cs?.ui?.renderButton) {
            addNodeHost.addEventListener("click", (e) => e.stopPropagation());
            dropdownControllers.push(
              cs.ui.renderButton(addNodeHost, {
                label: "\u0423\u0437\u0435\u043B",
                iconHtml: ICONS.plus,
                variant: "primary",
                size: "xs",
                onClick: () => {
                  closeDropdown();
                  openEditModal(null);
                }
              })
            );
          }
          const filterBar = document.createElement("div");
          filterBar.className = "cs-fleet-filter-bar";
          filterBar.addEventListener("click", (e) => e.stopPropagation());
          const searchHost = document.createElement("div");
          filterBar.appendChild(searchHost);
          if (cs?.ui?.renderInput) {
            dropdownControllers.push(
              cs.ui.renderInput(searchHost, {
                type: "search",
                value: store.getSearchQuery(),
                placeholder: "\u041F\u043E\u0438\u0441\u043A \u043F\u043E \u0438\u043C\u0435\u043D\u0438, IP \u0438\u043B\u0438 #\u0442\u0435\u0433\u0443...",
                onChange: (val) => {
                  store.setSearchQuery(val);
                }
              })
            );
          }
          const distinctTags = store.getDistinctTags();
          if (store.getActiveTagFilter() !== "all" && !distinctTags.includes(store.getActiveTagFilter())) {
            store.setActiveTagFilter("all");
          }
          const showTagTabs = servers.length > 1 && distinctTags.length > 0;
          let tabsHost = null;
          if (showTagTabs) {
            tabsHost = document.createElement("div");
            filterBar.appendChild(tabsHost);
          }
          dropdown.appendChild(filterBar);
          const listWrap = document.createElement("div");
          dropdown.appendChild(listWrap);
          let listContainer = listWrap;
          if (cs?.ui?.renderScrollArea) {
            const listScrollCtrl = cs.ui.renderScrollArea(listWrap, {
              orientation: "vertical",
              maxHeight: "380px"
            });
            dropdownControllers.push(listScrollCtrl);
            listContainer = listScrollCtrl.contentEl;
          }
          listContainer.className = "cs-fleet-list";
          function renderCards() {
            listContainer.innerHTML = "";
            const filtered = store.filterServers();
            if (filtered.length === 0) {
              listContainer.innerHTML = `<div style="padding:16px;text-align:center;color:#64748b;font-size:11px;">\u0423\u0437\u043B\u044B \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D\u044B</div>`;
              return;
            }
            filtered.forEach((s) => {
              const card = createServerCard(s, () => {
                closeDropdown();
              });
              listContainer.appendChild(card);
            });
          }
          if (showTagTabs && tabsHost && cs?.ui?.renderPillTabs) {
            const tabItems = [
              { id: "all", label: "\u0412\u0441\u0435", badge: servers.length },
              ...distinctTags.map((tag) => ({
                id: tag,
                label: `#${tag}`,
                badge: servers.filter((s) => (s.tags || []).includes(tag)).length
              }))
            ];
            dropdownControllers.push(
              cs.ui.renderPillTabs(tabsHost, {
                items: tabItems,
                activeId: store.getActiveTagFilter(),
                variant: "filters",
                size: "sm",
                onChange: (id) => {
                  if (store.getActiveTagFilter() === id) return;
                  store.setActiveTagFilter(id);
                  renderCards();
                }
              })
            );
          }
          renderCards();
          activeRenderCardsFn = renderCards;
          const footer = document.createElement("div");
          footer.className = "cs-fleet-dropdown-footer";
          footer.innerHTML = `
          <div style="display:flex;align-items:center;gap:6px;">
            <div id="cs-fleet-dropdown-import-host"></div>
            <div id="cs-fleet-dropdown-batch-host"></div>
          </div>
          <div id="cs-fleet-dropdown-raw-yaml-host"></div>
        `;
          footer.addEventListener("click", (e) => e.stopPropagation());
          const importHost = footer.querySelector("#cs-fleet-dropdown-import-host");
          const batchHost = footer.querySelector("#cs-fleet-dropdown-batch-host");
          const yamlHost = footer.querySelector("#cs-fleet-dropdown-raw-yaml-host");
          if (cs?.ui?.renderButton) {
            if (importHost) {
              dropdownControllers.push(
                cs.ui.renderButton(importHost, {
                  label: "\u0418\u043C\u043F\u043E\u0440\u0442 \u0441\u0441\u044B\u043B\u043E\u043A",
                  iconHtml: ICONS.link,
                  variant: "ghost",
                  size: "xs",
                  onClick: () => {
                    closeDropdown();
                    openBatchImportLinksModal();
                  }
                })
              );
            }
            if (batchHost) {
              dropdownControllers.push(
                cs.ui.renderButton(batchHost, {
                  label: "\u041C\u0430\u0441\u0441\u043E\u0432\u0430\u044F \u0443\u0441\u0442.",
                  iconHtml: ICONS.agent,
                  variant: "ghost",
                  size: "xs",
                  onClick: () => {
                    closeDropdown();
                    void openBatchInstallModal();
                  }
                })
              );
            }
            if (yamlHost) {
              dropdownControllers.push(
                cs.ui.renderButton(yamlHost, {
                  label: "servers.yaml \u2192",
                  variant: "ghost",
                  size: "xs",
                  onClick: () => {
                    closeDropdown();
                    openRawYAMLModal();
                  }
                })
              );
            }
          }
          dropdown.appendChild(footer);
        }
        function toggleDropdown() {
          isDropdownOpen = !isDropdownOpen;
          wrap.classList.toggle("open", isDropdownOpen);
          if (isDropdownOpen) {
            renderDropdown();
            dropdown.style.display = "flex";
            setTimeout(() => {
              document.addEventListener("click", handleClickOutside);
            }, 0);
          } else {
            closeDropdown();
          }
        }
        function closeDropdown() {
          isDropdownOpen = false;
          activeRenderCardsFn = null;
          wrap.classList.remove("open");
          dropdown.style.display = "none";
          document.removeEventListener("click", handleClickOutside);
          destroyDropdownControllers();
        }
        function handleClickOutside(e) {
          if (!wrap.contains(e.target)) {
            closeDropdown();
          }
        }
        triggerBtn.addEventListener("click", toggleDropdown);
        wrap.appendChild(triggerBtn);
        wrap.appendChild(dropdown);
        container.appendChild(wrap);
        hostEl._csCleanup = () => {
          document.removeEventListener("click", handleClickOutside);
          destroyDropdownControllers();
        };
        hostEl._csUnsub = store.subscribe(() => {
          renderTrigger();
          if (isDropdownOpen && activeRenderCardsFn) {
            activeRenderCardsFn();
          }
        });
      }
    });
  }

  // src/ui/splitPanel.ts
  function registerSidebarPanel() {
    const cs = getCS();
    if (!cs?.registerSplitPanel) {
      return;
    }
    cs.registerSplitPanel({
      id: "fleet-sidebar-panel",
      pluginId: PLUGIN_ID,
      title: "\u0424\u043B\u043E\u0442 \u0441\u0435\u0440\u0432\u0435\u0440\u043E\u0432",
      icon: "server",
      open: false,
      render: (container) => {
        const hostEl = container;
        hostEl._csUnsub?.();
        hostEl._csScrollCtrl?.destroy?.();
        (hostEl._csBtns || []).forEach((b) => b?.destroy?.());
        container.innerHTML = "";
        const panel = document.createElement("div");
        panel.className = "cs-fleet-sidebar-container";
        panel.innerHTML = `
        <div class="cs-fleet-sidebar-header">
          <span style="font-weight:700;font-size:12px;">\u0423\u0437\u043B\u044B \u0438\u043D\u0432\u0435\u043D\u0442\u0430\u0440\u044F</span>
          <div style="display:flex;gap:6px;align-items:center;">
            <div id="cs-fleet-sidebar-import-host"></div>
            <div id="cs-fleet-sidebar-batch-host"></div>
            <div id="cs-fleet-sidebar-add-host"></div>
          </div>
        </div>
        <div class="flex-1 min-h-0" id="cs-fleet-sidebar-scroll-host"></div>
      `;
        const sidebarBtns = [];
        const importHost = panel.querySelector("#cs-fleet-sidebar-import-host");
        const batchHost = panel.querySelector("#cs-fleet-sidebar-batch-host");
        const addHost = panel.querySelector("#cs-fleet-sidebar-add-host");
        if (importHost && cs.ui?.renderButton) {
          sidebarBtns.push(
            cs.ui.renderButton(importHost, {
              label: "\u0418\u043C\u043F\u043E\u0440\u0442",
              iconHtml: ICONS.link,
              title: "\u041F\u0430\u043A\u0435\u0442\u043D\u044B\u0439 \u0438\u043C\u043F\u043E\u0440\u0442 \u0441\u0441\u044B\u043B\u043E\u043A cs-agent://",
              variant: "secondary",
              size: "xs",
              onClick: () => openBatchImportLinksModal()
            })
          );
        }
        if (batchHost && cs.ui?.renderButton) {
          sidebarBtns.push(
            cs.ui.renderButton(batchHost, {
              label: "\u041C\u0430\u0441\u0441\u043E\u0432\u0430\u044F \u0443\u0441\u0442.",
              iconHtml: ICONS.agent,
              title: "\u041C\u0430\u0441\u0441\u043E\u0432\u0430\u044F \u0443\u0441\u0442\u0430\u043D\u043E\u0432\u043A\u0430 \u0430\u0433\u0435\u043D\u0442\u0430 \u043F\u043E SSH",
              variant: "secondary",
              size: "xs",
              onClick: () => {
                void openBatchInstallModal();
              }
            })
          );
        }
        if (addHost && cs.ui?.renderButton) {
          sidebarBtns.push(
            cs.ui.renderButton(addHost, {
              label: "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C",
              iconHtml: ICONS.plus,
              variant: "primary",
              size: "xs",
              onClick: () => openEditModal(null)
            })
          );
        }
        const scrollHost = panel.querySelector("#cs-fleet-sidebar-scroll-host");
        hostEl._csBtns = sidebarBtns;
        const scrollCtrl = cs.ui?.renderScrollArea?.(scrollHost, {
          orientation: "vertical",
          fillHeight: true
        });
        hostEl._csScrollCtrl = scrollCtrl;
        const listEl = scrollCtrl ? scrollCtrl.contentEl : scrollHost;
        listEl.className = "cs-fleet-sidebar-body";
        function updateCards() {
          listEl.innerHTML = "";
          const servers = store.getServers();
          servers.forEach((s) => {
            const card = createServerCard(s, null);
            listEl.appendChild(card);
          });
        }
        updateCards();
        container.appendChild(panel);
        hostEl._csUnsub = store.subscribe(() => {
          updateCards();
        });
      }
    });
  }

  // src/ui/sendFileModal.ts
  async function openSendToFleetModal(filename, fileContent) {
    const cs = getCS();
    if (!cs?.ui) return;
    const servers = store.getServers();
    const targetOptions = servers.map((s) => {
      const isLocal = s.id === "localhost";
      const hasAgent = Boolean(s.connection?.agent?.enabled);
      const hasSSH = Boolean(s.connection?.ssh?.enabled || s.host);
      let badge = "LOCAL";
      let badgeColor = "blue";
      if (!isLocal) {
        if (hasAgent && hasSSH) {
          badge = "AGENT + SSH";
          badgeColor = "green";
        } else if (hasAgent) {
          badge = "AGENT";
          badgeColor = "green";
        } else if (hasSSH) {
          badge = "SSH";
          badgeColor = "purple";
        }
      }
      const ping = store.getPingData(s.id);
      return {
        value: s.id,
        label: s.name,
        subtitle: isLocal ? "\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u0445\u043E\u0441\u0442" : s.connection?.ssh?.host || s.connection?.agent?.url || s.host || s.id,
        badge,
        badgeColor,
        statusDot: ping?.status === "online" ? "online" : "offline",
        server: s
      };
    });
    let selectedTargetId = String(targetOptions[0]?.value || "localhost");
    const controllers = [];
    const modalCtrl = cs.ui.renderModal({
      title: "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u0444\u0430\u0439\u043B \u043D\u0430 \u0443\u0437\u0435\u043B \u0444\u043B\u043E\u0442\u0430",
      size: "md",
      showFooter: true,
      footerJustify: "end",
      onClose: () => {
        while (controllers.length > 0) {
          try {
            controllers.pop()?.destroy?.();
          } catch (_) {
          }
        }
      }
    });
    const modal = modalCtrl.bodyEl;
    modal.style.cssText = "padding:20px;display:flex;flex-direction:column;gap:14px;";
    modal.innerHTML = `
      <div class="cs-fleet-form-group">
        <label class="cs-fleet-form-label">\u0424\u0430\u0439\u043B \u0434\u043B\u044F \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0438</label>
        <div id="fleet-send-filename-host"></div>
      </div>

      <div class="cs-fleet-form-group">
        <label class="cs-fleet-form-label">\u0426\u0435\u043B\u0435\u0432\u043E\u0439 \u0443\u0437\u0435\u043B \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F</label>
        <div id="fleet-send-target-container"></div>
      </div>

      <div class="cs-fleet-form-group">
        <label class="cs-fleet-form-label" id="fleet-send-dest-dir-label">\u0420\u0430\u0431\u043E\u0447\u0430\u044F \u043F\u0430\u043F\u043A\u0430 \u043D\u0430\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F</label>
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
        <label class="cs-fleet-form-label">\u0418\u043C\u044F \u0444\u0430\u0439\u043B\u0430 \u043D\u0430 \u0446\u0435\u043B\u0435\u0432\u043E\u043C \u0443\u0437\u043B\u0435</label>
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
    const targetContainer = modal.querySelector("#fleet-send-target-container");
    const destDirLabel = modal.querySelector("#fleet-send-dest-dir-label");
    const pickerContainer = modal.querySelector("#fleet-send-folder-picker");
    const pickerCrumbs = modal.querySelector("#fleet-send-picker-crumbs");
    const pickerScrollCtrl = cs.ui.renderScrollArea(modal.querySelector("#fleet-send-picker-items-scroll"), {
      orientation: "vertical",
      maxHeight: "140px"
    });
    controllers.push(pickerScrollCtrl);
    const pickerItems = pickerScrollCtrl.contentEl;
    pickerItems.style.cssText = "display:flex;flex-direction:column;gap:2px;";
    const fileCtrl = cs.ui.renderInput(modal.querySelector("#fleet-send-filename-host"), {
      value: filename,
      readOnly: true,
      disabled: true
    });
    const destDirCtrl = cs.ui.renderInput(modal.querySelector("#fleet-send-dest-dir-host"), {
      id: "fleet-send-dest-dir",
      value: "/opt/test",
      placeholder: "/opt/test"
    });
    const destFilenameCtrl = cs.ui.renderInput(modal.querySelector("#fleet-send-dest-filename-host"), {
      id: "fleet-send-dest-filename",
      value: filename
    });
    controllers.push(fileCtrl, destDirCtrl, destFilenameCtrl);
    let pickerActive = false;
    const browseBtnCtrl = cs.ui.renderButton(modal.querySelector("#fleet-send-browse-host"), {
      label: "\u041E\u0431\u0437\u043E\u0440...",
      iconHtml: ICONS.folder,
      variant: "secondary",
      size: "sm",
      onClick: () => {
        pickerActive = !pickerActive;
        pickerContainer.style.display = pickerActive ? "flex" : "none";
        if (pickerActive) {
          loadFolderPicker(destDirCtrl.getValue() || (selectedTargetId === "localhost" ? "" : "/"));
        }
      }
    });
    const cancelBtnCtrl = cs.ui.renderButton(modalCtrl.footerEl.querySelector("#fleet-send-cancel-host"), {
      label: "\u041E\u0442\u043C\u0435\u043D\u0430",
      variant: "secondary",
      size: "sm",
      onClick: closeModal
    });
    controllers.push(browseBtnCtrl, cancelBtnCtrl);
    function updateTargetDirState(srvId) {
      selectedTargetId = srvId;
      const srv = servers.find((s) => s.id === srvId);
      const destDirNative = modal.querySelector("#fleet-send-dest-dir");
      if (srvId === "localhost") {
        destDirLabel.textContent = "\u0420\u0430\u0431\u043E\u0447\u0430\u044F \u043F\u0430\u043F\u043A\u0430 \u043D\u0430 \u0445\u043E\u0441\u0442\u0435 (Localhost)";
        if (destDirNative) destDirNative.placeholder = "\u041A\u043E\u0440\u0435\u043D\u044C \u0440\u0430\u0431\u043E\u0447\u0435\u0439 \u043E\u0431\u043B\u0430\u0441\u0442\u0438 (\u0438\u043B\u0438 \u043F\u043E\u0434\u043F\u0430\u043F\u043A\u0430)";
        destDirCtrl.setValue(typeof localStorage !== "undefined" && localStorage.getItem("cs_last_dir_local") || "");
      } else {
        destDirLabel.textContent = `\u0420\u0430\u0431\u043E\u0447\u0430\u044F \u043F\u0430\u043F\u043A\u0430 \u043D\u0430 ${srv?.name || srvId}`;
        if (destDirNative) destDirNative.placeholder = "/opt/test";
        destDirCtrl.setValue(typeof localStorage !== "undefined" && localStorage.getItem(`cs_last_dir_${srvId}`) || "/opt/test");
      }
      if (pickerActive) {
        loadFolderPicker(destDirCtrl.getValue() || (srvId === "localhost" ? "" : "/"));
      }
    }
    let targetDropdownCtrl = null;
    if (targetContainer) {
      targetDropdownCtrl = cs.ui.renderDropdown(targetContainer, {
        options: targetOptions,
        value: selectedTargetId,
        placeholder: "\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0446\u0435\u043B\u0435\u0432\u043E\u0439 \u0443\u0437\u0435\u043B...",
        searchable: targetOptions.length > 5,
        searchPlaceholder: "\u041F\u043E\u0438\u0441\u043A \u0443\u0437\u043B\u0430...",
        onChange: (val) => updateTargetDirState(String(val))
      });
      controllers.push(targetDropdownCtrl);
    }
    async function loadFolderPicker(dirPath) {
      pickerItems.innerHTML = '<div style="color:#8b949e;padding:6px;font-size:11px;">\u23F3 \u0427\u0442\u0435\u043D\u0438\u0435 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0430...</div>';
      renderBreadcrumbs(dirPath);
      const targetServer = servers.find((s) => s.id === selectedTargetId);
      let items = [];
      try {
        if (selectedTargetId === "localhost") {
          const data = await fetchLocalDirTree(dirPath);
          items = (data.items || []).filter((i) => i.isDir);
        } else if (targetServer?.connection?.agent?.enabled && targetServer.connection.agent.url) {
          const token = await getAgentAuthToken(targetServer);
          const data = await fetchRemoteDirTree(targetServer.connection.agent.url, token, dirPath);
          items = (data.items || []).filter((i) => i.isDir);
        }
      } catch (err) {
        console.warn("[loadFolderPicker error]", err);
      }
      pickerItems.innerHTML = "";
      if (items.length === 0) {
        pickerItems.innerHTML = '<div style="color:#8b949e;padding:6px;font-size:11px;">(\u041D\u0435\u0442 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B\u0445 \u043F\u043E\u0434\u043F\u0430\u043F\u043E\u043A)</div>';
        return;
      }
      items.forEach((item) => {
        const row = document.createElement("div");
        row.className = "cs-remote-folder-item";
        row.innerHTML = `${ICONS.folder} <span>${escapeHtml(item.name)}</span>`;
        row.addEventListener("click", () => {
          let newPath = "";
          if (selectedTargetId === "localhost") {
            newPath = dirPath ? `${dirPath.replace(/\/+$/, "")}/${item.name}` : item.name;
          } else {
            newPath = dirPath === "/" ? `/${item.name}` : `${dirPath.replace(/\/+$/, "")}/${item.name}`;
          }
          destDirCtrl.setValue(newPath);
          loadFolderPicker(newPath);
        });
        pickerItems.appendChild(row);
      });
    }
    function renderBreadcrumbs(dirPath) {
      pickerCrumbs.innerHTML = "";
      const isLocal = selectedTargetId === "localhost";
      const rootCrumb = document.createElement("span");
      rootCrumb.className = "cs-remote-crumb";
      rootCrumb.textContent = isLocal ? "\u041A\u043E\u0440\u0435\u043D\u044C" : "/";
      rootCrumb.addEventListener("click", () => {
        destDirCtrl.setValue(isLocal ? "" : "/");
        loadFolderPicker(isLocal ? "" : "/");
      });
      pickerCrumbs.appendChild(rootCrumb);
      if (!dirPath || dirPath === "/") return;
      const parts = dirPath.split("/").filter(Boolean);
      let cumulative = "";
      parts.forEach((part) => {
        cumulative += "/" + part;
        const currentPath = isLocal ? cumulative.replace(/^\//, "") : cumulative;
        const c = document.createElement("span");
        c.className = "cs-remote-crumb";
        c.textContent = part;
        c.addEventListener("click", () => {
          destDirCtrl.setValue(currentPath);
          loadFolderPicker(currentPath);
        });
        pickerCrumbs.appendChild(c);
      });
    }
    const submitBtnCtrl = cs.ui.renderButton(modalCtrl.footerEl.querySelector("#fleet-send-submit-host"), {
      label: "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C",
      iconHtml: ICONS.send,
      variant: "primary",
      size: "sm",
      onClick: async () => {
        const targetDir = destDirCtrl.getValue().trim();
        const targetFilename = destFilenameCtrl.getValue().trim() || filename;
        const targetServer = servers.find((s) => s.id === selectedTargetId);
        submitBtnCtrl.setDisabled(true);
        submitBtnCtrl.setLoading(true);
        submitBtnCtrl.setLabel("\u041E\u0442\u043F\u0440\u0430\u0432\u043A\u0430...");
        try {
          if (selectedTargetId === "localhost") {
            const fullPath = targetDir ? `${targetDir.replace(/\/+$/, "")}/${targetFilename}` : targetFilename;
            await apiFetch("/api/fs/write", {
              method: "POST",
              body: JSON.stringify({ path: fullPath, content: fileContent })
            });
            if (typeof localStorage !== "undefined") localStorage.setItem("cs_last_dir_local", targetDir);
          } else if (targetServer?.connection?.agent?.enabled && targetServer.connection.agent.url) {
            const token = await getAgentAuthToken(targetServer);
            const fullPath = targetDir ? `${targetDir.replace(/\/+$/, "")}/${targetFilename}` : `/${targetFilename}`;
            await writeRemoteAgentFile(targetServer.connection.agent.url, token, fullPath, fileContent);
            if (typeof localStorage !== "undefined") localStorage.setItem(`cs_last_dir_${targetServer.id}`, targetDir);
          } else if (targetServer?.connection?.ssh?.enabled || targetServer?.host) {
            const sshHost = targetServer.connection?.ssh?.host || targetServer.host || "";
            const sshPort = targetServer.connection?.ssh?.port || targetServer.port || 22;
            const sshUser = targetServer.connection?.ssh?.user || targetServer.user || "root";
            const sshIdentity = targetServer.connection?.ssh?.identity || targetServer.identity || "";
            const fullPath = targetDir ? `${targetDir.replace(/\/+$/, "")}/${targetFilename}` : `/root/${targetFilename}`;
            await apiFetch("/api/ssh/sftp/write", {
              method: "POST",
              body: JSON.stringify({
                host: sshHost,
                port: sshPort,
                user: sshUser,
                identityId: sshIdentity,
                path: fullPath,
                content: fileContent
              })
            });
            if (typeof localStorage !== "undefined") localStorage.setItem(`cs_last_dir_${targetServer.id}`, targetDir);
          }
          showToast(`\u0424\u0430\u0439\u043B "${targetFilename}" \u0443\u0441\u043F\u0435\u0448\u043D\u043E \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D \u043D\u0430 ${targetServer?.name || "Localhost"}!`, "success");
          if (typeof cs.refreshFiles === "function") {
            try {
              await cs.refreshFiles();
            } catch (_) {
            }
          }
          closeModal();
        } catch (err) {
          showToast(`\u041E\u0448\u0438\u0431\u043A\u0430 \u043E\u0442\u043F\u0440\u0430\u0432\u043A\u0438: ${err.message}`, "error");
          submitBtnCtrl.setLoading(false);
          submitBtnCtrl.setDisabled(false);
          submitBtnCtrl.setLabel("\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C");
        }
      }
    });
    controllers.push(submitBtnCtrl);
  }

  // src/ui/tokensModal.ts
  async function openTokensModal(server) {
    if (!server.connection?.agent?.enabled || !server.connection.agent.url) {
      showToast("\u0410\u0433\u0435\u043D\u0442 \u043D\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0435\u043D \u0434\u043B\u044F \u0434\u0430\u043D\u043D\u043E\u0433\u043E \u0443\u0437\u043B\u0430", "error");
      return;
    }
    const cs = getCS();
    if (!cs?.ui) return;
    const ui = cs.ui;
    const agentUrl = server.connection.agent.url;
    let metricsChecked = true;
    let healthChecked = true;
    const controllers = [];
    const cleanup = () => {
      while (controllers.length > 0) controllers.pop()?.destroy?.();
    };
    const modalCtrl = cs.ui.renderModal({
      title: `\u0422\u043E\u043A\u0435\u043D\u044B \u043C\u043E\u043D\u0438\u0442\u043E\u0440\u0438\u043D\u0433\u0430 (${server.name})`,
      subtitle: "\u0418\u0437\u043E\u043B\u0438\u0440\u043E\u0432\u0430\u043D\u043D\u044B\u0435 Read-Only \u0442\u043E\u043A\u0435\u043D\u044B \u0434\u043B\u044F Prometheus, Grafana, Zabbix \u0438\u043B\u0438 CI/CD",
      size: "md",
      showFooter: true,
      footerJustify: "end",
      onClose: cleanup
    });
    const modal = modalCtrl.bodyEl;
    modal.style.cssText = "padding:20px;display:flex;flex-direction:column;gap:14px;";
    modal.innerHTML = `
      <div style="padding:12px;background:rgba(0,0,0,0.3);border:1px solid #30363d;border-radius:10px;display:flex;flex-direction:column;gap:10px;">
        <div style="font-size:11px;font-weight:600;text-transform:uppercase;color:#00d2b4;">+ \u0421\u043E\u0437\u0434\u0430\u0442\u044C \u0442\u043E\u043A\u0435\u043D \u043C\u043E\u043D\u0438\u0442\u043E\u0440\u0438\u043D\u0433\u0430</div>
        <div style="display:flex;gap:8px;">
          <div id="cs-new-tok-id-host" style="flex:1;"></div>
          <div id="cs-new-tok-desc-host" style="flex:1;"></div>
        </div>
        <div style="display:flex;gap:16px;font-size:12px;color:#c9d1d9;">
          <div id="top-metrics-host"></div>
          <div id="top-health-host"></div>
        </div>
        <div id="cs-btn-create-tok-host"></div>
      </div>

      <div id="cs-tokens-list-host"></div>
  `;
    modalCtrl.footerEl.innerHTML = `
    <div style="display:flex;justify-content:flex-end;width:100%;">
      <div id="cs-tok-close-host"></div>
    </div>
  `;
    const idCtrl = cs.ui.renderInput(modal.querySelector("#cs-new-tok-id-host"), {
      placeholder: "ID (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440: prometheus)"
    });
    const descCtrl = cs.ui.renderInput(modal.querySelector("#cs-new-tok-desc-host"), {
      placeholder: "\u041E\u043F\u0438\u0441\u0430\u043D\u0438\u0435"
    });
    controllers.push(
      idCtrl,
      descCtrl,
      cs.ui.renderCheckbox(modal.querySelector("#top-metrics-host"), {
        checked: metricsChecked,
        label: "metrics (Prometheus)",
        size: "sm",
        onChange: (val) => {
          metricsChecked = val;
        }
      }),
      cs.ui.renderCheckbox(modal.querySelector("#top-health-host"), {
        checked: healthChecked,
        label: "health (Uptime)",
        size: "sm",
        onChange: (val) => {
          healthChecked = val;
        }
      })
    );
    const closeModal = () => modalCtrl.close();
    controllers.push(
      cs.ui.renderButton(modalCtrl.footerEl.querySelector("#cs-tok-close-host"), {
        label: "\u0417\u0430\u043A\u0440\u044B\u0442\u044C",
        variant: "secondary",
        size: "sm",
        onClick: closeModal
      })
    );
    const listHost = modal.querySelector("#cs-tokens-list-host");
    let errorText = "";
    const tokensListCtrl = cs.ui.renderList(listHost, {
      variant: "cards",
      dense: true,
      scrollable: true,
      maxHeight: "220px",
      loading: true,
      loadingText: "\u0417\u0430\u0433\u0440\u0443\u0437\u043A\u0430 \u0441\u043F\u0438\u0441\u043A\u0430 \u0442\u043E\u043A\u0435\u043D\u043E\u0432...",
      emptyTitle: "\u041D\u0435\u0442 \u0441\u043E\u0437\u0434\u0430\u043D\u043D\u044B\u0445 \u0442\u043E\u043A\u0435\u043D\u043E\u0432 \u043C\u043E\u043D\u0438\u0442\u043E\u0440\u0438\u043D\u0433\u0430",
      items: []
    });
    controllers.push(tokensListCtrl);
    async function loadTokens() {
      errorText = "";
      tokensListCtrl.update({ loading: true, emptyTitle: "\u041D\u0435\u0442 \u0441\u043E\u0437\u0434\u0430\u043D\u043D\u044B\u0445 \u0442\u043E\u043A\u0435\u043D\u043E\u0432 \u043C\u043E\u043D\u0438\u0442\u043E\u0440\u0438\u043D\u0433\u0430" });
      try {
        const token = await getAgentAuthToken(server);
        const data = await listRemoteTokens(agentUrl, token);
        renderTokens(data.tokens || []);
      } catch (e) {
        errorText = `\u041E\u0448\u0438\u0431\u043A\u0430 \u0441\u0432\u044F\u0437\u0438: ${e.message}`;
        tokensListCtrl.update({ loading: false, items: [], emptyTitle: errorText });
      }
    }
    function renderTokens(tokens) {
      tokensListCtrl.update({
        loading: false,
        emptyTitle: errorText || "\u041D\u0435\u0442 \u0441\u043E\u0437\u0434\u0430\u043D\u043D\u044B\u0445 \u0442\u043E\u043A\u0435\u043D\u043E\u0432 \u043C\u043E\u043D\u0438\u0442\u043E\u0440\u0438\u043D\u0433\u0430",
        items: tokens.map((tok) => ({
          id: tok.id,
          title: tok.id,
          badges: (tok.topics || []).length > 0 ? [{ text: (tok.topics || []).join(", "), variant: "info", size: "xs" }] : void 0,
          subtitleHtml: `<span style="font-family:monospace;">${escapeHtml(tok.token)}</span>`,
          actions: [
            {
              label: "\u041A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C",
              variant: "secondary",
              size: "xs",
              onClick: async () => {
                if (navigator.clipboard?.writeText) {
                  navigator.clipboard.writeText(tok.token);
                  showToast("\u0422\u043E\u043A\u0435\u043D \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D \u0432 \u0431\u0443\u0444\u0435\u0440 \u043E\u0431\u043C\u0435\u043D\u0430!", "success");
                } else {
                  await ui.prompt({
                    title: "\u0422\u043E\u043A\u0435\u043D \u043C\u043E\u043D\u0438\u0442\u043E\u0440\u0438\u043D\u0433\u0430",
                    label: "\u0421\u043A\u043E\u043F\u0438\u0440\u0443\u0439\u0442\u0435 \u0442\u043E\u043A\u0435\u043D",
                    defaultValue: tok.token,
                    confirmText: "\u0417\u0430\u043A\u0440\u044B\u0442\u044C"
                  });
                }
              }
            },
            {
              label: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C",
              variant: "danger",
              size: "xs",
              onClick: async () => {
                const confirmed = await ui.confirm({
                  title: "\u0423\u0434\u0430\u043B\u0435\u043D\u0438\u0435 \u0442\u043E\u043A\u0435\u043D\u0430",
                  message: `\u0423\u0434\u0430\u043B\u0438\u0442\u044C \u0442\u043E\u043A\u0435\u043D ${tok.id}?`,
                  confirmText: "\u0423\u0434\u0430\u043B\u0438\u0442\u044C",
                  cancelText: "\u041E\u0442\u043C\u0435\u043D\u0430",
                  variant: "danger"
                });
                if (!confirmed) return;
                const token = await getAgentAuthToken(server);
                await deleteRemoteToken(agentUrl, token, tok.id);
                loadTokens();
              }
            }
          ]
        }))
      });
    }
    controllers.push(
      cs.ui.renderButton(modal.querySelector("#cs-btn-create-tok-host"), {
        label: "\u0421\u0433\u0435\u043D\u0435\u0440\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0442\u043E\u043A\u0435\u043D",
        variant: "primary",
        size: "xs",
        onClick: async () => {
          const id = idCtrl.getValue().trim();
          const desc = descCtrl.getValue().trim();
          if (!id) {
            showToast("\u0412\u0432\u0435\u0434\u0438\u0442\u0435 ID \u0442\u043E\u043A\u0435\u043D\u0430", "error");
            return;
          }
          const topics = [];
          if (metricsChecked) topics.push("metrics");
          if (healthChecked) topics.push("health");
          try {
            const token = await getAgentAuthToken(server);
            await createRemoteToken(agentUrl, token, { id, description: desc, topics });
            showToast(`\u0422\u043E\u043A\u0435\u043D ${id} \u0441\u043E\u0437\u0434\u0430\u043D!`, "success");
            idCtrl.setValue("");
            descCtrl.setValue("");
            loadTokens();
          } catch (e) {
            showToast(`\u041E\u0448\u0438\u0431\u043A\u0430: ${e.message}`, "error");
          }
        }
      })
    );
    loadTokens();
  }

  // src/index.ts
  function initServersPlugin() {
    const cs = getCS();
    if (!cs) {
      return;
    }
    if (typeof cs.registerContextMenu === "function") {
      cs.registerContextMenu({
        id: "fleet-send-file",
        pluginId: PLUGIN_ID,
        label: "\u041E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043D\u0430 \u0443\u0437\u0435\u043B \u0444\u043B\u043E\u0442\u0430...",
        icon: "send",
        group: "tools",
        order: 15,
        onClick: async (target) => {
          const fileObj = typeof target === "string" ? { path: target, name: target.split("/").pop() } : target;
          let filename = fileObj?.name || "config.yaml";
          let content;
          const activeFile = cs.getActiveFile?.();
          if (activeFile && (!fileObj?.name || activeFile.name === fileObj.name)) {
            content = cs.getActiveContent?.() || activeFile.content || "";
            filename = activeFile.name;
          } else if (fileObj?.path) {
            try {
              const res = await fetch(`/api/fs/read?path=${encodeURIComponent(fileObj.path)}`, {
                headers: { "X-ConfigStudio-Web": "1" }
              });
              if (res.ok) {
                const data = await res.json();
                content = data.content || "";
              } else {
                console.warn("[Fleet] Failed to read file for send:", res.statusText);
              }
            } catch (err) {
              const msg = err instanceof Error ? err.message : String(err);
              console.warn("[Fleet] Error reading file for send:", err);
              showToast("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u0444\u0430\u0439\u043B: " + msg, "warning");
            }
          }
          openSendToFleetModal(filename, content || "");
        }
      });
    }
    registerHeaderSwitcher();
    registerSidebarPanel();
    if (cs.services && typeof cs.services.register === "function") {
      cs.services.register(
        "fleet-manager",
        {
          getServers: () => store.getServers(),
          getActiveServer: () => store.getActiveServer(),
          switchServer: (id) => {
            const target = store.getServers().find((s) => s.id === id);
            if (target) fleet.selectServer(target);
          },
          pingServer: async (id) => {
            return await apiFetch(`/api/servers/ping/${encodeURIComponent(id)}`, { method: "POST" });
          },
          openBatchInstall: (ids) => {
            void openBatchInstallModal(ids);
          },
          openManualAgent: (server) => {
            fleet.openManualAgentModal(server);
          },
          openBatchImportLinks: () => {
            fleet.openBatchImportLinksModal();
          }
        },
        PLUGIN_ID
      );
    }
    fleet.loadAndSyncServers();
  }
  if (typeof window !== "undefined") {
    initServersPlugin();
  }
  return __toCommonJS(index_exports);
})();
