package com.example.mymusicopinion.controllers;

import com.example.mymusicopinion.dto.EmailChangeRequestDto;
import com.example.mymusicopinion.security.AuthUser;
import com.example.mymusicopinion.security.ClientIpResolver;
import com.example.mymusicopinion.services.EmailVerificationService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users/me/email")
public class UserEmailController {

    private final EmailVerificationService emailVerificationService;
    private final ClientIpResolver clientIpResolver;

    public UserEmailController(EmailVerificationService emailVerificationService, ClientIpResolver clientIpResolver) {
        this.emailVerificationService = emailVerificationService;
        this.clientIpResolver = clientIpResolver;
    }

    // 새 주소로 인증 메일을 보낼 뿐 인증되기 전까지 기존 주소가 유지되므로 202
    @PutMapping
    public ResponseEntity<Void> changeEmail(
            @AuthenticationPrincipal AuthUser authUser,
            @Valid @RequestBody EmailChangeRequestDto requestDto,
            HttpServletRequest request) {
        emailVerificationService.changeEmail(authUser.id(), requestDto.getEmail(), requestDto.getCurrentPassword(),
                clientIpResolver.resolve(request));
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/verification")
    public ResponseEntity<Void> resendVerification(
            @AuthenticationPrincipal AuthUser authUser,
            HttpServletRequest request) {
        emailVerificationService.resend(authUser.id(), clientIpResolver.resolve(request));
        return ResponseEntity.accepted().build();
    }
}
