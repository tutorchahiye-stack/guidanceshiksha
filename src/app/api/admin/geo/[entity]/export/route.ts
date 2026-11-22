import { dispatch } from "../../../_lib/crud";
import { GEO } from "../../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => dispatch(GEO, "export", req, c);
