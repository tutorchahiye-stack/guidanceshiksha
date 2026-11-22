import { dispatch } from "../../../_lib/crud";
import { COURSES } from "../../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => dispatch(COURSES, "export", req, c);
