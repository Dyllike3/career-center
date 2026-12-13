import { ok, readJson, fail, withUser } from "@/server/http";
import { getPortfolioService } from "@/server/services/portfolioService";
import { MAX_JOB_BYTES, respond } from "../jobs/respond";
export const GET = withUser(async (user, request) => {
  const service = await getPortfolioService(user);
  const id = new URL(request.url).searchParams.get("targetJobId");
  return id === null ? ok(await service.list()) : respond(await service.proposals(id));
});
export const POST = withUser(async (user, request) => {
  const body = await readJson(request, MAX_JOB_BYTES);
  if (!body.ok) return fail(400, "validation_failed", body.error);
  return respond(await (await getPortfolioService(user)).accept(body.value));
});
