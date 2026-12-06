#!/usr/bin/env node
// Standalone smoke check for the project's Playwright MCP server.
// Spawns the server exactly as configured in .mcp.json, performs the MCP
// `initialize` handshake, lists the tools, and exits. It does not open a
// browser and does not depend on Claude Code.
//
// Usage: node scripts/mcp-handshake.mjs [path/to/.mcp.json] [serverName]
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";

const configPath = process.argv[2] ?? ".mcp.json";
const serverName = process.argv[3] ?? "playwright";
const cfg = JSON.parse(readFileSync(configPath, "utf8")).mcpServers[serverName];
if (!cfg) {
  console.error(`No server "${serverName}" in ${configPath}`);
  process.exit(1);
}

// On Windows `npx` is a .cmd shim, which needs a shell to launch.
const isWin = process.platform === "win32";
const child = isWin
  ? spawn([cfg.command, ...cfg.args].join(" "), {
      shell: true,
      stdio: ["pipe", "pipe", "inherit"],
    })
  : spawn(cfg.command, cfg.args, { stdio: ["pipe", "pipe", "inherit"] });

const send = (msg) => child.stdin.write(JSON.stringify(msg) + "\n");
const finish = (code) => {
  child.kill();
  process.exit(code);
};

let buf = "";
child.stdout.on("data", (chunk) => {
  buf += chunk;
  let i;
  while ((i = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, i).trim();
    buf = buf.slice(i + 1);
    if (!line) continue;
    const msg = JSON.parse(line);
    if (msg.id === 1) {
      console.log("server:", JSON.stringify(msg.result.serverInfo));
      send({ jsonrpc: "2.0", method: "notifications/initialized" });
      send({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    } else if (msg.id === 2) {
      const names = msg.result.tools.map((t) => t.name);
      console.log(`tools (${names.length}): ${names.join(", ")}`);
      finish(0);
    }
  }
});

send({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "career-center-handshake", version: "0" },
  },
});

setTimeout(() => {
  console.error("Timed out waiting for the MCP server (120s).");
  finish(1);
}, 120_000);
