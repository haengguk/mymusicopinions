package io.github.haengguk.wavespace.services;

import io.github.haengguk.wavespace.models.PreferredGenre;
import io.github.haengguk.wavespace.models.ReviewTargetType;

// 캐시 키. year와 decade는 같은 범위면 같은 키가 되도록 연도 범위로 바꿔 담음. 연도 필터가 없으면 둘 다 null
record RankingCondition(ReviewTargetType type, Integer yearFrom, Integer yearTo, PreferredGenre genre) {
}
