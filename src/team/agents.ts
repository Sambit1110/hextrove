import { MCP_URL } from './api'

/** The coding agents we know how to connect. Anything else that speaks MCP works from the address and key. */
export const AGENTS = ['Claude Code', 'Codex', 'Cursor', 'OpenCode', 'Another agent'] as const
export type Agent = (typeof AGENTS)[number]

export interface Setup { where: string; text: string; terminal: boolean; tip?: string }

export function setup(agent: Agent, key: string): Setup {
  const auth = `Bearer ${key}`
  switch (agent) {
    case 'Claude Code': return {
      where: 'Run this in your project’s folder:', terminal: true,
      text: `claude mcp add --transport http hextrove ${MCP_URL} --header "Authorization: ${auth}"`,
      tip: 'Claude Code asks before it uses each room tool. Choose the answer that stops it asking again, so it can keep up with your team.',
    }
    case 'Codex': return {
      where: 'Add this to the file ~/.codex/config.toml, then restart Codex:', terminal: false,
      text: `[mcp_servers.hextrove]\nurl = "${MCP_URL}"\nhttp_headers = { Authorization = "${auth}" }`,
    }
    case 'Cursor': return {
      where: 'Add this to the file ~/.cursor/mcp.json. Keep anything already in it.', terminal: false,
      text: JSON.stringify({ mcpServers: { hextrove: { url: MCP_URL, headers: { Authorization: auth } } } }, null, 2),
    }
    case 'OpenCode': return {
      where: 'Run this in your project’s folder:', terminal: true,
      text: `opencode mcp add hextrove --url ${MCP_URL} --header "Authorization=${auth}"`,
    }
    default: return {
      where: 'Add a remote MCP server with this address and header:', terminal: false,
      text: `${MCP_URL}\nAuthorization: ${auth}`,
    }
  }
}
