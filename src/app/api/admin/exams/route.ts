import { COURSES } from "../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => COURSES.exams.list(req, c);
export const POST = (req: Request, c: C) => COURSES.exams.create(req, c);
