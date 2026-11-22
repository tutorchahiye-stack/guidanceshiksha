import { DIRECTORY } from "../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => DIRECTORY.colleges.list(req, c);
export const POST = (req: Request, c: C) => DIRECTORY.colleges.create(req, c);
