// Shared utility functions for school-mcp tools

export function ok(data: unknown): { content: [{ type: 'text'; text: string }] } {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

export function err(message: string): { content: [{ type: 'text'; text: string }] } {
  return { content: [{ type: 'text' as const, text: `Error: ${message}` }] };
}

/** Parse a grade string like "92.5" or "92.5%" into a number, returns null if unscored */
export function parsePoints(val: string | undefined | null): number | null {
  if (!val || val.trim() === '' || val.trim() === 'N/A') return null;
  const n = parseFloat(val.replace('%', '').trim());
  return isNaN(n) ? null : n;
}

/** Convert a percentage (0-100) to a letter grade */
export function percentToLetter(pct: number): string {
  if (pct >= 93) return 'A';
  if (pct >= 90) return 'A-';
  if (pct >= 87) return 'B+';
  if (pct >= 83) return 'B';
  if (pct >= 80) return 'B-';
  if (pct >= 77) return 'C+';
  if (pct >= 73) return 'C';
  if (pct >= 70) return 'C-';
  if (pct >= 67) return 'D+';
  if (pct >= 63) return 'D';
  if (pct >= 60) return 'D-';
  return 'F';
}

/** Convert a letter grade to a GPA point (4.0 scale) */
export function letterToGpa(letter: string): number {
  const map: Record<string, number> = {
    'A+': 4.0, 'A': 4.0, 'A-': 3.7,
    'B+': 3.3, 'B': 3.0, 'B-': 2.7,
    'C+': 2.3, 'C': 2.0, 'C-': 1.7,
    'D+': 1.3, 'D': 1.0, 'D-': 0.7,
    'F': 0.0,
  };
  return map[letter.trim()] ?? 0.0;
}

/** Find a course in a gradebook by partial name match (case-insensitive) */
export function findCourse(courses: GradebookCourse[], name: string): GradebookCourse | undefined {
  const lower = name.toLowerCase();
  return courses.find((c) => c.Title.toLowerCase().includes(lower));
}

/** Safely extract courses from a StudentVue gradebook response */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function extractCourses(gradebook: any): GradebookCourse[] {
  try {
    const courses = gradebook?.Gradebook?.Courses?.Course;
    if (!courses) return [];
    return Array.isArray(courses) ? courses : [courses];
  } catch {
    return [];
  }
}

/** Safely extract marks from a course */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function extractMarks(course: any): CourseMark[] {
  try {
    const marks = course?.Marks?.Mark;
    if (!marks) return [];
    return Array.isArray(marks) ? marks : [marks];
  } catch {
    return [];
  }
}

/** Safely extract assignments from a mark */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function extractAssignments(mark: any): Assignment[] {
  try {
    const assignments = mark?.Assignments?.Assignment;
    if (!assignments) return [];
    return Array.isArray(assignments) ? assignments : [assignments];
  } catch {
    return [];
  }
}

// ---- Minimal shape types for StudentVue data ----

export interface GradebookCourse {
  Title: string;
  Period: string;
  Room: string;
  Staff: string;
  StaffEmail?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Marks?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

export interface CourseMark {
  MarkName: string;
  CalculatedScoreString: string;
  CalculatedScoreRaw: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Assignments?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  GradeCalculationSummary?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

export interface Assignment {
  Measure: string;
  Type: string;
  Date: string;
  DueDate: string;
  Score: string;
  ScoreType: string;
  Points: string;
  Notes: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}
