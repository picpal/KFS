# KFS (Korean Framework for Security) - Project Conventions

## Overview
MCP stdio server providing Korean security standards as structured data for LLMs.

## Tech Stack
- TypeScript + ESM (type: "module")
- @modelcontextprotocol/sdk for MCP protocol
- Zod for runtime validation
- cheerio for HTML parsing (KISA scraping)
- vitest for testing

## Code Conventions
- **Language**: All code (variables, functions, comments) in English
- **Data**: Korean security content in Korean
- **Logging**: Use `src/utils/logger.ts` (stderr only). NEVER use console.log (pollutes stdio protocol)
- **Naming**: Tool names prefixed with `kfs_`, camelCase for functions/variables, PascalCase for types
- **Modules**: ESM imports with `.js` extension in imports (Node16 module resolution)
- **Testing**: Kent Beck TDD (Red-Green-Refactor). Tests in `tests/` mirroring `src/` structure

## Key Architecture
- `data/` — Static JSON knowledge base (bundled in npm package)
- `src/knowledge/` — Loader, search engine, cross-reference mapper
- `src/tools/` — MCP Tool handlers (7 tools)
- `src/resources/` — MCP Resource handlers
- `src/prompts/` — MCP Prompt templates
- `src/apis/` — External API clients (NVD, OSV, KISA)
- CWE ID is the pivot key for all cross-references

## Commands
- `npm run dev` — Run with tsx
- `npm test` — Run vitest
- `npm run build` — TypeScript compile
