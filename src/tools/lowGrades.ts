import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getClient } from '../client.js';
import { ok, err, extractCourses, extractMarks, parsePoints, percentToLetter } from './utils.js';

export function registerLowGradesTool(server: McpServer): void {
  server.tool(
    'get_failing_or_low_grades',
    'Get courses where the student is below a given grade threshold. Useful for quickly finding classes at risk of failing or needing improvement.',
    {
      threshold: z
        .number()
        .min(0)
        .max(100)
        .default(70)
        .describe('Grade percentage threshold. Courses below this value will be returned. Default 70 (failing).'),
    },
    async ({ threshold }) => {
      try {
        const client = await getClient();
        const gradebook = await client.gradebook(0);
        const courses = extractCourses(gradebook);

        const lowCourses: Array<{
          course: string;
          period: string;
          teacher: string;
          percentage: number;
          letter: string;
          rawScore: string;
          pointsBelowThreshold: number;
        }> = [];

        for (const course of courses) {
          const marks = extractMarks(course);
          const mark = marks[0];
          const raw = mark?.CalculatedScoreRaw ?? '';
          const pct = parsePoints(raw);

          if (pct !== null && pct < threshold) {
            lowCourses.push({
              course: course.Title,
              period: course.Period,
              teacher: course.Staff,
              percentage: Math.round(pct * 100) / 100,
              letter: percentToLetter(pct),
              rawScore: mark?.CalculatedScoreString ?? 'N/A',
              pointsBelowThreshold: Math.round((threshold - pct) * 100) / 100,
            });
          }
        }

        lowCourses.sort((a, b) => a.percentage - b.percentage);

        return ok({
          threshold,
          count: lowCourses.length,
          courses: lowCourses,
          message:
            lowCourses.length === 0
              ? `All graded courses are at or above ${threshold}%.`
              : `Found ${lowCourses.length} course(s) below ${threshold}%.`,
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
