import { ok, withUser } from "@/server/http";

export const GET = withUser(async (user) => ok(user));
