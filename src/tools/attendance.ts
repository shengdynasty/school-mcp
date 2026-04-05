import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getClient } from '../client.js';
import { ok, err } from './utils.js';

export function registerAttendanceTool(server: McpServer): void {
  server.tool(
    'get_attendance',
    'Get the student\'s attendance record including absences, tardies, and reason codes for each period.',
    {},
    async () => {
      try {
        const client = await getClient();
        const attendance = await client.attendance();
        return ok(attendance);
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
