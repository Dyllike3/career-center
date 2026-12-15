import { withUser } from "@/server/http";
import { getJobGapAnalysisService } from "@/server/services/jobGapAnalysisService";
import { respond } from "../../respond";

type Context = { params: Promise<{ id: string }> };

/** Gap analysis of one saved job against the signed-in user's profile. Read-only. */
export async function GET(request: Request, { params }: Context) {
  const { id } = await params;
  return withUser(async (user) =>
    respond(await (await getJobGapAnalysisService(user)).analyze(id)),
  )(request);
}
