import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getClient } from '../client.js';
import { ok, err } from './utils.js';

export function registerStudentInfoTool(server: McpServer): void {
  server.tool(
    'get_student_info',
    'Get the student\'s profile information including name, grade level, student ID, birthdate, and school. Does not return the photo binary.',
    {},
    async () => {
      try {
        const client = await getClient();
        const info = await client.studentInfo();

        // Strip binary photo data to keep response lean
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const data = info as any;
        if (data?.StudentInfo?.Photo) {
          data.StudentInfo.Photo = '[photo omitted]';
        }

        return ok(data);
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
