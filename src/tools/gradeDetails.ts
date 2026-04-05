import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getClient } from '../client.js';
import { ok, err, extractCourses, extractMarks, extractAssignments, findCourse, parsePoints } from './utils.js';

export function registerGradeDetailsTool(server: McpServer): void {
  server.tool(
    'get_grade_details',
    'Get detailed assignment-level data for a specific course. Returns every assignment with its score, points possible, due date, and type. Use this to deeply analyze a single class.',
    {
      courseName: z
        .string()
        .min(1)
        .describe('Partial or full course name to look up, e.g. "English", "AP Calc", "Physics"'),
    },
    async ({ courseName }) => {
      try {
        const client = await getClient();
        const gradebook = await client.gradebook(0);
        const courses = extractCourses(gradebook);
        const course = findCourse(courses, courseName);

        if (!course) {
          return err(
            `Course "${courseName}" not found. Available courses: ${courses.map((c) => c.Title).join(', ')}`
          );
        }

        const marks = extractMarks(course);
        const mark = marks[0];
        const assignments = extractAssignments(mark);

        const scored = assignments.filter((a) => {
          const pts = parsePoints(a.Score);
          return pts !== null;
        });

        const unscored = assignments.filter((a) => {
          const pts = parsePoints(a.Score);
          return pts === null;
        });

        return ok({
          course: course.Title,
          period: course.Period,
          teacher: course.Staff,
          currentGrade: mark?.CalculatedScoreString ?? 'N/A',
          currentPercentage: parsePoints(mark?.CalculatedScoreRaw),
          totalAssignments: assignments.length,
          scoredCount: scored.length,
          unscoredCount: unscored.length,
          assignments: assignments.map((a) => ({
            name: a.Measure,
            type: a.Type,
            dueDate: a.DueDate,
            score: a.Score,
            points: a.Points,
            scoreType: a.ScoreType,
            notes: a.Notes,
          })),
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
