import { ApiResult, route } from "@/server/api";
import { clearStudentCookieHeader } from "@/server/services/student-portal";

export const POST = route({}, async () => new ApiResult({ loggedOut: true }, { headers: { "Set-Cookie": clearStudentCookieHeader() } }));
