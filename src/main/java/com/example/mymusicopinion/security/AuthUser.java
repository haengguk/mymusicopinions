package com.example.mymusicopinion.security;

// 인증된 요청의 주체. 엔티티 대신 식별자만 서비스 계층에 넘기기 위해 필요한 값만 담는다.
public record AuthUser(Long id, String username) {
}
