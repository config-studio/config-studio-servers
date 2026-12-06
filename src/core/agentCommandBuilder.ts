export interface AgentInstallCmdOptions {
  port: number;
  useSudo: boolean;
  tls?: boolean;
  roots?: string[];
}

/**
 * Builds a POSIX shell command to install or start config-studio-agent on a remote host.
 */
export function buildAgentInstallCommand(opts: AgentInstallCmdOptions): string {
  const sudo = opts.useSudo ? 'sudo ' : '';
  const port = opts.port > 0 ? opts.port : 9443;
  const rootsArg = opts.roots && opts.roots.length > 0 ? ` --roots "${opts.roots.join(',')}"` : '';
  return `${sudo}config-studio-agent --port ${port}${rootsArg}`;
}
