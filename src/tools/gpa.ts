import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getClient } from '../client.js';
import { ok, err, extractCourses, extractMarks, parsePoints, percentToLetter, letterToGpa } from './utils.js';

export function registerGpaTool(server: McpServer): void {
  server.tool(
    'get_gpa',
    'Compute the student\'s current GPA from live gradebook data. Returns unweighted GPA on a 4.0 scale, plus a per-course breakdown showing course name, percentage, letter grade, and GPA points.',
    {},
    async () => {
      try {
        const client = await getClient();
        const gradebook = await client.gradebook(0);
        const courses = extractCourses(gradebook);

        const breakdown: Array<{
          course: string;
          percentage: number | null;
          letter: string;
          gpaPoints: number;
        }> = [];

        for (const course of courses) {
          const marks = extractMarks(course);
          const mark = marks[0];
          if (!mark) continue;

          const raw = mark.CalculatedScoreRaw;
          const pct = parsePoints(raw);
          const letter = pct !== null ? percentToLetter(pct) : mark.CalculatedScoreString ?? 'N/A';
          const gpaPoints = letterToGpa(letter);

          breakdown.push({
            course: course.Title,
            percentage: pct,
            letter,
            gpaPoints,
          });
        }

        const scored = breakdown.filter((b) => b.percentage !== null);
        const gpa =
          scored.length > 0
            ? scored.reduce((sum, b) => sum + b.gpaPoints, 0) / scored.length
            : null;

        return ok({
          gpa: gpa !== null ? Math.round(gpa * 100) / 100 : null,
          courseCount: breakdown.length,
          scoredCourses: scored.length,
          breakdown,
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
