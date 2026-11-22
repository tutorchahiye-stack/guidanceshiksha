import { dispatch } from "../../_lib/crud";
import { GEO } from "../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => dispatch(GEO, "list", req, c);
export const POST = (req: Request, c: C) => dispatch(GEO, "create", req, c);
