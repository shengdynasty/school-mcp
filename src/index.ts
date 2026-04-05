import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import dotenv from 'dotenv';
dotenv.config();

// Core StudentVue data tools
import { registerAttendanceTool } from './tools/attendance.js';
import { registerCalendarTool } from './tools/calendar.js';
import { registerDocumentsTool } from './tools/documents.js';
import { registerGradebookTool } from './tools/gradebook.js';
import { registerMessagesTool } from './tools/messages.js';
import { registerReportCardsTool } from './tools/reportCards.js';
import { registerScheduleTool } from './tools/schedule.js';
import { registerSchoolInfoTool } from './tools/schoolInfo.js';
import { registerStudentInfoTool } from './tools/studentInfo.js';

// Computed / analytical tools
import { registerGpaTool } from './tools/gpa.js';
import { registerAssignmentsDueTool } from './tools/assignmentsDue.js';
import { registerGradeSummaryTool } from './tools/gradeSummary.js';
import { registerGradeDetailsTool } from './tools/gradeDetails.js';
import { registerGradeNeededTool } from './tools/gradeNeeded.js';
import { registerGradeSimulatorTool } from './tools/gradeSimulator.js';
import { registerLowGradesTool } from './tools/lowGrades.js';
import { registerMissingAssignmentsTool } from './tools/missingAssignments.js';
import { registerCategoryBreakdownTool } from './tools/categoryBreakdown.js';
import { registerAskAboutGradesTool } from './tools/askAboutGrades.js';

async function main(): Promise<void> {
  const server = new McpServer({
    name: 'school',
    version: '1.0.0',
  });

  // Register all tools
  registerAttendanceTool(server);
  registerCalendarTool(server);
  registerDocumentsTool(server);
  registerGradebookTool(server);
  registerMessagesTool(server);
  registerReportCardsTool(server);
  registerScheduleTool(server);
  registerSchoolInfoTool(server);
  registerStudentInfoTool(server);

  registerGpaTool(server);
  registerAssignmentsDueTool(server);
  registerGradeSummaryTool(server);
  registerGradeDetailsTool(server);
  registerGradeNeededTool(server);
  registerGradeSimulatorTool(server);
  registerLowGradesTool(server);
  registerMissingAssignmentsTool(server);
  registerCategoryBreakdownTool(server);
  registerAskAboutGradesTool(server);

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((e) => {
  console.error('Fatal error:', e);
  process.exit(1);
});
