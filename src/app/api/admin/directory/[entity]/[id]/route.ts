import { dispatch } from "../../../_lib/crud";
import { DIRECTORY } from "../../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => dispatch(DIRECTORY, "get", req, c);
export const PATCH = (req: Request, c: C) => dispatch(DIRECTORY, "update", req, c);
export const DELETE = (req: Request, c: C) => dispatch(DIRECTORY, "remove", req, c);
