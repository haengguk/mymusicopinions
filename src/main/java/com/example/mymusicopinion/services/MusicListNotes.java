package com.example.mymusicopinion.services;

import com.example.mymusicopinion.exceptions.BusinessException;
import com.example.mymusicopinion.exceptions.ErrorCode;
import com.example.mymusicopinion.models.MusicListItem;

// 항목 메모의 공백 정리와 길이 검증
final class MusicListNotes {

    private MusicListNotes() {
    }

    static String normalize(String note) {
        if (note == null) {
            return null;
        }
        String trimmed = note.trim();
        if (trimmed.length() > MusicListItem.MAX_NOTE_LENGTH) {
            throw new BusinessException(ErrorCode.BAD_REQUEST,
                    "메모는 " + MusicListItem.MAX_NOTE_LENGTH + "자 이내로 입력해주세요.");
        }
        return trimmed.isEmpty() ? null : trimmed;
    }
}
