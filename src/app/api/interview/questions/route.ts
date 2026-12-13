import { fail, withUser } from "@/server/http";

// RED stub (T6): implemented in GREEN.
export const POST = withUser(async () => fail(500, "internal", "Not implemented."));
