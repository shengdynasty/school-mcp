import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getClient } from '../client.js';
import { ok, err, extractCourses, extractMarks, findCourse, parsePoints } from './utils.js';

export function registerCategoryBreakdownTool(server: McpServer): void {
  server.tool(
    'get_category_breakdown',
    'Get the grade breakdown by assignment category (e.g. Tests, Homework, Quizzes) for a specific course. Shows weight, points earned vs possible, and percentage for each category. Useful for finding which category is dragging down a grade.',
    {
      courseName: z
        .string()
        .min(1)
        .describe('Partial or full course name, e.g. "English", "AP Calc", "Physics"'),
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

        // Try to get the GradeCalculationSummary which StudentVue provides
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const summary = mark?.GradeCalculationSummary;
        if (summary) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          let categories: any[] = [];
          try {
            const raw = summary?.AssignmentGradeCalc;
            if (raw) {
              categories = Array.isArray(raw) ? raw : [raw];
            }
          } catch {
            // fall through to manual computation
          }

          if (categories.length > 0) {
            return ok({
              course: course.Title,
              currentGrade: mark?.CalculatedScoreString ?? 'N/A',
              source: 'GradeCalculationSummary',
              categories: categories.map((cat) => ({
                type: cat.Type,
                weight: cat.Weight,
                pointsEarned: cat.Points,
                pointsPossible: cat.PointsPossible,
                weightedPct: cat.WeightedPct,
                calculatedMark: cat.CalculatedMark,
              })),
            });
          }
        }

        // Manual computation from assignment types
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const assignments: any[] = [];
        try {
          const raw = mark?.Assignments?.Assignment;
          if (raw) {
            const all = Array.isArray(raw) ? raw : [raw];
            assignments.push(...all);
          }
        } catch {
          // nothing
        }

        const byCategory: Record<string, { earned: number; possible: number; count: number }> = {};

        for (const a of assignments) {
          const type = a.Type ?? 'Unknown';
          if (!byCategory[type]) {
            byCategory[type] = { earned: 0, possible: 0, count: 0 };
          }

          const parts = a.Points?.split('/') ?? [];
          if (parts.length === 2) {
            const possible = parsePoints(parts[1]);
            const earned = parsePoints(a.Score);
            if (possible !== null && earned !== null) {
              byCategory[type].earned += earned;
              byCategory[type].possible += possible;
              byCategory[type].count += 1;
            }
          }
        }

        const categories = Object.entries(byCategory).map(([type, data]) => ({
          type,
          assignmentCount: data.count,
          pointsEarned: Math.round(data.earned * 100) / 100,
          pointsPossible: Math.round(data.possible * 100) / 100,
          percentage:
            data.possible > 0
              ? Math.round((data.earned / data.possible) * 10000) / 100
              : null,
        }));

        categories.sort((a, b) => (a.percentage ?? 101) - (b.percentage ?? 101));

        return ok({
          course: course.Title,
          currentGrade: mark?.CalculatedScoreString ?? 'N/A',
          source: 'computed from assignments',
          note: 'Category weights not available; this shows raw points per type.',
          categories,
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
