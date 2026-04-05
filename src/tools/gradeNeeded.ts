import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getClient } from '../client.js';
import { ok, err, extractCourses, extractMarks, extractAssignments, findCourse, parsePoints } from './utils.js';

export function registerGradeNeededTool(server: McpServer): void {
  server.tool(
    'calculate_grade_needed',
    'Calculate what score a student needs on an upcoming assignment to reach a target grade in a course. Accounts for the assignment\'s weight and the existing grade. Returns the required score as a percentage.',
    {
      courseName: z
        .string()
        .min(1)
        .describe('Partial or full course name, e.g. "English", "AP Calc"'),
      targetGrade: z
        .number()
        .min(0)
        .max(100)
        .describe('Target percentage grade to achieve, e.g. 90 for an A-'),
      assignmentPoints: z
        .number()
        .positive()
        .describe('Total points possible on the upcoming assignment, e.g. 100'),
    },
    async ({ courseName, targetGrade, assignmentPoints }) => {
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

        // Sum up earned and total points from scored assignments
        let earnedPoints = 0;
        let totalPoints = 0;

        for (const a of assignments) {
          const parts = a.Points?.split('/') ?? [];
          if (parts.length === 2) {
            const possible = parsePoints(parts[1]);
            if (possible === null) continue;

            const earned = parsePoints(a.Score);
            if (earned === null) continue;

            earnedPoints += earned;
            totalPoints += possible;
          }
        }

        if (totalPoints === 0) {
          return err('Could not determine current points — no scored assignments with point values found.');
        }

        // target = (earned + x) / (total + assignmentPoints) * 100
        // solve for x: x = (targetGrade/100 * (total + assignmentPoints)) - earned
        const needed =
          (targetGrade / 100) * (totalPoints + assignmentPoints) - earnedPoints;

        const neededPct = (needed / assignmentPoints) * 100;
        const currentPct = (earnedPoints / totalPoints) * 100;

        return ok({
          course: course.Title,
          currentGrade: Math.round(currentPct * 100) / 100,
          currentGradeDisplay: mark?.CalculatedScoreString ?? 'N/A',
          targetGrade,
          assignmentPoints,
          pointsNeeded: Math.round(needed * 100) / 100,
          percentNeeded: Math.round(neededPct * 100) / 100,
          feasible: neededPct <= 100,
          interpretation:
            neededPct <= 100
              ? `You need ${Math.round(neededPct)}% (${Math.round(needed)} / ${assignmentPoints} pts) on the next assignment to reach ${targetGrade}%.`
              : `It is not possible to reach ${targetGrade}% with a single ${assignmentPoints}-point assignment from your current ${Math.round(currentPct)}%.`,
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
