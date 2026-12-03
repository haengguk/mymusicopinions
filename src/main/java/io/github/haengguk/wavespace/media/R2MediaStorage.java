package io.github.haengguk.wavespace.media;

import io.github.haengguk.wavespace.exceptions.BusinessException;
import io.github.haengguk.wavespace.exceptions.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import software.amazon.awssdk.awscore.exception.AwsServiceException;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

// Cloudflare R2(S3 호환) 구현. SDK 예외 메시지에 요청 정보가 섞일 수 있어 로그에는 상태·오류 코드만 기록
@Slf4j
public class R2MediaStorage implements MediaStorage, AutoCloseable {

    private final S3Client client;
    private final String bucket;

    public R2MediaStorage(S3Client client, String bucket) {
        this.client = client;
        this.bucket = bucket;
    }

    @Override
    public void put(String key, byte[] bytes, String contentType, String cacheControl) {
        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType(contentType)
                .cacheControl(cacheControl)
                .contentLength((long) bytes.length)
                .build();
        try {
            client.putObject(request, RequestBody.fromBytes(bytes));
        } catch (SdkException e) {
            log.warn("R2 업로드 실패: {}", summary(e));
            throw new BusinessException(ErrorCode.EXTERNAL_API_UNAVAILABLE, "사진을 올리지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
        }
    }

    // 남은 객체는 고아 정리 작업이 회수하므로 실패해도 요청은 실패시키지 않음
    @Override
    public void delete(String key) {
        try {
            client.deleteObject(DeleteObjectRequest.builder().bucket(bucket).key(key).build());
        } catch (SdkException e) {
            log.warn("R2 삭제 실패: {}", summary(e));
        }
    }

    @Override
    public void close() {
        client.close();
    }

    private static String summary(SdkException e) {
        if (e instanceof AwsServiceException service && service.awsErrorDetails() != null) {
            return "status=" + service.statusCode() + " code=" + service.awsErrorDetails().errorCode();
        }
        return e.getClass().getSimpleName();
    }
}
