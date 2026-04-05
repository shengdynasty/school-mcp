import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getClient } from '../client.js';
import { ok, err, extractCourses, extractMarks, extractAssignments } from './utils.js';

export function registerAssignmentsDueTool(server: McpServer): void {
  server.tool(
    'get_assignments_due',
    'Get upcoming assignments due within the next N days across all courses. Returns assignment name, course, due date, and point value. Useful for planning what to work on.',
    {
      days: z
        .number()
        .int()
        .min(1)
        .max(60)
        .default(7)
        .describe('Number of days from today to look ahead. Default is 7.'),
    },
    async ({ days }) => {
      try {
        const client = await getClient();
        const gradebook = await client.gradebook(0);
        const courses = extractCourses(gradebook);

        const now = new Date();
        const cutoff = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

        const upcoming: Array<{
          course: string;
          assignment: string;
          dueDate: string;
          points: string;
          type: string;
          score: string;
        }> = [];

        for (const course of courses) {
          const marks = extractMarks(course);
          for (const mark of marks) {
            const assignments = extractAssignments(mark);
            for (const a of assignments) {
              if (!a.DueDate) continue;
              const due = new Date(a.DueDate);
              if (due >= now && due <= cutoff) {
                upcoming.push({
                  course: course.Title,
                  assignment: a.Measure,
                  dueDate: a.DueDate,
                  points: a.Points,
                  type: a.Type,
                  score: a.Score,
                });
              }
            }
          }
        }

        upcoming.sort(
          (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
        );

        return ok({
          daysAhead: days,
          count: upcoming.length,
          assignments: upcoming,
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
