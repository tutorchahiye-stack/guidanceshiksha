import { dispatch } from "../../../_lib/crud";
import { CONTENT } from "../../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const POST = (req: Request, c: C) => dispatch(CONTENT, "bulk", req, c);
