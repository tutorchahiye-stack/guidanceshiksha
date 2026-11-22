/** Small zod building blocks shared by the admin registries. */
import { z } from "zod";
import { CONTENT_STATUSES } from "@/server/db/enums";

export const str = (n = 500) => z.string().trim().max(n);
export const optStr = (n = 500) => z.string().trim().max(n).nullable().optional();
export const strList = z.array(z.string().trim().max(500)).max(100);
export const status = z.enum(CONTENT_STATUSES);
export const int = z.number().int().min(-100000).max(100000);
export const uuidStr = z.string().uuid();
/** Nullable optional uuid (geo / catalog references). */
export const refId = z.string().uuid().nullable().optional();
/** Optional http(s) URL; "" is treated as empty by the UI before sending. */
export const urlStr = z.string().trim().max(600).refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Must be a full link starting with http:// or https://").nullable().optional();
export const lat = z.number().min(-90).max(90).nullable().optional();
export const lng = z.number().min(-180).max(180).nullable().optional();
export const pin6 = z.string().trim().regex(/^\d{6}$/, "Pincode must be 6 digits");
