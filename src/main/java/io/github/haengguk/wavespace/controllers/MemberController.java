package io.github.haengguk.wavespace.controllers;

import io.github.haengguk.wavespace.dto.MemberPageResponseDto;
import io.github.haengguk.wavespace.dto.MemberResponseDto;
import io.github.haengguk.wavespace.security.AuthUser;
import io.github.haengguk.wavespace.security.ClientIpResolver;
import io.github.haengguk.wavespace.services.MemberService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// 공개 조회. 로그인했으면 팔로우 여부를 함께 채움
@RestController
@RequestMapping("/api/users")
public class MemberController {

    private static final String DEFAULT_SEARCH_SIZE = "" + MemberService.DEFAULT_SEARCH_SIZE;
    private static final String DEFAULT_PAGE_SIZE = "" + MemberService.DEFAULT_PAGE_SIZE;

    private final MemberService memberService;
    private final ClientIpResolver clientIpResolver;

    public MemberController(MemberService memberService, ClientIpResolver clientIpResolver) {
        this.memberService = memberService;
        this.clientIpResolver = clientIpResolver;
    }

    @GetMapping("/search")
    public ResponseEntity<List<MemberResponseDto>> search(
            @RequestParam(value = "q", required = false) String query,
            @RequestParam(value = "size", defaultValue = DEFAULT_SEARCH_SIZE) int size,
            @AuthenticationPrincipal AuthUser authUser,
            HttpServletRequest request) {
        return ResponseEntity.ok(memberService.search(query, size, viewerId(authUser),
                clientIpResolver.resolve(request)));
    }

    @GetMapping
    public ResponseEntity<MemberPageResponseDto> getMembers(
            @RequestParam(value = "sort", required = false) String sort,
            @RequestParam(value = "q", required = false) String query,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = DEFAULT_PAGE_SIZE) int size,
            @AuthenticationPrincipal AuthUser authUser,
            HttpServletRequest request) {
        return ResponseEntity.ok(memberService.getMembers(sort, query, page, size, viewerId(authUser),
                clientIpResolver.resolve(request)));
    }

    private static Long viewerId(AuthUser authUser) {
        return authUser == null ? null : authUser.id();
    }
}
