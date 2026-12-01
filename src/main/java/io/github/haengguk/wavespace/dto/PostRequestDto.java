package io.github.haengguk.wavespace.dto;

import io.github.haengguk.wavespace.models.PostCategory;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PostRequestDto {

    @NotBlank(message = "제목을 입력해주세요.")
    private String title;

    @NotBlank(message = "내용을 입력해주세요.")
    private String content;

    private PostCategory category; // 비어 있으면 FREE로 저장

    // 추천 게시글에 첨부할 곡 정보
    private Long songId; // 이미 저장된 곡이면 사용하는 내부 ID
    private Long itunesTrackId; // 검색 결과에서 받은 iTunes 곡 ID
    private String songTitle;
    private String songArtist;
    private String songImageUrl;
    private String previewUrl;
}
