import assert from "node:assert";
import { TOOLS, callTool } from "./mcp-tools.mjs";

assert.deepEqual(TOOLS.map(t => t.name),
  ["get_services", "get_pricing", "check_demo_slots", "book_demo"]);
assert.ok(callTool("get_services").services.length >= 4);
assert.ok(callTool("get_pricing").pricing.some(p => p.price.includes("$500")));
const { slots, mock } = callTool("check_demo_slots");
assert.equal(mock, true);
assert.ok(slots.length >= 4);
const booked = callTool("book_demo", { slot_id: slots[0].id, name: "Test Visitor", email: "visitor@example.com" });
assert.equal(booked.booked, true);
assert.match(booked.ref, /^DEMO-/);
assert.ok(callTool("book_demo", { slot_id: "nope", name: "x", email: "x@y.z" }).error);
assert.ok(callTool("unknown_tool").error);
console.log("All tool tests passed.");
