import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getClient } from '../client.js';
import { ok, err } from './utils.js';

export function registerScheduleTool(server: McpServer): void {
  server.tool(
    'get_schedule',
    'Get the student\'s class schedule for the current term. Returns each period with course name, teacher, room number, and meeting times.',
    {},
    async () => {
      try {
        const client = await getClient();
        const schedule = await client.schedule();

        // Flatten the schedule for readability
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let classes: any[] = [];
        try {
          const raw =
            schedule?.StudentClassSchedule?.ClassLists?.ClassListing ??
            schedule?.StudentClassSchedule?.TodayScheduleInfoData?.SchoolInfoData?.Classes?.ClassInfo;
          if (raw) {
            classes = Array.isArray(raw) ? raw : [raw];
          }
        } catch {
          return ok(schedule);
        }

        if (classes.length === 0) return ok(schedule);

        return ok({
          classes: classes.map((c) => ({
            period: c.Period,
            course: c.CourseTitle ?? c.ClassName,
            teacher: c.Teacher,
            room: c.RoomName ?? c.Room,
            email: c.TeacherEmail,
          })),
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
