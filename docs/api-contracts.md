# API Contracts

TypeScript source of truth: [`src/lib/contracts.ts`](../src/lib/contracts.ts).
All endpoints are Next.js route handlers under `src/app/api/`. All bodies are
JSON (`Content-Type: application/json`).

## Envelope

Success:

```json
{ "data": { "...": "..." } }
```

Error:

```json
{
  "error": {
    "code": "validation_failed",
    "message": "Some fields are invalid.",
    "fields": { "skills.0.name": "Skill name is required." }
  }
}
```

| HTTP | `code` | When |
| --- | --- | --- |
| 400 | `validation_failed` | Body is not valid JSON or fails a validator. `fields` lists problems. |
| 401 | `unauthorized` | No signed-in user (missing/expired/forged session). |
| 403 | `forbidden` | Reserved; isolation normally shows up as `404` (we do not reveal other users' ids). |
| 404 | `not_found` | Resource does not exist **for this user**. |
| 409 | `conflict` | Duplicate (e.g. skill name already in the profile). |
| 413 | `payload_too_large` | Body over the endpoint's limit (resume text > 50 000 chars). |
| 502 | `ai_invalid_output` | The LLM answered but its output failed validation. Nothing was saved. |
| 503 | `ai_unavailable` | The LLM call failed or is not configured. Nothing was saved. |
| 500 | `internal` | Unexpected error. Message is generic; details go to server logs only. |

Rules for every handler:

1. Resolve the user with `getCurrentUser()` first; never read a user id from
   the body, query, or headers.
2. Validate input with a pure validator from `src/lib/`.
3. Never echo stack traces, SQL errors, or raw LLM output in `message`.

## Partner A endpoints [built]

### `GET /api/me`

→ `200 { data: AuthUser }` · `401`

### `GET /api/profile`

→ `200 { data: Profile }` (empty profile `{ skills: [] }` for a new user) · `401`

### `PUT /api/profile`

Replace the signed-in user's whole profile (skills + evidence).

Body: `{ "profile": Profile }`

Validation (`validateProfileInput`): skill ids/evidence ids are UUIDs; names
1–100 chars, unique case-insensitively; status one of the four; `demonstrated`
needs ≥ 1 evidence; evidence text 1–1000 chars; optional `url` must be
`http(s)://`, ≤ 2000 chars; ≤ 200 skills, ≤ 50 evidence per skill.

→ `200 { data: Profile }` · `400` · `401`

### `POST /api/resume-import/extract`

Body: `{ "text": string }` (1–50 000 chars of resume text pasted or read from a
`.txt`/`.md` file in the browser).

→ `200 { data: ResumeExtraction }` · `400` · `401` · `413` · `502` · `503`

```ts
interface ResumeExtraction {
  skills: ProposedSkill[];
  /** Items the model returned that failed validation, with the reason. */
  rejected: { name: string; reason: string }[];
}
interface ProposedSkill {
  name: string;
  suggestedStatus: "self-reported" | "demonstrated" | "unknown";
  /** Verbatim quote from the resume; required for "demonstrated". */
  evidenceQuote?: string;
  alreadyInProfile: boolean;
}
```

Nothing is saved by this endpoint. A proposal stays `demonstrated` only if its
`evidenceQuote` is at least 15 characters, mentions the skill name, and appears
word for word in the resume (case-sensitive; only whitespace may differ). The
returned quote is the resume's own wording. Otherwise the proposal is downgraded
to `self-reported` without a quote. `confirmed-gap` items go to `rejected`
(at most 100 entries, labels at most 100 characters). Errors: `502
ai_invalid_output` (model output failed validation; raw output is never
returned), `503 ai_unavailable` (provider down or not enabled).

### `POST /api/resume-import/accept`

Body: `{ "skills": AcceptedSkill[] }` — only the items the user ticked and
possibly edited:

```ts
interface AcceptedSkill {
  name: string;
  status: "self-reported" | "demonstrated" | "unknown";
  evidenceText?: string; // required when status is "demonstrated"
}
```

`confirmed-gap` is rejected here: a gap can only be confirmed on the Profile
page by the user. Skills already in the profile are **not** overwritten; they
are reported in `skipped`. If adding the skills would take the profile past
200 skills, nothing is saved and the response is `400 validation_failed`.

→ `200 { data: { profile: Profile; added: string[]; skipped: string[] } }` · `400` · `401`

## Partner A endpoints [planned — T6 Adaptive Interview]

| Method | Path | Body → Data |
| --- | --- | --- |
| `POST` | `/api/interview/questions` | `{ targetJobId?: string }` → `{ questions: InterviewQuestion[] }` |
| `POST` | `/api/interview/answers` | `{ questionId, answer }` → `InterviewAnswer` (proposal, `decision: "pending"`) |
| `POST` | `/api/interview/answers/:id/decision` | `{ decision: "accepted" \| "rejected" }` → `{ profile: Profile }` |

## Partner B endpoints [proposed — Partner B to confirm]

| Method | Path | Data |
| --- | --- | --- |
| `GET/POST` | `/api/jobs` | `TargetJob[]` newest first / create `TargetJob` (`201`) |
| `GET/PATCH/DELETE` | `/api/jobs/:id` | `TargetJob`; `DELETE` returns `{ id }` |
| `POST` | `/api/jobs/:id/extract-requirements` | `{ requirements: ProposedRequirement[], rejected: { name, reason }[] }` proposal; **saves nothing** (body `{}`, JSON) |
| `POST` | `/api/jobs/:id/requirements` | body `{ requirements: [{ name, importance, sourceQuote? }] }` → `{ job, added: JobRequirement[], skipped: string[] }`; saves only what the user selected |
| `DELETE` | `/api/jobs/:id/requirements/:reqId` | `{ id }` |
| `GET` | `/api/jobs/:id/gap-analysis` | `GapAnalysisResult` (computed on demand) |
| `GET/POST` | `/api/recommendations` | `CareerRecommendation[]` |
| `GET/POST` | `/api/plans`, `/api/plans/:id/items` | `ActionPlan`, `ActionItem` |
| `GET/POST/PATCH` | `/api/applications` | `ApplicationRecord` |

**Job endpoints [built in #10; Supabase path unverified]**

- Body limit 128 KiB (`413 payload_too_large`); non-JSON content type `415`; invalid JSON or fields `400 validation_failed` with `fields` keyed `title`, `company`, `url`, `description`.
- Limits: title 1–150, company ≤ 150, url `http(s)://` ≤ 2000, description ≤ 20 000 characters (counted as JavaScript string length). Leading and trailing whitespace is trimmed; the inside of the description is stored exactly.
- A user may save 100 jobs; the 101st `POST` returns `409 conflict`.
- An id that belongs to another user, does not exist, or is not a UUID returns `404 not_found` (never `403`). Upper-case UUIDs are accepted and treated as lower case.
- `PATCH` changes only the supplied fields; `null` or `""` clears `company`, `url`, or `description`.

**Requirement endpoints [built in #11, memory backend and mocked Supabase only]**

- `extract-requirements`: `404` for a missing, non-UUID, or other user's job; `400 validation_failed` with `fields.description` when the job has no description; `502 ai_invalid_output` when the model output fails validation (the raw output is never returned or logged); `503 ai_unavailable` when no LLM is available. The `anthropic` provider still fails closed, so only the fake provider answers today.
- `ProposedRequirement` = `{ name, importance: "required" | "preferred", sourceQuote?, alreadySaved }`. A name must appear in the description (whole word, case-insensitive); a `sourceQuote` is kept only if verbatim (15–300 characters, whitespace may differ) and is returned in the description's own wording.
- `POST /requirements`: 1–50 items, `name` 1–100, `importance` required or preferred, `sourceQuote` optional but must be verbatim in the job's current description. A name already saved (any case) is skipped, never overwritten. At most 50 requirements per job (`409 conflict`). Body limit 128 KiB, `415`/`413`/`400` as for jobs. `id` or `userId` in the body is ignored.
- Known limitation (accepted): editing a job's description does not re-check the `sourceQuote` of requirements saved earlier, so a saved quote can quote text that has since been edited out. New saves are always checked against the current description.
- `TargetJob.requirements` (unchanged type) now carries the saved requirements in `GET /api/jobs` and `GET /api/jobs/:id`.

Partner B features read the profile server-side through
`getProfileService(user).load()` rather than calling `/api/profile`.

## Server helpers available to both partners [built]

| Helper | Module | Purpose |
| --- | --- | --- |
| `getCurrentUser()` | `src/server/auth` | Signed-in user or `null`. |
| `ok(data)`, `fail(status, code, message, fields?)` | `src/server/http` | Build envelope responses. |
| `readJson(request, maxBytes)` | `src/server/http` | Parse a JSON body with a size limit → `Result`. |
| `withUser(handler)` | `src/server/http` | Wraps a handler: 401 if no user, 500 envelope on unexpected errors. |
| `getLlmClient()` | `src/server/llm` | `LlmClient` for the configured provider. |
