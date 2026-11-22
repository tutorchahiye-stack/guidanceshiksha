import { DIRECTORY } from "../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const POST = (req: Request, c: C) => DIRECTORY.colleges.bulk(req, c);
