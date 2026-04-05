import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getClient } from '../client.js';
import { ok, err } from './utils.js';

export function registerGradebookTool(server: McpServer): void {
  server.tool(
    'get_gradebook',
    'Get the full gradebook for a reporting period. Returns all courses with their assignments and scores. Use reportingPeriod 0 for the current period. Increment for previous periods.',
    {
      reportingPeriod: z
        .number()
        .int()
        .min(0)
        .default(0)
        .describe('Reporting period index. 0 = current period, 1 = previous, etc.'),
    },
    async ({ reportingPeriod }) => {
      try {
        const client = await getClient();
        const gradebook = await client.gradebook(reportingPeriod);
        return ok(gradebook);
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
