# AI Wardrobe

> 보유한 옷을 기록하고, 실제 소유 데이터 안에서 코디를 조합하며, 쇼핑 전에 중복을 확인하는 모바일 우선 AI 옷장

![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-f7df1e?logo=javascript&logoColor=black)
![IndexedDB](https://img.shields.io/badge/Storage-IndexedDB-4479a1)
![Vercel](https://img.shields.io/badge/Serverless-Vercel-black?logo=vercel)
![OpenAI](https://img.shields.io/badge/AI-OpenAI_Responses_API-412991?logo=openai)
![PWA](https://img.shields.io/badge/PWA-Mobile_First-5a0fc8)

| 한눈에 보기 | 내용 |
| --- | --- |
| 역할 | 개인 프로젝트: 문제 정의, 데이터 설계, 프런트엔드 구현, 서버리스 연동, 배포 |
| 기술 | Vanilla JavaScript, IndexedDB, Vercel Serverless Functions, OpenAI Responses API, PWA |
| 핵심 구현 | 보유 의류 기반 추천 제한, 로컬 우선 저장, 검토 가능한 AI 응답, AI 비용 제어 |
| 단계 | 개인 사용 중 · 포트폴리오 공개본 운영 |

## 해결하려는 문제

옷을 더 추천하기보다 이미 가진 옷을 다시 발견하는 흐름에 집중했습니다. 추천 결과가 등록된 의류 데이터에서만 나오도록 제한하고, 사용자가 AI 제안을 확인·수정한 뒤 저장하도록 설계했습니다.

## 핵심 기능

- **사진 중심 의류 등록**: 사진과 카테고리·색상·계절·메모를 함께 저장
- **보유 의류 기반 코디**: 등록된 항목만 조합하고 없는 상품은 추천하지 않음
- **취향 온보딩**: 스타일·자주 입는 옷·우선 기준을 추천 설명에 반영
- **쇼핑 비교**: 관심 상품을 현재 옷장과 비교해 중복과 조합 가능성을 확인
- **로컬 우선 저장**: IndexedDB에 사진과 기록을 보관하고 JSON 백업·복원 제공
- **AI 비용 제어**: 기능별 일일 호출 수, 이미지 크기, 응답 길이를 제한

## 기술 구성

- Vanilla JavaScript, HTML, CSS
- IndexedDB 기반 로컬 데이터
- Vercel Serverless Functions
- OpenAI Responses API
- PWA manifest와 모바일 우선 반응형 UI

## 데이터 흐름

```mermaid
flowchart LR
  U[사용자 입력] --> L[IndexedDB]
  U --> A[Serverless API]
  A --> O[OpenAI Responses API]
  O --> V[검토 가능한 제안]
  V --> L
```

개인 사진과 옷장 기록은 브라우저에 저장합니다. AI 기능을 사용할 때는 필요한 의류 정보만 서버리스 API로 전달하며, API 키는 서버 환경 변수에서만 읽습니다.

## 로컬 실행

```bash
npm run build
```

생성 결과는 `dist/`에 만들어집니다. 배포 시 아래 환경 변수를 사용합니다.

- `OPENAI_API_KEY`: 선택형 AI 기능
- `WARDROBE_ACCESS_CODE`: 배포본 접근 제어용 코드

## 포트폴리오에서 보여주는 역량

- 외부 API 응답을 사용자가 검토할 수 있는 제품 흐름으로 변환
- 저장소 추상화와 로컬 우선 데이터 설계
- 빈 상태·오류·접근 제어·비용 제한을 포함한 운영 관점 구현
- 모바일 화면에서 입력부터 기록과 재사용까지 이어지는 UX 설계

## 공개 범위

이 저장소는 포트폴리오 공개용으로 다시 구성한 코드이며, 실제 사용자의 사진·이름·신체 정보와 운영 비밀 키는 포함하지 않습니다. 빌드 결과(`dist/`)는 커밋하지 않고 소스에서 다시 생성합니다.
