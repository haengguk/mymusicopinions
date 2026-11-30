import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import api from '../../api/axios'
import { logError } from '../../utils/logError'
import { RatingHistogram, Skeleton, TrackRow } from '../ui'
import PostRow from '../board/PostRow'

function Step({ title, description, children }) {
    return (
        <li className="flex min-w-0 flex-col">
            <h3 className="text-lg font-semibold text-mb-text">{title}</h3>
            <p className="mt-1 text-mb-text-2">{description}</p>
            <div className="mt-4 flex-1">{children}</div>
        </li>
    )
}

const FRAGMENT = 'mb-lift overflow-hidden rounded-lg bg-mb-surface'

// 곡 평점 분포. 곡이 없거나 실패하면 data가 null이라 그 칸은 설명만 남는다.
function useRatingSummary(songId) {
    const [result, setResult] = useState({ songId: null, data: null })

    useEffect(() => {
        if (!songId) return undefined
        let active = true
        api.get(`/api/songs/${songId}/ratings`)
            .then((response) => { if (active) setResult({ songId, data: response.data }) })
            .catch((error) => {
                logError(`Failed to fetch ratings ${songId}`, error)
                if (active) setResult({ songId, data: null })
            })
        return () => { active = false }
    }, [songId])

    return result.songId === songId ? { data: result.data, loading: false } : { data: null, loading: Boolean(songId) }
}

// song: 최근 리뷰가 달린 곡, review: 인기 리뷰 하나, post: 최근 추천글
export default function FlowSection({ song, review, post, loading }) {
    const ratings = useRatingSummary(review?.songId)
    const summary = ratings.data

    return (
        <section aria-labelledby="flow-title">
            <h2 id="flow-title" className="mb-4 text-xl font-semibold text-mb-text">이렇게 씁니다</h2>
            <ol className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-6">
                <Step title="찾기" description="iTunes에서 곡과 아티스트를 검색합니다.">
                    {loading ? (
                        <Skeleton height={72} borderRadius={8} />
                    ) : song && (
                        <div className={FRAGMENT}>
                            <TrackRow
                                to={`/songs/${song.id}`}
                                title={song.title}
                                artist={song.artist}
                                durationMs={song.durationMs}
                                averageRating={song.averageRating}
                                reviewCount={song.reviewCount}
                            />
                        </div>
                    )}
                </Step>
                <Step title="남기기" description="별점과 글로 감상을 남기고, 평점 분포를 봅니다.">
                    {loading || ratings.loading ? (
                        <Skeleton height={190} borderRadius={8} />
                    ) : summary && summary.reviewCount > 0 && (
                        <div className={`${FRAGMENT} p-4`}>
                            <RatingHistogram distribution={summary.distribution} />
                            <Link to={`/songs/${review.songId}`} className="mt-3 block rounded hover:underline">
                                <span className="block truncate font-semibold text-mb-text">{review.songTitle}</span>
                                <span className="mt-0.5 flex items-center gap-1 text-sm text-mb-text-2">
                                    <Star className="h-3.5 w-3.5 fill-mb-star text-mb-star-edge" aria-hidden="true" />
                                    <b className="font-semibold text-mb-text">{Number(summary.averageRating || 0).toFixed(1)}</b>
                                    <span> · 리뷰 {summary.reviewCount}</span>
                                </span>
                            </Link>
                        </div>
                    )}
                </Step>
                <Step title="건네기" description="곡을 묶어 추천글을 쓰고 댓글로 이야기합니다.">
                    {loading ? (
                        <Skeleton height={120} borderRadius={8} />
                    ) : post && (
                        <ul className={FRAGMENT}>
                            <PostRow post={post} />
                        </ul>
                    )}
                </Step>
            </ol>
        </section>
    )
}
