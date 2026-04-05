import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getClient } from '../client.js';
import { ok, err } from './utils.js';

export function registerSchoolInfoTool(server: McpServer): void {
  server.tool(
    'get_school_info',
    'Get information about the student\'s school including name, address, phone number, and principal.',
    {},
    async () => {
      try {
        const client = await getClient();
        const info = await client.schoolInfo();
        return ok(info);
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
