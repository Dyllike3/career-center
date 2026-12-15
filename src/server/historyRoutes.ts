/**
 * Shared route handlers for /api/experiences and /api/projects (T7). Both
 * resources follow the same steps: withUser → readJson → pure validator →
 * service → envelope. The user always comes from the session.
 */
import type { AuthUser } from "@/lib/contracts";
import type { ValidationResult } from "@/lib/profileInput";
import { HistoryNotFoundError, HistoryRejectedError } from "./services/careerHistoryService";
import { fail, ok, readJson, withUser } from "./http";

const MAX_BODY = 32 * 1024;

interface RecordService<In, Out> {
  list(user: AuthUser): Promise<Out[]>;
  create(user: AuthUser, input: In): Promise<Out>;
  update(user: AuthUser, id: string, input: In): Promise<Out>;
  remove(user: AuthUser, id: string): Promise<{ id: string }>;
}

type Ctx = { params: Promise<{ id: string }> };

function mapErrors(error: unknown): Response {
  if (error instanceof HistoryNotFoundError) return fail(404, "not_found", "Not found.");
  if (error instanceof HistoryRejectedError)
    return fail(400, "validation_failed", error.message, error.fields);
  throw error;
}

export function recordRoutes<In, Out>(
  key: string,
  service: RecordService<In, Out>,
  validate: (raw: unknown) => ValidationResult<In>,
) {
  const withInput = (handler: (user: AuthUser, input: In) => Promise<Response>) =>
    withUser(async (user, request) => {
      const body = await readJson(request, MAX_BODY);
      if (!body.ok) return fail(400, "validation_failed", body.error);
      // Only known fields are read; an id or userId in the body is ignored.
      const input = validate(body.value);
      if (!input.ok) return fail(400, "validation_failed", input.error, input.fields);
      return handler(user, input.value).catch(mapErrors);
    });

  return {
    GET: withUser(async (user) => ok({ [key]: await service.list(user) })),
    POST: withInput(async (user, input) => ok(await service.create(user, input))),
    // ctx.params is awaited inside the wrapped handler so a failure still gets the JSON envelope (review L5).
    PUT: (request: Request, ctx: Ctx) =>
      withInput(async (user, input) =>
        ok(await service.update(user, (await ctx.params).id, input)),
      )(request),
    DELETE: (request: Request, ctx: Ctx) =>
      withUser(async (user) => service.remove(user, (await ctx.params).id).then(ok, mapErrors))(
        request,
      ),
  };
}
