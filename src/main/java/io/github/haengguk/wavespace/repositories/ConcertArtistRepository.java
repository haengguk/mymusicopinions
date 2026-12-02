package io.github.haengguk.wavespace.repositories;

import io.github.haengguk.wavespace.models.ConcertArtist;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface ConcertArtistRepository extends JpaRepository<ConcertArtist, Long> {

    List<ConcertArtist> findByConcertIdIn(Collection<Long> concertIds);
}
