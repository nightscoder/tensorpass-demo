// Zero-dependency demo server.
//  GET  /            -> agency one-pager with chat
//  POST /api/mcp     -> MCP JSON-RPC endpoint (initialize, tools/list, tools/call, ping)
//  POST /api/chat    -> local deterministic stand-in for the model tool loop,
//                       used only when no live AI Connect wallet chat is connected.
//                       It calls the same MCP tools, so the wiring being demoed is real.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { TOOLS, callTool, SITE_DATA } from "./mcp-tools.mjs";

const root = join(fileURLToPath(new URL(".", import.meta.url)), "public");
const PORT = process.env.PORT || 4173;
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png" };

function json(res, code, body) {
  res.writeHead(code, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

async function body(req) {
  let s = "";
  for await (const c of req) s += c;
  return s ? JSON.parse(s) : {};
}

// --- MCP JSON-RPC ---
function handleMcp(msg) {
  const { id, method, params } = msg;
  const reply = (result) => ({ jsonrpc: "2.0", id, result });
  const fail = (code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
  switch (method) {
    case "initialize":
      return reply({
        protocolVersion: params?.protocolVersion || "2025-03-26",
        capabilities: { tools: {} },
        serverInfo: { name: "uplinz-agency-demo", version: "0.1.0" },
      });
    case "notifications/initialized":
      return null;
    case "ping":
      return reply({});
    case "tools/list":
      return reply({ tools: TOOLS });
    case "tools/call": {
      const out = callTool(params?.name, params?.arguments || {});
      return reply({ content: [{ type: "text", text: JSON.stringify(out, null, 2) }], isError: Boolean(out.error) });
    }
    default:
      return fail(-32601, `Method not found: ${method}`);
  }
}

// --- Local chat stand-in: intent -> MCP tool -> answer ---
function localChat(text) {
  const t = text.toLowerCase();
  const trace = [];
  const run = (name, args) => { trace.push(name); return callTool(name, args); };

  if (/(price|pricing|cost|charge|budget|how much)/.test(t)) {
    const { pricing } = run("get_pricing");
    return { trace, reply: "Here are the starting ranges:\n" + pricing.map(p => `• ${p.tier} ${p.price}. ${p.detail}`).join("\n") + "\n\nWant me to check demo call slots so we can scope your project?" };
  }
  if (/(service|offer|do you do|build|design|website|dashboard|chat|automation|appointment)/.test(t)) {
    const { services } = run("get_services");
    return { trace, reply: "This is what we build:\n" + services.map(s => `• ${s.name}. ${s.detail}`).join("\n") + "\n\nWhich one fits what you have in mind?" };
  }
  if (/(process|how.*work|timeline|steps)/.test(t)) {
    return { trace, reply: "The process is simple:\n" + SITE_DATA.process.map((s, i) => `${i + 1}. ${s}`).join("\n") };
  }
  if (/(book|demo|call|slot|schedule|meeting)/.test(t)) {
    const { slots } = run("check_demo_slots");
    return { trace, reply: "Here are the next demo slots (mock calendar in this demo). Pick one below:", slots };
  }
  return { trace, reply: "I can answer questions about services and pricing, explain the process, or book a 15 minute demo call. Try one of the suggestions below." };
}

createServer(async (req, res) => {
  try {
    if (req.method === "POST" && req.url === "/api/mcp") {
      const out = handleMcp(await body(req));
      return out ? json(res, 200, out) : (res.writeHead(202), res.end());
    }
    if (req.method === "POST" && req.url === "/api/chat") {
      const { message } = await body(req);
      return json(res, 200, localChat(String(message || "")));
    }
    if (req.method === "POST" && req.url === "/api/book") {
      const args = await body(req);
      return json(res, 200, { trace: ["book_demo"], result: callTool("book_demo", args) });
    }
    const path = req.url === "/" ? "/index.html" : req.url.split("?")[0];
    const file = await readFile(join(root, path));
    res.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" });
    res.end(file);
  } catch {
    json(res, 404, { error: "not found" });
  }
}).listen(PORT, () => console.log(`Demo running at http://localhost:${PORT}`));
