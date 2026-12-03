package io.github.haengguk.wavespace.media;

public interface MediaStorage {

    void put(String key, byte[] bytes, String contentType, String cacheControl);

    // 실패는 경고 로그만 남기고 예외를 던지지 않음
    void delete(String key);
}
