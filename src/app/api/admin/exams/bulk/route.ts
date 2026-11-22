import { COURSES } from "../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const POST = (req: Request, c: C) => COURSES.exams.bulk(req, c);
