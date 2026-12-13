import { ok, withUser } from "@/server/http";

const handler = withUser(async (user) => ok(user));

export async function GET(): Promise<Response> {
  return handler(new Request("http://internal/api/me"));
}
