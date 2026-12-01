package com.example.mymusicopinion.dto;

import com.example.mymusicopinion.validation.PasswordFormat;
import com.example.mymusicopinion.validation.UsernameFormat;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SignupRequestDto {

    @NotBlank(message = "아이디는 필수 입력 값입니다.")
    @UsernameFormat
    private String username;

    @NotBlank(message = "비밀번호는 필수 입력 값입니다.")
    @PasswordFormat
    private String password;

}
