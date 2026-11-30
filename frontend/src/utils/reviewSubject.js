export const isAlbumReview = (review) => review?.targetType === 'ALBUM'

// 리뷰가 가리키는 곡 또는 앨범의 링크·제목·보조 줄·표지. 피드 항목(song 중첩)과 리뷰 응답(평면) 모두 받음
export function reviewSubject(review) {
    if (isAlbumReview(review)) {
        return {
            to: review.itunesCollectionId ? `/albums/${review.itunesCollectionId}` : undefined,
            title: review.albumTitle,
            sub: review.albumArtist ? `앨범 · ${review.albumArtist}` : '앨범',
            cover: review.albumImageUrl,
            isAlbum: true,
        }
    }
    const song = review?.song
    if (song) {
        return {
            to: `/songs/${song.itunesTrackId || song.id}`,
            title: song.title,
            sub: song.artist,
            cover: song.imageUrl,
            isAlbum: false,
        }
    }
    const songKey = review?.songItunesTrackId || review?.songId
    return {
        to: songKey ? `/songs/${songKey}` : undefined,
        title: review?.songTitle,
        sub: review?.songArtist,
        cover: review?.songImageUrl,
        isAlbum: false,
    }
}
