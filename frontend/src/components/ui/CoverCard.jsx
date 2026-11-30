import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import CoverArt from './CoverArt'

// reviewCount가 undefined면 통계 줄을 그리지 않고, 0이면 "리뷰 없음"을 보여 준다.
export default function CoverCard({ to, state, cover, title, artist, averageRating, reviewCount, footer }) {
    const body = (
        <>
            <CoverArt src={cover} alt="" className="w-full" />
            <p className="mt-2 line-clamp-2 font-semibold leading-snug text-mb-text">{title}</p>
            {artist && <p className="line-clamp-2 text-sm text-mb-text-2">{artist}</p>}
            {reviewCount !== undefined && (
                <p className="mt-1 flex items-center gap-1 text-sm text-mb-text-2">
                    {reviewCount > 0 ? (
                        <>
                            <Star className="h-3.5 w-3.5 fill-mb-star text-mb-star-edge" aria-hidden="true" />
                            <span><b className="font-semibold">{Number(averageRating || 0).toFixed(1)}</b> · 리뷰 <b className="font-semibold">{reviewCount}</b></span>
                        </>
                    ) : '리뷰 없음'}
                </p>
            )}
            {footer}
        </>
    )

    return to ? (
        <Link to={to} state={state} className="block min-w-0 rounded">{body}</Link>
    ) : (
        <div className="min-w-0">{body}</div>
    )
}
