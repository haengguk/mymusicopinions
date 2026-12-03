package io.github.haengguk.wavespace.models;

public enum AdminAuditTargetType {
    USER,
    REVIEW,
    POST,
    POST_COMMENT,
    LIST,
    LIST_COMMENT,
    REVIEW_COMMENT,
    JOB_RUN;

    public static AdminAuditTargetType of(ReportTargetType type) {
        return switch (type) {
            case REVIEW -> REVIEW;
            case POST -> POST;
            case POST_COMMENT -> POST_COMMENT;
            case LIST -> LIST;
            case LIST_COMMENT -> LIST_COMMENT;
            case REVIEW_COMMENT -> REVIEW_COMMENT;
        };
    }
}
