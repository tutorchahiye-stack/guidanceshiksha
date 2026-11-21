import { dispatch } from "../../../_lib/crud";
import { DIRECTORY } from "../../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const POST = (req: Request, c: C) => dispatch(DIRECTORY, "bulk", req, c);
