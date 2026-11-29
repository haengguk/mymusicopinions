---
name: My Music Opinion (MMO)
description: 곡을 찾고 평점과 리뷰로 의견을 나누는 한국어 음악 리뷰 커뮤니티
colors:
  ink: "#14181c"
  muted: "#5b6470"
  border: "#d1d5db"
  line: "#e5e7eb"
  fill: "#f3f4f6"
  ground: "#ffffff"
  accent: "#007a4d"
  accent-strong: "#006640"
  accent-tint: "#eaf6f0"
  danger: "#b42318"
typography:
  display:
    fontFamily: "Manrope, Noto Sans KR, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Manrope, Noto Sans KR, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.4
  stat:
    fontFamily: "Manrope, Noto Sans KR, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    fontFeature: "tnum"
  title:
    fontFamily: "Manrope, Noto Sans KR, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "Manrope, Noto Sans KR, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.75
  meta:
    fontFamily: "Manrope, Noto Sans KR, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Manrope, Noto Sans KR, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.4
  caption:
    fontFamily: "Manrope, Noto Sans KR, Apple SD Gothic Neo, Malgun Gothic, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.33
    fontFeature: "tnum"
rounded:
  xs: "2px"
  sm: "4px"
  md: "6px"
  lg: "8px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "20px"
  lg: "24px"
  xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.ground}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.accent-strong}"
  button-secondary:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.fill}"
  button-toggled:
    backgroundColor: "{colors.accent-tint}"
    textColor: "{colors.accent}"
    rounded: "{rounded.md}"
    padding: "0 16px"
    height: "44px"
  textarea:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
  stat-panel:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "20px"
  tab-active:
    textColor: "{colors.ink}"
    typography: "{typography.title}"
  tab-inactive:
    textColor: "{colors.muted}"
  cover:
    backgroundColor: "{colors.fill}"
    rounded: "{rounded.lg}"
    width: "280px"
---

# Design System: My Music Opinion (MMO)

> 교체 예정(2026-11-29): 이 문서는 초록 강조색의 첫 곡 상세 구현을 기록한 것이다. 시각 방향이 Musicboard 라이트 번역으로 바뀌었으므로 `docs/design/musicboard-redesign.md`가 우선하며, 개편 마지막 단계에서 이 문서를 다시 작성한다.

## Overview

**Creative North Star: "정석의 리뷰 로그"**

MMO의 화면은 카테고리 표준을 높은 완성도로 따른다. 흰 바탕 위에 짙은 잉크 텍스트, 회색 보조 텍스트, 얇은 회색 구분선이 정보를 나누고, 색은 단 하나의 강조색(평점 별, 주 행동 버튼, 분포 막대, 아티스트 링크)과 커버 아트가 맡는다. 콘셉트 세계, 편집지 흉내, 장식 라벨은 두지 않는다. 사용자가 남긴 평점과 리뷰가 화면의 주인공이고, 나머지 요소는 그것을 읽기 쉽게 정렬하는 역할만 한다.

밀도는 중간이다. 통계 → 분포 → 리뷰가 위에서 아래로, 왼쪽에서 오른쪽으로 곧바로 읽히고, 숫자는 크고 굵게, 설명은 작고 회색으로 둔다. 리뷰가 0~3개뿐인 상태가 가장 흔하므로 빈 상태와 적은 데이터 상태도 같은 완성도로 다룬다(빈 분포는 3px 회색 막대, 비어 있는 값은 "—"). 완성도 기준은 Letterboxd·Musicboard이며 외형을 복제하지 않는다.

이 체계는 곡 상세 화면에서 처음 구현되었고, PRODUCT.md의 결정에 따라 전체 화면의 기본값이다. 이전의 크림 바탕·테라코타 편집지 외형을 대체한다.

**Key Characteristics:**
- 흰 바탕, 잉크 텍스트, 회색 보조 텍스트, 얇은 회색 구분선
- 강조색은 녹색 하나, 나머지 색은 커버 아트가 담당
- 숫자는 고정폭(tabular-nums)으로 정렬
- 표준 높이 44px 버튼, 6px 라운드의 차분한 표준 컨트롤
- 그림자 없이 테두리로 영역을 나누는 평면 구조
- 빈 상태와 적은 데이터를 기본 상태로 설계

## Colors

흰 바탕과 차가운 회색 중성색 위에 녹색 강조색 하나만 쓰는 절제된 팔레트다.

### Primary
- **리뷰 그린** (accent): 평점 별, 주 행동 버튼('리뷰 쓰기'·'저장'·'등록') 배경, 분포 막대, 아티스트 링크, 포커스 링. 흰 바탕 위 텍스트로도 대비를 충족한다.
- **딥 그린** (accent-strong): 주 버튼의 hover 배경에만 쓴다.
- **그린 틴트** (accent-tint): 켜진 토글(좋아요·보관함) 배경과 텍스트 선택 영역.

### Neutral
- **잉크** (ink): 곡명, 본문, 통계 숫자, 활성 탭 밑줄. 순검정 대신 약간 푸른 기가 도는 짙은 회색.
- **슬레이트 그레이** (muted): 앨범·연도·장르 메타, 날짜, 통계 라벨, 비활성 탭, 보조 액션, 빈 상태 설명.
- **테두리 그레이** (border): 버튼·입력·패널 테두리, 탭 행 하단선, 통계 3칸 사이 세로선, 분포 기준선, 값이 0인 분포 막대.
- **구분선 그레이** (line): 리뷰 행 사이의 가장 옅은 가로 구분선.
- **필 그레이** (fill): 보조 버튼 hover, 커버 이미지 자리, 로딩·오류 자리 배경.
- **흰 바탕** (ground): 페이지 바탕과 패널·버튼·입력의 바탕.

### Semantic
- **오류 레드** (danger): 오류 문구, 삭제 확인 버튼, 삭제 액션 hover. 오류와 파괴적 행동 외에는 쓰지 않는다.

### Named Rules
**The One Accent Rule.** 강조색은 녹색 하나뿐이다. 평점·주 행동·분포·링크·포커스 외에 녹색을 쓰지 않고, 두 번째 강조색을 추가하지 않는다. 화면의 나머지 색은 커버 아트가 가져온다.

**The Cover Carries Color Rule.** 배경, 그라데이션, 장식 면에 색을 깔지 않는다. 바탕은 흰색이다.

## Typography

**Display Font:** Manrope (with Noto Sans KR, Apple SD Gothic Neo, Malgun Gothic, sans-serif)
**Body Font:** 같은 스택. 라틴 문자는 Manrope, 한글은 Noto Sans KR이 맡는다.

**Character:** 기하학적인 라틴 산세리프와 중립적인 한글 고딕의 단일 스택. 굵기와 크기만으로 위계를 만들고, 장식적 서체나 대문자 라벨에 기대지 않는다.

### Hierarchy
- **Display** (700, 1.75rem → 2.5rem(sm) → 3rem(md), 1.15, -0.03em): 곡명 한 곳. `word-break: keep-all`과 `text-wrap: balance`로 한국어 줄바꿈을 정돈한다.
- **Headline** (700, 1.25rem): '리뷰' 같은 섹션 제목. 아티스트 링크도 같은 크기(400, 강조색)를 쓴다.
- **Stat** (700, 1.875rem, 고정폭 숫자): 평가 수·평균·내 평점.
- **Title** (600, 15px): 패널 소제목, 폼 라벨, 버튼·탭 텍스트(버튼은 500).
- **Body** (400, 1rem, 1.75): 리뷰 본문. 최대 68ch, `keep-all` 줄바꿈, 줄바꿈 보존.
- **Meta** (400, 0.875rem): 작성자·날짜 줄, 앨범·연도·장르 줄, 보조 액션, 상태 문구.
- **Label** (400, 13px): 통계 숫자 아래 라벨.
- **Caption** (400, 0.75rem, 고정폭 숫자): 분포 막대의 개수와 점수 축.

### Named Rules
**The Tabular Numbers Rule.** 개수·평점·날짜·좋아요 수 등 모든 숫자는 `font-variant-numeric: tabular-nums`로 쓴다.

**The Sentence-Case Label Rule.** 라벨과 탭은 보통의 한국어 문장 표기로 쓴다. 대문자 변환이나 넓은 자간을 라벨에 쓰지 않는다.

## Layout

최대 폭 1280px(max-w-7xl) 컨테이너, 좌우 거터 24px. 곡 상세는 반응형 3열 그리드다.

- **lg(1024px 이상):** 커버 280px | 본문 유동 | 패널 300px, 열 간격 48px, 행 간격 32px. 오른쪽 패널은 상단 96px 아래에 sticky로 고정된다.
- **sm(640px 이상):** 커버 160px | 본문, 열 간격 32px. 패널과 리뷰 목록은 두 열을 가로지른다.
- **기본(모바일):** 커버 96px | 곡명 블록, 열 간격 20px, 행 간격 24px. 패널이 곡명 아래, 리뷰 목록 위에 온다.

간격 리듬은 8 / 12 / 20 / 24 / 48px이다. 버튼 묶음 간격 8px, 소제목과 내용 사이 12px, 패널 안쪽 여백과 리뷰 행 상하 여백 20px, 패널 내부 블록 사이 24px, 큰 열 사이 48px. 빈 상태와 로딩 문구는 상하 56px로 가운데 정렬한다.

## Elevation & Depth

평면 체계다. 패널, 버튼, 입력, 영상 틀은 그림자 없이 1px 테두리로 구분한다. 유일한 그림자는 커버 아트 아래의 옅은 그림자로, 이미지가 흰 바탕에서 떠 보이게 하는 역할만 한다.

### Shadow Vocabulary
- **커버 리프트** (`box-shadow: 0 2px 10px rgba(20, 24, 28, 0.12)`): 커버 아트 이미지에만 쓴다.

### Named Rules
**The Border-Not-Shadow Rule.** 영역 구분은 테두리와 구분선이 맡는다. 카드·패널·버튼에 그림자를 쓰지 않는다.

## Shapes

작은 라운드의 표준 형태다. 버튼·입력은 6px, 커버·패널·영상 틀은 8px, 텍스트형 버튼의 포커스 영역은 4px, 분포 막대 윗모서리는 2px. 원형 알약 모양이나 큰 라운드는 쓰지 않는다. 테두리는 항상 1px 실선, 활성 탭만 2px 밑줄을 쓴다.

## Components

### Buttons
차분하고 표준적이다. 모든 버튼은 높이 44px, 좌우 16px, 6px 라운드, 15px/500, 아이콘과 텍스트 간격 8px.
- **Primary:** 강조색 배경, 흰 텍스트, 같은 색 테두리. 화면 영역마다 하나만 둔다('리뷰 쓰기' 또는 '내 리뷰 수정', 폼의 '등록'·'저장').
- **Secondary:** 흰 배경, 잉크 텍스트, 테두리 그레이. hover 시 필 그레이 배경. '미리듣기', '취소'.
- **Toggled:** 켜진 토글(좋아요·보관함). 그린 틴트 배경, 강조색 텍스트와 테두리, 아이콘을 채운다. `aria-pressed`로 상태를 알린다.
- **Text action:** 테두리 없는 회색 텍스트 + 16px 아이콘. hover 시 잉크로, 삭제는 오류 레드로 바뀐다. '도움돼요', '수정', '삭제', '목록으로'.
- **Hover / Focus:** 색 전환(transition-colors). 포커스는 강조색 2px 외곽선, 2px 간격.
- **Disabled / Loading:** 불투명도 50%, `not-allowed` 커서. 진행 중에는 회전 아이콘과 '저장 중'·'등록 중' 문구.

### Tabs (정렬)
섹션 제목과 같은 행 오른쪽에 놓이는 밑줄 탭. 활성은 잉크 텍스트 600 + 2px 잉크 밑줄, 비활성은 회색 텍스트 + 투명 밑줄, hover 시 잉크. 탭 행 아래 1px 테두리 그레이 선에 밑줄이 겹친다.

### Cards / Containers (통계 패널)
- **Corner Style:** 8px
- **Background:** 흰 바탕
- **Shadow Strategy:** 없음 (Elevation 참고)
- **Border:** 1px 테두리 그레이
- **Internal Padding:** 20px
- 상단에 평가 수·평균·내 평점 3칸, 칸 사이 세로 구분선. 값이 없으면 "—".

### Inputs / Fields
- **Style:** 흰 배경, 1px 테두리 그레이, 6px 라운드, 좌우 16px·상하 12px, 본문 크기 16px/1.75. 자리표시자는 회색.
- **Focus:** 강조색 2px 외곽선, 2px 간격.
- **Error:** 필드 아래 14px 오류 레드 문구, `role="alert"`.

### Rating Stars
16px 별 다섯 개(표시)와 28px 별 다섯 개(입력, 라디오 그룹). 채운 별은 강조색, 빈 별은 같은 색 30~35% 불투명도. 스크린 리더용 "5점 만점에 N점" 라벨을 붙인다.

### Rating Histogram (Signature)
5단계 세로 막대 분포. 높이 96px 영역, 막대 최대 56px·최소 8px, 값이 0이면 3px 테두리 그레이 막대. 막대 위에 개수, 아래 기준선과 '1점…5점' 축(12px, 회색, 고정폭). 진입 시 아래에서 자라는 애니메이션(0.5s, `cubic-bezier(0.16, 1, 0.3, 1)`, 막대마다 40ms 지연), 동작 줄이기 설정에서는 생략한다. 전체 분포를 하나의 `role="img"` 라벨로 읽어 준다.

### Review Row
작성자(600, 잉크) · 별점 · 날짜(회색, 고정폭) 메타 줄, 그 아래 리뷰 본문, 그 아래 텍스트 액션 줄. 행 사이 구분선 그레이 1px, 상하 20px. 내 리뷰는 '내 리뷰' 소제목 아래 목록 맨 위에 따로 둔다. 삭제는 인라인 확인("리뷰를 삭제할까요?" + 삭제/취소)을 거친다.

### Cover Art
정사각형, 8px 라운드, 커버 리프트 그림자. 이미지가 없으면 필 그레이 면 가운데 음표 아이콘(25% 크기, 회색).

## Do's and Don'ts

### Do:
- **Do** 바탕은 흰색으로 두고 색은 커버 아트와 녹색 강조색 하나에만 맡긴다.
- **Do** 숫자는 모두 고정폭으로 쓰고, 통계는 크고 굵은 숫자 + 작은 회색 라벨로 구성한다.
- **Do** 영역은 1px 테두리(테두리 그레이)와 구분선(구분선 그레이)으로 나눈다.
- **Do** 버튼은 44px 높이, 6px 라운드의 Primary / Secondary / Toggled / Text action 네 종류만 쓴다.
- **Do** 빈 상태·로딩·오류 상태를 실제 문구와 함께 설계하고, 비어 있는 값은 "—"로 표시한다.
- **Do** 모든 상호작용 요소에 강조색 2px 포커스 외곽선을 준다.
- **Do** 한국어 제목과 본문에 `word-break: keep-all`을 적용한다.
- **Do** 다음 화면을 만들 때 `.song-page`에 묶인 토큰을 전역(`:root`) 토큰으로 승격해 공용으로 쓴다.

### Don't:
- **Don't** 대문자 + 넓은 자간의 작은 장식 라벨(eyebrow)을 쓰지 않는다.
- **Don't** "Issue 01" 같은 잡지 흉내 콘셉트나 편집지 장식을 쓰지 않는다.
- **Don't** 보라 그라데이션, 글로우, 이모지 라벨, 템플릿성 스톡 히어로를 쓰지 않는다.
- **Don't** 두 번째 강조색이나 색 배경 면을 추가하지 않는다.
- **Don't** 카드·패널·버튼에 그림자를 쓰지 않는다. 그림자는 커버 아트에만 쓴다.
- **Don't** 이전 크림 바탕·테라코타(`--mmo-*`) 토큰을 새 화면에 쓰지 않는다.
