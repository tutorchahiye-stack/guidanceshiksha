import { COURSES } from "../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => COURSES.exams.get(req, c);
export const PATCH = (req: Request, c: C) => COURSES.exams.update(req, c);
export const DELETE = (req: Request, c: C) => COURSES.exams.remove(req, c);
