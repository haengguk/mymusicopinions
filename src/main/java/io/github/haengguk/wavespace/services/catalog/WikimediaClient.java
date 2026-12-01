package io.github.haengguk.wavespace.services.catalog;

import io.github.haengguk.wavespace.config.WikimediaProperties;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.HtmlUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

// 위키데이터와 위키미디어 공용의 일반 API 클라이언트. 이름으로는 찾지 않고 Apple Music 아티스트 ID(P2850)로만 찾는다.
// HTTP 오류는 호출 제한 처리를 위해 감싸지 않고 그대로 던진다.
@Component
public class WikimediaClient {

    static final String WIKIDATA_API = "https://www.wikidata.org/w/api.php";
    static final String COMMONS_API = "https://commons.wikimedia.org/w/api.php";
    private static final int MAX_SEARCH_RESULTS = 2;
    private static final int MAX_AUTHOR_LENGTH = 255;

    // 공용 파일의 작성자와 라이선스. 허용 여부는 호출한 쪽이 ImageLicensePolicy로 판단한다.
    public record CommonsFile(String fileName, String author, String licenseName, String licenseUrl) {
    }

    private final RestClient restClient;

    public WikimediaClient(RestClient.Builder builder, WikimediaProperties properties) {
        RestClient.Builder configured = builder;
        if (properties.configured()) {
            configured = configured.defaultHeader(HttpHeaders.USER_AGENT, properties.userAgent());
        }
        this.restClient = configured.build();
    }

    // 같은 ID를 가진 항목이 정확히 하나일 때만 돌려준다. 없거나 둘 이상이면 비어 있다.
    public Optional<String> findItemByAppleMusicArtistId(long artistId) {
        JsonNode body = get(WIKIDATA_API + "?action=query&list=search&srsearch={query}&srlimit="
                + MAX_SEARCH_RESULTS + "&format=json&formatversion=2", "haswbstatement:P2850=" + artistId);
        List<String> items = new ArrayList<>();
        for (JsonNode hit : body.path("query").path("search")) {
            String title = hit.path("title").asText("");
            if (title.matches("Q\\d+")) {
                items.add(title);
            }
        }
        return items.size() == 1 ? Optional.of(items.get(0)) : Optional.empty();
    }

    // 사진 속성(P18)의 공용 파일 이름. 폐기된 값은 건너뛰고 선호 순위 값을 먼저 쓴다.
    public Optional<String> findImageFileName(String wikidataId) {
        JsonNode body = get(WIKIDATA_API + "?action=wbgetclaims&entity={entity}&property=P18&format=json",
                wikidataId);
        String normal = null;
        for (JsonNode claim : body.path("claims").path("P18")) {
            String rank = claim.path("rank").asText("normal");
            JsonNode snak = claim.path("mainsnak");
            String value = snak.path("datavalue").path("value").asText("");
            if ("deprecated".equals(rank) || !"value".equals(snak.path("snaktype").asText("")) || value.isBlank()) {
                continue;
            }
            if ("preferred".equals(rank)) {
                return Optional.of(value);
            }
            if (normal == null) {
                normal = value;
            }
        }
        return Optional.ofNullable(normal);
    }

    public Optional<CommonsFile> findFileLicense(String fileName) {
        JsonNode body = get(COMMONS_API + "?action=query&prop=imageinfo&iiprop=extmetadata"
                + "&iiextmetadatafilter=LicenseShortName|LicenseUrl|Artist&titles={title}"
                + "&format=json&formatversion=2", "File:" + fileName);
        for (JsonNode page : body.path("query").path("pages")) {
            if (page.path("missing").asBoolean(false)) {
                continue;
            }
            JsonNode metadata = page.path("imageinfo").path(0).path("extmetadata");
            if (metadata.isMissingNode()) {
                continue;
            }
            return Optional.of(new CommonsFile(
                    fileName,
                    plainText(metadata.path("Artist").path("value").asText("")),
                    metadata.path("LicenseShortName").path("value").asText(""),
                    metadata.path("LicenseUrl").path("value").asText("")));
        }
        return Optional.empty();
    }

    private JsonNode get(String uriTemplate, String variable) {
        JsonNode body = restClient.get().uri(uriTemplate, variable).retrieve().body(JsonNode.class);
        if (body == null) {
            throw new IllegalStateException("위키미디어 응답이 비어 있습니다.");
        }
        // MediaWiki는 오류도 200으로 돌려주므로 본문의 error를 확인한다.
        if (body.has("error")) {
            throw new IllegalStateException("위키미디어 API 오류: " + body.path("error").path("code").asText("unknown"));
        }
        return body;
    }

    // 작성자 값은 HTML이므로 태그를 떼고 공백을 정리한다.
    static String plainText(String html) {
        String text = HtmlUtils.htmlUnescape(html.replaceAll("<[^>]*>", " ")).replaceAll("\\s+", " ").trim();
        return text.length() > MAX_AUTHOR_LENGTH ? text.substring(0, MAX_AUTHOR_LENGTH) : text;
    }
}
