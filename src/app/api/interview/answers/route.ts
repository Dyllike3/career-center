import { fail, withUser } from "@/server/http";

// RED stub (T6): implemented in GREEN.
export const GET = withUser(async () => fail(500, "internal", "Not implemented."));
export const POST = withUser(async () => fail(500, "internal", "Not implemented."));
