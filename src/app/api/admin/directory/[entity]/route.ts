import { dispatch } from "../../_lib/crud";
import { DIRECTORY } from "../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => dispatch(DIRECTORY, "list", req, c);
export const POST = (req: Request, c: C) => dispatch(DIRECTORY, "create", req, c);
