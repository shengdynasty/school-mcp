import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { getClient } from '../client.js';
import {
  ok,
  err,
  extractCourses,
  extractMarks,
  extractAssignments,
  findCourse,
  parsePoints,
  percentToLetter,
} from './utils.js';

export function registerGradeSimulatorTool(server: McpServer): void {
  server.tool(
    'simulate_grade_scenario',
    'Project what the student\'s grade would be in a course if they scored hypothetical scores on future assignments. E.g., "what if I got 85, 90, and 95 on my next 3 assignments?"',
    {
      courseName: z
        .string()
        .min(1)
        .describe('Partial or full course name, e.g. "English", "AP Calc"'),
      hypotheticalScores: z
        .array(
          z.object({
            score: z.number().min(0).describe('Points earned on this hypothetical assignment'),
            outOf: z.number().positive().describe('Points possible on this hypothetical assignment'),
          })
        )
        .min(1)
        .describe(
          'List of hypothetical assignments. Each has a score and outOf. E.g. [{score: 85, outOf: 100}, {score: 45, outOf: 50}]'
        ),
    },
    async ({ courseName, hypotheticalScores }) => {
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

        const currentPct = totalPoints > 0 ? (earnedPoints / totalPoints) * 100 : null;

        // Add hypothetical scores
        let simEarned = earnedPoints;
        let simTotal = totalPoints;
        for (const h of hypotheticalScores) {
          simEarned += h.score;
          simTotal += h.outOf;
        }

        const projectedPct = simTotal > 0 ? (simEarned / simTotal) * 100 : null;
        const projectedLetter = projectedPct !== null ? percentToLetter(projectedPct) : 'N/A';
        const currentLetter = currentPct !== null ? percentToLetter(currentPct) : 'N/A';

        return ok({
          course: course.Title,
          currentGrade: currentPct !== null ? Math.round(currentPct * 100) / 100 : null,
          currentLetter,
          hypotheticalAssignments: hypotheticalScores.map((h) => ({
            score: h.score,
            outOf: h.outOf,
            percentage: Math.round((h.score / h.outOf) * 10000) / 100,
          })),
          projectedGrade: projectedPct !== null ? Math.round(projectedPct * 100) / 100 : null,
          projectedLetter,
          change:
            currentPct !== null && projectedPct !== null
              ? Math.round((projectedPct - currentPct) * 100) / 100
              : null,
          interpretation:
            projectedPct !== null
              ? `After these ${hypotheticalScores.length} assignment(s), your grade in ${course.Title} would be ${Math.round(projectedPct * 10) / 10}% (${projectedLetter}).`
              : 'Unable to project grade.',
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
