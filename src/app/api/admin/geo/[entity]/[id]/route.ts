import { dispatch } from "../../../_lib/crud";
import { GEO } from "../../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => dispatch(GEO, "get", req, c);
export const PATCH = (req: Request, c: C) => dispatch(GEO, "update", req, c);
export const DELETE = (req: Request, c: C) => dispatch(GEO, "remove", req, c);
