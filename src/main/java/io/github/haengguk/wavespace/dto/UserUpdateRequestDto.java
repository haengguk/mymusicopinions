package io.github.haengguk.wavespace.dto;

import io.github.haengguk.wavespace.validation.PasswordFormat;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class UserUpdateRequestDto {
    private String currentPassword; // 비밀번호를 바꿀 때만 필요

    @PasswordFormat
    private String password; // 입력한 경우에만 변경
    private String bio; // 입력한 경우에만 변경
}
