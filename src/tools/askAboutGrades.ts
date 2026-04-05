import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { getClient } from '../client.js';
import {
  ok,
  err,
  extractCourses,
  extractMarks,
  extractAssignments,
  parsePoints,
  percentToLetter,
  letterToGpa,
} from './utils.js';

export function registerAskAboutGradesTool(server: McpServer): void {
  server.tool(
    'ask_about_grades',
    'Get a comprehensive grade context dump for any open-ended grade question. Returns full course-by-course data including current grades, all assignments, scores, and missing work. Use this as a starting point for complex analysis like "what should I focus on this week" or "how can I improve my overall GPA."',
    {},
    async () => {
      try {
        const client = await getClient();
        const gradebook = await client.gradebook(0);
        const courses = extractCourses(gradebook);

        let totalGpaPoints = 0;
        let scoredCourses = 0;

        const courseData = courses.map((course) => {
          const marks = extractMarks(course);
          const mark = marks[0];
          const raw = mark?.CalculatedScoreRaw ?? '';
          const pct = parsePoints(raw);
          const letter = pct !== null ? percentToLetter(pct) : mark?.CalculatedScoreString ?? 'N/A';
          const gpaPoints = letterToGpa(letter);

          if (pct !== null) {
            totalGpaPoints += gpaPoints;
            scoredCourses += 1;
          }

          const assignments = extractAssignments(mark);
          const missing = assignments.filter((a) => {
            const score = a.Score?.trim() ?? '';
            return (
              score === '' ||
              score === 'Not Graded' ||
              score.toLowerCase().includes('missing')
            );
          });

          const recent = assignments
            .filter((a) => parsePoints(a.Score) !== null)
            .slice(-5);

          return {
            course: course.Title,
            period: course.Period,
            teacher: course.Staff,
            email: course.StaffEmail,
            currentGrade: mark?.CalculatedScoreString ?? 'N/A',
            percentage: pct,
            letter,
            gpaPoints,
            totalAssignments: assignments.length,
            missingCount: missing.length,
            missingAssignments: missing.map((a) => ({
              name: a.Measure,
              dueDate: a.DueDate,
              points: a.Points,
              type: a.Type,
            })),
            recentAssignments: recent.map((a) => ({
              name: a.Measure,
              score: a.Score,
              points: a.Points,
              date: a.Date,
            })),
          };
        });

        const gpa =
          scoredCourses > 0
            ? Math.round((totalGpaPoints / scoredCourses) * 100) / 100
            : null;

        // Identify top priority courses to improve GPA
        const priorities = courseData
          .filter((c) => c.percentage !== null)
          .sort((a, b) => (a.percentage ?? 101) - (b.percentage ?? 101))
          .slice(0, 3)
          .map((c) => ({
            course: c.course,
            currentGrade: c.percentage,
            letter: c.letter,
            missingCount: c.missingCount,
          }));

        return ok({
          overview: {
            gpa,
            totalCourses: courses.length,
            scoredCourses,
          },
          topPriorities: priorities,
          courses: courseData,
        });
      } catch (e) {
        return err(e instanceof Error ? e.message : String(e));
      }
    }
  );
}
