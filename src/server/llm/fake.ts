/**
 * Deterministic stand-in for an LLM (dev/test/E2E only). For resume
 * extraction it finds known skill names in the document and quotes the line
 * that mentions each one. It is not intelligent and is not used in production.
 */
import type { JsonCompletionRequest, LlmClient } from "./index";

const VOCABULARY = [
  "TypeScript", "JavaScript", "React", "Next.js", "Node.js", "Python", "Java", "Go", "Rust",
  "SQL", "PostgreSQL", "Docker", "Kubernetes", "AWS", "Git", "HTML", "CSS", "GraphQL",
];

const ACTION = /\b(built|developed|wrote|implemented|designed|created|led|shipped|deployed)\b/i;

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const REQUIRED_WORDS = /\b(required|must|need|needs|minimum|essential)\b/i;

/** Finds the first line mentioning each known skill, in document order. */
function findSkillLines(document: string): { name: string; index: number; line: string }[] {
  const lines = document.split(/\r?\n/);
  const found: { name: string; index: number; line: string }[] = [];
  for (const name of VOCABULARY) {
    const re = new RegExp(`(^|[^A-Za-z0-9])${escapeRegExp(name)}(?![A-Za-z0-9])`);
    const lineIndex = lines.findIndex((l) => re.test(l));
    if (lineIndex >= 0) found.push({ name, index: lineIndex, line: lines[lineIndex] });
  }
  return found.sort((a, b) => a.index - b.index || a.name.localeCompare(b.name));
}

export class FakeLlmClient implements LlmClient {
  async completeJson(request: JsonCompletionRequest): Promise<unknown> {
    if (request.task === "jd-extraction") {
      return {
        requirements: findSkillLines(request.document).map(({ name, line }) => ({
          name,
          importance: REQUIRED_WORDS.test(line) ? "required" : "preferred",
          sourceQuote: line.replace(/^\s*[-•*]\s*/, "").trim().slice(0, 300),
        })),
      };
    }
    if (request.task !== "resume-extraction") return { skills: [] };
    const lines = request.document.split(/\r?\n/);
    const found: { name: string; index: number; line: string }[] = [];
    for (const name of VOCABULARY) {
      const re = new RegExp(`(^|[^A-Za-z0-9])${escapeRegExp(name)}(?![A-Za-z0-9])`);
      const lineIndex = lines.findIndex((l) => re.test(l));
      if (lineIndex >= 0) found.push({ name, index: lineIndex, line: lines[lineIndex] });
    }
    found.sort((a, b) => a.index - b.index || a.name.localeCompare(b.name));
    return {
      skills: found.map(({ name, line }) => {
        const quote = line.replace(/^\s*[-•*]\s*/, "").trim().slice(0, 300);
        return ACTION.test(line)
          ? { name, suggestedStatus: "demonstrated", evidenceQuote: quote }
          : { name, suggestedStatus: "self-reported" };
      }),
    };
  }
}
