package com.example.mymusicopinion.controllers;

import com.example.mymusicopinion.dto.AuthResponseDto;
import com.example.mymusicopinion.dto.LoginRequestDto;
import com.example.mymusicopinion.dto.SignupRequestDto;
import com.example.mymusicopinion.dto.SignupResponseDto;
import com.example.mymusicopinion.exceptions.BusinessException;
import com.example.mymusicopinion.exceptions.ErrorCode;
import com.example.mymusicopinion.exceptions.ErrorResponse;
import com.example.mymusicopinion.security.AuthCookies;
import com.example.mymusicopinion.security.ClientIpResolver;
import com.example.mymusicopinion.services.AuthService;
import com.example.mymusicopinion.services.AuthService.AuthResult;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class ApiAuthController {

    private final AuthService authService;
    private final AuthCookies authCookies;
    private final ClientIpResolver clientIpResolver;

    public ApiAuthController(AuthService authService, AuthCookies authCookies, ClientIpResolver clientIpResolver) {
        this.authService = authService;
        this.authCookies = authCookies;
        this.clientIpResolver = clientIpResolver;
    }

    @PostMapping("/signup")
    public ResponseEntity<SignupResponseDto> signup(
            @Valid @RequestBody SignupRequestDto signupRequestDto,
            HttpServletRequest request) {
        authService.signup(signupRequestDto, clientIpResolver.resolve(request));
        return ResponseEntity.status(HttpStatus.CREATED).body(new SignupResponseDto(signupRequestDto.getUsername()));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponseDto> login(
            @Valid @RequestBody LoginRequestDto loginRequestDto,
            HttpServletRequest request) {
        AuthResult result = authService.login(loginRequestDto, clientIpResolver.resolve(request), userAgentOf(request));
        return respond(result);
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(
            @CookieValue(name = AuthCookies.REFRESH_COOKIE_NAME, required = false) String refreshToken,
            HttpServletRequest request) {
        try {
            return respond(authService.refresh(refreshToken, clientIpResolver.resolve(request), userAgentOf(request)));
        } catch (BusinessException e) {
            if (e.getErrorCode() != ErrorCode.UNAUTHORIZED) {
                throw e;
            }
            // 무효한 쿠키를 브라우저가 계속 보내지 않도록 함께 삭제
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .header(HttpHeaders.SET_COOKIE, authCookies.clear().toString())
                    .body(new ErrorResponse(e.getErrorCode(), e.getMessage()));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = AuthCookies.REFRESH_COOKIE_NAME, required = false) String refreshToken) {
        authService.logout(refreshToken);
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, authCookies.clear().toString())
                .build();
    }

    private ResponseEntity<AuthResponseDto> respond(AuthResult result) {
        ResponseEntity.BodyBuilder builder = ResponseEntity.ok();
        if (result.refreshToken() != null) {
            builder.header(HttpHeaders.SET_COOKIE, authCookies.issue(result.refreshToken()).toString());
        }
        return builder.body(result.body());
    }

    private String userAgentOf(HttpServletRequest request) {
        return request.getHeader(HttpHeaders.USER_AGENT);
    }
}
