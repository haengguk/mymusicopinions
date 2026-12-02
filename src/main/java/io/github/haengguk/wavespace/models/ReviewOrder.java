package io.github.haengguk.wavespace.models;

import java.util.Arrays;
import java.util.Optional;

// 리뷰 둘러보기 정렬. 주소에 쓰는 값은 소문자 코드
public enum ReviewOrder {
    POPULAR("popular"),
    WEEK("week"),
    LATEST("latest"),
    OLDEST("oldest"),
    HIGHEST("highest"),
    LOWEST("lowest");

    private final String code;

    ReviewOrder(String code) {
        this.code = code;
    }

    public String getCode() {
        return code;
    }

    public static Optional<ReviewOrder> findByCode(String code) {
        return Arrays.stream(values()).filter(order -> order.code.equals(code)).findFirst();
    }
}
