package io.github.haengguk.wavespace.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.util.regex.Pattern;

public class UsernameFormatValidator implements ConstraintValidator<UsernameFormat, String> {

    // 한글은 완성형 음절만 허용. 자모 단독(ㅋㅋ)은 제외
    private static final Pattern USERNAME = Pattern.compile("[가-힣A-Za-z0-9_]{2,20}");

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        return value == null || value.isBlank() || USERNAME.matcher(value).matches();
    }
}
