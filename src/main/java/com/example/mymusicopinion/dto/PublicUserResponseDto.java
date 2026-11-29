package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.models.User;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

// 다른 사용자에게 공개해도 되는 값만 담는다.
@Getter
@Setter
@NoArgsConstructor
public class PublicUserResponseDto {
    private Long id;
    private String username;
    private String bio;
    private long reviewCount;
    private long postCount;

    public static PublicUserResponseDto of(User user, long reviewCount, long postCount) {
        PublicUserResponseDto dto = new PublicUserResponseDto();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setBio(user.getBio() != null ? user.getBio() : "");
        dto.setReviewCount(reviewCount);
        dto.setPostCount(postCount);
        return dto;
    }
}
