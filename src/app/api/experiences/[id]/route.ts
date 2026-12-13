import { fail, withUser } from "@/server/http";

type Ctx = { params: Promise<{ id: string }> };

// RED stub (T7): implemented in GREEN.
export async function PUT(request: Request, _ctx: Ctx): Promise<Response> {
  return withUser(async () => fail(500, "internal", "Not implemented."))(request);
}
export async function DELETE(request: Request, _ctx: Ctx): Promise<Response> {
  return withUser(async () => fail(500, "internal", "Not implemented."))(request);
}
