import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import api from '../api/axios'
import { Avatar, Card, CoverCard, EmptyState, ErrorNotice, Skeleton, TrackRow } from '../components/ui'
import { logError } from '../utils/logError'
import useDocumentTitle from '../hooks/useDocumentTitle'

function ArtistContent({ artistName }) {
    useDocumentTitle(artistName)

    const [topTracks, setTopTracks] = useState([])
    const [albums, setAlbums] = useState([])
    const [state, setState] = useState('loading')

    useEffect(() => {
        let active = true

        const fetchData = async () => {
            setState('loading')
            try {
                const [tracksRes, albumsRes] = await Promise.all([
                    api.get(`/api/artists/${encodeURIComponent(artistName)}/top-tracks`),
                    api.get(`/api/artists/${encodeURIComponent(artistName)}/albums`),
                ])
                if (!active) return
                setTopTracks(tracksRes.data)
                setAlbums(albumsRes.data)
                setState('ready')
            } catch (error) {
                logError('Failed to fetch artist data', error)
                if (active) setState('error')
            }
        }

        if (artistName) fetchData()
        return () => { active = false }
    }, [artistName])

    return (
        <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 md:px-6">
            <header className="flex items-center gap-4 sm:gap-6">
                <Avatar name={artistName} size={96} className="text-[40px]" />
                <h1 className="min-w-0 text-[28px] font-bold leading-tight text-mb-text [overflow-wrap:anywhere] sm:text-[40px]">
                    {artistName}
                </h1>
            </header>

            {state === 'error' && (
                <ErrorNotice className="mt-8">아티스트 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</ErrorNotice>
            )}

            {state === 'loading' && (
                <div className="mt-8" aria-busy="true">
                    <Skeleton height={28} width={120} />
                    <Skeleton height={200} borderRadius={8} className="mt-3" />
                </div>
            )}

            {state === 'ready' && (
                <>
                    <section className="mt-8">
                        <h2 className="mb-3 text-xl font-semibold">인기 곡</h2>
                        {topTracks.length === 0 ? (
                            <EmptyState title="아직 리뷰된 곡이 없습니다" description="이 아티스트의 곡에 첫 리뷰를 남겨 보세요." actionLabel="곡 찾기" actionTo="/songs" />
                        ) : (
                            <Card padded={false} className="divide-y divide-mb-border overflow-hidden">
                                {topTracks.map((track, index) => (
                                    <TrackRow
                                        key={track.id}
                                        index={index + 1}
                                        to={`/songs/${track.itunesTrackId || track.id}`}
                                        title={track.title}
                                        artist={track.album}
                                        durationMs={track.durationMs}
                                        averageRating={track.averageRating}
                                        reviewCount={track.reviewCount}
                                    />
                                ))}
                            </Card>
                        )}
                    </section>

                    {albums.length > 0 && (
                        <section className="mt-8">
                            <h2 className="mb-3 text-xl font-semibold">앨범</h2>
                            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
                                {albums.map((album) => (
                                    <CoverCard
                                        key={album.collectionId}
                                        cover={album.artworkUrl100?.replace('100x100', '300x300')}
                                        title={album.collectionName}
                                        artist={album.releaseDate ? String(new Date(album.releaseDate).getFullYear()) : undefined}
                                    />
                                ))}
                            </div>
                        </section>
                    )}
                </>
            )}
        </div>
    )
}

// 아티스트가 바뀌면 이전 아티스트의 곡이 잠깐 보이지 않도록 상태를 새로 시작한다.
export default function ArtistPage() {
    const { artistName } = useParams()
    return <ArtistContent key={artistName} artistName={artistName} />
}
