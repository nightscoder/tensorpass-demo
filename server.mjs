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
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body) { try { return JSON.parse(req.body); } catch { return {}; } }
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
    return { reply: `Simple projects start at $${pricing.simple.from}. Most launches land $${pricing.standard.from}-$${pricing.standard.to} depending on pages and integrations. Enterprise work is quoted per scope. Want a fixed quote? Tell me what you're building.`, trace };
  }
  if (/(timeline|how long|when|deliver|deadline|weeks)/.test(t)) {
    const { timelines } = run("get_timelines");
    return { reply: `Typical timelines: simple landing pages ${timelines.simple}; standard sites ${timelines.standard}; larger builds ${timelines.enterprise}. These are honest ranges, not sales padding.`, trace };
  }
  if (/(portfolio|work|examples|projects|case)/.test(t)) {
    const { projects } = run("get_portfolio");
    const lines = projects.map(p => `- ${p.name} (${p.type}): ${p.result}`).join("\n");
    return { reply: `Recent work:\n${lines}`, trace };
  }
  if (/(contact|email|call|book|talk|phone|reach)/.test(t)) {
    const c = run("get_contact_info");
    return { reply: `You can reach ${c.name} at ${c.email}${c.bookingUrl ? `, or book a call: ${c.bookingUrl}` : ""}.`, trace };
  }
  if (/(service|offer|do you do|what.*do|help with)/.test(t)) {
    const { services } = run("get_services");
    const lines = services.map(s => `- ${s.name}: ${s.description}`).join("\n");
    return { reply: `Here's what ${SITE_DATA.name} offers:\n${lines}\n\nAsk about pricing or timelines any time.`, trace };
  }
  if (/(hi|hello|hey|salam|assalam)/.test(t)) {
    return { reply: `Hi there. I'm the assistant on the ${SITE_DATA.name} site. Ask me about services, pricing, timelines, or past work.`, trace };
  }
  run("get_services");
  return { reply: `Good question. I can help with services, pricing, timelines, portfolio, or contact details for ${SITE_DATA.name}. Try asking about any of those.`, trace };
}

async function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/mcp" && req.method === "POST") {
    const out = handleMcp(await body(req));
    return out ? json(res, 200, out) : res.end();
  }
  if (url.pathname === "/api/chat" && req.method === "POST") {
    const { message = "" } = await body(req);
    return json(res, 200, localChat(message));
  }
  const path = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  try {
    const data = await readFile(join(root, path));
    res.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404); res.end("Not found");
  }
}

if (!process.env.VERCEL) {
  createServer(handler).listen(PORT, () => console.log(`Uplinz demo on http://localhost:${PORT}`));
}
export default handler;
