package io.github.haengguk.wavespace.models;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

// 공연과 아티스트 연결. 화면에는 CONFIRMED만 노출
@Entity
@Getter
@NoArgsConstructor
@Table(name = "concert_artists", uniqueConstraints = @UniqueConstraint(
        name = "uk_concert_artists_pair", columnNames = {"concert_id", "artist_id"}))
public class ConcertArtist {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "concert_id", nullable = false)
    private Concert concert;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "artist_id", nullable = false)
    private Artist artist;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ConcertArtistStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private ConcertMatchSource matchSource;

    @Column(length = 200)
    private String matchedAlias;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(nullable = false)
    private LocalDateTime updatedAt = createdAt;

    public ConcertArtist(Concert concert, Artist artist, ConcertArtistStatus status, ConcertMatchSource matchSource,
            String matchedAlias) {
        this.concert = concert;
        this.artist = artist;
        this.status = status;
        this.matchSource = matchSource;
        this.matchedAlias = matchedAlias;
    }
}
