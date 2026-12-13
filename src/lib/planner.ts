import type { ActionItem, ActionItemStatus, ActionPlan, CareerRecommendation } from "./contracts";
import { isRecord } from "./jobAnalysisResponse";
import { isUuid, type ValidationResult } from "./profileInput";
export const ITEM_STATUSES: ActionItemStatus[] = ["todo", "in-progress", "done", "dropped"];
export function isCalendarDate(raw: unknown): raw is string {
  return (
    typeof raw === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(raw) &&
    raw >= "1900-01-01" &&
    raw <= "2201-12-31" &&
    Number.isFinite(Date.parse(raw)) &&
    new Date(raw).toISOString().slice(0, 10) === raw
  );
}
export interface PlanInput {
  recommendationIds: string[];
  hoursPerWeek: number;
  weeks: number;
  startDate: string;
  targetJobId?: string;
}
function invalid(message: string): ValidationResult<never> {
  return { ok: false, error: message, fields: { plan: message } };
}
export function validatePlanInput(raw: unknown): ValidationResult<PlanInput> {
  if (
    !isRecord(raw) ||
    !Array.isArray(raw.recommendationIds) ||
    raw.recommendationIds.length < 1 ||
    raw.recommendationIds.length > 50 ||
    !raw.recommendationIds.every(isUuid) ||
    !Number.isInteger(raw.hoursPerWeek) ||
    typeof raw.hoursPerWeek !== "number" ||
    raw.hoursPerWeek < 1 ||
    raw.hoursPerWeek > 40 ||
    !Number.isInteger(raw.weeks) ||
    typeof raw.weeks !== "number" ||
    raw.weeks < 1 ||
    raw.weeks > 52 ||
    !isCalendarDate(raw.startDate) ||
    raw.startDate > "2200-12-31" ||
    (raw.targetJobId !== undefined && !isUuid(raw.targetJobId))
  )
    return invalid(
      "Choose 1–50 recommendations, 1–40 hours/week, 1–52 weeks and a valid start date (1900–2200).",
    );
  const ids = raw.recommendationIds.map((id) => id.toLowerCase());
  if (new Set(ids).size !== ids.length) return invalid("Select each recommendation once.");
  return {
    ok: true,
    value: {
      recommendationIds: ids,
      hoursPerWeek: raw.hoursPerWeek,
      weeks: raw.weeks,
      startDate: raw.startDate,
      ...(typeof raw.targetJobId === "string"
        ? { targetJobId: raw.targetJobId.toLowerCase() }
        : {}),
    },
  };
}
export function validateItemUpdate(
  raw: unknown,
): ValidationResult<{ itemId: string; status: ActionItemStatus }> {
  if (
    !isRecord(raw) ||
    !isUuid(raw.itemId) ||
    typeof raw.status !== "string" ||
    !ITEM_STATUSES.includes(raw.status as ActionItemStatus)
  )
    return invalid("Choose a task and a valid status.");
  return {
    ok: true,
    value: { itemId: raw.itemId.toLowerCase(), status: raw.status as ActionItemStatus },
  };
}
/** Schedule a week's deadline without coupling calendar arithmetic to allocation. */
function weekDeadline(startDate: string, week: number): string {
  const date = new Date(startDate);
  date.setUTCDate(date.getUTCDate() + week * 7 + 6);
  return date.toISOString().slice(0, 10);
}
export function buildPlan(
  input: PlanInput,
  recs: CareerRecommendation[],
  meta: { id: string; now: string; newId: () => string },
): ValidationResult<ActionPlan> {
  if (
    recs.length !== input.recommendationIds.length ||
    recs.some(
      (r) =>
        !input.recommendationIds.includes(r.id) ||
        typeof r.estimatedHours !== "number" ||
        !Number.isFinite(r.estimatedHours) ||
        r.estimatedHours <= 0 ||
        r.estimatedHours > 200,
    )
  )
    return invalid("Every selected recommendation needs a valid estimate.");
  const total = recs.reduce((sum, r) => sum + r.estimatedHours!, 0),
    weekly = input.hoursPerWeek;
  if (total > weekly * input.weeks)
    return invalid(
      `Selected work needs ${total} hours; capacity is ${input.hoursPerWeek * input.weeks}. Increase the budget or select less work.`,
    );
  const items: ActionItem[] = [];
  let week = 0,
    weekUsed = 0;
  for (const rec of recs) {
    let remaining = rec.estimatedHours!,
      part = 0;
    while (remaining > 0) {
      const chunk = Math.min(remaining, weekly - weekUsed);
      part++;
      items.push({
        id: meta.newId(),
        title: `${rec.title}${rec.estimatedHours! > chunk ? ` — part ${part}` : ""}`,
        recommendationId: rec.id,
        estimatedHours: chunk,
        dueDate: weekDeadline(input.startDate, week),
        status: "todo",
      });
      remaining -= chunk;
      weekUsed += chunk;
      if (weekUsed >= weekly) {
        week++;
        weekUsed = 0;
      }
    }
  }
  return {
    ok: true,
    value: {
      id: meta.id,
      ...(input.targetJobId ? { targetJobId: input.targetJobId } : {}),
      hoursPerWeek: input.hoursPerWeek,
      weeks: input.weeks,
      items,
      createdAt: meta.now,
    },
  };
}
export function isActionItem(raw: unknown): raw is ActionItem {
  return (
    isRecord(raw) &&
    isUuid(raw.id) &&
    typeof raw.title === "string" &&
    raw.title.length > 0 &&
    raw.title.length <= 600 &&
    typeof raw.estimatedHours === "number" &&
    Number.isFinite(raw.estimatedHours) &&
    raw.estimatedHours > 0 &&
    raw.estimatedHours <= 200 &&
    typeof raw.status === "string" &&
    ITEM_STATUSES.includes(raw.status as ActionItemStatus) &&
    (raw.recommendationId === undefined || isUuid(raw.recommendationId)) &&
    (raw.dueDate === undefined || isCalendarDate(raw.dueDate))
  );
}
export function isActionPlan(raw: unknown): raw is ActionPlan {
  return (
    isRecord(raw) &&
    isUuid(raw.id) &&
    (raw.targetJobId === undefined || isUuid(raw.targetJobId)) &&
    typeof raw.hoursPerWeek === "number" &&
    Number.isInteger(raw.hoursPerWeek) &&
    raw.hoursPerWeek >= 1 &&
    raw.hoursPerWeek <= 40 &&
    typeof raw.weeks === "number" &&
    Number.isInteger(raw.weeks) &&
    raw.weeks >= 1 &&
    raw.weeks <= 52 &&
    typeof raw.createdAt === "string" &&
    Number.isFinite(Date.parse(raw.createdAt)) &&
    Array.isArray(raw.items) &&
    raw.items.length <= 2500 &&
    raw.items.every(isActionItem)
  );
}
export function readPlans(raw: unknown): ActionPlan[] {
  if (!Array.isArray(raw) || !raw.every(isActionPlan)) throw Error("Invalid plan data.");
  return raw;
}
