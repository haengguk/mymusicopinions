package io.github.haengguk.wavespace.services;

import io.github.haengguk.wavespace.dto.OgPreviewResponseDto;
import io.github.haengguk.wavespace.exceptions.BusinessException;
import io.github.haengguk.wavespace.exceptions.ErrorCode;
import io.github.haengguk.wavespace.security.RateLimitRule;
import io.github.haengguk.wavespace.security.RateLimiter;
import org.springframework.stereotype.Service;

import java.util.Set;

// 횟수 제한은 캐시 앞에서 확인. 캐시된 응답도 같은 한도로 셈
@Service
public class OgPreviewService {

    static final Set<String> KINDS = Set.of("songs", "albums", "lists", "reviews", "users", "artists");
    // 캐시 키가 되므로 아티스트 이름 길이를 제한
    static final int MAX_ID_LENGTH = 200;
    private static final String NOT_FOUND_MESSAGE = "미리보기 대상을 찾을 수 없습니다.";

    private final RateLimiter rateLimiter;
    private final OgPreviewLoader loader;

    public OgPreviewService(RateLimiter rateLimiter, OgPreviewLoader loader) {
        this.rateLimiter = rateLimiter;
        this.loader = loader;
    }

    public OgPreviewResponseDto preview(String kind, String id, String clientIp) {
        rateLimiter.consume(RateLimitRule.OG_PREVIEW_IP, clientIp);
        if (!KINDS.contains(kind) || id == null || id.isBlank() || id.length() > MAX_ID_LENGTH) {
            throw new BusinessException(ErrorCode.NOT_FOUND, NOT_FOUND_MESSAGE);
        }
        return loader.load(kind, id);
    }
}
