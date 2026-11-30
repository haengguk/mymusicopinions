import { X } from 'lucide-react'
import { CoverArt, ErrorNotice, RatingInput } from '../ui'

// item: { trackId, title, artist, imageUrl }, entry: { reviewId, rating } | undefined
export default function OnboardingRateCard({ item, entry, busy, error, onRate, onClear, onOpenReview }) {
    const rating = entry?.rating || 0
    const cover = item.imageUrl?.replace('100x100', '300x300')

    return (
        <li className="min-w-0">
            <div className="relative">
                <button
                    type="button"
                    onClick={onOpenReview}
                    aria-label={`${item.title} 감상 남기기`}
                    className="block w-full rounded-xl"
                >
                    <CoverArt src={cover} alt="" className="w-full !rounded-xl" />
                </button>
                {rating > 0 && (
                    <button
                        type="button"
                        onClick={onClear}
                        disabled={busy}
                        aria-label={`${item.title} 평가 지우기`}
                        className="mb-press absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-mb-surface text-mb-text-2 hover:text-mb-text disabled:opacity-50"
                    >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                )}
            </div>
            <p className="mt-2 truncate text-[15px] font-semibold text-mb-text">{item.title}</p>
            <p className="truncate text-[13px] text-mb-text-2">{item.artist}</p>
            <RatingInput
                value={rating}
                size={18}
                half={false}
                disabled={busy}
                label={`${item.title} 평점`}
                onChange={onRate}
                className="mt-1"
            />
            <p className="text-[13px] text-mb-text-2">{rating > 0 ? '평가함' : '눌러서 평가'}</p>
            <ErrorNotice className="mt-1 !text-[13px]">{error}</ErrorNotice>
        </li>
    )
}
