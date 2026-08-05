package com.example.mymusicopinion.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class UserUpdateRequestDto {
    private String password; // 입력한 경우에만 변경
    private String bio; // 입력한 경우에만 변경
}
