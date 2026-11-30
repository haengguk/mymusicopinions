package com.example.mymusicopinion.controllers;

import com.example.mymusicopinion.dto.ArtistProfileResponseDto;
import com.example.mymusicopinion.dto.ArtistStatsResponseDto;
import com.example.mymusicopinion.dto.ItunesResponseDto;
import com.example.mymusicopinion.dto.SongResponseDto;
import com.example.mymusicopinion.services.MusicSearchService;
import com.example.mymusicopinion.services.SongService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/artists")
public class ArtistController {

    private final MusicSearchService musicSearchService;
    private final SongService songService;

    public ArtistController(MusicSearchService musicSearchService, SongService songService) {
        this.musicSearchService = musicSearchService;
        this.songService = songService;
    }

    @GetMapping("/{artistName}/profile")
    public ResponseEntity<ArtistProfileResponseDto> getArtistProfile(
            @PathVariable("artistName") String artistName,
            @RequestParam(name = "artistId", required = false) Long artistId) {
        return ResponseEntity.ok(musicSearchService.getArtistProfile(artistName, artistId));
    }

    @GetMapping("/{artistName}/albums")
    public ResponseEntity<List<ItunesResponseDto.ItunesResultDto>> getArtistAlbums(
            @PathVariable("artistName") String artistName) {
        List<ItunesResponseDto.ItunesResultDto> albums = musicSearchService.getArtistAlbums(artistName);
        return ResponseEntity.ok(albums);
    }

    @GetMapping("/{artistName}/top-tracks")
    public ResponseEntity<List<SongResponseDto>> getArtistTopTracks(@PathVariable("artistName") String artistName) {
        return ResponseEntity.ok(songService.getTopTracksByArtist(artistName));
    }

    @GetMapping("/{artistName}/stats")
    public ResponseEntity<ArtistStatsResponseDto> getArtistStats(@PathVariable("artistName") String artistName) {
        return ResponseEntity.ok(songService.getArtistStats(artistName));
    }
}
