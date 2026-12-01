import { useId, useMemo } from 'react'
import { Card, TrackRow } from '../ui'

const groupByDisc = (tracks) => {
    const discs = new Map()
    tracks.forEach((track) => {
        const disc = track.discNumber || 1
        discs.set(disc, [...(discs.get(disc) || []), track])
    })
    return [...discs.entries()].sort((a, b) => a[0] - b[0])
}

// 앨범 수록곡 카드. 디스크가 둘 이상이면 소제목으로 나누고, currentTrackId의 곡은 현재 곡으로 표시
// compact: 사이드바용 좁은 목록. 재생 시간을 빼고 제목을 작게
export default function AlbumTracklist({ tracks, currentTrackId, compact = false, heading = '수록곡', className = '' }) {
    const discs = useMemo(() => groupByDisc(tracks), [tracks])
    // 한 화면에 두 번 그려질 수 있어 제목 id 중복 방지
    const headingId = useId()
    return (
        <section aria-labelledby={headingId} className={className}>
            <h2 id={headingId} className={`mb-3 font-semibold ${compact ? 'text-lg' : 'text-xl'}`}>{heading}</h2>
            <Card padded={false} className="overflow-hidden">
                {discs.map(([disc, discTracks]) => (
                    <div key={disc} className="divide-y divide-mb-border">
                        {discs.length > 1 && (
                            <h3 className="bg-mb-surface-2 px-4 py-2 text-sm font-semibold text-mb-text-2">디스크 {disc}</h3>
                        )}
                        {discTracks.map((track) => {
                            const current = currentTrackId != null && String(track.itunesTrackId) === String(currentTrackId)
                            return (
                                <TrackRow
                                    key={track.itunesTrackId}
                                    index={track.trackNumber}
                                    to={current ? undefined : `/songs/${track.itunesTrackId}`}
                                    current={current}
                                    compact={compact}
                                    title={track.title}
                                    durationMs={track.durationMs}
                                    averageRating={track.averageRating}
                                    reviewCount={track.reviewCount}
                                />
                            )
                        })}
                    </div>
                ))}
            </Card>
        </section>
    )
}
