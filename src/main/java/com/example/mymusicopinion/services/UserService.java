package com.example.mymusicopinion.services;

import com.example.mymusicopinion.config.JwtUtil;
import com.example.mymusicopinion.dto.BoardResponseDto;
import com.example.mymusicopinion.dto.LoginRequestDto;
import com.example.mymusicopinion.dto.PostResponseDto;
import com.example.mymusicopinion.dto.ReviewResponseDto;
import com.example.mymusicopinion.dto.SignupRequestDto;
import com.example.mymusicopinion.dto.UserResponseDto;
import com.example.mymusicopinion.dto.UserUpdateRequestDto;
import com.example.mymusicopinion.dto.UserSongResponseDto;
import com.example.mymusicopinion.exceptions.BadRequestException;
import com.example.mymusicopinion.exceptions.ConflictException;
import com.example.mymusicopinion.exceptions.ResourceNotFoundException;
import com.example.mymusicopinion.exceptions.UnauthorizedException;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.PostCommentRepository;
import com.example.mymusicopinion.repositories.FavoriteRepository;
import com.example.mymusicopinion.repositories.SongLikeRepository;
import com.example.mymusicopinion.repositories.PostRepository;
import com.example.mymusicopinion.repositories.ReviewRepository;
import com.example.mymusicopinion.repositories.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class UserService {

    private static final String DUPLICATE_USERNAME_MESSAGE = "이미 사용 중인 아이디입니다.";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final ReviewRepository reviewRepository;
    private final PostRepository postRepository;
    private final PostCommentRepository postCommentRepository;
    private final FavoriteRepository favoriteRepository;
    private final SongLikeRepository songLikeRepository;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil,
            ReviewRepository reviewRepository,
            PostRepository postRepository,
            PostCommentRepository postCommentRepository,
            FavoriteRepository favoriteRepository,
            SongLikeRepository songLikeRepository) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.reviewRepository = reviewRepository;
        this.postRepository = postRepository;
        this.postCommentRepository = postCommentRepository;
        this.favoriteRepository = favoriteRepository;
        this.songLikeRepository = songLikeRepository;
    }

    public void signup(SignupRequestDto signupRequestDto) {
        String username = signupRequestDto.getUsername();

        if (userRepository.findByUsername(username).isPresent()) {
            throw new ConflictException(DUPLICATE_USERNAME_MESSAGE);
        }

        User user = new User(username, passwordEncoder.encode(signupRequestDto.getPassword()));
        try {
            userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            throw new ConflictException(DUPLICATE_USERNAME_MESSAGE);
        }
    }

    public String login(LoginRequestDto loginRequestDto) {
        // 아이디 존재 여부가 드러나지 않도록 실패 사유를 하나로 응답한다.
        User user = userRepository.findByUsername(loginRequestDto.getUsername())
                .filter(found -> passwordEncoder.matches(loginRequestDto.getPassword(), found.getPassword()))
                .orElseThrow(() -> new UnauthorizedException("아이디 또는 비밀번호가 올바르지 않습니다."));

        return jwtUtil.createJwtToken(user.getUsername());
    }

    public UserResponseDto getMyInfo(User user) {
        return UserResponseDto.from(user);
    }

    @Transactional
    public UserResponseDto updateUserInfo(User user, UserUpdateRequestDto requestDto) {
        // 수정 전에 현재 사용자 정보를 다시 조회한다.
        User persistentUser = userRepository.findById(user.getId()).orElseThrow(
                () -> new ResourceNotFoundException("사용자를 찾을 수 없습니다."));

        if (requestDto.getPassword() != null && !requestDto.getPassword().isEmpty()) {
            // 토큰만 탈취된 경우 계정까지 넘어가지 않도록 현재 비밀번호를 다시 확인한다.
            String currentPassword = requestDto.getCurrentPassword();
            if (currentPassword == null || currentPassword.isEmpty()) {
                throw new BadRequestException("현재 비밀번호를 입력해주세요.");
            }
            if (!passwordEncoder.matches(currentPassword, persistentUser.getPassword())) {
                throw new BadRequestException("현재 비밀번호가 일치하지 않습니다.");
            }
            persistentUser.setPassword(passwordEncoder.encode(requestDto.getPassword()));
        }

        if (requestDto.getBio() != null) {
            persistentUser.setBio(requestDto.getBio());
        }

        userRepository.save(persistentUser);

        return UserResponseDto.from(persistentUser);
    }

    @Transactional(readOnly = true)
    public List<ReviewResponseDto> getMyReviews(User user) {
        return reviewRepository.findByUserAndDeletedAtIsNullOrderByCreatedAtDesc(user).stream()
                .map(ReviewResponseDto::from)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<UserSongResponseDto> getMyFavorites(User user) {
        return favoriteRepository.findByUserOrderByIdDesc(user).stream()
                .map(favorite -> UserSongResponseDto.from(favorite.getSong()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<UserSongResponseDto> getMyLikedSongs(User user) {
        return songLikeRepository.findByUserOrderByIdDesc(user).stream()
                .map(songLike -> UserSongResponseDto.from(songLike.getSong()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<BoardResponseDto> getMyPosts(User user) {
        return postRepository.findByUserAndDeletedAtIsNullOrderByCreatedAtDesc(user).stream()
                .map(post -> {
                    BoardResponseDto dto = BoardResponseDto
                            .from(post);
                    dto.setCommentCount(postCommentRepository.findByPostIdAndDeletedAtIsNull(post.getId()).size());
                    return dto;
                })
                .collect(Collectors.toList());
    }
}
