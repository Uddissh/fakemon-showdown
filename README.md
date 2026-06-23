# fakemon-showdown

Fakemon Chaos battle server — forked from Pokémon Showdown with custom Chaos Mode and Total Chaos Mode support.

> **Repo ownership:** Teammate (with Uddissh's backend integration)
> **Companion repo:** `fakemon-server` (Uddissh) — Auth, validation, sprite pipeline

---

## Architecture Overview

```
Client (React) ──► Nginx ──► Showdown battle server (:8000)
                         ▲
                         │ JWT verification (local, via shared secret)
                         │
Auth Server ◄───────────┘
  (issues JWTs)
```

The Showdown server **does not call the auth server** during battles. It verifies JWTs locally using `JWT_SHARED_SECRET`.

---

## Prerequisites

- Node.js 20+
- Docker + Docker Compose (for deployment)
- `fakemon-server` running (Discord OAuth2 + JWT issuance)

---

## Local Setup

### 1. Clone and install

```bash
git clone https://github.com/Uddissh/fakemon-showdown.git
cd fakemon-showdown
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env — fill in ALL values
# Share JWT_SHARED_SECRET with fakemon-server repo
```

**Critical values:**
- `JWT_SHARED_SECRET` — **MUST MATCH** the value in `fakemon-server/.env`
- `PORT` — Default 8000 for battle server

### 3. Start the battle server

```bash
# Development
npm run dev

# Production (Docker)
docker compose up --build
```

Server runs at `http://localhost:8000`. Health check: `GET /health`

---

## Project Structure

```
fakemon-showdown/
├── server/
│   ├── chat.ts              # Chat handling
│   ├── rooms.ts             # Battle room management
│   ├── users.ts             # User connections (JWT verification)
│   ├── team-validator.ts    # Showdown-side team validation (defense in depth)
│   ├── formats.ts           # Chaos Mode + Total Chaos Mode format definitions
│   ├── mechanics/
│   │   ├── abilities.ts     # Custom ability handlers (Imposter HP cap, etc.)
│   │   ├── moves.ts         # Custom move logic
│   │   └── seasonal-modifiers.ts  # Phase 2 hooks (built in V1)
│   └── index.ts             # Battle server entry point
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── TeamBuilder.tsx    # BST slider + team builder UI
│   │   │   ├── BattleUI.tsx       # Battle interface
│   │   │   └── ChaosModeOverlay.tsx  # Hidden info display logic
│   │   ├── lib/
│   │   │   ├── jwt.ts             # JWT storage + refresh
│   │   │   └── api.ts             # API client to fakemon-server
│   │   └── index.tsx              # React app entry
│   └── index.html
├── config/
│   ├── formats.ts           # Format definitions (chaos, total_chaos)
│   └── rulesets.ts          # Chaos Budget ruleset config
├── docker-compose.yml
├── Dockerfile
├── .env.example
└── package.json
```

---

## Chaos Mode Formats

### Chaos Mode

- **Visibility:** Opponent typing visible on switch-in
- **Hidden:** Ability, moves, item, stat spread
- **Format ID:** `gen9chaos`

### Total Chaos Mode

- **Visibility:** Nothing visible on switch-in
- **Typing:** Inferred via damage multipliers only
- **Format ID:** `gen9totalchaos`

---

## Hard-Ban Ruleset (Engine Side)

| Rule | Enforced in |
|---|---|
| Wonder Guard | `team-validator.ts` + `formats.ts` (full ban) |
| No Guard + OHKO | `team-validator.ts` (redundant with server validation) |
| Imposter HP cap (50%) | `mechanics/abilities.ts` — **runtime battle logic** |
| BST > 680 | Client-side + `fakemon-server` validation |

---

## JWT Authentication

### Connection Flow

1. Client obtains JWT from `fakemon-server` via Discord OAuth2
2. Client connects to Showdown via WebSocket with JWT in handshake
3. Showdown verifies JWT signature locally using `JWT_SHARED_SECRET`
4. If valid, connection accepted; if invalid/expired, rejected

### JWT Payload

```json
{
  "sub": "discord_user_id",
  "username": "DiscordHandle",
  "tier": 2,
  "is_moderator": false,
  "iat": 1750000000,
  "exp": 1750003600
}
```

---

## Team Submission Contract

Teams are **always** validated by `fakemon-server` first:

```
Client → fakemon-server (validateTeam) → Clean pack string → Showdown
```

The client never sends raw team JSON directly to Showdown.

---

## Deployment

See `docker-compose.yml` for production setup.

**Nginx config:** Lives in `fakemon-server` repo (Uddissh). Routes:
- `play.fakemonchaos.com` → Showdown container (:8000)

---

## Week 1 Checklist (Team Owner)

- [ ] Clone this repo and set up basic Pokémon Showdown fork structure
- [ ] Implement JWT verification in WebSocket handshake
- [ ] Create `formats.ts` with Chaos Mode + Total Chaos Mode
- [ ] Implement Imposter HP cap logic in ability handler
- [ ] Coordinate with Uddissh on `JWT_SHARED_SECRET` sharing
- [ ] Verify battle server connects to Nginx on Oracle Cloud instance
- [ ] Test team submission flow: Client → fakemon-server → Showdown
- [ ] Implement BST slider UI in Team Builder component
- [ ] Implement hidden-information overlay for Chaos Mode UI
- [ ] Verify replay system works (unlisted by default)
- [ ] Test with 4 alpha testers (50+ battles each)

---

## Integration Points with fakemon-server

| Component | Owner | Communication Method |
|---|---|---|
| JWT verification | Uddissh | Shared secret (env var) |
| Team validation | Uddissh | HTTP POST to `/teams/validate` |
| Sprite URLs | Uddissh | Passed in team pack string |
| User tier | Uddissh | JWT claims |
| Matchmaking queue | TBD | Internal API (see TRD Section 10) |

---

## Legal Note

This is a **fan project**. All Pokémon-related IP belongs to Nintendo/Game Freak/The Pokémon Company. Commercial scaling should be reviewed with an IP attorney before launch (see PRD Section 9, Risk 1).