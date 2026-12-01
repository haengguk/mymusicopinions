package com.example.mymusicopinion.services;

import com.example.mymusicopinion.exceptions.BusinessException;
import com.example.mymusicopinion.exceptions.ErrorCode;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.UserRepository;
import org.springframework.stereotype.Component;

// /api/admin/** 경로 권한과 별개로 서비스 계층에서 DB의 현재 역할을 다시 확인
@Component
public class AdminGuard {

    private final UserRepository userRepository;

    public AdminGuard(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public User requireAdmin(Long userId) {
        return userRepository.findById(userId)
                .filter(user -> !user.isWithdrawn())
                .filter(User::isAdmin)
                .orElseThrow(() -> new BusinessException(ErrorCode.FORBIDDEN, "관리자만 사용할 수 있습니다."));
    }
}
