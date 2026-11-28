package com.example.mymusicopinion.config;

import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.UserRepository;
import com.example.mymusicopinion.security.AuthUser;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Slf4j(topic = "JWT 검증 및 인가")
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(JwtUtil jwtUtil, UserRepository userRepository) {
        this.jwtUtil = jwtUtil;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String token = extractBearerToken(request);

        if (token != null) {
            try {
                Claims userInfo = jwtUtil.getUserInfoFromToken(token);
                // 사용자 ID 기반 토큰, 탈퇴 후 재가입한 같은 아이디 계정에 이전 토큰 적용 차단
                Long userId = Long.valueOf(userInfo.getSubject());

                User user = userRepository.findById(userId)
                        .filter(found -> !found.isWithdrawn())
                        .orElseThrow(() -> new IllegalArgumentException("사용자를 찾을 수 없습니다."));

                AuthUser authUser = new AuthUser(user.getId(), user.getUsername());
                Authentication authentication = new UsernamePasswordAuthenticationToken(authUser, null, List.of());

                SecurityContext context = SecurityContextHolder.createEmptyContext();
                context.setAuthentication(authentication);
                SecurityContextHolder.setContext(context);

            } catch (Exception e) {
                // 만료되거나 잘못된 토큰은 평범한 요청이라 오류로 남기지 않는다. 보호된 API에서는 401이 된다.
                log.debug("토큰 인증 실패: {}", e.getClass().getSimpleName());
            }
        }

        filterChain.doFilter(request, response);
    }

    private String extractBearerToken(HttpServletRequest request) {
        String header = request.getHeader(JwtUtil.AUTHORIZATION_HEADER);
        if (header == null || !header.regionMatches(true, 0, JwtUtil.BEARER_PREFIX, 0, JwtUtil.BEARER_PREFIX.length())) {
            return null;
        }
        return header.substring(JwtUtil.BEARER_PREFIX.length()).trim();
    }
}