import { Button, CoverCard, ErrorNotice, RatingStars, SectionHeader, Skeleton } from '../ui'
import { reviewSubject } from '../../utils/reviewSubject'

const GRID = 'grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6'

export default function MyRecentReviewsSection({ reviews, state, onRetry }) {
    return (
        <section>
            <SectionHeader title="내 최근 평가" to="/profile" moreLabel="전체 보기" />
            {state === 'error' && (
                <div className="flex items-center gap-2">
                    <ErrorNotice>내 평가를 불러오지 못했습니다.</ErrorNotice>
                    <Button variant="ghost" className="h-11 px-3" onClick={onRetry}>다시 시도</Button>
                </div>
            )}
            {state === 'loading' && (
                <div className={GRID} aria-busy="true">
                    {Array.from({ length: 6 }, (_, i) => (
                        <div key={i}>
                            <Skeleton height="auto" borderRadius={4} style={{ aspectRatio: '1 / 1' }} />
                            <Skeleton width="80%" className="mt-2" />
                            <Skeleton width="50%" />
                        </div>
                    ))}
                </div>
            )}
            {state === 'ready' && reviews.length > 0 && (
                <div className={GRID}>
                    {reviews.map((review) => {
                        const subject = reviewSubject(review)
                        return (
                            <CoverCard
                                key={review.id}
                                to={subject.to}
                                cover={subject.cover?.replace('100x100', '300x300')}
                                title={subject.title}
                                artist={subject.sub}
                                footer={<RatingStars value={review.rating} size="sm" className="mt-1" />}
                            />
                        )
                    })}
                </div>
            )}
        </section>
    )
}
