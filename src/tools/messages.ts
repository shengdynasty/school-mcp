import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getClient } from '../client.js';
import { ok, err } from './utils.js';

export function registerMessagesTool(server: McpServer): void {
  server.tool(
    'get_messages',
    'Get messages from teachers and school administration. Returns message list with sender, subject, date, and read status.',
    {
      unreadOnly: z
        .boolean()
        .default(false)
        .describe('If true, only return unread messages.'),
    },
    async ({ unreadOnly }) => {
      try {
        const client = await getClient();
        const result = await client.messages();

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let messages: any[] = [];
        try {
          const raw = result?.PXPMessagesData?.MessageListings?.MessageListing;
          if (!raw) {
            messages = [];
          } else {
            messages = Array.isArray(raw) ? raw : [raw];
          }
        } catch {
          return ok(result);
        }

        if (unreadOnly) {
          messages = messages.filter((m) => m.Read === 'false' || m.Read === false);
        }

        return ok({
          total: messages.length,
          messages: messages.map((m) => ({
            id: m.IconURL,
            from: m.From,
            subject: m.SubjectNoHTML ?? m.Subject,
            date: m.BeginDate,
            read: m.Read === 'true' || m.Read === true,
            type: m.Type,
          })),
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
