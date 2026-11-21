import { route } from "@/server/api";
import { submitApplication } from "@/server/services/student-portal";

/** Validates the complete form + required documents and marks it submitted (the application number becomes visible). */
export const POST = route({ auth: "student", rateLimit: { key: "student-app-submit", limit: 30, windowSec: 600 } }, async ({ student, site }) => submitApplication(student.studentId, site));
