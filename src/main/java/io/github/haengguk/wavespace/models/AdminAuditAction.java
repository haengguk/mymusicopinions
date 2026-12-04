package io.github.haengguk.wavespace.models;

public enum AdminAuditAction {
    REPORT_HIDE,
    REPORT_DISMISS,
    USER_SUSPEND,
    USER_SUSPENSION_LIFT,
    USER_SESSIONS_REVOKE,
    USER_AVATAR_REMOVE,
    JOB_RUN;

    public static AdminAuditAction of(ReportAction action) {
        return switch (action) {
            case HIDE -> REPORT_HIDE;
            case DISMISS -> REPORT_DISMISS;
        };
    }
}
