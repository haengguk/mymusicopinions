package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.PostRequestDto;
import com.example.mymusicopinion.dto.PostResponseDto;
import com.example.mymusicopinion.exceptions.ForbiddenException;
import com.example.mymusicopinion.exceptions.ResourceNotFoundException;
import com.example.mymusicopinion.models.Post;
import com.example.mymusicopinion.models.PostLike;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.PostLikeRepository;
import com.example.mymusicopinion.repositories.PostRepository;
import com.example.mymusicopinion.repositories.SongRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@org.springframework.transaction.annotation.Transactional(readOnly = true)
public class PostService {

    private final PostRepository postRepository;
    private final SongRepository songRepository;
    private final PostLikeRepository postLikeRepository;

    public PostService(PostRepository postRepository,
            SongRepository songRepository,
            PostLikeRepository postLikeRepository) {
        this.postRepository = postRepository;
        this.songRepository = songRepository;
        this.postLikeRepository = postLikeRepository;
    }

    @org.springframework.transaction.annotation.Transactional
    public void togglePostLike(Long postId, User user) {
        Post post = getPostById(postId);
        java.util.Optional<PostLike> existingLike = postLikeRepository
                .findByUserAndPost(user, post);

        if (existingLike.isPresent()) {
            postLikeRepository.delete(existingLike.get());
            post.setLikeCount(Math.max(0, post.getLikeCount() - 1));
        } else {
            postLikeRepository.save(new PostLike(user, post));
            post.setLikeCount(post.getLikeCount() + 1);
        }
    }

    @org.springframework.transaction.annotation.Transactional
    public Post addPost(PostRequestDto requestDto, User user) {
        Post post = new Post();
        post.setTitle(requestDto.getTitle());
        post.setContent(requestDto.getContent());
        post.setCategory(requestDto.getCategory() != null ? requestDto.getCategory() : "FREE");
        post.setCreatedAt(LocalDateTime.now());
        post.setUser(user);

        // 추천 게시글이면 선택한 곡을 게시글과 연결한다.
        if ("RECOMMEND".equals(post.getCategory()) && requestDto.getItunesTrackId() != null) {
            Song song = songRepository
                    .findByItunesTrackId(requestDto.getItunesTrackId())
                    .orElseGet(() -> {
                        Song newSong = new Song();
                        newSong.setItunesTrackId(requestDto.getItunesTrackId());
                        newSong.setTitle(requestDto.getSongTitle());
                        newSong.setArtist(requestDto.getSongArtist());
                        newSong.setImageUrl(requestDto.getSongImageUrl());
                        return songRepository.save(newSong);
                    });
            post.setSong(song);
        }

        return postRepository.save(post);
    }

    public Page<PostResponseDto> getAllPosts(Pageable pageable) {
        return postRepository.findAll(pageable).map(PostResponseDto::from);
    }

    public Page<PostResponseDto> getPostsByCategory(String category, Pageable pageable) {
        return postRepository.findByCategory(category, pageable)
                .map(PostResponseDto::from);
    }

    public Post getPostById(Long id) {
        return postRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("해당 게시글이 없습니다"));
    }

    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public PostResponseDto getPostResponseDtoById(Long id) {
        Post post = getPostById(id);
        return PostResponseDto.from(post);
    }

    @org.springframework.transaction.annotation.Transactional
    public void deletePostById(Long id, User user) {
        Post post = getPostById(id);
        validateOwner(post, user);
        postRepository.delete(post);
    }

    @org.springframework.transaction.annotation.Transactional
    public Post updatePostById(Long id, PostRequestDto postRequestDto, User user) {
        Post existingPost = postRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("해당 게시글이 없습니다."));

        validateOwner(existingPost, user);

        existingPost.setTitle(postRequestDto.getTitle());
        existingPost.setContent(postRequestDto.getContent());
        return postRepository.save(existingPost);
    }

    private void validateOwner(Post post, User user) {
        if (post.getUser() == null || user == null || !post.getUser().getId().equals(user.getId())) {
            throw new ForbiddenException("게시글 작성자만 수정하거나 삭제할 수 있습니다.");
        }
    }
}
