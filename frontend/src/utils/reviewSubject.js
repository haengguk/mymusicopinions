export const isAlbumReview = (review) => review?.targetType === 'ALBUM'

// 대상 종류(targetType)별 링크·제목·보조 줄·표지. 피드 항목(song 중첩)과 리뷰 응답(평면) 모두 받음.
// imageShape는 표지 모양: square(곡·앨범 커버), poster(세로 포스터), round(원형 사진). 지금 대상은 모두 square
const SUBJECTS = {
    ALBUM: (review) => ({
        to: review.itunesCollectionId ? `/albums/${review.itunesCollectionId}` : undefined,
        title: review.albumTitle,
        sub: review.albumArtist ? `앨범 · ${review.albumArtist}` : '앨범',
        cover: review.albumImageUrl,
        imageShape: 'square',
        isAlbum: true,
    }),
    SONG: (review) => {
        const song = review?.song
        if (song) {
            return {
                to: `/songs/${song.itunesTrackId || song.id}`,
                title: song.title,
                sub: song.artist,
                cover: song.imageUrl,
                imageShape: 'square',
                isAlbum: false,
            }
        }
        const songKey = review?.songItunesTrackId || review?.songId
        return {
            to: songKey ? `/songs/${songKey}` : undefined,
            title: review?.songTitle,
            sub: review?.songArtist,
            cover: review?.songImageUrl,
            imageShape: 'square',
            isAlbum: false,
        }
    },
}

// targetType이 없는 예전 응답은 곡으로 처리
export function reviewSubject(review) {
    const build = SUBJECTS[review?.targetType] ?? SUBJECTS.SONG
    return build(review)
}
