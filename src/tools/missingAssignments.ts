import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getClient } from '../client.js';
import { ok, err, extractCourses, extractMarks, extractAssignments, parsePoints } from './utils.js';

export function registerMissingAssignmentsTool(server: McpServer): void {
  server.tool(
    'get_missing_assignments',
    'Find all missing or unscored assignments across every course. Returns them sorted by impact (point value) so the student knows which missing work hurts their grade the most.',
    {},
    async () => {
      try {
        const client = await getClient();
        const gradebook = await client.gradebook(0);
        const courses = extractCourses(gradebook);

        const missing: Array<{
          course: string;
          assignment: string;
          type: string;
          dueDate: string;
          pointsPossible: number | null;
          notes: string;
        }> = [];

        for (const course of courses) {
          const marks = extractMarks(course);
          for (const mark of marks) {
            const assignments = extractAssignments(mark);
            for (const a of assignments) {
              const score = a.Score?.trim() ?? '';
              // Consider an assignment missing if score is empty, "Not Graded", or contains "Missing"
              const isMissing =
                score === '' ||
                score === 'Not Graded' ||
                score.toLowerCase().includes('missing') ||
                score === '0.00' && a.ScoreType?.toLowerCase().includes('missing');

              if (isMissing) {
                const parts = a.Points?.split('/') ?? [];
                const possible = parts.length === 2 ? parsePoints(parts[1]) : parsePoints(a.Points);

                missing.push({
                  course: course.Title,
                  assignment: a.Measure,
                  type: a.Type,
                  dueDate: a.DueDate,
                  pointsPossible: possible,
                  notes: a.Notes ?? '',
                });
              }
            }
          }
        }

        // Sort by points possible descending (highest impact first)
        missing.sort((a, b) => {
          if (a.pointsPossible === null && b.pointsPossible === null) return 0;
          if (a.pointsPossible === null) return 1;
          if (b.pointsPossible === null) return -1;
          return b.pointsPossible - a.pointsPossible;
        });

        return ok({
          count: missing.length,
          assignments: missing,
          message:
            missing.length === 0
              ? 'No missing assignments found.'
              : `Found ${missing.length} missing/unscored assignment(s). Shown highest-impact first.`,
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
