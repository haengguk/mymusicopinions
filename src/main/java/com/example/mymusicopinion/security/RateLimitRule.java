package com.example.mymusicopinion.security;

import java.time.Duration;

// 규칙별 한도와 창 길이. 키 종류(IP, 입력 아이디)는 호출하는 쪽에서 정함
public enum RateLimitRule {

    LOGIN_ATTEMPT_IP(20, Duration.ofMinutes(10)),
    LOGIN_FAILURE_ACCOUNT(5, Duration.ofMinutes(15)),
    SIGNUP_IP(5, Duration.ofHours(1)),
    REFRESH_IP(60, Duration.ofMinutes(1));

    private final int limit;
    private final Duration window;

    RateLimitRule(int limit, Duration window) {
        this.limit = limit;
        this.window = window;
    }

    public int limit() {
        return limit;
    }

    public Duration window() {
        return window;
    }
}
