package io.github.haengguk.wavespace.models;

// 작업 목록 순서는 하루 예약 순서(정리 03:20~03:50 → 외부 데이터 04:00~05:30)와 별개로 화면 구역 순서
public enum Job {
    CHART_SYNC("차트 동기화", JobGroup.EXTERNAL),
    CATALOG_REVALIDATE("곡 정보 재검증", JobGroup.EXTERNAL),
    RELEASE_SYNC("신보 수집", JobGroup.EXTERNAL),
    ARTIST_IMAGE_SYNC("아티스트 사진 수집", JobGroup.EXTERNAL),
    CONCERT_SYNC("공연 동기화(KOPIS)", JobGroup.EXTERNAL),
    REFRESH_TOKEN_CLEANUP("로그인 토큰 정리", JobGroup.CLEANUP),
    EMAIL_TOKEN_CLEANUP("메일 토큰 정리", JobGroup.CLEANUP),
    STATS_RETENTION("통계 보관 정리", JobGroup.CLEANUP);

    private final String label;
    private final JobGroup group;

    Job(String label, JobGroup group) {
        this.label = label;
        this.group = group;
    }

    public String label() {
        return label;
    }

    public JobGroup group() {
        return group;
    }

    // 외부 API를 부르는 작업만 관리 화면에서 바로 실행
    public boolean manuallyRunnable() {
        return group == JobGroup.EXTERNAL;
    }
}
