# n8n-nodes-proxy-monster

[n8n](https://n8n.io) community node for [proxy.monster](https://proxy.monster): quote and buy residential, ISP, datacenter and IPv6 proxies, list your services, generate ready-to-use proxy lines and read usage, from any n8n workflow or AI agent.

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) · [Examples](#example-workflows) · [Resources](#resources)

## Installation

In n8n: **Settings → Community Nodes → Install**, enter `n8n-nodes-proxy-monster`, then confirm. See the [n8n guide to community nodes](https://docs.n8n.io/integrations/community-nodes/installation/).

Self-hosted with npm:

```bash
cd ~/.n8n/nodes
npm install n8n-nodes-proxy-monster
```

## Credentials

1. Sign in to [dashboard.proxy.monster](https://dashboard.proxy.monster) and confirm your e-mail address.
2. Open **Developers → API tokens** and create a token. Scope `read` is enough to list products, services and usage and to generate proxy lines; add `orders` to buy, renew or top up.
3. In n8n, create a **proxy.monster API** credential and paste the token (it starts with `pm_live_`).

## Operations

| Resource | Operations |
|---|---|
| Account | Get, Get Balance |
| Product | Get, Get Many (public prices, durations, countries) |
| Quote | Create (exact price, never buys) |
| Order | Create (paid from the balance, idempotent), Get, Get Many |
| Service | Get, Get Many, Generate Proxies, Get Usage, Renew, Top Up Traffic |
| Usage | Get (traffic and requests per service and per day) |

**Generate Proxies** returns lines in `host:port:user:pass`, `user:pass@host:port`, URL or `host:port` form, over HTTP, HTTPS or SOCKS5, with country / state / city targeting and rotating or sticky sessions on gateway products (residential, unlimited, rotating datacenter, IPv6). Lines contain the password: treat them as secrets.

Orders, renewals and top-ups send an `Idempotency-Key`: retrying the same execution never buys twice. Set your own key to control it.

The node is marked usable as a tool, so an n8n AI Agent can call it.

## Example workflows

- **Fresh proxies for a scraper**: Schedule Trigger → proxy.monster (Service → Generate Proxies, country `US`, sticky 30 min) → HTTP Request using the line as proxy.
- **Low-traffic alert**: Schedule Trigger → proxy.monster (Service → Get Usage) → IF remaining GB < 2 → Slack / Telegram message, or Service → Top Up Traffic.
- **Resell proxies**: Webhook from your shop → proxy.monster (Order → Create, `external_ref` = your order id) → e-mail the proxy lines to your customer.

## Compatibility

Requires n8n 1.x or later. No runtime dependencies.

## Resources

- [proxy.monster API documentation](https://github.com/proxy-monster/docs)
- [OpenAPI document](https://dashboard.proxy.monster/api/v1/openapi.json)
- [proxy.monster MCP server](https://github.com/proxy-monster/mcp)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)

## License

[MIT](LICENSE.md)
