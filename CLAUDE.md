<!-- ORCHESTRA-START -->
# 🎼 Claude Orchestra - 필수 프로토콜

> ⛔ **이 규칙은 무시할 수 없습니다. Hook에서 자동 차단됩니다.**

## 매 응답 첫 줄 (생략 시 프로토콜 위반)
```
[Maestro] Intent: {TYPE} | Reason: {근거}
```

## Intent 분류 규칙
| Intent | 조건 | 행동 |
|--------|------|------|
| **TRIVIAL** | 코드와 **완전히** 무관 | 직접 응답 |
| **EXPLORATORY** | 코드 탐색/검색/설명 | **Task(Explorer) 필수** |
| **AMBIGUOUS** | 불명확한 요청 | AskUserQuestion으로 명확화 |
| **OPEN-ENDED** | **모든 코드 수정** | Planning 4단계 필수 |

⚠️ **"간단한 수정"도 OPEN-ENDED** — 코드 변경 크기 무관!

## ⛔ 금지 (Hook 자동 차단)

| 금지 행위 | 차단 Hook | 올바른 방법 |
|----------|----------|-------------|
| Main Agent가 코드 직접 Edit/Write | `maestro-guard.sh` | Task(High-Player/Low-Player) |
| Planning 없이 Executor 호출 | `phase-gate.sh` | Interviewer부터 시작 |
| Interviewer 없이 Planner 호출 | `phase-gate.sh` | Interviewer 먼저 완료 |
| EXPLORATORY에서 직접 Read/Grep | 프로토콜 위반 | Task(Explorer) 사용 |

## OPEN-ENDED 필수 순서 (phase-gate.sh 검증)

```
1. Task(Interviewer)        → interviewerCompleted=true
2. Plan Validation Group     → planValidationApproved=true
3. Task(Planner)            → plannerCompleted=true
4. Task(Executor)           ← 1-3 미완료 시 차단됨
```

## 호출 예시
```
Task(subagent_type="general-purpose",
     description="Interviewer: {작업명}",
     model="opus",
     prompt="...")
```

상세 규칙: `.claude/rules/maestro-protocol.md`
<!-- ORCHESTRA-END -->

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
