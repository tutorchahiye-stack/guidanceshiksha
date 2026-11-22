import { dispatch } from "../../../_lib/crud";
import { COURSES } from "../../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => dispatch(COURSES, "get", req, c);
export const PATCH = (req: Request, c: C) => dispatch(COURSES, "update", req, c);
export const DELETE = (req: Request, c: C) => dispatch(COURSES, "remove", req, c);
