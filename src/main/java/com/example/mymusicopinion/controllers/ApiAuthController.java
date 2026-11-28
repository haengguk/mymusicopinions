package com.example.mymusicopinion.controllers;

import com.example.mymusicopinion.config.JwtUtil;
import com.example.mymusicopinion.dto.LoginRequestDto;
import com.example.mymusicopinion.dto.LoginResponseDto;
import com.example.mymusicopinion.dto.SignupRequestDto;
import com.example.mymusicopinion.dto.SignupResponseDto;
import com.example.mymusicopinion.services.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class ApiAuthController {

    private final UserService userService;

    public ApiAuthController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping("/signup")
    public ResponseEntity<SignupResponseDto> signup(@Valid @RequestBody SignupRequestDto signupRequestDto) {
        userService.signup(signupRequestDto);
        return ResponseEntity.status(HttpStatus.CREATED).body(new SignupResponseDto(signupRequestDto.getUsername()));
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponseDto> login(@Valid @RequestBody LoginRequestDto loginRequestDto) {
        String token = userService.login(loginRequestDto);
        return ResponseEntity.ok(LoginResponseDto.bearer(token, JwtUtil.TOKEN_TTL_SECONDS));
    }
}
