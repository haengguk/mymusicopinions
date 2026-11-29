import { EmptyState, ErrorNotice, ReviewCard, SectionHeader, Skeleton } from '../ui'

export default function PopularReviewsSection({ reviews, state, onRetry }) {
    return (
        <section>
            <SectionHeader title="인기 리뷰" />
            {state === 'error' && (
                <div className="flex items-center gap-2">
                    <ErrorNotice>리뷰를 불러오지 못했습니다.</ErrorNotice>
                    <button type="button" onClick={onRetry} className="rounded px-2 text-sm font-semibold text-mb-accent-text hover:underline">다시 시도</button>
                </div>
            )}
            {state === 'loading' && (
                <div className="grid gap-4 md:grid-cols-3" aria-busy="true">
                    {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} height={220} borderRadius={12} />)}
                </div>
            )}
            {state === 'ready' && reviews.length === 0 && (
                <EmptyState title="아직 리뷰가 없습니다" description="마음에 남은 곡에 첫 리뷰를 써 보세요." actionLabel="곡 찾기" actionTo="/songs" />
            )}
            {state === 'ready' && reviews.length > 0 && (
                <div className="grid items-start gap-4 md:grid-cols-3">
                    {reviews.map((review) => (
                        <ReviewCard
                            key={review.id}
                            review={review}
                            showSong
                            songTo={review.songId ? `/songs/${review.songId}` : undefined}
                            songTitle={review.songTitle}
                            songArtist={review.songArtist}
                            songCover={review.songImageUrl}
                        />
                    ))}
                </div>
            )}
        </section>
    )
}
