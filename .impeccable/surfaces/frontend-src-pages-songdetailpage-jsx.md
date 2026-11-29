---
version: 1
slug: "frontend-src-pages-songdetailpage-jsx"
primary_target: "frontend/src/pages/SongDetailPage.jsx"
related_targets: []
---

# 곡 상세 화면

- 모드: Operate. 방문자: 곡을 찾아온 지인 리스너(로그인/비로그인), 포트폴리오 검토자.
- 할 일: 곡 정보 확인 → 통계·분포로 반응 파악 → 리뷰 읽기 → 내 리뷰 작성·수정. 좋아요·보관함·미리듣기는 보조.
- 데이터: `/api/songs/{id}/ratings`(평균·인원·분포), `/api/songs/{id}/status`(liked·favorited·reviewed·myReview), 리뷰 목록(최신순·추천순).
- 기본 상태: 리뷰 0~3개. 빈 분포·첫 리뷰 유도가 정상 화면이다.
- 결정 대기: 영상(YouTube) 영역 위치, 모바일에서 사이드 패널 순서.

## Direction contract

THESIS: 소셜 리뷰 로그형 곡 페이지를 정석대로 만든다. 콘셉트 세계·편집지 흉내·장식 라벨을 거부하고 통계 → 분포 → 리뷰가 바로 읽히는 배치에 집중한다.
OWN-WORLD: 흰 바탕, 짙은 잉크(#14181C), 회색 보조 텍스트, 단일 강조색 하나(평점·주요 버튼·분포 막대), 색은 커버 아트가 담당한다. 한국어 본문에 맞는 산세리프, 고정폭 숫자, 얇은 구분선, 작은 라운드의 표준 버튼·탭·입력.
STORY: 방문자는 이 곡을 몇 명이 어떻게 평가했는지 즉시 알고, 리뷰를 읽고, 로그인 상태라면 한 번에 리뷰를 쓰거나 내 리뷰를 고친다.
FIRST VIEWPORT: 상단 내비. 3열: 왼쪽 커버 280px, 가운데 곡명·아티스트(링크)·앨범/연도/장르와 리뷰 탭(정렬)·리뷰 목록, 오른쪽 패널에 평가 수·평균·내 평점 3칸, 5단계 분포 히스토그램, 주 행동 '리뷰 쓰기'(내 리뷰가 있으면 '내 리뷰 수정'), 미리듣기·좋아요·보관함.
FORM: canon(카테고리 표준) 선택. 사용자가 기준으로 Letterboxd·Musicboard를 지정. seed:ec279c5b0959b3aa
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
