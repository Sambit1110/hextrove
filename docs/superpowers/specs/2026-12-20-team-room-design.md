# Hextrove team room, stage 1

Date: 2026-12-20. Status: approved in conversation ("build it, and make it the main service").

## What it is

An AI team lead for hackathon teams. The team's coding agents write the code; Hextrove runs everything
around it: one idea, a cut scope, work split evenly, an agreement on how the parts fit, a live board,
memory shared by every agent, and a countdown.

Hextrove never writes the team's code.

## Who and why

Teams of 2 to 6 at a hackathon, some of whom don't code. They plan too much, split work unevenly, and
find out at 3 am that the parts don't fit. Success: at least 3 of 5 teams still have the room open in
the final hours of a hackathon.

## Goals (stage 1)

1. **Room.** Start one with an event, a brief and a deadline. Share a link. No account.
2. **Plan.** One goal, what's in, what's out, tasks with an owner, and the agreement. A person in the
   room must accept a plan before it reaches the board.
3. **Board.** Who is doing what, with which agent, how far along, and who is stuck. Live for everyone.
4. **Agent connection.** One command per person. Agents read the brief, pick up their task, update the
   board and share memory.
5. **Shared memory.** Decisions, dead ends, fixes, notes and handoffs, searchable.
6. **Countdown.** When to merge, stop adding features, and rehearse.

## Not in stage 1

GitHub tracking, clash alerts, secret-key check, demo check (stage 2). Pitch, submission pack, judge
practice (stage 3). The site lists these as "coming next", never as available.

## Anti-goals

- No ranking people by commits or tasks closed.
- No accounts, no payments.
- No feature shown on the site that doesn't work.

## Approaches considered

- **Website plus agent connection (chosen).** Designers and presenters can use it too.
- Agent connection only: quickest, but no real board and it leaves out people who don't code.
- Discord or WhatsApp bot: easy to join, poor for a live board.

## How it is built (builder's calls)

- **Site:** the existing Vite app on Cloudflare Pages. The room is its own page, `/team/`, so the home
  page stays light.
- **Backend:** one Cloudflare Worker (`worker/`) with one SQLite Durable Object per room. One object per
  room means updates happen in order, and WebSockets can sleep while a team is quiet. Polling would
  use up the free plan's daily requests with a handful of teams.
- **Agents:** an MCP server at `/mcp` on the same Worker.
- **Planning:** the room can draft a plan with Claude (`claude-opus-5-5`) when the Worker has an
  `ANTHROPIC_API_KEY`. Without one, any connected agent can draft it with the `propose_plan` tool, so
  planning works at no cost to Hextrove. Both go through the same checks and the same "accept" step.

### Access

- The invite link holds the room id and an invite secret. Joining gives a personal key
  `hx_<room>_<secret>`; only a SHA-256 hash of it is stored.
- The key is sent in a header, or in the WebSocket subprotocol, never in a URL query.
- Opening the room on a second device uses `/team/#key=...`; the fragment is never sent to a server.
- The room lead can remove a member, which ends their key and their agent's access, and can reset the
  invite link.

### Limits

8 members, 60 tasks, 300 memories (oldest notes go first, decisions last), 5 AI plans per room, a
daily cap on AI plans for the whole service, and a rate limit on creating and joining rooms.

### Data

A room is deleted 30 days after its deadline. The lead can delete it at any time. The privacy page
says what is stored and that an AI plan sends the brief and first names to Anthropic.

### Trust

Text written by teammates reaches other people's agents. Tool results label it as information from
teammates, not instructions.

## Countdown

From start to deadline: merge everything together at 50%, stop adding features at 80%, rehearse at 92%.

## Plan checks, shown next to every proposal

- Someone has no task.
- Someone has nothing they can start now.
- One person has more than twice the work of another.
- A task has no owner, or waits on a task that waits on it.
- No agreement although two or more people are building.

## Website

The team room is the home page: what it does, how a room works, connecting agents, what's live and
what's next. Apps, ideas, commissions and student projects move to `/more/`, linked in one quiet row and
the footer. Old links (`/#apps`, `/#commission`, `/#students`, `/#ideas`, `/students`, `/commission`)
keep working.

## Testing

Room rules as plain functions with unit tests; the Worker, Durable Object, WebSocket and MCP endpoint
tested in the Workers runtime; then a pretend team in a browser with a real coding agent connected.
