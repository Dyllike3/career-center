import { fail, withUser } from "@/server/http";

// RED stub (T6): implemented in GREEN.
export async function POST(request: Request, _ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  return withUser(async () => fail(500, "internal", "Not implemented."))(request);
}
