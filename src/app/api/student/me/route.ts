import { route } from "@/server/api";
import { getPortalState } from "@/server/services/student-portal";

/** Bootstrap for the portal: profile, application, documents (with admin verification status), payments, notices, fee. 401 -> sign-in. */
export const GET = route({ auth: "student" }, async ({ student, site }) => getPortalState(student.studentId, site));
