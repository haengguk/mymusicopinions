import { Link } from 'react-router-dom'
import { Play, Pause, Star } from 'lucide-react'
import PreviewCredit from './PreviewCredit'

function formatDuration(ms) {
    if (!ms) return ''
    const total = Math.round(ms / 1000)
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export default function TrackRow({
    index,
    to,
    title,
    artist,
    durationMs,
    averageRating,
    reviewCount,
    previewUrl,
    playing = false,
    onPreview,
    current = false,
    compact = false,
}) {
    return (
        <div
            aria-current={current ? 'true' : undefined}
            className={`relative flex min-h-12 items-center gap-3 px-4 py-2 ${current ? 'bg-mb-accent-soft' : to ? 'hover:bg-mb-surface-2' : ''}`}
        >
            {index !== undefined && <span className="w-6 shrink-0 text-right text-sm text-mb-text-2">{index}</span>}
            <div className="min-w-0 flex-1">
                {to ? (
                    <Link to={to} className="block truncate font-semibold text-mb-text after:absolute after:inset-0 hover:underline">{title}</Link>
                ) : (
                    <p className={`truncate font-semibold ${current ? 'text-mb-accent-text' : 'text-mb-text'}`}>{title}</p>
                )}
                {artist && <p className="truncate text-sm text-mb-text-2">{artist}</p>}
                {onPreview && previewUrl && <PreviewCredit className="block truncate" />}
            </div>
            {/* 사이드바처럼 좁은 곳에서는 제목 폭 확보를 위해 재생 시간 생략 */}
            {!compact && <span className="hidden w-12 shrink-0 text-right text-sm text-mb-text-2 sm:block">{formatDuration(durationMs)}</span>}
            {onPreview && (
                <button
                    type="button"
                    onClick={onPreview}
                    disabled={!previewUrl}
                    aria-label={previewUrl ? `${title} ${playing ? '미리듣기 정지' : '미리듣기'}` : '미리듣기 없음'}
                    className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-mb-text-2 hover:bg-mb-surface-2 hover:text-mb-text disabled:opacity-40 disabled:hover:bg-transparent"
                >
                    {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
                </button>
            )}
            {reviewCount !== undefined && (
                <span className={`flex shrink-0 items-center justify-end gap-1 text-sm ${compact ? '' : 'w-[5.5rem]'}`}>
                    {reviewCount > 0 && (
                        <>
                            <Star className="h-3.5 w-3.5 fill-mb-star text-mb-star-edge" aria-hidden="true" />
                            <span className="font-semibold text-mb-text">
                                {Number(averageRating || 0).toFixed(1)}
                                {!compact && <span className="font-normal text-mb-text-2"> / 5</span>}
                            </span>
                        </>
                    )}
                </span>
            )}
        </div>
    )
}
