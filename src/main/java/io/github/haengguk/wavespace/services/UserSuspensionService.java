package io.github.haengguk.wavespace.services;

import io.github.haengguk.wavespace.dto.SuspensionRequestDto;
import io.github.haengguk.wavespace.dto.SuspensionResponseDto;
import io.github.haengguk.wavespace.exceptions.BusinessException;
import io.github.haengguk.wavespace.exceptions.ErrorCode;
import io.github.haengguk.wavespace.models.User;
import io.github.haengguk.wavespace.repositories.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Set;

@Service
public class UserSuspensionService {

    private static final Set<Integer> ALLOWED_DAYS = Set.of(7, 30);

    private final UserRepository userRepository;
    private final RefreshTokenService refreshTokenService;
    private final AdminGuard adminGuard;
    private final Clock clock;

    public UserSuspensionService(
            UserRepository userRepository,
            RefreshTokenService refreshTokenService,
            AdminGuard adminGuard,
            Clock clock) {
        this.userRepository = userRepository;
        this.refreshTokenService = refreshTokenService;
        this.adminGuard = adminGuard;
        this.clock = clock;
    }

    @Transactional
    public SuspensionResponseDto suspend(Long adminId, Long userId, SuspensionRequestDto request) {
        User admin = adminGuard.requireAdmin(adminId);
        User target = suspendBy(admin, userId, request);
        return new SuspensionResponseDto(target.getId(), target.getSuspendedUntil(), target.getSuspensionReason());
    }

    // 신고 처리와 같은 트랜잭션에서도 호출. 관리자 확인은 호출한 쪽에서 끝낸 상태
    @Transactional
    public User suspendBy(User admin, Long userId, SuspensionRequestDto request) {
        LocalDateTime until = untilOf(request.days());
        User target = userRepository.findByIdForUpdate(userId)
                .filter(user -> !user.isWithdrawn())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "사용자를 찾을 수 없습니다."));
        if (target.getId().equals(admin.getId())) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "자기 자신은 정지할 수 없습니다.");
        }
        if (target.isAdmin()) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "관리자 계정은 정지할 수 없습니다.");
        }

        target.suspend(until, request.reason().strip());
        // 남은 리프레시 토큰으로 새 액세스 토큰을 받지 못하도록 전체 폐기. 액세스 토큰은 필터가 정지 여부로 거름
        refreshTokenService.revokeAll(target.getId());
        return target;
    }

    @Transactional
    public void lift(Long adminId, Long userId) {
        adminGuard.requireAdmin(adminId);
        userRepository.findByIdForUpdate(userId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "사용자를 찾을 수 없습니다."))
                .liftSuspension();
    }

    private LocalDateTime untilOf(Integer days) {
        if (days == null) {
            return User.INDEFINITE_SUSPENSION;
        }
        if (!ALLOWED_DAYS.contains(days)) {
            throw new BusinessException(ErrorCode.BAD_REQUEST, "정지 기간은 7일, 30일, 무기한 중에서 선택해주세요.");
        }
        // 컬럼 정밀도(마이크로초)에 맞춰 응답 값과 저장 값을 같게 유지
        return LocalDateTime.now(clock).plusDays(days).truncatedTo(ChronoUnit.MICROS);
    }
}
