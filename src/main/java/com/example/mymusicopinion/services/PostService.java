package com.example.mymusicopinion.services;

import com.example.mymusicopinion.dto.PostRequestDto;
import com.example.mymusicopinion.dto.PostResponseDto;
import com.example.mymusicopinion.exceptions.BusinessException;
import com.example.mymusicopinion.exceptions.ErrorCode;
import com.example.mymusicopinion.models.PostCategory;
import com.example.mymusicopinion.models.Post;
import com.example.mymusicopinion.models.PostLike;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.PostLikeRepository;
import com.example.mymusicopinion.repositories.PostRepository;
import com.example.mymusicopinion.repositories.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
public class PostService {

    private final PostRepository postRepository;
    private final SongService songService;
    private final PostLikeRepository postLikeRepository;
    private final UserRepository userRepository;
    private final TransactionTemplate transactionTemplate;

    public PostService(PostRepository postRepository,
            SongService songService,
            PostLikeRepository postLikeRepository,
            UserRepository userRepository,
            TransactionTemplate transactionTemplate) {
        this.postRepository = postRepository;
        this.songService = songService;
        this.postLikeRepository = postLikeRepository;
        this.userRepository = userRepository;
        this.transactionTemplate = transactionTemplate;
    }

    @Transactional
    public void togglePostLike(Long postId, Long userId) {
        User user = userRepository.getReferenceById(userId);
        Post post = postRepository.findByIdForUpdate(postId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 게시글이 없습니다"));
        Optional<PostLike> existingLike = postLikeRepository
                .findByUserAndPost(user, post);

        if (existingLike.isPresent()) {
            postLikeRepository.delete(existingLike.get());
            post.decreaseLikeCount();
        } else {
            postLikeRepository.save(new PostLike(user, post));
            post.increaseLikeCount();
        }
    }

    // 곡 조회·생성(외부 호출 포함)은 트랜잭션 밖에서 끝내고, 게시글 저장만 하나의 트랜잭션으로 묶는다.
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public PostResponseDto addPost(PostRequestDto requestDto, Long userId) {
        PostCategory category = requestDto.getCategory() != null ? requestDto.getCategory() : PostCategory.FREE;

        // 추천 게시글이면 선택한 곡을 게시글과 연결한다.
        Song song = null;
        if (category == PostCategory.RECOMMEND && requestDto.getItunesTrackId() != null) {
            song = songService.findOrCreate(requestDto.getItunesTrackId());
        }

        Song attachedSong = song;
        return transactionTemplate.execute(status -> savePost(requestDto, category, attachedSong, userId));
    }

    // 사용자 참조는 응답 변환 때 작성자 이름을 읽을 수 있도록 저장과 같은 트랜잭션 안에서 만든다.
    private PostResponseDto savePost(PostRequestDto requestDto, PostCategory category, Song song, Long userId) {
        Post post = new Post();
        post.setTitle(requestDto.getTitle());
        post.setContent(requestDto.getContent());
        post.setCategory(category);
        post.setCreatedAt(LocalDateTime.now());
        post.setUser(userRepository.getReferenceById(userId));
        post.setSong(song);

        return PostResponseDto.from(postRepository.save(post));
    }

    public Page<PostResponseDto> getAllPosts(Pageable pageable) {
        return postRepository.findByDeletedAtIsNull(pageable).map(PostResponseDto::from);
    }

    public Page<PostResponseDto> getPostsByCategory(PostCategory category, Pageable pageable) {
        return postRepository.findByCategoryAndDeletedAtIsNull(category, pageable)
                .map(PostResponseDto::from);
    }

    private Post getPostById(Long id) {
        return postRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 게시글이 없습니다"));
    }

    @Transactional(readOnly = true)
    public PostResponseDto getPostResponseDtoById(Long id) {
        Post post = getPostById(id);
        return PostResponseDto.from(post);
    }

    @Transactional
    public void deletePostById(Long id, Long userId) {
        Post post = getPostById(id);
        validateWriter(post, userId);
        post.markDeleted();
    }

    @Transactional
    public PostResponseDto updatePostById(Long id, PostRequestDto postRequestDto, Long userId) {
        Post existingPost = postRepository.findByIdAndDeletedAtIsNull(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "해당 게시글이 없습니다."));

        validateWriter(existingPost, userId);

        existingPost.update(postRequestDto.getTitle(), postRequestDto.getContent());
        return PostResponseDto.from(existingPost);
    }

    private void validateWriter(Post post, Long userId) {
        if (!post.isWrittenBy(userId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "게시글 작성자만 수정하거나 삭제할 수 있습니다.");
        }
    }
}
