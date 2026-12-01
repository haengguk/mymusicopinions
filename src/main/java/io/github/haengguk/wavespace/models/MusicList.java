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

// java.util.List와 이름이 겹치지 않도록 클래스는 MusicList, 테이블은 lists
@Entity
@Getter
@NoArgsConstructor
@Table(name = "lists")
public class MusicList {

    public static final int MAX_ITEMS = 100;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 100)
    private String title;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false)
    private boolean ranked;

    @Column(name = "item_count", nullable = false)
    private int itemCount = 0;

    @Column(name = "like_count", nullable = false)
    private int likeCount = 0;

    @Column(name = "comment_count", nullable = false)
    private int commentCount = 0;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = createdAt;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;

    public MusicList(User user, String title, String description, boolean ranked) {
        this.user = user;
        this.title = title;
        this.description = description;
        this.ranked = ranked;
    }

    public boolean isWrittenBy(Long userId) {
        return user != null && userId != null && user.getId().equals(userId);
    }

    // 빈 리스트는 작성자에게만 공개
    public boolean isVisibleTo(Long viewerId) {
        return itemCount > 0 || isWrittenBy(viewerId);
    }

    public void edit(String title, String description, boolean ranked) {
        this.title = title;
        this.description = description;
        this.ranked = ranked;
        touch();
    }

    public void touch() {
        this.updatedAt = LocalDateTime.now();
    }

    public void changeItemCount(int itemCount) {
        this.itemCount = itemCount;
        touch();
    }

    public void markDeleted() {
        this.deletedAt = LocalDateTime.now();
    }

    public void increaseLikeCount() {
        likeCount++;
    }

    public void decreaseLikeCount() {
        likeCount = Math.max(0, likeCount - 1);
    }

    public void increaseCommentCount() {
        commentCount++;
    }

    public void decreaseCommentCount() {
        commentCount = Math.max(0, commentCount - 1);
    }
}
