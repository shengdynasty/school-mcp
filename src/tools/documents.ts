import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getClient } from '../client.js';
import { ok, err } from './utils.js';

export function registerDocumentsTool(server: McpServer): void {
  server.tool(
    'get_documents',
    'Get the list of documents available to the student (e.g. forms, letters). Returns document names and metadata, not binary content.',
    {},
    async () => {
      try {
        const client = await getClient();
        const documents = await client.documents();
        return ok(documents);
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
