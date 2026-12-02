import { useId, useMemo } from 'react'
import { Pause, Play } from 'lucide-react'
import { toPreviewQueue, usePlayer } from '../../context/playerState'
import { Button, Card, PreviewCredit, TrackRow } from '../ui'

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
// 미리듣기가 있는 곡은 행마다 재생 단추, 제목 옆 '전체 듣기'는 앨범 처음부터 이어 듣기
export default function AlbumTracklist({ tracks, currentTrackId, cover, compact = false, heading = '수록곡', className = '' }) {
    const discs = useMemo(() => groupByDisc(tracks), [tracks])
    const queue = useMemo(() => toPreviewQueue(tracks, { cover }), [tracks, cover])
    const player = usePlayer()
    // 한 화면에 두 번 그려질 수 있어 제목 id 중복 방지
    const headingId = useId()

    const queueLoaded = queue.some((item) => player.isCurrent(item.id))
    const queuePlaying = queueLoaded && player.playing

    const playTrack = (track) => {
        if (player.isCurrent(track.itunesTrackId)) {
            player.toggle()
            return
        }
        const index = queue.findIndex((item) => item.id === String(track.itunesTrackId))
        if (index >= 0) player.play(queue, index)
    }

    const playAll = () => {
        if (queueLoaded) player.toggle()
        else player.play(queue, 0)
    }

    return (
        <section aria-labelledby={headingId} className={className}>
            <div className="mb-3 flex items-center justify-between gap-3">
                <h2 id={headingId} className={`min-w-0 font-semibold ${compact ? 'text-lg' : 'text-xl'}`}>{heading}</h2>
                {queue.length > 0 && (
                    <Button variant="ghost" size="sm" onClick={playAll} className="-mr-3 shrink-0">
                        {queuePlaying
                            ? <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                            : <Play className="h-4 w-4 fill-current" aria-hidden="true" />}
                        {queuePlaying ? '일시정지' : '전체 듣기'}
                    </Button>
                )}
            </div>
            <Card padded={false} className="overflow-hidden">
                {discs.map(([disc, discTracks]) => (
                    <div key={disc} className="divide-y divide-mb-border">
                        {discs.length > 1 && (
                            <h3 className="bg-mb-surface-2 px-4 py-2 text-sm font-semibold text-mb-text-2">디스크 {disc}</h3>
                        )}
                        {discTracks.map((track) => {
                            const current = currentTrackId != null && String(track.itunesTrackId) === String(currentTrackId)
                            const loaded = player.isCurrent(track.itunesTrackId)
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
                                    previewUrl={track.previewUrl}
                                    loaded={loaded}
                                    playing={loaded && player.playing}
                                    onPreview={queue.length > 0 ? () => playTrack(track) : undefined}
                                />
                            )
                        })}
                    </div>
                ))}
            </Card>
            {queue.length > 0 && <PreviewCredit className="mt-2 block text-right" />}
        </section>
    )
}
