package io.github.haengguk.wavespace.models;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

// 곡과 앨범 중 정확히 하나만 채움(DB의 ck_listen_later_target). 이전 이름은 favorites(보관함)
@Entity
@Getter
@NoArgsConstructor
@Table(name = "listen_later")
public class ListenLater {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "song_id")
    private Song song;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "album_id")
    private Album album;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    private ListenLater(User user, Song song, Album album) {
        this.user = user;
        this.song = song;
        this.album = album;
    }

    public static ListenLater ofSong(User user, Song song) {
        return new ListenLater(user, song, null);
    }

    public static ListenLater ofAlbum(User user, Album album) {
        return new ListenLater(user, null, album);
    }
}
