import { dispatch } from "../../../_lib/crud";
import { CONTENT } from "../../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => dispatch(CONTENT, "get", req, c);
export const PATCH = (req: Request, c: C) => dispatch(CONTENT, "update", req, c);
export const DELETE = (req: Request, c: C) => dispatch(CONTENT, "remove", req, c);
