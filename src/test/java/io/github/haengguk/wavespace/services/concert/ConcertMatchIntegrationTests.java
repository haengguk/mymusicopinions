package io.github.haengguk.wavespace.services.concert;

import io.github.haengguk.wavespace.models.Artist;
import io.github.haengguk.wavespace.models.ArtistAlias;
import io.github.haengguk.wavespace.models.ArtistAliasSource;
import io.github.haengguk.wavespace.models.Concert;
import io.github.haengguk.wavespace.models.ConcertDetails;
import io.github.haengguk.wavespace.models.ConcertListing;
import io.github.haengguk.wavespace.repositories.ArtistAliasRepository;
import io.github.haengguk.wavespace.repositories.ArtistRepository;
import io.github.haengguk.wavespace.repositories.ConcertRepository;
import io.github.haengguk.wavespace.services.catalog.ArtistNames;
import io.github.haengguk.wavespace.services.concert.ConcertMatchService.MatchResult;
import io.github.haengguk.wavespace.support.PostgreSqlIntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

import static org.assertj.core.api.Assertions.assertThat;

@PostgreSqlIntegrationTest
class ConcertMatchIntegrationTests {

    private static final AtomicLong IDS = new AtomicLong(System.nanoTime() % 1_000_000_000L * 1_000 + 900);

    @Autowired
    private ConcertMatchService matchService;
    @Autowired
    private ConcertRepository concertRepository;
    @Autowired
    private ArtistRepository artistRepository;
    @Autowired
    private ArtistAliasRepository aliasRepository;
    @Autowired
    private JdbcTemplate jdbcTemplate;
    @Autowired
    private Clock clock;

    private LocalDate today;

    @BeforeEach
    void setUp() {
        jdbcTemplate.update("delete from concert_artists");
        jdbcTemplate.update("delete from concert_ticket_links");
        jdbcTemplate.update("delete from concerts");
        // 다른 테스트가 남긴 별칭이 매칭에 끼어들지 않도록 비움
        jdbcTemplate.update("delete from artist_aliases");
        today = LocalDate.now(clock);
    }

    @Test
    void 공연명과_출연진으로_연결을_만들고_후보는_따로_표시한다() {
        Artist silicaGel = artist("Silica Gel", "실리카겔");
        Artist gummy = artist("GUMMY");
        alias(gummy, "박지연", ArtistAliasSource.WIKIDATA_ALIAS);
        Concert solo = concert("실리카겔 단독 공연, POWER ANDRE 99", null);
        Concert other = concert("크리스마스 콘서트", "박지연");

        MatchResult result = matchService.matchSince(today.minusDays(90));

        assertThat(result.created()).isEqualTo(2);
        assertThat(links(solo)).containsExactly(Map.of("artist_id", silicaGel.getId(), "status", "CONFIRMED",
                "match_source", "TITLE", "matched_alias", "실리카겔"));
        assertThat(links(other)).containsExactly(Map.of("artist_id", gummy.getId(), "status", "SUGGESTED",
                "match_source", "CAST", "matched_alias", "박지연"));
    }

    @Test
    void 근거가_사라진_자동_연결은_지우고_거절과_수동_연결은_남긴다() {
        Artist silicaGel = artist("Silica Gel", "실리카겔");
        Artist rejected = artist("수상한스테이지");
        Artist manual = artist("손으로 연결한 가수");
        Concert concert = concert("실리카겔 단독 공연 수상한스테이지", null);
        matchService.matchSince(today.minusDays(90));
        jdbcTemplate.update("update concert_artists set status = 'REJECTED' where artist_id = ?", rejected.getId());
        jdbcTemplate.update("""
                insert into concert_artists (concert_id, artist_id, status, match_source, created_at, updated_at)
                values (?, ?, 'CONFIRMED', 'MANUAL', now(), now())
                """, concert.getId(), manual.getId());

        jdbcTemplate.update("delete from artist_aliases where artist_id in (?, ?)", silicaGel.getId(),
                rejected.getId());
        MatchResult result = matchService.matchSince(today.minusDays(90));

        assertThat(result.removed()).isEqualTo(1);
        assertThat(links(concert)).extracting(row -> row.get("artist_id"))
                .containsExactlyInAnyOrder(rejected.getId(), manual.getId());
        assertThat(jdbcTemplate.queryForObject("select status from concert_artists where artist_id = ?",
                String.class, rejected.getId())).isEqualTo("REJECTED");
    }

    @Test
    void 새_별칭이_생기면_후보가_확정으로_바뀐다() {
        Artist gummy = artist("GUMMY");
        alias(gummy, "박지연", ArtistAliasSource.WIKIDATA_ALIAS);
        Concert concert = concert("거미 콘서트", "박지연");
        matchService.matchSince(today.minusDays(90));
        assertThat(links(concert)).extracting(row -> row.get("status")).containsExactly("SUGGESTED");

        alias(gummy, "거미", ArtistAliasSource.WIKIDATA_LABEL);
        MatchResult result = matchService.matchSince(today.minusDays(90));

        assertThat(result.updated()).isEqualTo(1);
        assertThat(links(concert)).extracting(row -> row.get("status")).containsExactly("CONFIRMED");
    }

    @Test
    void 기간이_지난_공연은_다시_맞추지_않는다() {
        artist("Silica Gel", "실리카겔");
        Concert old = concert("실리카겔 단독 공연", null, today.minusDays(200));

        MatchResult result = matchService.matchSince(today.minusDays(90));

        assertThat(result.concerts()).isZero();
        assertThat(links(old)).isEmpty();
    }

    private List<Map<String, Object>> links(Concert concert) {
        return jdbcTemplate.queryForList("""
                select artist_id, status, match_source, matched_alias from concert_artists
                where concert_id = ? order by artist_id
                """, concert.getId());
    }

    private Artist artist(String itunesName, String... labels) {
        long itunesArtistId = IDS.incrementAndGet();
        Artist artist = artistRepository.saveAndFlush(new Artist(itunesArtistId, itunesName));
        alias(artist, itunesName, ArtistAliasSource.ITUNES);
        for (String label : labels) {
            alias(artist, label, ArtistAliasSource.WIKIDATA_LABEL);
        }
        return artist;
    }

    private void alias(Artist artist, String alias, ArtistAliasSource source) {
        aliasRepository.saveAndFlush(new ArtistAlias(artist, alias, ArtistNames.normalize(alias), source));
    }

    private Concert concert(String title, String cast) {
        return concert(title, cast, today.plusDays(10));
    }

    private Concert concert(String title, String cast, LocalDate date) {
        String kopisId = "PF" + IDS.incrementAndGet() % 1_000_000_000L;
        LocalDateTime now = LocalDateTime.now(clock);
        ConcertListing listing = new ConcertListing(title, "대중음악", date, date, "공연장", null, null, false);
        Concert concert = new Concert(kopisId, listing, now);
        concert.applyDetail(listing, null, new ConcertDetails(cast, null, null, null, null, null, null, false, false,
                null, List.of()), now);
        return concertRepository.saveAndFlush(concert);
    }
}
