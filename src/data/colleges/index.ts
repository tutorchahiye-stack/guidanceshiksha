// Raw college data files written by the data agents. Each JSON file is an array of RawCollege
// (see src/data/colleges.ts for the schema). Missing/empty files are fine.
import ipu from "./ipu.json";
import ncr from "./ncr.json";
import deemed from "./deemed.json";

export const RAW_IPU = ipu as unknown as unknown[];
export const RAW_NCR = ncr as unknown as unknown[];
export const RAW_DEEMED = deemed as unknown as unknown[];
