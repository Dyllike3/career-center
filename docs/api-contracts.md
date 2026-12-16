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
| 429 | `ai_unavailable` | The shared demo AI quota is exhausted (OpenAI provider only; 30 lifetime attempts, 8 per account). Message: "The demo AI request limit has been reached." Nothing was saved. |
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
returned), `429 ai_unavailable` (demo quota exhausted), `503 ai_unavailable` (provider down or not enabled).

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

## Partner A endpoints [built — T6 Adaptive Interview]

Types: `InterviewQuestion`, `InterviewAnswer`, `InterviewChoice` in
`contracts.ts`. **Contract refinement in T6 (needs Partner B's review):**
`InterviewAnswer` gained `id`, `skillId`, `skillName`, `question`,
`choice`, `createdAt`, `decidedAt?`; the answer request gained `choice`;
`GET /api/interview/answers` was added so pending answers survive a refresh.

| Method | Path | Body → Data |
| --- | --- | --- |
| `POST` | `/api/interview/questions` | `{}` (a future `targetJobId` is ignored today) → `{ questions: InterviewQuestion[] }` · `401` |
| `GET` | `/api/interview/answers` | → `{ answers: InterviewAnswer[] }` (the user's pending answers, oldest first) · `401` |
| `POST` | `/api/interview/answers` | `{ questionId, choice: "used" \| "little" \| "none", answer? }` → `InterviewAnswer` (`decision: "pending"`) · `400` · `401` · `404` · `409` |
| `POST` | `/api/interview/answers/:id/decision` | `{ decision: "accepted" \| "rejected" }` → `{ profile: Profile; answer: InterviewAnswer }` · `400` · `401` · `404` · `409` |

- Questions come only from the session user's profile: `unknown` skills, then
  `self-reported` skills without evidence, profile order, at most 10. Skills
  with a pending answer are left out. `questionId` is `skill:<skillId>`.
- `answer` is required for `used` and is at most 1000 characters (the
  evidence limit, so an accepted example always fits). `skip` is handled in
  the browser and never sent; the server rejects it with `400`.
- Proposals: `used` → evidence + `self-reported`; `little` →
  `self-reported`; `none` → `confirmed-gap` (only by this explicit user
  choice). Nothing proposes `demonstrated`. The profile does not change.
- `404`: the question's skill is not in the profile or no longer askable;
  the answer id is unknown **for this user** (another user's id looks the same).
- `409`: the skill already has a pending answer (one per skill); the answer
  was already decided; or accepting it no longer applies (the skill was
  removed). The answer then stays pending.
- Accept claims the answer first (pending → accepted), then saves the
  profile; if the save fails the answer is set back to pending. An
  overlapping second accept therefore gets `409` and never applies twice.
- `answer` text is stored only for `used`; it is dropped for other choices.
- Accept applies the proposal through `ProfileService.update` (re-validated).
  "used"/"little" never lower a status; "none" sets `confirmed-gap`.

## Partner A endpoints [built — T7 Experiences & Projects, #6]

Types `Experience` and `Project` from `contracts.ts`, **unchanged**. Bodies
are the type without `id` (the server assigns ids; an `id` or `userId` in
the body is ignored).

| Method | Path | Body → Data |
| --- | --- | --- |
| `GET` | `/api/experiences` | → `{ experiences: Experience[] }` (oldest first) · `401` |
| `POST` | `/api/experiences` | `{ title, organization, startDate?, endDate?, description? }` → `Experience` · `400` · `401` |
| `PUT` | `/api/experiences/:id` | same body → `Experience` · `400` · `401` · `404` |
| `DELETE` | `/api/experiences/:id` | → `{ id }` · `401` · `404` |
| `GET` | `/api/projects` | → `{ projects: Project[] }` · `401` |
| `POST` | `/api/projects` | `{ name, description?, url?, skillNames? }` → `Project` · `400` · `401` |
| `PUT` | `/api/projects/:id` | same body → `Project` · `400` · `401` · `404` |
| `DELETE` | `/api/projects/:id` | → `{ id }` · `401` · `404` |

- Validation (`validateExperienceInput`, `validateProjectInput`): title,
  organization, name 1–200 chars; description ≤ 4000; dates are real
  `YYYY-MM-DD` dates, end ≥ start, empty end = current; `url` is http(s),
  ≤ 2000; `skillNames` ≤ 50, each 1–100 chars, de-duplicated
  case-insensitively. At most 100 experiences and 100 projects per user.
  This is a soft limit: it is checked before the insert and not in the
  database, so two simultaneous creates at 99 can reach 101 (T7 review L2,
  accepted; enforce it in the database if that ever matters).
- `skillNames` must name skills in the user's own profile (`400` with
  `fields.skillNames` otherwise) and are stored with the profile's spelling.
  Linking never changes a skill's status or evidence.
- On `PUT`, links the project already has are kept even if that skill was
  since renamed or removed from the profile; only newly added links are
  checked. **Readers of `Project.skillNames` must tolerate names that are no
  longer in the profile** (match with `normalizeSkillName`, ignore misses).
- Another user's id, or a malformed id → `404`.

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

- `extract-requirements`: `404` for a missing, non-UUID, or other user's job; `400 validation_failed` with `fields.description` when the job has no description; `502 ai_invalid_output` when the model output fails validation (the raw output is never returned or logged); `429 ai_unavailable` when the demo quota is exhausted; `503 ai_unavailable` when no LLM is available. With `LLM_PROVIDER=openai` the OpenAI demo provider answers (PR #32); the `anthropic` provider still fails closed.
- `ProposedRequirement` = `{ name, importance: "required" | "preferred", sourceQuote?, alreadySaved }`. A name must appear in the description (whole word, case-insensitive); a `sourceQuote` is kept only if verbatim (15–300 characters, whitespace may differ) and is returned in the description's own wording.
- `POST /requirements`: 1–50 items, `name` 1–100, `importance` required or preferred, `sourceQuote` optional but must be verbatim in the job's current description. A name already saved (any case) is skipped, never overwritten. At most 50 requirements per job (`409 conflict`). Body limit 128 KiB, `415`/`413`/`400` as for jobs. `id` or `userId` in the body is ignored.
- QA-1 / Issue #35: the extraction prompt requests one concise, individually grounded skill name and keeps experience qualifications/original wording in `sourceQuote`. Known experience/proficiency wrapper names such as `Experience with React` are rejected on acceptance with a name field error; proposals are not silently renamed. Genuine multiword skill names remain valid. No fuzzy profile matching is introduced.
- Explicit correction UI (new or already saved requirements): edit the name/quote, select or confirm, and send the existing acceptance payload. The UI requires a whole-word grounded name and a verified source quote; the server rechecks any supplied quote. Existing manual API acceptance without a quote remains supported; this is not a new server-only correction contract. Correcting a saved requirement adds a separate entry and retains the original id/name/importance/quote until the user separately removes it. Duplicates are skipped, not overwritten; normal ownership and per-job limits still apply. No background migration or re-extraction is triggered.
- Exact matching describes evidence for the skill name, not satisfaction of experience thresholds or every qualification. Review the source quote separately.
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
| `projectService.list(user)`, `experienceService.list(user)` | `src/server/services/careerHistoryService` | The user's projects / experiences, e.g. for Portfolio recommendations (F10: prefer improving existing projects). |
