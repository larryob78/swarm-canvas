# Swarm Canvas 🎨⚡

A collaborative AI-powered design canvas with multi-agent swarm editing. Built for alta restaurant ads and any brand needing fast, AI-generated social content.

## Quick Start

```bash
pnpm install
pnpm dev
```

Opens at http://localhost:3000  
WebSocket server runs at ws://localhost:1234

## Testing Multi-Tab Collaboration

1. Open http://localhost:3000 in Tab 1
2. Open http://localhost:3000 in Tab 2
3. Edit any node in Tab 1 → see it update in Tab 2
4. Run Swarm in Tab 1 → both tabs see agent cursors move

## Environment Variables

Create a `.env.local` file to use real LLMs:

```env
# Use Anthropic Claude (optional - MockLLM works without any key)
ANTHROPIC_API_KEY=sk-ant-...

# OR use OpenAI GPT-4o
OPENAI_API_KEY=sk-...
```

Without keys, the app uses **MockLLM** which is deterministic and fully functional.

## Architecture

```
app/                    # Next.js App Router pages + API routes
  api/swarm/route.ts   # REST API for headless Cowork/automation use
  page.tsx             # Main app
  
src/
  model/               # Core data layer
    types.ts           # SceneDocument, SceneNode schemas
    ops.ts             # Operation type union (15 op types)
    apply.ts           # applyOperations() pure function
    validate.ts        # validateOps() - locked, contrast, fontSize rules
    templates.ts       # Desktop Hero, IG Story, IG Square
    apply.test.ts      # Vitest unit tests
    
  ai/
    agents.ts          # CreativeDirector, Layout, Type, BrandGuardian, qaValidator
    orchestrator.ts    # Task decomposition, conflict resolution, swarm runner
    llmAdapter.ts      # MockLLM | AnthropicLLM | OpenAILLM
    
  designSystem/
    default.ts         # Colors, typography scale, spacing, grid rules
    
  realtime/
    store.ts           # Zustand store for all UI state
    
  components/
    Canvas.tsx         # react-konva Stage with agent cursor overlay
    LeftPanel.tsx      # Templates, design system, instruction box, activity log
    RightPanel.tsx     # Selected node property editor
    Toolbar.tsx        # Export PNG/JSON, status indicators
    ExportUtils.ts     # PNG (canvas2d) + JSON export

ws-server.js          # Lightweight Yjs-compatible WebSocket server
```

## Agent Roles

| Agent | Responsibility | Priority |
|-------|---------------|----------|
| CreativeDirector | Copy, headlines, body text | Owns text content |
| Layout | Position, size, spacing | Owns x/y/w/h |
| Type | Typography, font scale | Owns fontSize/fontFamily |
| BrandGuardian | Colors, locked nodes | Highest color priority |
| QA | Post-validation function | Not an LLM |

**Conflict resolution**: When two agents touch the same property, BrandGuardian wins on color, Type wins on typography, Layout wins on position/size, CreativeDirector wins on text content.

## REST API (for Cowork/Claude in Chrome headless use)

```bash
# Single run
curl -X POST http://localhost:3000/api/swarm \
  -H "Content-Type: application/json" \
  -d '{"doc": <SceneDocument>, "instruction": "make this social media ready"}'

# Generate 3 variants
curl -X POST http://localhost:3000/api/swarm \
  -H "Content-Type: application/json" \
  -d '{"doc": <SceneDocument>, "instruction": "3 layout variants", "variants": true}'
```

## Running Tests

```bash
pnpm test
```

## Templates

- **Desktop Hero** 1440×900 — landscape for web banners
- **IG Story** 1080×1920 — vertical for Instagram/TikTok Stories  
- **IG Square** 1080×1080 — square for Instagram feed posts

## Known Limitations

- Canvas renders at 35% scale for overview; export PNG uses full resolution
- Real-time sync uses a minimal custom WS protocol (not full Yjs CRDT) — sufficient for demo, would need y-websocket proper for production
- Image nodes render as placeholder rects (no actual image loading in this MVP)
- Agent cursor animation uses simple position updates, not tweened paths
- Font rendering in PNG export uses system fonts (Inter must be loaded)
