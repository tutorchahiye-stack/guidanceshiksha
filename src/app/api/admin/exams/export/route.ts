import { COURSES } from "../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => COURSES.exams.export(req, c);
