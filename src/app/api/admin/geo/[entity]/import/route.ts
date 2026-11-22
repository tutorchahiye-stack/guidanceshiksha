import { IMPORTERS } from "../../../_lib/imports";
type C = { params: Promise<Record<string, string | string[]>> };
const ALLOWED = ["states", "cities", "areas", "pincodes"] as readonly string[];
/** POST { format, data, mode?, dryRun? } -> { created, updated, skipped, errors[], warnings[], preview[] }. */
export const POST = async (req: Request, c: C) => {
  const { entity } = await c.params;
  const key = String(entity) as keyof typeof IMPORTERS;
  if (!ALLOWED.includes(key) || !IMPORTERS[key]) return Response.json({ ok: false, error: { code: "NOT_FOUND", message: "Unknown resource" } }, { status: 404 });
  return IMPORTERS[key](req as never, c);
};
