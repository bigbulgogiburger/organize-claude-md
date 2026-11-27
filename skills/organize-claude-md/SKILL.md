---
name: organize-claude-md
description: CLAUDE.md 를 매 세션 싸게 읽히는 크기로 유지·재구성한다. 증분(최근 작업 반영 — 실측 수치·배포 번호·스키마 버전을 새 값으로 교체하고 Last Updated 를 CHANGELOG 로 옮김)과 재구성(비대해진 CLAUDE.md 를 reference 문서로 lazy-loading 분리 · Mermaid 아키텍처 · monorepo root/sub 분리 · CHANGELOG·ADR)을 다룬다. "CLAUDE.md 정리", "오늘 개발 사항 정리", "Last Updated 정리", "claude.md 비대화", "CLAUDE.md 재구성", "참조 문서 만들어줘", "reference docs", "monorepo CLAUDE 분리", "프로젝트 문서 organize", "organize claude md" 같은 요청이면 스킬 이름을 부르지 않아도 쓴다. CLAUDE.md 가 글자 수 예산을 넘었거나 한 줄이 계속 길어질 때, sub-project 를 추가한 뒤, reference 가 낡았을 때도 해당. 단일 프로젝트·monorepo 모두, Spring Boot(Java/Kotlin)·Spring MVC·Vue/Nuxt·React/Next.js·Flutter·NestJS·FastAPI·Django·Go 프레임워크별 스캔 지원.
---

# Organize CLAUDE.md

## 이 스킬이 지키려는 것

CLAUDE.md 는 매 세션 시작 때 **전부** 컨텍스트에 실린다. 그래서 비용은 줄 수가 아니라 **글자 수**로 따진다. 줄 수 상한을 지키느라 한 줄에 수천 자를 몰아넣은 파일은 줄 수로는 「통과」지만 실제로는 가장 비대하다 — 줄 수 상한은 한 줄에 쌓이는 비대화를 못 잡는다.

그리고 CLAUDE.md 와 reference 가 지키는 진짜 자산은 **코드에 대한 축적된 지식**이다: 왜 그 규칙이 생겼는지(어떤 사고), 어떤 결정이 무엇을 뒤집었는지, 함정을 재현하는 경로·명령·값. 크기를 줄이는 일도, 최신화하는 일도 이 지식을 잃지 않고 **맞게 유지하는** 쪽으로 판단한다.

가장 흔한 비대화 경로는 **상태 줄에 이력을 덧붙이는 것**이다. 게이트 결과·배포 번호·스키마 버전·테스트 수 같은 실측 줄을 갱신할 때 새 값을 앞에 넣고 옛 값을 「이하 …」「직전 …」으로 뒤에 남기면, 그 줄은 갱신할 때마다 자란다. 상태 줄은 **최신값 + 상세 문서 링크**로 교체하고, 밀려난 옛 값은 그 상세 문서나 CHANGELOG 로 옮긴다. 이 한 가지가 이 스킬이 하는 일의 절반이다.

나머지 원칙:

- **지우지 말고 옮긴다.** 메인에서 빠진 정보는 reference·CHANGELOG·원장 중 한 곳에 있어야 하고, 메인에는 그곳으로 가는 링크가 남아야 한다. 정보를 잃으면 다음 세션이 같은 사고를 다시 낸다.
- **옮길 곳은 내용의 성격으로 고른다.** 값의 이력(지난 배포 번호·지난 실측 수치·지난 Last Updated)은 CHANGELOG 로 가도 된다 — 다시 볼 일이 드문 기록이다. 하지만 교훈·함정·규칙의 이유(「X 하면 Y 사고가 났다」)는 CHANGELOG 에 묻으면 다음 세션이 찾지 못한다. 그런 문장은 해당 reference·원장에 두고 메인에서 링크로 닿게 한다. 상태 줄 안에 교훈이 섞여 있으면, 값만 교체하고 교훈은 그대로 두거나 reference 로 옮긴다.
- **메인에 남길 것** = 거의 모든 작업에서 필요하고, 어기면 바로 사고(빌드 실패·데이터 손상·보안·운영 장애)가 나는 것. 특정 작업에서만 필요한 상세·이력·예시는 reference 로 보낸다 — 필요할 때만 읽히게(lazy loading).
- **금지형 규칙**("X 하지 말 것 — 이유")이 권장형보다 잘 지켜진다. 규칙에는 짧은 이유를 붙인다. 이유가 있어야 모델이 규칙의 경계를 판단할 수 있다.

## 예산

프로젝트가 따로 정한 상한이 있으면 그것을 따른다. 없으면 기본값:

| 파일 | 전체 | 한 줄 |
|------|------|------|
| 단일 프로젝트 CLAUDE.md | 12,000자 | 400자 |
| monorepo root CLAUDE.md | 15,000자 | 400자 |
| monorepo sub CLAUDE.md | 12,000자 | 400자 |
| reference 문서 | 기술 200줄 · 도메인 400줄 | — |

예산을 넘었다고 실행이 실패하는 것은 아니다. 넘은 만큼이 **이번 실행에서 줄일 후보**다. 증분 실행의 최소 기준은 「총 글자 수와, 이번에 건드린 줄의 길이가 늘지 않는다」이다.

측정은 번들 스크립트로 한다(글자·바이트·줄 수, 가장 긴 줄 5개, 깨진 상대 링크):

```bash
node <this-skill>/scripts/measure.mjs CLAUDE.md [sub/CLAUDE.md ...]
node <this-skill>/scripts/measure.mjs --before <원본 사본> CLAUDE.md   # 전후 비교 + 사라진 링크
```

시작할 때 원본을 임시 경로로 복사해 두면 끝에 `--before` 로 비교할 수 있다.

## 모드 고르기

사용자의 말과 인자로 고른다. 대부분의 요청은 **증분**이다.

| 인자 / 말 | 모드 |
|-----------|------|
| (없음) · "오늘 개발 사항 정리" · "Last Updated 정리" | 증분 |
| `full` · "비대화" · "재구성" · CLAUDE.md 없음 · 예산을 크게 넘음 | 재구성 (CLAUDE.md + reference) |
| `main` | 재구성, CLAUDE.md 만 |
| `references` · `module:<name>` (monorepo 는 `module:<sub>/<name>`) · `<경로>` | 해당 범위 reference 만 |
| `scan` · `diff` · `gap` | 보고만 — 파일을 바꾸지 않는다 (`gap` 은 reference 품질·누락·구식 점검, `references/reference-docs.md § 5-5 A`) |

## 증분 경로

1. **기준점** — 마지막 organize 커밋을 찾는다: `git log -i --grep=organize --format='%h %ad %s' --date=short -n 3`. 없으면 `Last Updated` 날짜. 같은 날 여러 번 돌 수 있으니 날짜보다 커밋 해시가 정확하다.
2. **바뀐 축** — `git log --oneline <base>..HEAD` 와 `git diff --stat <base>..HEAD` 로 이번 배치가 건드린 축(이슈·배포·마이그레이션·정책 변경·의존 버전·새 규칙)을 뽑는다. 문서만 바뀐 커밋 제목에 사실이 요약돼 있는 경우가 많다.
3. **사실값은 원본 문서에서** — 배포 이력·마이그레이션 이력·게이트 실측처럼 CLAUDE.md 가 링크하는 상세 문서에서 grep 해 읽는다. 커밋 제목이나 기억으로 숫자를 쓰지 않는다. 못 찾은 값은 「미확인」으로 남긴다.
4. **메인 갱신은 교체** — 상태 줄의 값을 새 값으로 바꾸고, 밀려난 옛 값은 그 줄이 가리키는 상세 문서나 CHANGELOG 항목으로 보낸다. 줄 안에 이력을 이어 붙이지 않는다. 이미 이력이 쌓인 줄을 건드리게 되면, 이번에 최신값만 남기고 이력을 옮기는 것까지 한다 — 그래야 줄이 줄어든다. 새 규칙·결정이 생겼으면 메인에는 한 줄 + 원장 링크만.
5. **reference 동기화** — 증분의 본업이다. 상태 줄만 고치고 끝내면 안 된다. 바뀐 코드·문서 경로(`git diff --stat <base>..HEAD`)를 그 영역을 설명하는 reference·도메인 문서·위키로 역매핑하고(`references/frameworks.md § git diff 역매핑`, monorepo 는 `references/monorepo.md § 7`), 이번 배치로 **거짓이 된 문장**부터 고친다 — 앞선 결정을 뒤집은 ADR, 동작이 바뀐 이슈가 대표적이다. 「X 하지 않는다」고 적힌 문서가 이번 배치 뒤에도 그대로면 다음 세션이 틀린 지식으로 일한다. 낡은 문장은 **새 키로 찾으면 안 나온다** — 그 문서는 새 결정을 모르기 때문이다. 이번 배치의 ADR·이슈가 반전·대체한 앞선 결정 번호와, 뒤집힌 규칙의 핵심 문구(예: 「넣지 않는다」「제외한다」 쪽의 명사구)로 저장소 문서 전체를 grep 해서 걸리는 곳을 하나씩 확인한다. 새 동작은 해당 문서에 한두 줄 + 이슈·ADR 키로 남긴다. 이 배치와 무관한 영역의 전량 재실측은 증분의 일이 아니다.
6. **Last Updated → CHANGELOG** — 직전 `Last Updated` 원문을 CHANGELOG 새 항목(맨 위, 역시간순)에 옮기고, 메인의 `Last Updated` 는 이번 실행의 한두 줄 요약 + CHANGELOG 링크만 둔다. CHANGELOG 가 없으면 만든다(monorepo 는 영향받은 범위의 CHANGELOG — `references/monorepo.md § 6`).
7. **검증** — `measure.mjs --before` 로 총 글자 수·최장 줄이 늘지 않았는지, 깨진 링크가 0인지, 메인에서 빠진 토큰이 다른 문서(CHANGELOG 말고)에 있는지 확인한다.

증분은 사용자 확인을 기다리지 않고 끝까지 진행한다. 값 교체와 이력 이관은 diff 로 전부 보이고 되돌리기 쉽다. 끝나면 무엇을 바꿨는지 보고한다.

## 재구성 경로

1. **현황** — CLAUDE.md 전체, 기존 `.claude/docs/reference/` 목록과 줄 수, `measure.mjs` 결과, `.gitignore` 가 reference 를 막는지. 신규 생성일 때만 README·빌드 파일·`.cursorrules`/`.windsurfrules`/`copilot-instructions.md` 같은 다른 AI 설정도 읽어 규칙 후보로 쓴다. 개인별 값(로컬 포트·테스트 계정)은 `CLAUDE.local.md` 분리를 제안한다.
2. **스택 감지** — `references/frameworks.md` 의 감지 우선순위와 해당 프레임워크 섹션만 읽는다. JVM 은 Java/Kotlin 을 구분한다(Lombok 과 data class 는 패턴이 다르다). 이종 스택이 둘 이상이면 monorepo — `references/monorepo.md`.
3. **줄일 곳 고르기** — 예산 초과분은 대개 가장 긴 줄 몇 개에 몰려 있다(`measure.mjs` 의 최장 줄 목록). 흔한 것은 상태 이력, 결정·규칙 목록의 나열, 도구 설명이다. 이것들을 상세 문서로 옮기고 메인에는 최신값·요약 한 줄과 링크를 남긴다. 단, 줄이기 전에 **옮길 곳에 그 내용이 실제로 있는지 대조한다** — 메인에만 있던 요약·반전 주석·사고 사례는 먼저 원장이나 reference 로 옮긴 뒤에 메인에서 뺀다. 규칙 줄을 다듬을 때도 사고 사례의 이슈 키, 재현 경로, 잘못 잡히는 값(예: 틀린 SDK 경로) 같은 구체 토큰은 지우지 말고 함께 옮긴다 — 그 토큰이 규칙의 이유다. `measure.mjs --before` 가 원본에만 있던 토큰을 목록으로 보여 주니, 각각 어디로 갔는지 확인한다. 한 줄 400자 상한은 상태·목록 줄을 위한 것이다 — 프로젝트가 규칙 전문을 CLAUDE.md 에 두기로 한 규칙 줄(불변식 등)은 문구를 다듬어 줄이지 말고 그대로 두거나, 자를 때도 원문 그대로 나눈다.
4. **메인 작성** — 아래 골격에서 프로젝트에 없는 섹션은 뺀다. Mermaid 는 실제 존재하는 레이어·컴포넌트만 그린다(프레임워크 기본 그림을 그대로 쓰지 않는다). Skills 섹션은 메인에 남긴다 — 트리거 판단에 매번 필요하다.

   ```markdown
   # CLAUDE.md
   ## Project Overview      — 한 줄 설명 + 프레임워크/언어/버전 + 현재 단계(최신값만)
   ## Architecture          — Mermaid graph TD (+ Domain Modules / Sub-Projects 표)
   ## Commands              — build/test/run
   ## Key Rules             — 금지형 3~7개, 각각 이유 한 줄
   ## Environment / Git / Skills (해당 시)
   ## Reference Docs        — 문서 · 언제 읽나 · 경로 (20줄 넘으면 DOC_INDEX.md 로)
   ---
   Last Updated: <날짜> — 한두 줄 요약 → CHANGELOG.md
   ```

5. **reference** — `references/reference-docs.md` 의 Decision Matrix·후보·템플릿·병합 전략을 따른다. 개수 목표를 채우려고 만들지 않는다 — 옮길 내용이 있거나 코드에서 실제로 확인되는 패턴이 있을 때만 만든다. 기존 문서가 있으면 새로 쓰지 말고 병합한다(§ 5-5).
6. **큰 구조 변경은 먼저 계획을 보인다** — 섹션 삭제·sub 분할·새 파일 여러 장처럼 메인의 모양이 바뀌면, 실행 전에 변경 계획(무엇을 어디로 옮기는지, 전후 글자 수)을 짧게 보여 주고 확인받는다. 사용자가 이미 진행을 지시했거나 범위가 요청에 분명하면(예: "이 줄들 줄여줘") 계획을 보고에 넣고 진행한다.
7. **검증** — 예산 충족 · 옮긴 정보가 목적지에 실제로 있고 메인에서 링크됨 · 모든 상대 링크 대상 실재 · 명령어가 빌드 파일과 일치 · monorepo 는 root/sub 간 규칙 복제 0.
8. **ADR** — sub 분할, CHANGELOG 분리, reference 위치 패턴, 예산 예외처럼 **구조** 결정을 했고 프로젝트에 ADR 기록이 있으면 하나 남긴다 — `references/adr-template.md`. 값 갱신·reference 추가는 ADR 거리가 아니다.

## 작업 방식

- **메인 세션에서 직접 한다.** 문서 정리는 「실측 → 몇 줄 고치기」라서, 서브에이전트나 병렬 레인으로 나누면 각자 같은 CLAUDE.md·CHANGELOG·원장을 다시 읽는 비용이 본작업보다 커진다. reference 수십 장을 새로 쓰는 정도의 재구성일 때만 규모를 먼저 말하고 나눈다.
- **같은 값을 여러 파일에서 바꿀 때는** 작은 스크립트(node/python)로 치환하고, 앵커를 못 찾은 곳을 목록으로 보고한다. 손으로 여러 파일을 고치면 한 곳이 빠진다.
- **줄 끝(CRLF/LF)을 원본대로 둔다.** Windows 저장소는 CRLF 파일이 많은데, `sed -i`·스크립트 치환·`git show` 로 만든 사본은 LF 로 바꿔 놓기 쉽다. 그러면 diff 가 파일 전체로 번져 무엇을 바꿨는지 안 보이고, 전후 글자 수 비교도 어긋난다. 원본 사본은 `cp` 로 만들고, 치환 스크립트는 읽은 파일의 줄 끝을 그대로 써서 저장한다.
- **커밋·푸시는 프로젝트 규칙을 따른다.** 이 스킬이 스스로 커밋하지 않는다.

## 보고

짧게: 모드 · 기준점(커밋) · 바꾼 파일 · `measure.mjs` 전후(총 글자 수, 최장 줄) · 옮긴 것과 옮긴 곳 · 확인하지 못한 값.

## references/ — 필요할 때만 읽는다

| 파일 | 언제 |
|------|------|
| `frameworks.md` | 재구성 2단계 — 스택 감지, 프레임워크별 스캔 항목·reference 매핑·NEVER 후보 · 증분 5단계 — `§ git diff 역매핑` |
| `reference-docs.md` | reference 를 만들거나 병합할 때, `gap` 모드 |
| `monorepo.md` | 이종 스택 감지 시 — root/sub 책임 분리, CHANGELOG 위치, 변경 경로 역매핑 |
| `adr-template.md` | 구조 결정 ADR 을 쓸 때 |
