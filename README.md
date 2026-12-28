# Agency demo-booking chat (AI Connect demo)

A small demo by **Jareer Ahmed** (Uplinz): a clean one-page agency site whose
chat answers service and pricing questions and books a 15 minute demo call
through MCP tools. This is the exact shape of work Jareer already builds:
website AI chat agents and DM appointment setters that book meetings.

![Preview](preview.png)

*Preview is a rendering of the page layout, labelled as such. Run it locally
to see the real page.*

## What it shows

- One-page agency site: light, spacious, short bold headline, one saturated
  colour. Real services and starting price ranges, no invented clients or
  results.
- An MCP server (`POST /api/mcp`, JSON-RPC) exposing four tools:
  - `get_services` — services offered on the site
  - `get_pricing` — starting price ranges
  - `check_demo_slots` — next demo slots (**mock calendar, labelled**)
  - `book_demo` — books a slot (**mock booking, labelled**, returns a
    `DEMO-XXXXXX` reference; production would create a calendar invite)
- A chat panel with a visible tool trace, so you can see which MCP tool
  answered each question.

## Run it

```bash
npm start        # http://localhost:4173
npm test         # tool tests
```

No dependencies. Node 18+.

Try the MCP endpoint directly:

```bash
curl -X POST http://localhost:4173/api/mcp \
  -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

## AI Connect wiring: live mode is on

The public site key for `teczodigital.com` is wired in
`public/config.js` (`window.__TENSORPASS_SITE_KEY__`, also in `.env`).
It is public by design, belongs in page code, and works on
`http://localhost` at any port, so live chat can be tested before
deploying; no DNS record or domain file is needed for the free answers
or sign-in (those only matter for the Explore listing).

With the key set, the page loads
`@tensorpass/aiconnect-elements` from jsDelivr and adds an
`<aiconnect-chat variant="popup" mcp="/api/mcp">` element, so a visitor
with AI Wallet, a TensorPass sign-in, or the free answers gets a live
model calling this site's MCP tools.

Without a key the page runs in **local demo mode**: a deterministic
stand-in calls the same MCP tools a live model would call. The tool
wiring being demonstrated is real; only the model is substituted, and
the page says so in a badge above the chat.

## Friction point found while building

The docs are clear that the key works on localhost, which is great. The
one gap for a first-time evaluator: the key itself sits behind a
TensorPass sign-in, so there is no way to see the free-answers or
Sign in with TensorPass flow, the parts the key turns on, before
creating an account. A throwaway localhost-only demo key printed in the
quickstart would let evaluators verify that full loop in minutes and
only sign up when they deploy. In this build that gap is why local mode
substitutes the model while keeping the MCP tools real.

## Files

- `server.mjs` — zero-dependency server: page, `/api/mcp`, local chat
- `mcp-tools.mjs` — tool definitions, site data, mock calendar
- `public/` — page, styles, chat client and AI Connect adapter point
- `test.mjs` — tool tests
- `preview.png` — layout preview rendering

## Status 2026-12-28

- Site key wired (public, teczkodigital.com). Verified locally: page
  HTTP 200, `npm test` passed, MCP `tools/list` and local chat pricing
  call (`get_pricing`) correct. The official elements script on jsDelivr
  (`@tensorpass/aiconnect-elements@0.1`) was confirmed reachable, and
  the wiring follows the docs: `data-site-key` on the script plus
  `site-key` on `<aiconnect-chat variant="popup" mcp="/api/mcp">`.
- A real live-model conversation still needs one check in an actual
  browser (free answers / Sign in with TensorPass), which cannot be
  done from this build environment. Open http://localhost:4173 after
  `npm start` and use the popup in the bottom corner.
- Shareable link still needs hosting. Free options that run this Node
  server as-is: Render free web service, Railway trial, Fly.io free
  allowance, or a subdomain of teczkodigital.com on existing hosting.
  Note: Explore listing needs the key published on the domain itself
  (`.well-known/tensorpass-site.txt` or `_tensorpass` TXT record);
  shared hosts like vercel.app/github.io are not listed, and static
  hosts alone cannot serve `/api/mcp` without a function/server.
