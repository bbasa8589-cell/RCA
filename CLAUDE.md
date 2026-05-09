# NCR Investigator — CLAUDE.md

## 프로젝트 개요

**NCR Investigator**는 IVD(체외진단의료기기) / LFA(Lateral Flow Assay) 제조 현장의 **부적합 원인 조사(Root Cause Analysis)** 를 구조화하는 내부 웹 서비스다. DMAIC 프레임워크 기반으로 조사자가 감(感)에 의존하지 않고 표준화된 RCA 도구를 단계별로 완주하도록 강제한다.

- **현재 버전**: v0.2 (기획 단계)
- **대상 사용자**: 품질관리(QC) 팀, 생산팀, 규제업무 담당자
- **규제 준거**: ISO 13485, IVDR, MFDS GMP

---

## 디렉터리 구조

```
Investigator/
├── CLAUDE.md                          ← 이 파일
├── 서비스기획서_부적합원인조사툴.md      ← 서비스 기획서 v0.2 (원본 마크다운)
├── NCR_Investigator_서비스기획서_v0.2.docx  ← 기획서 Word 변환본
├── make-docx.js                       ← MD → DOCX 변환 스크립트
├── package.json                       ← Node.js 의존성 (docx 패키지)
├── mock/
│   └── index.html                     ← 단일 파일 Mock 사이트 (정적 HTML)
└── .claude/
    ├── launch.json                    ← 개발 서버 설정
    └── settings.local.json
```

**Claude 스킬 위치** (전역):
```
C:\Users\박은우\.claude\skills\ncr-rca-guide\SKILL.md
```

---

## 개발 환경

| 항목 | 값 |
|------|-----|
| OS | Windows 11 |
| Node.js | C:\Program Files\nodejs\ |
| Python | C:\Users\박은우\AppData\Local\Programs\Python\Python312\ |
| 패키지 매니저 | npm (로컬 설치) |

### PATH 주의사항
Bash 환경에서는 Node.js PATH가 자동으로 잡히지 않는다. 아래 경로를 직접 사용한다.
```bash
export PATH="/c/Program Files/nodejs:$PATH"
```
PowerShell에서는:
```powershell
$env:PATH = [System.Environment]::GetEnvironmentVariable("PATH","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("PATH","User")
```

### Mock 서버 실행
```bash
# .claude/launch.json에 정의됨 — preview_start "mock" 으로 기동
# 직접 실행 시:
python -m http.server 3000 --directory mock
```
**URL**: http://localhost:3000

---

## 핵심 도메인 개념

### NCR (Non-Conformance Report, 부적합 보고서)
제품/공정이 규격에서 벗어났을 때 발행. 각 NCR은 고유 번호(예: NCR-2026-0042)와 Lot 번호로 추적.

### LFA 부적합 유형 코드

| 코드 | 유형 |
|------|------|
| LFA-001 | C-line 소실 |
| LFA-002 | T-line 강도 이상 (과약/과강) |
| LFA-003 | 배경 노이즈 |
| LFA-004 | Hook Effect (고농도 위음성) |
| LFA-005 | 감도 이탈 (LOD 초과) |
| LFA-006 | 특이도 이탈 (교차반응) |
| LFA-007 | 외관 불량 |
| LFA-008 | 포장 불량 |
| LFA-009 | 안정성 이탈 |

### RCA 필수 5단계 (순서 변경 불가)
```
① Is / Is Not 분석   → 문제 경계 확정
② Fishbone (6M)      → LFA 특화 잠재 원인 브레인스토밍
③ C&E Matrix         → CTQ 기준 원인 가중 점수화
④ 5 Whys            → 시스템 수준 근본 원인 탐색 (최소 5단계)
⑤ FMEA              → RPN 산출 (S×O×D), 우선순위 결정
```
**단계 건너뛰기 금지** — 시간 압박, 팀 합의, 권위 주장 등 어떤 이유로도 순서를 바꾸거나 생략하지 않는다.

### 6M (Fishbone 축)
Man / Machine / Material / Method / Measurement / Environment

### FMEA RPN 판정
- RPN ≥ 100 → 즉시 CAPA 등록
- RPN 50~99 → 개선 계획 수립
- RPN < 50 → 모니터링

### DMAIC 단계
Define → Measure → Analyze → Improve → Control

---

## 데이터 모델 (v0.2)

```
NCR
  └─ RCAStep[]          (5단계 × 완료 여부)
       ├─ IsIsNot
       ├─ FishboneCause[]
       ├─ CEMatrix
       ├─ WhyChain[]     (X별 병렬)
       └─ FMEARecord[]

AuditTrail             (모든 변경 이력 — 규제 감사 대비)
```

**5 Whys 완료 기준**: 단계 수(5개)가 아니라 **시스템 원인 도달 여부**. 3단계에서 도달하면 3단계로 종결, 5단계 이후에도 미달하면 계속 진행.

---

## KPI 목표 (MVP 기준)

| 지표 | 목표 |
|------|------|
| 평균 조사 완료 시간 | 현행 대비 30% 단축 |
| Root Cause 미도달률 | 10% 미만 |
| 보고서 작성 시간 | 현행 대비 50% 단축 |
| 시스템 가용성 | 99.5% 이상 |
| 사용자 만족도 | 4.0/5.0 이상 |
| 조사 단계 완료율 (5 Whys까지) | 95% 이상 |

---

## MVP 로드맵

| Phase | 기간 | 주요 내용 |
|-------|------|----------|
| Phase 1 | 3개월 | NCR 등록·조회, Is/Is Not, Fishbone, 기본 보고서 |
| Phase 2 | 4개월 | C&E Matrix, 5 Whys, FMEA, 8D 자동 생성, 대시보드 |
| Phase 3 | 3개월 | Pareto 분석, 추세 분석, AI 원인 추천, SSO 연동 |

---

## 디자인 시스템

| 항목 | 값 |
|------|-----|
| Primary Color | `#1F4E8B` (다크 블루) |
| Background Light | `#EEF3FA` |
| Table Header | `#1F4E8B` (흰 텍스트) |
| Table Row Alt | `#F2F6FB` |
| Border | `#AABDD4` |
| 한글 폰트 | Malgun Gothic / Noto Sans KR |
| 영문 폰트 | Arial |
| Mock CSS | Tailwind CSS CDN |
| Mock 차트 | Chart.js CDN |

---

## Mock 사이트 구성 (mock/index.html)

단일 HTML 파일. 자바스크립트로 페이지 전환(showPage 함수).

| 페이지 | ID | 주요 내용 |
|--------|-----|----------|
| 대시보드 | `dashboard` | KPI 카드 4개, Pareto 차트, 최근 NCR, DMAIC 현황 |
| NCR 목록 | `ncrList` | 테이블, 상태 뱃지, 필터 |
| 부적합 등록 | `ncrRegister` | 3단계 스텝 폼 |
| RCA 진행 | `rcaInvestigation` | 좌측 단계 네비게이터(잠금), 우측 탭 영역 |
| 8D 보고서 | `report8d` | RCA 결과 자동 변환 보고서 |
| Pareto 분석 | `paretoAnalysis` | 4개 Chart.js 차트 |

### RCA 페이지 구조
- 좌측: 5단계 스텝 리스트 + 잠금 아이콘 (이전 단계 미완 시 잠금)
- 우측 탭: Is/Is Not → Fishbone → C&E Matrix → 5 Whys
- 5 Whys: X1(Membrane Lot), X2(Conjugate) 병렬 탭

---

## DOCX 변환 (make-docx.js)

마크다운 기획서를 Word 문서로 변환한다.

```bash
# 실행 방법
export PATH="/c/Program Files/nodejs:$PATH"
node make-docx.js
# 출력: NCR_Investigator_서비스기획서_v0.2.docx
```

**페이지 설정**: A4 (11906×16838 DXA), 여백 1440 DXA(1인치), 콘텐츠 폭 9026 DXA  
**헤더**: "NCR Investigator | 서비스 기획서 v0.2" (파란 하단 보더)  
**푸터**: 중앙 페이지 번호

---

## Claude 스킬: ncr-rca-guide

**경로**: `C:\Users\박은우\.claude\skills\ncr-rca-guide\SKILL.md`

NCR 정보(부적합 증상, 제품, Lot, 수량, 발견자)를 받으면 자동으로 트리거된다. Is/Is Not부터 FMEA까지 5단계를 순서대로 안내한다. **단계 건너뛰기, 권위에 의한 결론 수용, 5 Whys 형식적 충족 모두 금지.**

---

## 주요 명령어

```bash
# Mock 서버 실행 (Python)
cd C:\Users\박은우\Investigator
python -m http.server 3000 --directory mock

# DOCX 생성
export PATH="/c/Program Files/nodejs:$PATH"
node make-docx.js

# 의존성 설치 (처음 또는 node_modules 삭제 후)
npm install
```

---

## 향후 구현 방향 (참고)

- **백엔드**: REST API (Node.js/Express 또는 FastAPI)
- **DB**: PostgreSQL (AuditTrail 포함 전체 이력 보존)
- **인증**: 사내 SSO/OAuth 연동
- **AI 기능**: C&E Matrix 점수 자동 추천, 5 Whys 가이드, 유사 NCR 검색
- **규제 출력**: 8D Report PDF, CAPA 연동, 전자서명
