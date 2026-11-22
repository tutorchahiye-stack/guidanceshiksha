import { DIRECTORY } from "../../_lib/registry";
type C = { params: Promise<Record<string, string | string[]>> };
/** CSV of the colleges matching the list filters. `?template=1` returns just the headings + an example row. */
export const GET = (req: Request, c: C) => DIRECTORY.colleges.export(req, c);
