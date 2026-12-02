package io.github.haengguk.wavespace.models;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

// KOPIS 공연. 안내 문장(가격·시간·출연진)은 원문 그대로 보관
@Entity
@Getter
@NoArgsConstructor
@Table(name = "concerts")
public class Concert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 16)
    private String kopisId;

    @Column(nullable = false, length = 300)
    private String title;

    @Column(nullable = false, length = 32)
    private String genreName;

    @Column(nullable = false)
    private LocalDate startDate;

    @Column(nullable = false)
    private LocalDate endDate;

    @Column(nullable = false)
    private boolean openRun;

    // KOPIS visit 값(내한 공연)
    @Column(nullable = false)
    private boolean foreignTour;

    @Column(nullable = false)
    private boolean festival;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "venue_id")
    private ConcertVenue venue;

    @Column(nullable = false, length = 200)
    private String venueName;

    @Column(length = 32)
    private String area;

    // KOPIS 주소를 https로 바꾼 값. 자체 복사와 변형 금지
    @Column(length = 512)
    private String posterUrl;

    @Column(length = 1000)
    private String castText;

    @Column(length = 1000)
    private String crewText;

    @Column(length = 64)
    private String runtime;

    @Column(length = 64)
    private String ageLimit;

    @Column(length = 1000)
    private String priceText;

    @Column(length = 1000)
    private String scheduleText;

    @Column(length = 500)
    private String producerText;

    private LocalDateTime kopisUpdatedAt;

    private LocalDateTime detailFetchedAt;

    @ElementCollection
    @CollectionTable(name = "concert_ticket_links", joinColumns = @JoinColumn(name = "concert_id"))
    @OrderColumn(name = "position")
    private List<ConcertTicketLink> ticketLinks = new ArrayList<>();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private CatalogStatus catalogStatus = CatalogStatus.ACTIVE;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(nullable = false)
    private LocalDateTime updatedAt = createdAt;

    public Concert(String kopisId, String title, String genreName, LocalDate startDate, LocalDate endDate,
            String venueName) {
        this.kopisId = kopisId;
        this.title = title;
        this.genreName = genreName;
        this.startDate = startDate;
        this.endDate = endDate;
        this.venueName = venueName;
    }
}
