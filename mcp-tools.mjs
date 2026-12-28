// MCP tool definitions + handlers for the agency demo.
// These are the exact tools a live AI Connect chat would call through
// the site's MCP server. Calendar data is MOCK and labelled as such.

export const SITE_DATA = {
  name: "Uplinz",
  owner: "Jareer Ahmed",
  role: "Co-Founder & Developer",
  services: [
    { id: "uiux", name: "UI/UX design", detail: "SaaS dashboards, admin panels and product interfaces in Figma." },
    { id: "website", name: "Conversion-focused websites", detail: "Landing pages and full sites in Webflow, Framer or WordPress." },
    { id: "ai-chat", name: "Website AI chat agents", detail: "Chat that answers questions and books meetings for the business." },
    { id: "appointment-setter", name: "DM appointment setters", detail: "Instagram and WhatsApp DM agents that qualify leads and book calls." },
    { id: "automation", name: "AI automations", detail: "n8n workflows connecting your tools, CRM and inbox." },
  ],
  pricing: [
    { tier: "Entry", price: "from $300", detail: "One landing page in Figma, or 3 dashboard screens, one revision." },
    { tier: "Core", price: "from $500", detail: "Landing page design plus Webflow/Framer build, or homepage plus inner page." },
    { tier: "Full", price: "$800+", detail: "Full website or dashboard flow, or ongoing agency support." },
  ],
  process: [
    "15 minute demo call to understand the business and the goal.",
    "Fixed scope and price agreed before work starts.",
    "Design first, shared for feedback, then build.",
    "Launch, handover and a short walkthrough.",
  ],
};

// Mock calendar: next 3 weekdays, fixed times (PKT). Clearly mock data.
function mockSlots() {
  const slots = [];
  const d = new Date();
  let added = 0;
  while (added < 3) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    const day = d.toISOString().slice(0, 10);
    for (const time of ["19:00", "20:00"]) {
      slots.push({ id: `${day}T${time}+05:00`, label: `${day} at ${time} PKT`, timezone: "Asia/Karachi" });
    }
    added++;
  }
  return slots;
}

const bookings = new Map();

export const TOOLS = [
  {
    name: "get_services",
    description: "List the agency services offered on this site.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_pricing",
    description: "Get starting price ranges for design, website and AI agent work.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "check_demo_slots",
    description: "Check available 15 minute demo call slots. Mock calendar in this demo.",
    inputSchema: {
      type: "object",
      properties: { timezone: { type: "string", description: "Visitor timezone, optional" } },
      additionalProperties: false,
    },
  },
  {
    name: "book_demo",
    description: "Book a demo call slot. Mock booking in this demo, no real calendar invite is sent.",
    inputSchema: {
      type: "object",
      properties: {
        slot_id: { type: "string" },
        name: { type: "string" },
        email: { type: "string" },
        topic: { type: "string" },
      },
      required: ["slot_id", "name", "email"],
      additionalProperties: false,
    },
  },
];

export function callTool(name, args = {}) {
  switch (name) {
    case "get_services":
      return { services: SITE_DATA.services };
    case "get_pricing":
      return { pricing: SITE_DATA.pricing, note: "Starting ranges. Final price depends on scope, agreed before work starts." };
    case "check_demo_slots":
      return { mock: true, slots: mockSlots(), note: "Mock calendar for this demo. No real availability is checked." };
    case "book_demo": {
      const slot = mockSlots().find((s) => s.id === args.slot_id);
      if (!slot) return { error: "That slot is not available. Please pick one from check_demo_slots." };
      if (!args.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(args.email || "")) {
        return { error: "A name and a valid email are needed to book." };
      }
      const ref = "DEMO-" + Math.random().toString(36).slice(2, 8).toUpperCase();
      const booking = { ref, slot: slot.label, name: args.name, email: args.email, topic: args.topic || "Demo call", mock: true };
      bookings.set(ref, booking);
      return { booked: true, ...booking, note: "Mock booking. In production this creates a calendar invite and emails both sides." };
    }
    default:
      return { error: `Unknown tool: ${name}` };
  }
}
