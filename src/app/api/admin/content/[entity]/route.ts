import { dispatch } from "../../_lib/crud";
import { CONTENT } from "../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => dispatch(CONTENT, "list", req, c);
export const POST = (req: Request, c: C) => dispatch(CONTENT, "create", req, c);
