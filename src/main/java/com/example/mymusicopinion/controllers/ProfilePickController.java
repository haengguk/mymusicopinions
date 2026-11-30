package com.example.mymusicopinion.controllers;

import com.example.mymusicopinion.dto.ProfilePickRequestDto;
import com.example.mymusicopinion.dto.ProfilePickResponseDto;
import com.example.mymusicopinion.security.AuthUser;
import com.example.mymusicopinion.services.ProfilePickService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class ProfilePickController {

    private final ProfilePickService profilePickService;

    public ProfilePickController(ProfilePickService profilePickService) {
        this.profilePickService = profilePickService;
    }

    @GetMapping("/{userId}/picks")
    public ResponseEntity<List<ProfilePickResponseDto>> getPicks(@PathVariable("userId") Long userId) {
        return ResponseEntity.ok(profilePickService.getPicks(userId));
    }

    @PutMapping("/me/picks")
    public ResponseEntity<List<ProfilePickResponseDto>> replacePicks(
            @AuthenticationPrincipal AuthUser authUser,
            @RequestBody List<ProfilePickRequestDto> requests) {
        return ResponseEntity.ok(profilePickService.replacePicks(authUser.id(), requests));
    }
}
