import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getClient } from '../client.js';
import { ok, err } from './utils.js';

export function registerReportCardsTool(server: McpServer): void {
  server.tool(
    'get_report_cards',
    'Get the list of available report cards for the student. Returns document listing with dates and descriptions.',
    {},
    async () => {
      try {
        const client = await getClient();
        const reportCards = await client.reportCards();
        return ok(reportCards);
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
