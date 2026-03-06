# Claude Code Plugin Troubleshooting Guide

> Claude Code에서 플러그인 설치 상태가 꼬였을 때의 진단 및 해결 가이드

## 증상

`/plugin install <plugin-name>` 실행 시 `already installed`로 나오지만,
`/plugin` 목록에는 해당 플러그인이 표시되지 않는 현상.

## 원인

플러그인이 `/plugin` 목록에 표시되려면 **두 가지 조건**이 모두 충족되어야 한다:

1. **설치 레지스트리 등록**: `~/.claude/plugins/installed_plugins.json`에 현재 프로젝트 경로의 항목 존재
2. **프로젝트 settings.json 활성화**: `.claude/settings.json`의 `enabledPlugins`에 해당 플러그인이 `true`로 등록

어느 하나라도 누락되면 `/plugin` 목록에 표시되지 않는다.

### 원인 1: 레지스트리에 현재 프로젝트 항목 없음

Claude Code의 플러그인은 **프로젝트 단위(scope: project)**로 등록된다.
`installed_plugins.json`에 플러그인이 **다른 프로젝트 경로**로만 등록되어 있으면:

- 전역 레지스트리에 플러그인 존재 → `already installed` 출력
- 현재 프로젝트 경로에 대한 항목 없음 → `/plugin` 목록에 미표시

### 원인 2: 프로젝트 settings.json에 enabledPlugins 미등록

레지스트리에 항목이 있더라도 프로젝트의 `.claude/settings.json`에 `enabledPlugins`가 없으면 플러그인이 표시되지 않는다.

**정상 작동하는 프로젝트의 `.claude/settings.json` 예시:**
```json
{
  "enabledPlugins": {
    "claude-orchestra@claude-orchestra": true
  }
}
```

> **참고**: `extraKnownMarketplaces`는 프로젝트 settings.json에 불필요하다.
> 마켓플레이스 정보는 `~/.claude/plugins/known_marketplaces.json`에서 관리된다.

## 관련 파일 구조

```
~/.claude/
├── settings.json                      # 글로벌 설정 (enabledPlugins 포함 가능)
└── plugins/
    ├── installed_plugins.json         # 플러그인 설치 레지스트리 (핵심 파일)
    ├── known_marketplaces.json        # 마켓플레이스 소스 정보
    ├── cache/                         # 플러그인 실제 코드 캐시
    │   └── <marketplace>/<plugin>/<version>/
    └── marketplaces/                  # 마켓플레이스 메타데이터

<project>/
└── .claude/
    └── settings.json                  # 프로젝트 설정 (enabledPlugins 필수)
```

### installed_plugins.json 구조

```json
{
  "version": 2,
  "plugins": {
    "플러그인명@마켓플레이스명": [
      {
        "scope": "project",
        "projectPath": "/프로젝트/경로",
        "installPath": "~/.claude/plugins/cache/...",
        "version": "1.0.0",
        "installedAt": "2026-01-01T00:00:00.000Z",
        "lastUpdated": "2026-01-01T00:00:00.000Z",
        "gitCommitSha": "abc123..."
      }
    ]
  }
}
```

**핵심**: 하나의 플러그인에 여러 프로젝트 항목이 배열로 존재할 수 있다. 현재 프로젝트의 `projectPath`가 이 배열에 없으면 해당 프로젝트에서 플러그인이 보이지 않는다.

### 프로젝트 settings.json 구조

```json
{
  "enabledPlugins": {
    "플러그인명@마켓플레이스명": true
  }
}
```

**핵심**: `enabledPlugins`에 해당 플러그인이 `true`로 등록되어야 활성화된다. `false`이면 비활성, 키 자체가 없으면 미표시.

## 진단 방법

### Step 1: 설치 레지스트리 확인

```bash
cat ~/.claude/plugins/installed_plugins.json
```

해당 플러그인 배열에서 `projectPath`가 현재 디렉토리와 일치하는 항목이 있는지 확인.

### Step 2: 프로젝트 settings.json 확인

```bash
cat .claude/settings.json
```

`enabledPlugins`에 해당 플러그인이 `true`로 등록되어 있는지 확인.

### Step 3: 진단 결과

| 레지스트리 항목 | enabledPlugins | 결과 |
|:---:|:---:|:---|
| ✅ | ✅ `true` | 정상 표시 |
| ✅ | ❌ 없음/`false` | 미표시 → settings.json 수정 필요 |
| ❌ | ✅ `true` | 미표시 → 레지스트리 수정 필요 |
| ❌ | ❌ | 미표시 → 둘 다 수정 필요 |

## 해결 방법

### 방법 1: 프로젝트 settings.json에 enabledPlugins 추가

`.claude/settings.json`을 열어 `enabledPlugins`를 추가한다.

```json
{
  "enabledPlugins": {
    "claude-orchestra@claude-orchestra": true
  }
}
```

> 기존 settings.json에 다른 설정이 있으면 `enabledPlugins` 키만 추가한다.

### 방법 2: installed_plugins.json 수동 편집

`~/.claude/plugins/installed_plugins.json`을 열어 해당 플러그인 배열에 현재 프로젝트 항목을 추가한다.

**기존 항목 예시 (다른 프로젝트):**
```json
{
  "scope": "project",
  "projectPath": "/Users/username/Desktop/workspace/other-project",
  "installPath": "/Users/username/.claude/plugins/cache/claude-orchestra/claude-orchestra/1.0.1",
  "version": "1.0.1",
  "installedAt": "2026-02-09T03:13:58.075Z",
  "lastUpdated": "2026-03-04T03:06:49.056Z",
  "gitCommitSha": "f94fadba706b963426c425b657dc225b6cfdcf9c"
}
```

**추가할 항목 (현재 프로젝트):**
```json
{
  "scope": "project",
  "projectPath": "/Users/username/Desktop/workspace/my-project",
  "installPath": "/Users/username/.claude/plugins/cache/claude-orchestra/claude-orchestra/1.0.1",
  "version": "1.0.1",
  "installedAt": "2026-03-04T12:00:00.000Z",
  "lastUpdated": "2026-03-04T12:00:00.000Z",
  "gitCommitSha": "f94fadba706b963426c425b657dc225b6cfdcf9c"
}
```

> `installPath`, `version`, `gitCommitSha`는 기존 항목에서 그대로 복사한다.
> `installedAt`, `lastUpdated`는 현재 시각의 ISO 8601 형식으로 입력한다.

### 방법 3: 완전 제거 후 재설치

레지스트리가 심하게 꼬인 경우:

1. `installed_plugins.json`에서 해당 플러그인의 **모든 항목** 삭제
2. `.claude/settings.json`의 `enabledPlugins`에서 해당 플러그인 항목 삭제
3. Claude Code 재시작
4. `/plugin install <plugin-name>` 으로 재설치

## 수정 후 필수 작업

1. **Claude Code 재시작**: `/exit` 후 다시 실행 (설정 파일은 시작 시 로드됨)
2. **플러그인 활성화 확인**: `/plugin` 에서 토글이 켜져 있는지 확인

## 체크리스트 (빠른 참조)

새 프로젝트에서 플러그인이 안 보일 때:

- [ ] `~/.claude/plugins/installed_plugins.json`에 현재 프로젝트 `projectPath` 항목 있는가?
- [ ] `.claude/settings.json`에 `enabledPlugins`로 해당 플러그인이 `true`인가?
- [ ] `~/.claude/plugins/known_marketplaces.json`에 마켓플레이스 등록되어 있는가?
- [ ] `~/.claude/plugins/cache/`에 플러그인 코드 캐시가 존재하는가?
- [ ] Claude Code를 재시작했는가?

## 예방

- 플러그인은 **사용할 각 프로젝트 디렉토리에서 개별 설치**가 필요하다 (scope: project 방식)
- 새 프로젝트를 시작할 때 필요한 플러그인을 해당 디렉토리에서 `/plugin install`로 설치
- `/plugin install` 실행 시 `.claude/settings.json`의 `enabledPlugins`에도 자동 등록되는지 확인
- `/plugin uninstall` → `/plugin install` 순서로 재설치 시도 시, 레지스트리와 settings.json 모두에서 완전히 제거되었는지 먼저 확인
