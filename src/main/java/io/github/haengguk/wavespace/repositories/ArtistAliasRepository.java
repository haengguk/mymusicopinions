package io.github.haengguk.wavespace.repositories;

import io.github.haengguk.wavespace.models.ArtistAlias;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ArtistAliasRepository extends JpaRepository<ArtistAlias, Long> {

    List<ArtistAlias> findByArtistId(Long artistId);
}
