import { route } from "../../_lib/deps";
import { meDto } from "../../_lib/me";

/** Current admin, their sites and permissions per site (the UI hides what the server would refuse). */
export const GET = route({ auth: "admin" }, async ({ admin }) => meDto(admin));
