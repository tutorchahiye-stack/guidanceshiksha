import { DIRECTORY } from "../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
export const GET = (req: Request, c: C) => DIRECTORY.colleges.get(req, c);
export const PATCH = (req: Request, c: C) => DIRECTORY.colleges.update(req, c);
export const DELETE = (req: Request, c: C) => DIRECTORY.colleges.remove(req, c);
