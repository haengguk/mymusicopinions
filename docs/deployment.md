# Wavespace 무료 배포 운영 가이드

이 문서는 Wavespace를 무료 플랜에 배포하고 운영하기 위한 기준 문서다. 현재 목표 구성은
Cloudflare Pages, Render, Neon PostgreSQL이며 실제 배포 전에는 각 서비스의 공식 요금제와
제한을 다시 확인한다.

마지막 검토일: 2026-08-25

## 1. 목표 구성

```text
사용자
  └─ Cloudflare Pages: React 정적 사이트
       └─ Render Free: Spring Boot API
            └─ Neon Free: PostgreSQL
```

- 프론트엔드는 정적 사이트로 제공하므로 절전이나 콜드스타트가 없다.
- 백엔드는 무료 인스턴스가 정지된 뒤 첫 요청에서 다시 시작될 수 있다.
- DB와 백엔드는 가능한 한 가까운 리전을 선택한다.
- Render의 로컬 파일 시스템은 영속 저장소로 사용하지 않는다.
- 사용자 데이터는 Neon PostgreSQL에만 저장하고 별도 백업을 유지한다.

2026-08-25 기준 참고 제한:

| 서비스 | 무료 범위에서 확인할 항목 |
| --- | --- |
| Cloudflare Pages | 월 500회 빌드, 정적 자산 배포 |
| Render Web Service | 512MB RAM, 0.1 CPU, 월 750시간, 15분 유휴 후 절전 |
| Neon | 프로젝트당 0.5GB 저장소, 월 100 CU-hours, 유휴 시 scale-to-zero |

공식 문서:

- <https://developers.cloudflare.com/pages/platform/limits/>
- <https://render.com/docs/free>
- <https://render.com/docs/compute-plans>
- <https://neon.com/pricing>

## 2. 현재 배포 차단 항목

아래 항목을 모두 해결하기 전에는 사용자 데이터가 들어가는 운영 배포를 진행하지 않는다.

- [x] Flyway 의존성과 `V1__baseline_schema.sql` 추가
- [x] 운영 설정을 `spring.jpa.hibernate.ddl-auto=validate`로 변경
- [x] PostgreSQL Testcontainers 통합 테스트 추가
- [x] 빈 DB에서 전체 Flyway 마이그레이션 성공 확인
- [x] 기존 Railway 데이터를 이전하지 않고 신규 빈 PostgreSQL에서 V1부터 시작하도록 결정
- [x] 운영 시드 기본 비활성화 및 누락 시 자동 실행 방지
- [x] 운영 오류 메시지와 스택트레이스 비공개
- [x] CORS 기본값에서 이전 Railway/Vercel 주소 제거
- [x] DB 연결까지 확인하는 readiness 엔드포인트 추가
- [x] 백엔드 전체 테스트 성공
- [x] 프론트엔드 lint 성공
- [x] 프론트엔드 production build 성공
- [x] 기존 H2 런타임 파일의 Git 추적 해제

운영 프로필은 Flyway가 V1부터 스키마를 관리하고 Hibernate는 `ddl-auto=validate`로 검증만 한다.
빈 PostgreSQL에서 V1 적용, checksum 검증과 Hibernate validation을 Testcontainers로 확인했다.

## 3. 필요한 계정과 값

배포 전에 다음 항목을 준비한다.

- GitHub 저장소 접근 권한
- Cloudflare, Render, Neon 계정
- 운영 프론트엔드 주소 또는 사용자 도메인
- 충분히 긴 Base64 형식 JWT 비밀키
- 선택 사항인 YouTube API 키
- 기존 Railway DB가 있다면 읽기 가능한 접속 정보와 최신 백업

실제 비밀값은 저장소, 이 문서, 이슈, 커밋 메시지에 기록하지 않는다.

## 4. 환경 변수

### Render 백엔드

| 변수 | 예시 형식 | 설명 |
| --- | --- | --- |
| `SPRING_PROFILES_ACTIVE` | `prod` | 운영 프로필 |
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://HOST/DB?sslmode=require` | Neon JDBC 주소 |
| `SPRING_DATASOURCE_USERNAME` | 자리표시자 | Neon 사용자 |
| `SPRING_DATASOURCE_PASSWORD` | 자리표시자 | Neon 비밀번호 |
| `JWT_SECRET_KEY` | Base64 문자열 | JWT 서명 키 |
| `YOUTUBE_API_KEY` | 빈 값 허용 | YouTube 검색을 사용할 때만 설정 |
| `APP_CORS_ALLOWED_ORIGIN_PATTERNS` | `https://PROJECT.pages.dev` | 실제 프론트엔드 Origin |
| `APP_SEED_ENABLED` | `false` | 운영 시드 차단 |
| `APP_CATALOG_SYNC_ENABLED` | `false` | Apple 차트 동기화 배치. 켜면 매일 04:00(KST)에 KR·US 인기 곡·앨범을 수집한다 |
| `APP_CATALOG_SYNC_COUNTRIES` | `KR,US` | 차트를 받을 국가. 기본값이면 생략 |
| `APP_CATALOG_SYNC_CHART_LIMIT` | `100` | 차트 하나당 곡·앨범 수(최대 200). 기본값이면 생략 |
| `APP_CATALOG_SYNC_CHART_CRON` | `0 0 4 * * *` | 차트 동기화 시각(Asia/Seoul). 기본값이면 생략 |
| `WIKIMEDIA_USER_AGENT` | `앱이름/버전 (https://SITE_OR_CONTACT) rest-client` 자리표시자 | 아티스트 사진 수집용 User-Agent. 위키미디어 정책상 연락처(사이트 주소 또는 이메일)를 넣고, 비우면 사진 수집을 건너뛴다 |
| `APP_CATALOG_SYNC_ARTIST_IMAGE_CRON` | `0 0 5 * * *` | 아티스트 사진 수집 시각(Asia/Seoul). 기본값이면 생략 |
| `APP_CATALOG_SYNC_REVALIDATE_CRON` | `0 30 4 * * *` | 저장한 곡 재검증 시각(Asia/Seoul). 기본값이면 생략 |
| `APP_CATALOG_SYNC_REVALIDATE_MAX_CALLS` | `10` | 재검증 한 번에 보낼 iTunes 조회 횟수 상한(호출 하나당 최대 50곡). 기본값이면 생략 |
| `JAVA_TOOL_OPTIONS` | `-Xms128m -Xmx320m -XX:MaxMetaspaceSize=128m` | 512MB 인스턴스 메모리 제한 |
| `DB_POOL_MAX_SIZE` | `5` | HikariCP 최대 연결 수 |
| `DB_POOL_MIN_IDLE` | `0` | 유휴 연결 최소 수 |

카탈로그 배치는 인스턴스 안의 `@Scheduled`로 돈다. 무료 인스턴스가 절전 중이면 예약 시각에 실행되지 않고,
인스턴스를 여러 개 띄우면 각각 실행되므로 상시 실행되는 인스턴스 하나에서만 켠다.
배치는 iTunes에 호출 사이 3초 이상 간격을 두고, 호출 제한(429)을 받으면 `Retry-After`를 따르며
없으면 5초부터 두 배씩 늘려 다시 시도한다. 실패한 차트는 기존 값을 그대로 둔다.

재검증은 확인한 지 오래된 곡부터 다시 조회해 정보를 갱신하고, 스토어에 더 없는 곡은 `UNAVAILABLE`로 바꿔
목록·검색·차트에서 숨긴다(리뷰와 좋아요는 그대로 두고, 곡 상세는 이미지와 스토어 링크만 숨긴 채 열린다).
조회 결과가 통째로 비면 일시 장애로 보고 상태를 바꾸지 않는다. 권리자나 Apple 요청으로 내릴 곡은
`songs.catalog_status`를 `REMOVED`로 직접 갱신하며, 재검증은 `REMOVED` 곡을 다시 살리지 않는다.

JWT 키는 로컬에서 다음과 같이 만들 수 있다. 출력값은 비밀 관리 화면에만 등록한다.

```bash
openssl rand -base64 64
```

### Cloudflare Pages 프론트엔드

| 변수 | 값 |
| --- | --- |
| `VITE_API_BASE_URL` | `https://BACKEND.onrender.com/api` |

Vite 환경 변수는 빌드 결과에 포함될 수 있으므로 여기에 비밀값을 넣지 않는다.

## 5. 배포 전 로컬 검증

Java 17과 Node `^20.19.0` 또는 `>=22.12.0`을 사용한다.

```bash
./gradlew clean test
```

```bash
cd frontend
npm ci
npm run lint
npm run build
```

추가 확인:

```bash
git status --short
git ls-files | rg '(^|/)(\.env|data/)|\.(dump|backup)$'
```

두 번째 명령에서 실제 환경 파일, H2 DB, 운영 덤프가 나오면 배포 전에 추적을 해제한다.
`.env.example` 같은 자리표시자 파일은 예외다.

## 6. PostgreSQL과 Flyway 준비

### 새 DB로 시작하는 경우

1. 엔티티와 실제 PostgreSQL 타입을 기준으로 `V1__baseline_schema.sql`을 작성한다.
2. 빈 Testcontainers PostgreSQL에서 V1부터 전체 마이그레이션을 실행한다.
3. Hibernate `validate`가 성공하는지 확인한다.
4. Neon의 빈 DB에 애플리케이션을 한 번 배포해 Flyway 적용을 확인한다.
5. `flyway_schema_history`와 애플리케이션 로그에서 적용 버전을 확인한다.

빈 DB에는 Flyway baseline 명령을 실행하지 않는다. V1이 정상적으로 적용되어야 한다.

### 기존 Railway 데이터를 이전하는 경우

운영 DB 변경 권한을 받기 전까지 아래 작업은 계획과 로컬 복원 검증까지만 수행한다.

1. 애플리케이션 쓰기를 중지할 점검 시간을 정한다.
2. Railway DB의 custom format 전체 덤프와 schema-only 덤프를 각각 만든다.
3. 덤프를 별도의 PostgreSQL에 복원해 테이블 수, 행 수, 제약 조건을 확인한다.
4. 실제 운영 스키마와 정확히 일치하도록 V1을 다듬는다.
5. Neon에 덤프를 복원하고 주요 테이블의 행 수와 무결성을 확인한다.
6. 이미 스키마가 있는 Neon DB에 Flyway `baseline`을 버전 1로 한 번만 실행한다.
7. 애플리케이션을 배포해 이후 마이그레이션과 Hibernate `validate`를 확인한다.

명령 형태 예시:

```bash
pg_dump --format=custom --no-owner --no-acl --file=wavespace.dump "$SOURCE_DATABASE_URL"
pg_dump --schema-only --no-owner --no-acl --file=wavespace-schema.sql "$SOURCE_DATABASE_URL"
pg_restore --clean --if-exists --no-owner --no-acl --dbname="$RESTORE_DATABASE_URL" wavespace.dump
```

URL과 비밀번호를 셸 기록이나 CI 로그에 남기지 않는 방식으로 실행한다. `--clean`은 운영 DB가 아닌
별도 복원 검증 DB에서만 사용한다.

`baseline-on-migrate=true`는 잘못된 DB에 자동 baseline할 위험이 있으므로 상시 설정하지 않는다.

## 7. Render 백엔드 배포

1. GitHub 저장소에서 Web Service를 만든다.
2. 배포 브랜치는 `main`을 사용한다. 현재 작업 브랜치인 `dev`는 검증 후 `main`에 반영한다.
3. Runtime은 Docker, Dockerfile 경로는 저장소 루트의 `Dockerfile`을 사용한다.
4. 무료 인스턴스를 선택하고 4절의 환경 변수를 등록한다.
5. Auto Deploy는 초기 검증이 끝날 때까지 끄고, 안정화 후 필요에 따라 켠다.
6. Render Health Check Path는 `/actuator/health/readiness`로 설정한다.
7. 프로세스 상태만 별도로 확인할 때는 `/actuator/health/liveness`를 사용한다.

배포 로그에서 다음을 확인한다.

- `prod` 프로필 활성화
- Flyway 적용 버전과 checksum 검증
- Hibernate validation 성공
- H2 콘솔과 시드 비활성화
- 메모리 초과 재시작이 없는지 확인

## 8. Cloudflare Pages 배포

1. 동일한 GitHub 저장소를 Pages 프로젝트에 연결한다.
2. Production branch는 `main`으로 설정한다.
3. Root directory는 `frontend`로 설정한다.
4. Build command는 `npm run build`를 사용한다.
5. Build output directory는 `dist`로 설정한다.
6. `VITE_API_BASE_URL`을 Render API 주소로 등록한다.
7. `public/_redirects`가 결과물에 포함되는지 확인해 React Router 새로고침 404를 막는다.
8. Pages 주소가 확정되면 Render의 `APP_CORS_ALLOWED_ORIGIN_PATTERNS`를 정확한 주소로 갱신한다.

미리보기 배포 주소를 CORS에 허용해야 한다면 `https://*.PROJECT.pages.dev`처럼 프로젝트 범위로
제한하고 전체 `https://*` 패턴은 사용하지 않는다.

## 9. 배포 후 점검

브라우저와 API 응답을 모두 확인한다.

- `/` 첫 화면과 직접 URL 새로고침
- 회원가입, 로그인, 로그아웃과 만료 토큰 처리
- 음악 및 아티스트 검색
- 곡 상세와 공개 리뷰 조회
- 리뷰 작성·수정·삭제와 작성자 외 차단
- 게시글 작성·수정·삭제, 댓글 관리와 작성자 외 차단
- 곡·리뷰·게시글·댓글 좋아요 및 즐겨찾기
- 마이페이지 정보 수정과 활동 목록
- 인증 없이 공개 GET 접근, 인증 없이 변경 API 접근 차단
- Render 절전 후 첫 요청에서 프론트가 오류 대신 대기 상태를 보여주는지 확인
- 로그에 JWT, DB URL, 비밀번호와 스택트레이스가 노출되지 않는지 확인

동시 좋아요는 PostgreSQL 통합 테스트로 별도 확인한다. 화면에서 몇 번 눌러 보는 것으로
동시성 검증을 대신하지 않는다.

## 10. 롤백과 장애 대응

- 애플리케이션 문제는 Render의 직전 정상 이미지로 되돌린다.
- 프론트엔드는 Cloudflare Pages의 직전 정상 배포로 되돌린다.
- 적용된 Flyway 파일은 수정하거나 삭제하지 않는다. 스키마 문제는 새 버전의 forward-fix로 해결한다.
- 파괴적 변경은 컬럼 추가, 이중 기록, 데이터 보정, 읽기 전환, 제거 순서로 나눠 배포한다.
- 데이터 손상이나 유실은 검증된 백업에서 별도 DB로 먼저 복원한 뒤 복구 범위를 결정한다.
- 장애 중에도 `flyway clean`, 임의 테이블 삭제, 검증되지 않은 덤프 덮어쓰기는 실행하지 않는다.

## 11. 배포 완료 기록

배포가 끝나면 다음 내용을 작업 결과나 릴리스 노트에 남긴다. 비밀값은 제외한다.

- 프론트엔드와 백엔드 공개 주소
- 배포한 Git 커밋과 브랜치
- 적용된 Flyway 최종 버전
- 백업 시각과 복원 검증 여부
- 실행한 테스트와 스모크 테스트 결과
- 알려진 무료 플랜 제한과 남은 작업
- 문제가 생겼을 때 사용할 직전 정상 배포 식별자
