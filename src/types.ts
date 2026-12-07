/**
 * Core type definitions for Config Studio — Servers & Fleet Manager
 */

export interface ServerConnectionSSH {
  enabled?: boolean;
  host: string;
  port?: number;
  user?: string;
  identity?: string;
}

export interface ServerConnectionAgent {
  enabled?: boolean;
  host?: string;
  url?: string;
  port?: number;
  vaultSecret?: string;
  secretRef?: string; // legacy alias
  tlsVerify?: boolean;
  roots?: string[];
}

export interface ServerConnection {
  ssh?: ServerConnectionSSH;
  agent?: ServerConnectionAgent;
}

export interface ServerRollout {
  canary?: boolean;
  order?: number;
}

export interface ServerNode {
  id: string;
  name: string;
  group?: string;
  tags?: string[];
  icon?: string;
  sshHostRef?: string;
  host?: string; // legacy direct field
  port?: number; // legacy direct field
  user?: string; // legacy direct field
  identity?: string; // legacy direct field
  connection?: ServerConnection;
  rollout?: ServerRollout;
}

export interface CoreHost {
  id: string;
  name?: string;
  host?: string;
  address?: string;
  port?: number;
  user?: string;
  username?: string;
  identityId?: string;
  authType?: string;
  group?: string;
  tags?: string[];
  createdAt?: string;
}

export interface VaultSecret {
  id: string;
  title?: string;
  label?: string;
  type?: string;
  category?: string;
  value?: string;
  secret?: string;
  keyId?: string;
}

export interface PingResult {
  status: 'online' | 'offline' | 'warn';
  ms: number | null;
  error?: string;
}

export interface BatchInstallEvent {
  serverId: string;
  name?: string;
  host?: string;
  status: 'pending' | 'connecting' | 'installing' | 'success' | 'skipped' | 'error';
  step?: string;
  logs?: string[];
  error?: string;
}

export interface BatchInstallSummary {
  total: number;
  success: number;
  failed: number;
  skipped: number;
}

export type {
  ConfigStudioAPI,
  ContextMenuItemDef,
  ContextMenuTarget,
  CustomTabDef,
  FleetManagerService,
  SecretCategory,
  SecretItem,
  SSHHost,
  UIAPI,
  VanillaButtonConfig,
  VanillaButtonController,
  VanillaCheckboxController,
  VanillaDropdownController,
  VanillaDropdownOption,
  VanillaInputController,
  VanillaModalController,
  VanillaScrollAreaController,
  VanillaTextareaController,
  VanillaToggleController,
} from '@config-studio/plugin-sdk';

import type {
  VanillaCheckboxController,
  VanillaDropdownController,
  VanillaDropdownOption,
  VanillaModalController,
  VanillaScrollAreaController,
  VanillaToggleController,
} from '@config-studio/plugin-sdk';

export type DropdownController = VanillaDropdownController;
export type ModalController = VanillaModalController;
export type CheckboxController = VanillaCheckboxController;
export type ToggleController = VanillaToggleController;
export type ScrollAreaController = VanillaScrollAreaController;

export interface DropdownOption extends VanillaDropdownOption {
  server?: ServerNode;
}
