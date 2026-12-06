export interface ServerFormInput {
  id: string;
  name?: string;
  sshEnabled?: boolean;
  sshHost?: string;
  sshPort?: number;
  agentEnabled?: boolean;
  agentUrl?: string;
}

/**
 * Validates server form inputs before saving to servers.yaml.
 */
export function validateServerForm(input: ServerFormInput): string | null {
  const id = input.id.trim();
  if (!id) {
    return 'ID сервера не может быть пустым';
  }
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) {
    return 'ID сервера может содержать только латинские буквы, цифры, "-" и "_" (до 64 символов)';
  }
  if (input.sshEnabled && !input.sshHost?.trim()) {
    return 'Укажите адрес хоста для SSH-подключения';
  }
  if (input.agentEnabled && !input.agentUrl?.trim()) {
    return 'Укажите URL агента для Agent-подключения';
  }
  return null;
}
