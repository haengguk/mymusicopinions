package com.example.mymusicopinion.models;

import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.Set;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(name = "users")
public class User {

    public static final String WITHDRAWN_DISPLAY_NAME = "탈퇴한 사용자";
    private static final String WITHDRAWN_USERNAME_PREFIX = "deleted-";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String username;

    @Column(nullable = false)
    private String password;

    @Column
    private String bio;

    private LocalDateTime deletedAt;

    private LocalDateTime onboardedAt;

    @ElementCollection
    @Enumerated(EnumType.STRING)
    @CollectionTable(name = "user_preferred_genres", joinColumns = @JoinColumn(name = "user_id"))
    @Column(name = "genre", nullable = false, length = 30)
    @Setter(AccessLevel.NONE)
    private Set<PreferredGenre> preferredGenres = EnumSet.noneOf(PreferredGenre.class);

    public User(String username, String password) {
        this.username = username;
        this.password = password;
    }

    public boolean isOnboardingCompleted() {
        return onboardedAt != null;
    }

    // 이미 완료한 사용자는 완료 시각을 유지한다.
    public void completeOnboarding() {
        if (onboardedAt == null) {
            onboardedAt = LocalDateTime.now();
        }
    }

    public void replacePreferredGenres(Set<PreferredGenre> genres) {
        preferredGenres.clear();
        preferredGenres.addAll(genres);
    }

    public boolean isWithdrawn() {
        return deletedAt != null;
    }

    // 작성한 글에 아이디 대신 표시되는 이름
    public String getDisplayName() {
        return isWithdrawn() ? WITHDRAWN_DISPLAY_NAME : username;
    }

    // 같은 아이디 재가입을 위한 아이디 변경과 로그인 불가 비밀번호로 교체
    public void withdraw(String unusableEncodedPassword) {
        this.deletedAt = LocalDateTime.now();
        this.username = WITHDRAWN_USERNAME_PREFIX + id;
        this.password = unusableEncodedPassword;
        this.bio = null;
        this.preferredGenres.clear();
    }
}
