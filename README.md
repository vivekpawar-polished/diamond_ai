# diamond-ai

## Setup (first time)
```
docker compose up -d
ollama pull llama3
ollama pull nomic-embed-text
npm install
```

## Commands

| What | Command |
|------|---------|
| Check everything is running | `node index.mjs check` |
| Search diamonds | `node index.mjs search "1.5 carat oval 3 lakh tak"` |
| Ingest policy docs | `node index.mjs ingest` |
| Ask a policy question | `node index.mjs ask "return policy kya hai?"` |
| Eval: filter extraction | `node index.mjs eval extraction` |
| Eval: SQL correctness | `node index.mjs eval sql` |
| Eval: RAG retrieval | `node index.mjs eval retrieval` |
| Eval: end-to-end answers | `node index.mjs eval answers` |
| Chat (router + tools) | `node index.mjs chat "1.5 carat oval dikhao"` |
| Agent (multi-tool loop) | `node index.mjs agent "oval dikhao aur return policy batao"` |
| Eval: grounding check | `node index.mjs eval grounding` |
| Eval: router | `node index.mjs eval router` |
| Eval: agent | `node index.mjs eval agent` |

Or use npm scripts: `npm run check`, `npm run eval:extraction`, etc.

## Web UI

```
npm run dev
```

This starts both the API server (port 3001) and the Vite dev server (port 5173) together.
Open **http://localhost:5173** in your browser.

- **Search tab** — type a message like `1.5 carat oval 3 lakh tak`, see what the AI extracted and matching stones.
- **Policy Q&A tab** — ask `return policy kya hai?`, see the answer, sources, and retrieved chunks.
- **Agent tab** — ask a multi-part question like `oval dikhao aur return policy batao`, see each tool step and the final synthesized answer.
- The status dot in the header turns green when Ollama and the database are both up.

> CLI commands (`node index.mjs ...`) continue to work exactly as before.

## Stop DB
```
docker compose down
```

## Project structure
```
index.mjs               entry point (command router only)
config/index.mjs        all settings (DB, Ollama, models, thresholds)
config/messages.mjs     all customer-facing reply templates
src/
  commands/             one file per CLI command (search, ask, chat, agent, eval, …)
server/
  controllers/          express route handlers
  helpers/              LLM helpers, prompts, agent loop
  routes/               express router
  services/             database + ollama service calls
  utils/                ollama HTTP utils
web/src/
  components/           React pages (Chat, Search, AskPage, AgentPage)
  api.js                fetch wrappers for all API endpoints
tests/cases/            eval test cases (JSON)
data/docs/              policy markdown files
db/                     init.sql, docker-compose.yml
```
