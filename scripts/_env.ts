import { existsSync } from "node:fs";

/** Load .env.local then .env (first one wins per variable, real env vars win over both). */
export function loadEnv(): void {
  for (const f of [".env.local", ".env"]) {
    if (existsSync(f)) process.loadEnvFile(f);
  }
}
