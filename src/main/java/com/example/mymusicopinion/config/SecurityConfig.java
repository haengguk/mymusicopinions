package com.example.mymusicopinion.config;

import com.example.mymusicopinion.exceptions.ErrorCode;
import com.example.mymusicopinion.repositories.UserRepository;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtUtil jwtUtil;
    private final UserRepository userRepository;

    @Value("${app.cors.allowed-origin-patterns}")
    private List<String> allowedOriginPatterns;

    public SecurityConfig(JwtUtil jwtUtil, UserRepository userRepository) {
        this.jwtUtil = jwtUtil;
        this.userRepository = userRepository;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http.cors(cors -> cors.configurationSource(corsConfigurationSource()));

        http.csrf(csrf -> csrf.disable());

        http.sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS));

        http.exceptionHandling(exceptions -> exceptions
                .authenticationEntryPoint((request, response, exception) ->
                        writeErrorResponse(response, ErrorCode.UNAUTHORIZED, "로그인이 필요합니다."))
                .accessDeniedHandler((request, response, exception) ->
                        writeErrorResponse(response, ErrorCode.FORBIDDEN, "접근 권한이 없습니다.")));

        http.authorizeHttpRequests(authz -> authz
                .requestMatchers(
                        "/actuator/health/liveness",
                        "/actuator/health/readiness")
                .permitAll()
                .requestMatchers("/api/auth/**").permitAll()
                // 곡 데이터는 리뷰나 추천글을 작성할 때 내부에서만 생성한다.
                .requestMatchers(HttpMethod.POST, "/api/songs").denyAll()
                .requestMatchers(HttpMethod.PUT, "/api/songs/**").denyAll()
                .requestMatchers(HttpMethod.DELETE, "/api/songs/**").denyAll()
                // 앨범 공개 조회 중 내 평가 여부(status)만 로그인 필요
                .requestMatchers(HttpMethod.GET, "/api/albums/{itunesCollectionId}/status").authenticated()
                .requestMatchers(HttpMethod.GET,
                        "/api/board/**",
                        "/api/songs/**",
                        "/api/albums/**",
                        "/api/music/**",
                        "/api/artists/**",
                        "/api/reviews/**",
                        "/api/genres/**")
                .permitAll()
                // 사용자 번호 경로만 공개하고 /api/users/me 계열은 로그인이 필요하다.
                .requestMatchers(HttpMethod.GET,
                        "/api/users/{userId:[0-9]+}",
                        "/api/users/{userId:[0-9]+}/reviews",
                        "/api/users/{userId:[0-9]+}/rating-stats",
                        "/api/users/{userId:[0-9]+}/posts",
                        "/api/users/{userId:[0-9]+}/picks",
                        "/api/users/{userId:[0-9]+}/followers",
                        "/api/users/{userId:[0-9]+}/following",
                        "/api/users/{userId:[0-9]+}/activities",
                        "/api/users/{userId:[0-9]+}/lists",
                        "/api/users/{userId:[0-9]+}/listens",
                        "/api/users/{userId:[0-9]+}/listen-later")
                .permitAll()
                // 리스트 목록·상세·댓글 조회만 공개하고 쓰기와 좋아요는 로그인이 필요하다.
                .requestMatchers(HttpMethod.GET,
                        "/api/lists",
                        "/api/lists/{listId:[0-9]+}",
                        "/api/lists/{listId:[0-9]+}/comments")
                .permitAll()
                .requestMatchers(HttpMethod.GET, "/api/rankings").permitAll()
                // 알림은 받은 본인만 보므로 조회와 읽음 처리 모두 로그인이 필요하다.
                .requestMatchers("/api/notifications/**").authenticated()
                .requestMatchers("/error").permitAll()
                .anyRequest().authenticated());

        http.addFilterBefore(new JwtAuthenticationFilter(jwtUtil, userRepository),
                UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOriginPatterns(allowedOriginPatterns);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(List.of(JwtUtil.AUTHORIZATION_HEADER, HttpHeaders.CONTENT_TYPE));
        // 토큰은 쿠키가 아니라 Authorization 헤더로 보내므로 자격 증명 공유는 허용하지 않는다.
        configuration.setAllowCredentials(false);
        configuration.setMaxAge(Duration.ofHours(1));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    private void writeErrorResponse(HttpServletResponse response, ErrorCode errorCode, String message)
            throws IOException {
        response.setStatus(errorCode.getStatus().value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        String body = """
                {"code":"%s","message":"%s"}
                """.formatted(errorCode.name(), message).trim();
        response.getWriter().write(body);
    }
}
