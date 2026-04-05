import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getClient } from '../client.js';
import { ok, err, extractCourses, extractMarks, parsePoints, percentToLetter } from './utils.js';

export function registerGradeSummaryTool(server: McpServer): void {
  server.tool(
    'get_grade_summary',
    'Get all courses sorted by current grade from lowest to highest. Quick overview to see which classes need the most attention.',
    {},
    async () => {
      try {
        const client = await getClient();
        const gradebook = await client.gradebook(0);
        const courses = extractCourses(gradebook);

        const summary: Array<{
          course: string;
          period: string;
          teacher: string;
          percentage: number | null;
          letter: string;
          rawScore: string;
        }> = [];

        for (const course of courses) {
          const marks = extractMarks(course);
          const mark = marks[0];
          const raw = mark?.CalculatedScoreRaw ?? '';
          const pct = parsePoints(raw);
          const letter =
            pct !== null
              ? percentToLetter(pct)
              : mark?.CalculatedScoreString ?? 'N/A';

          summary.push({
            course: course.Title,
            period: course.Period,
            teacher: course.Staff,
            percentage: pct,
            letter,
            rawScore: mark?.CalculatedScoreString ?? 'N/A',
          });
        }

        // Sort lowest grade first, unscored courses go last
        summary.sort((a, b) => {
          if (a.percentage === null && b.percentage === null) return 0;
          if (a.percentage === null) return 1;
          if (b.percentage === null) return -1;
          return a.percentage - b.percentage;
        });

        return ok({ courses: summary });
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
