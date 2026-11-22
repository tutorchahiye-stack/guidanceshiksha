import { importColleges } from "../../_lib/imports";
/** Bulk import (CSV/JSON). `dryRun: true` validates and previews without writing; `mode: "update"` overwrites existing colleges (matched by slug / IPU code). */
export const POST = importColleges;
