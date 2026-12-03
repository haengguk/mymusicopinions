import { useState, useEffect, useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Star } from 'lucide-react'
import api from '../api/axios'
import {
    ArtistPhotoCredit, Avatar, Button, Card, CoverArt, EmptyState, ErrorNotice, InfoGrid, SectionHeader,
    Skeleton, StatTriplet, Tabs, TrackRow, tabPanelProps,
} from '../components/ui'
import { commonsPhotoUrl } from '../utils/commons'
import { logError } from '../utils/logError'
import { formatAverage, formatRating } from '../utils/rating'
import useDocumentTitle from '../hooks/useDocumentTitle'
import ArtistConcerts from '../components/concert/ArtistConcerts'
import ConcertRow from '../components/concert/ConcertRow'
import ArtistReviewsTab from '../components/artist/ArtistReviewsTab'
import { useArtistReviews } from '../components/artist/useArtistReviews'

const TAB_KEYS = ['home', 'albums', 'concerts', 'reviews']
const ALBUM_GRID = 'grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4'
const HOME_ALBUM_COUNT = 8
// iTunes는 앨범 종류를 따로 주지 않아 이름 끝의 표기로 구분하고 화면에서는 그 꼬리를 뗌
const ALBUM_KINDS = [[' - Single', '싱글'], [' - EP', 'EP']]
const HOME_CONCERT_COUNT = 3
const COVER = 'h-[120px] w-[120px] rounded-full sm:h-[170px] sm:w-[170px]'

const albumCover = (album) => album.artworkUrl100?.replace('100x100', '300x300')
const albumYear = (album) => (album.releaseDate ? new Date(album.releaseDate).getFullYear() : null)

const mostCommon = (values) => {
    const counts = new Map()
    values.filter(Boolean).forEach((value) => counts.set(value, (counts.get(value) || 0) + 1))
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
}

function albumLabel(album) {
    const name = album.collectionName ?? ''
    const match = ALBUM_KINDS.find(([suffix]) => name.endsWith(suffix))
    return match ? { title: name.slice(0, -match[0].length), kind: match[1] } : { title: name, kind: '앨범' }
}

// 뮤직보드 디스코그래피 구성: 흰 카드 안 4열, 커버 아래 가운데 정렬로 제목 한 줄과 '종류 · 연도'
function AlbumGrid({ albums }) {
    return (
        <ul className={`rounded-lg bg-mb-surface p-4 sm:p-5 ${ALBUM_GRID}`}>
            {albums.map((album) => {
                const { title, kind } = albumLabel(album)
                const year = albumYear(album)
                return (
                    <li key={album.collectionId} className="min-w-0">
                        <Link to={`/albums/${album.collectionId}`} className="group block rounded text-center">
                            <CoverArt src={albumCover(album)} alt="" className="w-full" />
                            <p className="mt-2 truncate font-semibold text-mb-text group-hover:underline" title={title}>{title}</p>
                            <p className="text-sm text-mb-text-2">{year ? `${kind} · ${year}` : kind}</p>
                        </Link>
                    </li>
                )
            })}
        </ul>
    )
}

// 예전 머리 숫자였던 곡 리뷰 기반 통계를 홈 탭 맨 위 한 줄로. 곡 찾기 링크를 같은 줄 끝에 둠
function SongStatsLine({ artistName, stats }) {
    const hasStats = stats && stats.reviewCount > 0
    return (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p className="text-sm text-mb-text-2 tabular-nums">
                {hasStats ? (
                    <>
                        곡 평가 <b className="font-semibold text-mb-text">{stats.reviewCount}</b>개 · 평균{' '}
                        <Star className="inline h-3.5 w-3.5 fill-mb-star align-[-2px] text-mb-star-edge" aria-hidden="true" />{' '}
                        <b className="font-semibold text-mb-text">{formatAverage(stats.averageRating)}</b>
                        {' '}· 평가된 곡 <b className="font-semibold text-mb-text">{stats.trackCount}</b>곡
                    </>
                ) : (
                    stats ? '아직 평가된 곡이 없습니다' : null
                )}
            </p>
            <Button variant="ghost" size="sm" className="-mr-2" to={`/songs?q=${encodeURIComponent(artistName)}`}>이 아티스트의 곡 찾기</Button>
        </div>
    )
}

function ArtistContent({ artistName, artistId }) {
    useDocumentTitle(artistName)

    const [topTracks, setTopTracks] = useState([])
    const [albums, setAlbums] = useState([])
    const [stats, setStats] = useState(null)
    const [profile, setProfile] = useState(null)
    const [profileSettled, setProfileSettled] = useState(false)
    const [photoFailed, setPhotoFailed] = useState(false)
    const [state, setState] = useState('loading')
    const [concerts, setConcerts] = useState({ state: 'loading', items: [] })
    const [concertsKey, setConcertsKey] = useState(0)
    // 세트리스트 상세에 다녀와도 공연 탭이 그대로 열려 있도록 탭은 주소에 둠
    const [searchParams, setSearchParams] = useSearchParams()
    const tabParam = searchParams.get('tab')
    const tab = TAB_KEYS.includes(tabParam) ? tabParam : 'home'
    const setTab = (key) => setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        if (key === 'home') next.delete('tab')
        else next.set('tab', key)
        return next
    }, { replace: true })

    useEffect(() => {
        let active = true
        const encoded = encodeURIComponent(artistName)

        const fetchData = async () => {
            setState('loading')
            try {
                const [tracksRes, albumsRes] = await Promise.all([
                    api.get(`/api/artists/${encoded}/top-tracks`),
                    api.get(`/api/artists/${encoded}/albums`),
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

        // 통계가 없어도 화면은 쓸 수 있으므로 실패하면 값 자리에 줄표를 보여 준다.
        const fetchStats = async () => {
            try {
                const response = await api.get(`/api/artists/${encoded}/stats`)
                if (active) setStats(response.data)
            } catch (error) {
                logError('Failed to fetch artist stats', error)
            }
        }

        // 사진이 없어도 화면은 쓸 수 있으므로 실패하면 앨범 커버, 이니셜 순서로 대신한다.
        const fetchProfile = async () => {
            try {
                const response = await api.get(`/api/artists/${encoded}/profile`, {
                    params: artistId ? { artistId } : undefined,
                })
                if (active) setProfile(response.data)
            } catch (error) {
                logError('Failed to fetch artist profile', error)
            } finally {
                if (active) setProfileSettled(true)
            }
        }

        if (artistName) {
            fetchData()
            fetchStats()
            fetchProfile()
        }
        return () => { active = false }
    }, [artistName, artistId])

    // 공연은 홈 미리보기와 공연 탭이 함께 쓰므로 한 번만 불러옴. 실패해도 나머지 화면은 그대로
    useEffect(() => {
        let active = true
        api.get(`/api/artists/${encodeURIComponent(artistName)}/concerts`, { params: artistId ? { artistId } : undefined })
            .then((response) => {
                if (active) setConcerts({ state: 'ready', items: response.data })
            })
            .catch((error) => {
                logError('Failed to fetch artist concerts', error)
                if (active) setConcerts({ state: 'error', items: [] })
            })
        return () => { active = false }
    }, [artistName, artistId, concertsKey])

    const concertData = {
        ...concerts,
        retry: () => {
            setConcerts({ state: 'loading', items: [] })
            setConcertsKey((key) => key + 1)
        },
    }

    const coverUrl = useMemo(() => {
        const album = albums.find((item) => item.artworkUrl100)
        return album ? albumCover(album) : topTracks.find((track) => track.imageUrl)?.imageUrl
    }, [albums, topTracks])

    const photo = profile?.image && !photoFailed ? profile.image : null

    const info = useMemo(() => {
        const years = albums.map(albumYear).filter(Boolean)
        return [
            { label: '장르', value: mostCommon(topTracks.map((track) => track.genre)) },
            { label: '데뷔', value: years.length > 0 ? `${Math.min(...years)}년` : null },
            { label: '앨범', value: albums.length > 0 ? `${albums.length}장` : null },
        ]
    }, [albums, topTracks])

    // 주소에 ID가 없으면(이름만으로 들어온 경우) 프로필이 찾은 iTunes 아티스트 ID로 평가
    const ratingArtistId = artistId ?? profile?.itunesArtistId ?? null
    const ratingUnavailable = !ratingArtistId && profileSettled
    const reviews = useArtistReviews(artistName, ratingArtistId)
    const { summary, myReview } = reviews
    const rated = summary && summary.reviewCount > 0

    // 뮤직보드 머리 숫자 구성. 평가가 없으면 숫자 칸은 줄표, 버튼이 첫 평가를 권함
    const statItems = [
        { label: '아티스트 평가', value: rated ? summary.reviewCount : null },
        { label: '평균', value: rated ? formatAverage(summary.averageRating) : null, suffix: rated ? '/ 5' : undefined },
        { label: '내 평가', value: myReview ? formatRating(myReview.rating) : null, suffix: myReview ? '/ 5' : undefined },
    ]
    const tabItems = [
        { key: 'home', label: '홈' },
        { key: 'albums', label: '앨범' },
        { key: 'concerts', label: '공연' },
        { key: 'reviews', label: rated ? `리뷰 ${summary.reviewCount}` : '리뷰' },
    ]
    const previewReviews = reviews.popular.error ? [] : reviews.popular.items

    const hasInfo = info.some((item) => item.value)

    return (
        <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 md:px-6">
            <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex items-center gap-4 sm:gap-6">
                    {state === 'loading' ? (
                        <>
                            <Skeleton circle width={120} height={120} className="sm:hidden" />
                            <Skeleton circle width={170} height={170} className="hidden sm:block" />
                        </>
                    ) : photo ? (
                        <img
                            src={commonsPhotoUrl(photo.fileName)}
                            alt={`${artistName} 사진`}
                            onError={() => setPhotoFailed(true)}
                            className={`${COVER} shrink-0 bg-mb-surface-2 object-cover`}
                        />
                    ) : coverUrl ? (
                        <CoverArt src={coverUrl} alt="" className={COVER} />
                    ) : (
                        <Avatar name={artistName} size={170} className="text-[64px]" />
                    )}
                    <div className="min-w-0">
                        <h1 className="text-[28px] font-bold leading-tight text-mb-text [overflow-wrap:anywhere] sm:text-[40px]">
                            {artistName}
                        </h1>
                        {photo && <ArtistPhotoCredit image={photo} className="mt-2" />}
                    </div>
                </div>

                <div className="w-full lg:w-[320px] lg:shrink-0">
                    <StatTriplet items={statItems} />
                    <Button className="mt-4 w-full" onClick={reviews.openDialog} disabled={ratingUnavailable}>
                        {reviews.writeLabel}
                    </Button>
                    {reviews.ratings.state === 'error' && (
                        <ErrorNotice className="mt-2">아티스트 평가를 불러오지 못했습니다.</ErrorNotice>
                    )}
                </div>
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
                    <Tabs className="mt-8" label="아티스트 탭" idBase="artist" value={tab} onChange={setTab} items={tabItems} />

                    <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
                        <div {...tabPanelProps('artist', tab)} className="min-w-0">
                            {tab === 'home' ? (
                                <>
                                    <SongStatsLine artistName={artistName} stats={stats} />

                                    <section aria-labelledby="top-tracks-heading">
                                        <h2 id="top-tracks-heading" className="mb-3 text-xl font-semibold">인기 곡</h2>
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

                                    {previewReviews.length > 0 && (
                                        <section className="mt-8">
                                            <SectionHeader title="인기 리뷰" onMore={() => setTab('reviews')} moreLabel="리뷰 탭에서 더 보기" />
                                            <div className="grid gap-3">{previewReviews.map((review) => reviews.renderReview(review))}</div>
                                        </section>
                                    )}

                                    {concerts.state === 'ready' && concerts.items.length > 0 && (
                                        <section className="mt-8">
                                            <SectionHeader title="다가오는 공연" onMore={() => setTab('concerts')} moreLabel="공연 탭에서 더 보기" />
                                            <ul className="divide-y divide-mb-border overflow-hidden rounded-lg bg-mb-surface">
                                                {concerts.items.slice(0, HOME_CONCERT_COUNT).map((concert) => (
                                                    <ConcertRow key={concert.kopisId} concert={concert} />
                                                ))}
                                            </ul>
                                        </section>
                                    )}

                                    {albums.length > 0 && (
                                        <section className="mt-8">
                                            <SectionHeader title="앨범" onMore={() => setTab('albums')} moreLabel="전체 보기" />
                                            <AlbumGrid albums={albums.slice(0, HOME_ALBUM_COUNT)} />
                                        </section>
                                    )}
                                </>
                            ) : tab === 'concerts' ? (
                                <ArtistConcerts artistName={artistName} artistId={artistId} concerts={concertData} />
                            ) : tab === 'reviews' ? (
                                <ArtistReviewsTab reviews={reviews} unavailable={ratingUnavailable} />
                            ) : (
                                <section aria-labelledby="albums-heading">
                                    <h2 id="albums-heading" className="mb-3 text-xl font-semibold">앨범</h2>
                                    {albums.length === 0 ? (
                                        <EmptyState title="앨범 정보가 없습니다" description="이 아티스트의 앨범을 찾지 못했습니다." />
                                    ) : (
                                        <AlbumGrid albums={albums} />
                                    )}
                                </section>
                            )}
                        </div>

                        <aside className={`lg:sticky lg:top-20 lg:self-start ${hasInfo ? '' : 'hidden'}`}>
                            <Card>
                                <h2 className="text-xl font-semibold text-mb-text">정보</h2>
                                <InfoGrid items={info} single className="mt-2" />
                            </Card>
                        </aside>
                    </div>
                </>
            )}

            {reviews.dialogElement}
        </div>
    )
}

// 아티스트가 바뀌면 이전 아티스트의 곡이 잠깐 보이지 않도록 상태를 새로 시작한다.
export default function ArtistPage() {
    const { artistName } = useParams()
    const [searchParams] = useSearchParams()
    // 곡 상세에서 넘어올 때 iTunes 아티스트 ID를 함께 받아 같은 이름의 다른 아티스트와 구분한다.
    const rawId = searchParams.get('id')
    const artistId = rawId && /^\d+$/.test(rawId) ? rawId : null
    return <ArtistContent key={`${artistName}:${artistId ?? ''}`} artistName={artistName} artistId={artistId} />
}
