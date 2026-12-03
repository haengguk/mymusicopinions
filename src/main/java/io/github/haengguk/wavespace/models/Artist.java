package io.github.haengguk.wavespace.models;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Getter
@Setter
@NoArgsConstructor
@Table(name = "artists", uniqueConstraints = @UniqueConstraint(
        name = "uk_artists_itunes_artist_id", columnNames = "itunes_artist_id"))
public class Artist {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "itunes_artist_id", nullable = false)
    private Long itunesArtistId;

    @Column(nullable = false)
    private String name;

    // 위키데이터 항목. ID가 연결되지 않은 아티스트는 null
    @Column(length = 32)
    private String wikidataId;

    // 위키미디어 공용 파일 이름. 주소는 프론트가 만든다.
    @Column(length = 512)
    private String imageFile;
    @Column(length = 512)
    private String imageAuthor;
    @Column(length = 128)
    private String imageLicense;
    @Column(length = 512)
    private String imageLicenseUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ArtistImageStatus imageStatus = ArtistImageStatus.PENDING;
    private LocalDateTime imageCheckedAt;

    // setlist.fm 조회용. 값과 출처는 함께 비거나 함께 채워짐
    @Setter(AccessLevel.NONE)
    @Column(length = 36)
    private String musicbrainzId;
    @Setter(AccessLevel.NONE)
    @Enumerated(EnumType.STRING)
    @Column(length = 16)
    private MbidSource mbidSource;
    @Setter(AccessLevel.NONE)
    private LocalDateTime mbidCheckedAt;
    // 신보 확인 순회 차례 판단용
    private LocalDateTime releasesCheckedAt;

    public Artist(Long itunesArtistId, String name) {
        this.itunesArtistId = itunesArtistId;
        this.name = name;
    }

    public void applyFoundImage(String wikidataId, String file, String author, String license, String licenseUrl,
            LocalDateTime checkedAt) {
        this.wikidataId = wikidataId;
        this.imageFile = file;
        this.imageAuthor = author;
        this.imageLicense = license;
        this.imageLicenseUrl = licenseUrl;
        this.imageStatus = ArtistImageStatus.FOUND;
        this.imageCheckedAt = checkedAt;
    }

    // mbid가 null이면 연결 해제. 수동 지정 값은 배치가 덮어쓰지 않음
    public void recordMusicbrainzId(String mbid, MbidSource source, LocalDateTime checkedAt) {
        if (mbidSource == MbidSource.MANUAL) {
            return;
        }
        this.musicbrainzId = mbid;
        this.mbidSource = mbid == null ? null : source;
        this.mbidCheckedAt = checkedAt;
    }

    // MusicBrainz를 확인하지 못한 실행. 위키데이터에서 온 값만 위키데이터 결과로 해제
    public void recordMusicbrainzIdMissingOnWikidata(LocalDateTime checkedAt) {
        if (mbidSource == MbidSource.MANUAL) {
            return;
        }
        if (mbidSource == MbidSource.WIKIDATA) {
            this.musicbrainzId = null;
            this.mbidSource = null;
        }
        this.mbidCheckedAt = checkedAt;
    }

    // 사진이 없거나 쓸 수 없는 라이선스일 때. 이전에 찾은 사진 정보는 함께 지운다.
    public void applyNoImage(String wikidataId, LocalDateTime checkedAt) {
        this.wikidataId = wikidataId;
        this.imageFile = null;
        this.imageAuthor = null;
        this.imageLicense = null;
        this.imageLicenseUrl = null;
        this.imageStatus = ArtistImageStatus.NONE;
        this.imageCheckedAt = checkedAt;
    }
}
