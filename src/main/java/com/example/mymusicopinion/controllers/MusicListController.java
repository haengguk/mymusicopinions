package com.example.mymusicopinion.controllers;

import com.example.mymusicopinion.dto.MusicListDetailResponseDto;
import com.example.mymusicopinion.dto.MusicListItemRequestDto;
import com.example.mymusicopinion.dto.MusicListItemResponseDto;
import com.example.mymusicopinion.dto.MusicListItemUpdateRequestDto;
import com.example.mymusicopinion.dto.MusicListLikeResponseDto;
import com.example.mymusicopinion.dto.MusicListRequestDto;
import com.example.mymusicopinion.dto.MusicListSummaryResponseDto;
import com.example.mymusicopinion.dto.MyMusicListResponseDto;
import com.example.mymusicopinion.models.ReviewTargetType;
import com.example.mymusicopinion.security.AuthUser;
import com.example.mymusicopinion.services.MusicListItemService;
import com.example.mymusicopinion.services.MusicListService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class MusicListController {

    private static final String DEFAULT_PAGE_SIZE = "" + MusicListService.DEFAULT_PAGE_SIZE;
    private static final String DEFAULT_RELATED_SIZE = "" + MusicListService.DEFAULT_RELATED_SIZE;

    private final MusicListService musicListService;
    private final MusicListItemService musicListItemService;

    public MusicListController(MusicListService musicListService, MusicListItemService musicListItemService) {
        this.musicListService = musicListService;
        this.musicListItemService = musicListItemService;
    }

    @GetMapping("/api/lists")
    public ResponseEntity<Page<MusicListSummaryResponseDto>> getLists(
            @RequestParam(value = "sort", defaultValue = "popular") String sort,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = DEFAULT_PAGE_SIZE) int size) {
        return ResponseEntity.ok(musicListService.getPublicLists(sort, page, size));
    }

    @GetMapping("/api/lists/{listId}")
    public ResponseEntity<MusicListDetailResponseDto> getList(
            @PathVariable("listId") Long listId,
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(musicListService.getDetail(listId, viewerIdOf(authUser)));
    }

    @PostMapping("/api/lists")
    public ResponseEntity<MusicListDetailResponseDto> createList(
            @Valid @RequestBody MusicListRequestDto request,
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.status(HttpStatus.CREATED).body(musicListService.create(authUser.id(), request));
    }

    @PutMapping("/api/lists/{listId}")
    public ResponseEntity<MusicListDetailResponseDto> updateList(
            @PathVariable("listId") Long listId,
            @Valid @RequestBody MusicListRequestDto request,
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(musicListService.update(listId, authUser.id(), request));
    }

    @DeleteMapping("/api/lists/{listId}")
    public ResponseEntity<Void> deleteList(
            @PathVariable("listId") Long listId,
            @AuthenticationPrincipal AuthUser authUser) {
        musicListService.delete(listId, authUser.id());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/lists/{listId}/items")
    public ResponseEntity<MusicListItemResponseDto> addItem(
            @PathVariable("listId") Long listId,
            @RequestBody MusicListItemRequestDto request,
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(musicListItemService.addItem(listId, authUser.id(), request));
    }

    @PutMapping("/api/lists/{listId}/items")
    public ResponseEntity<List<MusicListItemResponseDto>> replaceItems(
            @PathVariable("listId") Long listId,
            @RequestBody List<MusicListItemUpdateRequestDto> requests,
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(musicListService.replaceItems(listId, authUser.id(), requests));
    }

    @PostMapping("/api/lists/{listId}/like")
    public ResponseEntity<MusicListLikeResponseDto> toggleLike(
            @PathVariable("listId") Long listId,
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(musicListService.toggleLike(listId, authUser.id()));
    }

    @GetMapping("/api/users/{userId}/lists")
    public ResponseEntity<Page<MusicListSummaryResponseDto>> getUserLists(
            @PathVariable("userId") Long userId,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = DEFAULT_PAGE_SIZE) int size,
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(musicListService.getUserLists(userId, viewerIdOf(authUser), page, size));
    }

    @GetMapping("/api/users/me/lists")
    public ResponseEntity<List<MyMusicListResponseDto>> getMyLists(
            @RequestParam(value = "type", required = false) ReviewTargetType type,
            @RequestParam(value = "itunesId", required = false) Long itunesId,
            @AuthenticationPrincipal AuthUser authUser) {
        return ResponseEntity.ok(musicListService.getMyLists(authUser.id(), type, itunesId));
    }

    @GetMapping("/api/songs/{songId}/lists")
    public ResponseEntity<List<MusicListSummaryResponseDto>> getListsBySong(
            @PathVariable("songId") Long songId,
            @RequestParam(value = "size", defaultValue = DEFAULT_RELATED_SIZE) int size) {
        return ResponseEntity.ok(musicListService.getListsBySong(songId, size));
    }

    @GetMapping("/api/albums/{itunesCollectionId}/lists")
    public ResponseEntity<List<MusicListSummaryResponseDto>> getListsByAlbum(
            @PathVariable("itunesCollectionId") Long itunesCollectionId,
            @RequestParam(value = "size", defaultValue = DEFAULT_RELATED_SIZE) int size) {
        return ResponseEntity.ok(musicListService.getListsByAlbum(itunesCollectionId, size));
    }

    private Long viewerIdOf(AuthUser authUser) {
        return authUser == null ? null : authUser.id();
    }
}
