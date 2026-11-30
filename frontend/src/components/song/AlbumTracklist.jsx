import { useMemo } from 'react'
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
export default function AlbumTracklist({ tracks, currentTrackId }) {
    const discs = useMemo(() => groupByDisc(tracks), [tracks])
    return (
        <section aria-labelledby="tracklist-heading">
            <h2 id="tracklist-heading" className="mb-3 text-xl font-semibold">수록곡</h2>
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
