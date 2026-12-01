import { usePagedList } from '../../hooks/usePagedList'
import { Button, EmptyState, ErrorNotice, Skeleton } from '../ui'
import FeedItem from './FeedItem'

const POPULAR_REVIEWS_URL = '/api/reviews?sort=likeCount,desc'
const PAGE_SIZE = 10

// 리뷰 응답(평면)을 피드 항목 모양으로 맞춰 친구 탭과 같은 카드로 그림
const toFeedItem = (review) => ({
    type: 'REVIEW',
    actor: { id: review.userId, username: review.username },
    review,
    createdAt: review.createdAt,
})

export default function PopularTimeline() {
    const list = usePagedList(POPULAR_REVIEWS_URL, PAGE_SIZE)

    if (list.loading && list.items.length === 0) {
        return <Skeleton height={176} borderRadius={8} count={3} className="mb-3" />
    }
    if (list.error && list.items.length === 0) {
        return (
            <div className="flex items-center gap-2">
                <ErrorNotice>인기 리뷰를 불러오지 못했습니다.</ErrorNotice>
                <Button variant="ghost" className="h-11 px-3" onClick={list.reload}>다시 시도</Button>
            </div>
        )
    }
    if (list.items.length === 0) {
        return <EmptyState title="아직 리뷰가 없습니다" description="첫 리뷰를 남겨 타임라인을 채워 보세요." actionLabel="곡 찾기" actionTo="/songs" />
    }

    return (
        <section aria-label="인기 리뷰">
            <ul className="space-y-3">
                {list.items.map((review) => (
                    <li key={review.id}><FeedItem item={toFeedItem(review)} /></li>
                ))}
            </ul>
            {list.error && <ErrorNotice className="mt-3">더 불러오지 못했습니다. 다시 시도해 주세요.</ErrorNotice>}
            {!list.last && (
                <div className="mt-4 flex justify-center">
                    <Button variant="secondary" loading={list.loading} onClick={list.loadMore}>더 보기</Button>
                </div>
            )}
        </section>
    )
}
