// Render a Claude Code session JSONL into readable Markdown (evidence tooling).
// Usage: node scripts/render-transcript.mjs <session.jsonl> <out.md> <fromISO|-> <toISO|-> <title> [toolPrefix]
// With toolPrefix (e.g. mcp__playwright__), only matching tool calls and their
// results are rendered.
// Session logs live in ~/.claude/projects/<project-slug>/<session-id>.jsonl.
// Includes user prompts, assistant text and progress notes, tool calls (input)
// and tool results (truncated). Omits hidden reasoning, API bookkeeping and
// attachments. Redacts email addresses, the local home directory and username.
import fs from "node:fs";
import os from "node:os";

const [, , inFile, outFile, from, to, title, toolPrefix] = process.argv;
const keptToolIds = new Set();
const lines = fs.readFileSync(inFile, "utf8").trim().split("\n").map((l) => JSON.parse(l));

const escapeRe = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const home = os.homedir();
const homeVariants = [
  home,
  home.replace(/\\/g, "\\\\"), // as it appears inside JSON strings
  home.replace(/\\/g, "/"),
  home.replace(/^([A-Za-z]):\\/, (_, d) => `/${d.toLowerCase()}/`).replace(/\\/g, "/"), // Git Bash
];
const redact = (s) => {
  s = s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (m) =>
    m.endsWith("@anthropic.com") ? m : "<redacted-email>",
  );
  for (const h of homeVariants) s = s.replace(new RegExp(escapeRe(h), "gi"), "%USERPROFILE%");
  // Bare OS username (e.g. the owner column of `ls -l` output).
  s = s.replace(new RegExp(`\\b${escapeRe(os.userInfo().username)}\\b`, "gi"), "<user>");
  return s;
};

const MAX_RESULT = 2500;
const trunc = (s, n) => (s.length > n ? s.slice(0, n) + `\n… [truncated ${s.length - n} chars]` : s);
const fence = (s, lang = "") => "```" + lang + "\n" + s.replace(/```/g, "ˋˋˋ") + "\n```";
// Compare as instants: string comparison misorders "…45.502Z" vs "…45Z".
const fromMs = from === "-" ? -Infinity : Date.parse(from);
const toMs = to === "-" ? Infinity : Date.parse(to);
const inRange = (ts) => ts && Date.parse(ts) >= fromMs && Date.parse(ts) < toMs;

const out = [
  `# ${title}`,
  "",
  `Source: Claude Code session \`${inFile.split(/[\\/]/).pop()}\` (raw JSONL), rendered by \`scripts/render-transcript.mjs\`. Content is verbatim except truncation of long tool results and redaction of email/home path/username. Hidden model reasoning and API bookkeeping records are omitted. Timestamps are UTC.`,
  "",
];

for (const l of lines) {
  if (!["user", "assistant"].includes(l.type) || !inRange(l.timestamp)) continue;
  const m = l.message;
  const ts = l.timestamp.replace("T", " ").replace(/\.\d+Z$/, "Z");
  const parts = typeof m.content === "string" ? [{ type: "text", text: m.content }] : m.content;
  for (const p of parts) {
    if (toolPrefix) {
      if (p.type === "tool_use" && p.name.startsWith(toolPrefix)) keptToolIds.add(p.id);
      const keep =
        (p.type === "tool_use" && keptToolIds.has(p.id)) ||
        (p.type === "tool_result" && keptToolIds.has(p.tool_use_id));
      if (!keep) continue;
    }
    if (p.type === "thinking") {
      // Visible progress notes are stored as thinking blocks tagged "narration".
      const sig = Buffer.from(p.signature || "", "base64").toString("latin1");
      if (sig.includes("narration")) out.push(`### Assistant (progress note) — ${ts}`, "", p.thinking.trim(), "");
      continue;
    }
    if (p.type === "text") {
      const who = l.type === "user" ? (l.isMeta ? "User (skill expansion / system-injected)" : "User") : "Assistant";
      out.push(`### ${who} — ${ts}`, "", l.type === "user" ? fence(p.text) : p.text, "");
    } else if (p.type === "tool_use") {
      out.push(`#### Tool call: \`${p.name}\` — ${ts}`, "", fence(trunc(JSON.stringify(p.input, null, 2), 6000), "json"), "");
    } else if (p.type === "tool_result") {
      let c = p.content;
      if (Array.isArray(c)) c = c.map((x) => (x.type === "text" ? x.text : `[${x.type}]`)).join("\n");
      out.push(`#### Tool result${p.is_error ? " (error)" : ""} — ${ts}`, "", fence(trunc(String(c ?? ""), MAX_RESULT)), "");
    }
  }
}
fs.writeFileSync(outFile, redact(out.join("\n")));
console.log("wrote", outFile);
