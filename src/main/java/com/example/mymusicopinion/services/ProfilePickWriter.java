package com.example.mymusicopinion.services;

import com.example.mymusicopinion.exceptions.BusinessException;
import com.example.mymusicopinion.exceptions.ErrorCode;
import com.example.mymusicopinion.models.Album;
import com.example.mymusicopinion.models.ProfilePick;
import com.example.mymusicopinion.models.Song;
import com.example.mymusicopinion.models.User;
import com.example.mymusicopinion.repositories.ProfilePickRepository;
import com.example.mymusicopinion.repositories.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

// iTunes 조회가 끝난 뒤 최애 교체만 짧은 트랜잭션으로 반영
@Service
public class ProfilePickWriter {

    private final UserRepository userRepository;
    private final ProfilePickRepository profilePickRepository;

    public ProfilePickWriter(UserRepository userRepository, ProfilePickRepository profilePickRepository) {
        this.userRepository = userRepository;
        this.profilePickRepository = profilePickRepository;
    }

    // 같은 사용자의 동시 교체가 칸 번호 유니크 제약에 부딪히지 않도록 사용자 행 잠금
    @Transactional
    public List<ProfilePick> replace(Long userId, Map<Integer, Song> songs, Map<Integer, Album> albums) {
        User user = userRepository.findByIdForUpdate(userId)
                .filter(found -> !found.isWithdrawn())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "사용자를 찾을 수 없습니다."));

        // 같은 칸 번호·대상을 다시 넣을 때 유니크 충돌이 나지 않도록 삭제를 먼저 내보냄
        profilePickRepository.deleteAllByUserId(userId);
        profilePickRepository.flush();

        List<ProfilePick> picks = new ArrayList<>();
        songs.forEach((position, song) -> picks.add(ProfilePick.ofSong(user, position, song)));
        albums.forEach((position, album) -> picks.add(ProfilePick.ofAlbum(user, position, album)));
        picks.sort(Comparator.comparingInt(ProfilePick::getPosition));
        return profilePickRepository.saveAllAndFlush(picks);
    }
}
