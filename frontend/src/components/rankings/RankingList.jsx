import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { Card, CoverArt, Skeleton } from '../ui'
import { formatAverage } from '../../utils/rating'

const rankingPath = (item) => (item.type === 'ALBUM' ? `/albums/${item.itunesId}` : `/songs/${item.itunesId}`)

// 순위 → 커버 → 제목 → "아티스트 · 연도" → ★ 평균 → "평가 n". 행 전체가 링크.
export function RankingList({ items }) {
    return (
        <Card padded={false} className="overflow-hidden">
            <ol className="divide-y divide-mb-border">
                {items.map((item) => (
                    <li key={`${item.type}:${item.itunesId}`} className="relative flex items-center gap-3 px-3 py-3 hover:bg-mb-surface-2 sm:px-4">
                        <span className="w-9 shrink-0 text-right text-lg font-bold text-mb-text-2">
                            <span className="sr-only">{item.rank}위, </span>
                            <span aria-hidden="true">{item.rank}</span>
                        </span>
                        <CoverArt src={item.imageUrl?.replace('100x100', '200x200')} alt="" size={56} />
                        <div className="min-w-0 flex-1">
                            <Link to={rankingPath(item)} className="line-clamp-2 font-semibold leading-snug text-mb-text after:absolute after:inset-0 hover:underline focus-visible:outline-offset-[-2px]">
                                {item.title}
                            </Link>
                            <p className="flex gap-1 text-sm text-mb-text-2">
                                <span className="min-w-0 truncate">{item.artist}</span>
                                {item.releaseYear && <span className="shrink-0">· {item.releaseYear}</span>}
                            </p>
                        </div>
                        <div className="shrink-0 text-right">
                            <p className="flex items-center justify-end gap-1">
                                <Star className="h-4 w-4 fill-mb-star text-mb-star-edge" aria-hidden="true" />
                                <b className="font-semibold text-mb-text">{formatAverage(item.averageRating)}</b>
                            </p>
                            <p className="text-sm text-mb-text-2">평가 {item.ratingCount}</p>
                        </div>
                    </li>
                ))}
            </ol>
        </Card>
    )
}

export function RankingListSkeleton({ count = 8 }) {
    return (
        <Card padded={false} className="overflow-hidden" aria-busy="true">
            <ul className="divide-y divide-mb-border">
                {Array.from({ length: count }, (_, index) => (
                    <li key={index} className="flex items-center gap-3 px-3 py-3 sm:px-4">
                        <Skeleton width={36} height={24} />
                        <Skeleton width={56} height={56} borderRadius={4} />
                        <div className="min-w-0 flex-1">
                            <Skeleton width="60%" />
                            <Skeleton width="35%" />
                        </div>
                        <Skeleton width={48} height={40} />
                    </li>
                ))}
            </ul>
        </Card>
    )
}
