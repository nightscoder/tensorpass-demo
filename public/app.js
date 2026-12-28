// AI Connect wiring (Web Components, per tensorpass.app/docs).
// With a site key in public/config.js, the official elements script loads
// and an <aiconnect-chat> popup is added, pointed at this site's MCP
// server (/api/mcp). The key is public and works on http://localhost at
// any port, so live chat (free answers, Sign in with TensorPass) can be
// tested before deploying. Without a key, the page runs in local demo
// mode: a deterministic stand-in calls the same MCP tools a live model
// would call, so the tool wiring is real and only the model is
// substituted. Nothing here fakes a live wallet.
const AICONNECT = {
  siteKey: window.__TENSORPASS_SITE_KEY__ || "",
  mcpUrl: "/api/mcp",
};

if (AICONNECT.siteKey) {
  const script = document.createElement("script");
  script.src =
    "https://cdn.jsdelivr.net/npm/@tensorpass/aiconnect-elements@0.1/dist/aiconnect-elements.js";
  script.dataset.siteKey = AICONNECT.siteKey;
  script.defer = true;
  document.head.appendChild(script);

  const chat = document.createElement("aiconnect-chat");
  chat.setAttribute("variant", "popup");
  chat.setAttribute("site-key", AICONNECT.siteKey);
  chat.setAttribute("mcp", AICONNECT.mcpUrl);
  chat.setAttribute(
    "system",
    "You answer questions about Uplinz, a UI/UX and website studio by Jareer Ahmed. " +
      "Always use the site tools before answering about services, pricing or demo slots. " +
      "The calendar is a mock in this demo, say so when booking."
  );
  document.body.appendChild(chat);
}

const box = document.getElementById("messages");
const traceEl = document.getElementById("trace");
const badge = document.getElementById("mode-badge");
badge.textContent = AICONNECT.siteKey
  ? "Live AI Connect chat is on (popup, bottom corner). This panel is the local tool trace."
  : "Local demo mode. Add a site key in config.js for live AI Connect chat.";

function addMsg(text, who = "bot") {
  const div = document.createElement("div");
  div.className = "msg " + who;
  div.textContent = text;
  box.appendChild(div);
  div.scrollIntoView({ behavior: "smooth", block: "nearest" });
  return div;
}

function showTrace(trace) {
  traceEl.textContent = trace?.length ? "MCP tools called: " + trace.join(" → ") : "";
}

async function ask(message) {
  addMsg(message, "user");
  const res = await fetch("/api/chat", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ message }),
  });
  const data = await res.json();
  showTrace(data.trace);
  const bubble = addMsg(data.reply);
  if (data.slots) {
    for (const slot of data.slots) {
      const b = document.createElement("button");
      b.className = "slot";
      b.textContent = slot.label + " (mock)";
      b.onclick = () => book(slot);
      bubble.appendChild(b);
    }
  }
}

async function book(slot) {
  const name = prompt("Your name for the demo booking:");
  if (!name) return;
  const email = prompt("Your email:");
  if (!email) return;
  const res = await fetch("/api/book", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ slot_id: slot.id, name, email, topic: "Agency demo" }),
  });
  const { trace, result } = await res.json();
  showTrace(trace);
  addMsg(result.error
    ? result.error
    : `Booked (mock). Reference ${result.ref}, ${result.slot}. ${result.note}`);
}

document.getElementById("chat-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("chat-input");
  if (input.value.trim()) ask(input.value.trim());
  input.value = "";
});
document.querySelectorAll(".chips button").forEach((b) =>
  b.addEventListener("click", () => ask(b.dataset.q)));

addMsg("Hi, I can answer questions about services and pricing, or book a 15 minute demo call. What would you like to know?");
