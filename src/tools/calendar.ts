import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getClient } from '../client.js';
import { ok, err } from './utils.js';

export function registerCalendarTool(server: McpServer): void {
  server.tool(
    'get_calendar',
    'Get school calendar events for a given month. Returns holidays, early releases, and school events.',
    {
      month: z.number().int().min(1).max(12).describe('Month number (1-12)'),
      year: z.number().int().min(2020).max(2030).describe('4-digit year, e.g. 2025'),
    },
    async ({ month, year }) => {
      try {
        const client = await getClient();
        const calendar = await client.calendar({ month, year });
        return ok(calendar);
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
