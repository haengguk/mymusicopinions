import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Check, Clock, Headphones, Link2 } from 'lucide-react'
import api from '../api/axios'
import { addListenLater, listenSavedToast, removeListenLater } from '../api/listens'
import { useAuth } from '../context/authState'
import { useToast } from '../context/toastState'
import { useApiData } from '../hooks/useApiData'
import { usePagedList } from '../hooks/usePagedList'
import useDocumentTitle from '../hooks/useDocumentTitle'
import {
    ActionList,
    AppleMusicLink,
    Avatar,
    Button,
    Card,
    CoverArt,
    CoverCard,
    EmptyState,
    ErrorNotice,
    IconSwap,
    InfoGrid,
    RatingHistogram,
    ReviewCard,
    ReviewDialog,
    SectionHeader,
    Skeleton,
    StatTriplet,
    SwapText,
    Tabs,
    tabPanelProps,
} from '../components/ui'
import AlbumTracklist from '../components/song/AlbumTracklist'
import AddToListDialog from '../components/lists/AddToListDialog'
import ListenDialog from '../components/listens/ListenDialog'
import RelatedLists from '../components/lists/RelatedLists'
import { logError } from '../utils/logError'
import { formatRating } from '../utils/rating'

const SORT_ITEMS = [
    { key: 'createdAt', label: '최신순' },
    { key: 'likeCount', label: '추천순' },
]
const POPULAR_COUNT = 3
const REVIEW_PAGE_SIZE = 10
const OTHER_ALBUM_COUNT = 4

function PageShell({ children }) {
    return <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 md:px-6">{children}</div>
}

// 같은 아티스트의 다른 앨범. 불러오지 못하면 사이드바에서 조용히 뺌
function OtherAlbums({ artist, currentId }) {
    const { data } = useApiData(artist ? `/api/artists/${encodeURIComponent(artist)}/albums` : null)
    const albums = (Array.isArray(data) ? data : [])
        .filter((album) => album.collectionId && String(album.collectionId) !== String(currentId))
        .slice(0, OTHER_ALBUM_COUNT)
    if (albums.length === 0) return null

    return (
        <section className="mt-6" aria-labelledby="other-albums-heading">
            <h2 id="other-albums-heading" className="mb-3 text-lg font-semibold">{artist}의 다른 앨범</h2>
            <div className="grid grid-cols-2 gap-3">
                {albums.map((album) => (
                    <CoverCard
                        key={album.collectionId}
                        to={`/albums/${album.collectionId}`}
                        cover={album.artworkUrl100?.replace('100x100', '300x300')}
                        title={album.collectionName}
                        artist={album.releaseDate ? String(new Date(album.releaseDate).getFullYear()) : undefined}
                    />
                ))}
            </div>
        </section>
    )
}

export default function AlbumDetailPage() {
    const { itunesCollectionId } = useParams()
    const location = useLocation()
    const navigate = useNavigate()
    const { user } = useAuth()
    const toast = useToast()
    const [searchParams, setSearchParams] = useSearchParams()
    const tab = searchParams.get('tab') === 'reviews' ? 'reviews' : 'home'

    const album = useApiData(`/api/albums/${itunesCollectionId}`)
    const ratings = useApiData(`/api/albums/${itunesCollectionId}/ratings`)
    const status = useApiData(user ? `/api/albums/${itunesCollectionId}/status` : null)
    const [reviewSort, setReviewSort] = useState('createdAt')
    const popular = usePagedList(`/api/albums/${itunesCollectionId}/reviews?sort=likeCount`, POPULAR_COUNT)
    const list = usePagedList(`/api/albums/${itunesCollectionId}/reviews?sort=${reviewSort}`, REVIEW_PAGE_SIZE)

    const [dialog, setDialog] = useState(null)
    const [listDialogOpen, setListDialogOpen] = useState(false)
    const [listenDialogOpen, setListenDialogOpen] = useState(false)
    const [copied, setCopied] = useState(false)
    const [busyId, setBusyId] = useState(null)
    const [listenLaterBusy, setListenLaterBusy] = useState(false)
    const [actionError, setActionError] = useState(null)
    // 대화상자가 닫힌 뒤 띄울 토스트: { message, action? }
    const pendingToastRef = useRef(null)
    const copiedTimerRef = useRef(null)
    useEffect(() => () => window.clearTimeout(copiedTimerRef.current), [])

    const data = album.data
    useDocumentTitle(data ? `${data.title} · ${data.artist}` : '앨범')

    const myReview = user ? status.data?.myReview ?? null : null
    const summary = ratings.data
    const hasRatings = Boolean(summary) && summary.reviewCount > 0

    // 로그인 후 이 앨범으로 돌아오도록 현재 위치를 넘김
    const requireLogin = () => navigate('/login', { state: { from: location } })

    const changeTab = (key) => {
        setSearchParams(key === 'reviews' ? { tab: 'reviews' } : {}, { replace: true })
    }

    const goBack = () => {
        // 외부에서 바로 들어온 경우 되돌아갈 기록이 없으므로 음악 찾기로 이동
        if (location.key === 'default') {
            navigate('/songs')
        } else {
            navigate(-1)
        }
    }

    const refreshAll = () => {
        ratings.retry()
        status.retry()
        popular.reload()
        list.reload()
    }

    const openReviewDialog = () => {
        if (!user) {
            requireLogin()
            return
        }
        setDialog(myReview ? { mode: 'edit', review: myReview } : { mode: 'create' })
    }

    // 모달이 닫힌 뒤에 띄워야 배경막 아래에 가려지지 않음
    const showPendingToast = () => {
        if (!pendingToastRef.current) return
        toast(pendingToastRef.current.message, { action: pendingToastRef.current.action })
        pendingToastRef.current = null
    }

    const submitReview = async (rating, comment, listen) => {
        const isEdit = dialog.mode === 'edit'
        let created
        try {
            if (isEdit) {
                await api.put(`/api/reviews/${dialog.review.id}`, { rating, comment })
            } else {
                const listenFields = listen ? { listenedOn: listen.listenedOn, relisten: listen.relisten } : {}
                created = (await api.post(`/api/albums/${itunesCollectionId}/reviews`, { rating, comment, ...listenFields })).data
            }
        } catch (error) {
            logError('Album review submit failed', error)
            return error.response?.data?.message
                || (isEdit ? '리뷰를 수정하지 못했습니다. 잠시 후 다시 시도해 주세요.' : '리뷰를 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.')
        }
        refreshAll()
        pendingToastRef.current = isEdit
            ? { message: '리뷰를 수정했습니다' }
            : {
                message: listen ? '리뷰를 등록하고 들은 기록에 남겼습니다' : '리뷰를 등록했습니다',
                action: created?.id ? { label: '리뷰 보기', to: `/reviews/${created.id}` } : undefined,
            }
        return ''
    }

    const handleDelete = async (reviewId) => {
        setBusyId(reviewId)
        setActionError(null)
        try {
            await api.delete(`/api/reviews/${reviewId}`)
            toast('리뷰를 삭제했습니다')
            refreshAll()
        } catch (error) {
            logError('Album review delete failed', error)
            setActionError({
                key: reviewId,
                message: error.response?.data?.message || '리뷰를 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.',
            })
        } finally {
            setBusyId(null)
        }
    }

    const handleToggleLike = async (reviewId) => {
        if (!user) {
            requireLogin()
            return
        }
        setActionError(null)
        try {
            await api.post(`/api/reviews/${reviewId}/like`)
            popular.reload()
            list.reload()
        } catch (error) {
            logError('Review like failed', error)
            setActionError({ key: reviewId, message: '도움돼요를 반영하지 못했습니다. 잠시 후 다시 시도해 주세요.' })
        }
    }

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href)
            setCopied(true)
            window.clearTimeout(copiedTimerRef.current)
            copiedTimerRef.current = window.setTimeout(() => setCopied(false), 2000)
        } catch (error) {
            logError('Copy failed', error)
            setActionError({ key: 'panel', message: '링크를 복사하지 못했습니다.' })
        }
    }

    if (album.state === 'loading' && !data) {
        return (
            <PageShell>
                <div className="flex gap-5" aria-busy="true">
                    <Skeleton width={200} height={200} />
                    <div className="flex-1">
                        <Skeleton height={40} width="60%" />
                        <Skeleton height={20} width="30%" className="mt-2" />
                    </div>
                </div>
            </PageShell>
        )
    }

    if (album.state === 'error' && !data) {
        return (
            <PageShell>
                <div className="flex items-center gap-2">
                    <ErrorNotice>앨범 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</ErrorNotice>
                    <Button variant="ghost" size="sm" onClick={album.retry}>다시 시도</Button>
                </div>
                <EmptyState className="mt-4" title="앨범을 열 수 없습니다" description="주소를 확인하거나 앨범을 다시 검색해 주세요." actionLabel="음악 찾기" actionTo="/songs" />
            </PageShell>
        )
    }

    const writeLabel = !user ? '로그인하고 평가하기' : myReview ? '리뷰 수정' : '평가하기'
    const unavailable = Boolean(data.catalogStatus) && data.catalogStatus !== 'ACTIVE'
    const cover = data.imageUrl?.replace('100x100', '300x300')
    const subline = [data.releaseYear, data.trackCount ? `${data.trackCount}곡` : null, data.genre].filter(Boolean).join(' · ')
    const artistPath = `/artists/${encodeURIComponent(data.artist)}${data.itunesArtistId ? `?id=${data.itunesArtistId}` : ''}`
    const tracks = data.tracks || []

    const stats = [
        { label: '총 평가', value: summary ? summary.reviewCount : null },
        hasRatings
            ? { label: '평균 평점', value: Number(summary.averageRating).toFixed(1), suffix: '/ 5' }
            : { label: '평균 평점', value: null },
        myReview
            ? { label: '내 평점', value: formatRating(myReview.rating), suffix: '/ 5' }
            : { label: '내 평점', value: null },
    ]

    const openListDialog = () => {
        if (!user) {
            requireLogin()
            return
        }
        setListDialogOpen(true)
    }

    const openListenDialog = () => {
        if (!user) {
            requireLogin()
            return
        }
        setListenDialogOpen(true)
    }

    const listenLater = Boolean(user) && Boolean(status.data?.listenLater)
    const listenCount = user ? status.data?.listenCount ?? 0 : 0

    const handleToggleListenLater = async () => {
        if (!user) {
            requireLogin()
            return
        }
        if (listenLaterBusy) return
        const next = !listenLater
        setListenLaterBusy(true)
        setActionError(null)
        try {
            if (next) {
                await addListenLater('ALBUM', itunesCollectionId)
            } else {
                await removeListenLater('ALBUM', itunesCollectionId)
            }
            status.retry()
            if (next) {
                toast('나중에 듣기에 담았습니다', { action: { label: '나중에 듣기 보기', to: '/profile', state: { tab: 'listenLater' } } })
            } else {
                toast('나중에 듣기에서 뺐습니다')
            }
        } catch (error) {
            logError('Album listen later failed', error)
            setActionError({ key: 'panel', message: error.response?.data?.message || '나중에 듣기에 반영하지 못했습니다. 잠시 후 다시 시도해 주세요.' })
        } finally {
            setListenLaterBusy(false)
        }
    }

    const actionItems = [
        { key: 'write', label: writeLabel, onClick: openReviewDialog },
        {
            key: 'listen',
            label: listenCount > 0 ? `들은 날 기록 · ${listenCount}회` : '들은 날 기록',
            leading: <Headphones className="h-4 w-4" aria-hidden="true" />,
            onClick: openListenDialog,
        },
        {
            key: 'listenLater',
            label: listenLater ? '나중에 듣기 해제' : '나중에 듣기',
            leading: <Clock className="h-4 w-4" aria-hidden="true" />,
            onClick: handleToggleListenLater,
            active: listenLater,
        },
        { key: 'addToList', label: '리스트에 추가', onClick: openListDialog },
        {
            key: 'copy',
            label: <SwapText>{copied ? '복사됨' : '링크 복사'}</SwapText>,
            leading: <IconSwap from={Link2} to={Check} done={copied} />,
            onClick: copyLink,
        },
    ]

    const reviewError = (retry) => (
        <div className="flex items-center gap-2">
            <ErrorNotice>리뷰를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</ErrorNotice>
            <Button variant="ghost" size="sm" onClick={retry}>다시 시도</Button>
        </div>
    )

    const renderReview = (review, id) => (
        <ReviewCard
            key={review.id}
            id={id}
            review={review}
            isOwner={Boolean(user) && user.username === review.username}
            reportable
            busy={busyId === review.id}
            error={actionError?.key === review.id ? actionError.message : ''}
            onToggleLike={() => handleToggleLike(review.id)}
            onEdit={() => setDialog({ mode: 'edit', review })}
            onDelete={() => handleDelete(review.id)}
        />
    )

    const emptyReviews = (
        <EmptyState
            title="아직 리뷰가 없습니다"
            description="첫 평가를 남겨 보세요."
            actionLabel={writeLabel}
            onAction={openReviewDialog}
        />
    )

    const otherReviews = myReview ? list.items.filter((review) => review.id !== myReview.id) : list.items

    return (
        <PageShell>
            <button
                type="button"
                onClick={goBack}
                className="relative mb-6 inline-flex h-9 items-center gap-1.5 rounded-full before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] bg-mb-surface pl-3 pr-4 text-sm font-medium text-mb-text hover:bg-mb-border"
            >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                뒤로
            </button>

            <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div className="flex gap-4 sm:gap-6">
                    <CoverArt src={cover} alt={`${data.title} 커버`} className="h-[120px] w-[120px] sm:h-[200px] sm:w-[200px]" />
                    <div className="min-w-0 self-center lg:self-end">
                        <h1 className="text-[28px] font-bold leading-tight text-mb-text sm:text-[40px]">{data.title}</h1>
                        <Link to={artistPath} className="mt-3 inline-flex items-center gap-2 rounded font-semibold text-mb-text hover:underline">
                            <Avatar name={data.artist} size={32} />
                            {data.artist}
                        </Link>
                        {subline && <p className="mt-2 text-mb-text-2">{subline}</p>}
                    </div>
                </div>

                <div className="w-full lg:w-[320px] lg:shrink-0">
                    {summary ? (
                        <StatTriplet items={stats} />
                    ) : (
                        <p role={ratings.state === 'error' ? 'alert' : 'status'} className={`flex items-center gap-2 text-sm ${ratings.state === 'error' ? 'text-mb-danger' : 'text-mb-text-2'}`}>
                            {ratings.state === 'error' ? '평점 정보를 불러오지 못했습니다.' : '평점 정보를 불러오는 중입니다.'}
                            {ratings.state === 'error' && <Button variant="ghost" size="sm" onClick={ratings.retry}>다시 시도</Button>}
                        </p>
                    )}
                    <Button className="mt-4 w-full" onClick={openReviewDialog}>{writeLabel}</Button>
                </div>
            </header>

            {unavailable && (
                <p role="status" className="mt-6 rounded-lg bg-mb-surface px-4 py-3 text-sm text-mb-text-2">
                    이 앨범은 현재 Apple Music에서 제공되지 않아 커버와 스토어 링크를 보여 주지 않습니다. 남겨 둔 리뷰는 그대로 볼 수 있습니다.
                </p>
            )}

            <Tabs
                className="mt-8"
                label="앨범 상세 탭"
                idBase="album-detail"
                value={tab}
                onChange={changeTab}
                items={[
                    { key: 'home', label: '홈' },
                    { key: 'reviews', label: `리뷰${summary ? ` ${summary.reviewCount}` : ''}` },
                ]}
            />

            {tab === 'home' ? (
                <div {...tabPanelProps('album-detail', tab)} className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                    <aside className="lg:sticky lg:top-20 lg:order-2 lg:self-start">
                        <ActionList items={actionItems} />
                        <div className="mt-2 flex flex-col items-start">
                            <AppleMusicLink href={data.storeUrl} />
                        </div>
                        <span className="sr-only" role="status">{copied ? '링크를 복사했습니다' : ''}</span>
                        {actionError?.key === 'panel' && <ErrorNotice className="mt-2">{actionError.message}</ErrorNotice>}
                        <OtherAlbums artist={data.artist} currentId={itunesCollectionId} />
                    </aside>

                    <div className="min-w-0 lg:order-1">
                        {tracks.length > 0 && <AlbumTracklist tracks={tracks} />}

                        <section className={tracks.length > 0 ? 'mt-8' : ''} aria-labelledby="info-heading">
                            <h2 id="info-heading" className="mb-3 text-xl font-semibold">정보</h2>
                            <Card>
                                {summary ? (
                                    <RatingHistogram distribution={summary.distribution} />
                                ) : ratings.state === 'error' ? (
                                    <ErrorNotice>평점 분포를 불러오지 못했습니다.</ErrorNotice>
                                ) : (
                                    <Skeleton height={124} />
                                )}
                                <InfoGrid
                                    className="mt-4"
                                    items={[
                                        { label: '아티스트', value: data.artist },
                                        { label: '발매 연도', value: data.releaseYear },
                                        { label: '장르', value: data.genre },
                                        { label: '수록곡', value: data.trackCount ? `${data.trackCount}곡` : null },
                                        { label: '출처', value: 'iTunes' },
                                    ]}
                                />
                            </Card>
                        </section>

                        <section className="mt-8">
                            <SectionHeader title="인기 리뷰" />
                            {popular.loading && popular.items.length === 0 && <Skeleton height={140} borderRadius={8} />}
                            {popular.error && reviewError(popular.reload)}
                            {!popular.loading && !popular.error && popular.items.length === 0 && emptyReviews}
                            {popular.items.length > 0 && !popular.error && (
                                <div className="grid gap-3">{popular.items.map((review) => renderReview(review))}</div>
                            )}
                            {summary && summary.reviewCount > POPULAR_COUNT && (
                                <div className="mt-4 flex justify-center">
                                    <Button variant="secondary" onClick={() => changeTab('reviews')}>리뷰 더 보기</Button>
                                </div>
                            )}
                        </section>

                        <RelatedLists key={itunesCollectionId} url={`/api/albums/${itunesCollectionId}/lists?size=3`} heading="이 앨범이 담긴 리스트" />
                    </div>
                </div>
            ) : (
                <div {...tabPanelProps('album-detail', tab)} className="mt-6 max-w-[760px]">
                    <Tabs variant="segment" label="리뷰 정렬" value={reviewSort} onChange={setReviewSort} items={SORT_ITEMS} />

                    {myReview && (
                        <section className="mt-4">
                            <h2 className="mb-2 text-xl font-semibold">내 리뷰</h2>
                            {renderReview(myReview, 'my-review')}
                        </section>
                    )}

                    <div className="mt-4 grid gap-3">
                        {list.loading && list.items.length === 0 && <Skeleton height={140} borderRadius={8} />}
                        {list.error && reviewError(list.items.length === 0 ? list.reload : list.loadMore)}
                        {!list.loading && !list.error && otherReviews.length === 0 && !myReview && emptyReviews}
                        {otherReviews.map((review) => renderReview(review))}
                    </div>
                    {!list.last && !list.error && (
                        <div className="mt-4 flex justify-center">
                            <Button variant="secondary" loading={list.loading} onClick={list.loadMore}>더 보기</Button>
                        </div>
                    )}
                </div>
            )}

            {listDialogOpen && (
                <AddToListDialog
                    type="ALBUM"
                    itunesId={Number(itunesCollectionId)}
                    targetTitle={data.title}
                    onClose={() => setListDialogOpen(false)}
                />
            )}

            {listenDialogOpen && (
                <ListenDialog
                    type="ALBUM"
                    itunesId={Number(itunesCollectionId)}
                    targetTitle={data.title}
                    defaultRelisten={listenCount > 0 || Boolean(myReview)}
                    onSaved={(result) => {
                        pendingToastRef.current = listenSavedToast(result)
                        status.retry()
                    }}
                    onClose={() => {
                        setListenDialogOpen(false)
                        showPendingToast()
                    }}
                />
            )}

            {dialog && (
                <ReviewDialog
                    key={dialog.mode}
                    title={`${data.title} 리뷰`}
                    placeholder="이 앨범에 대한 생각을 남겨 주세요."
                    initialRating={Number(dialog.review?.rating) || 0}
                    initialComment={dialog.review?.comment || ''}
                    submitLabel={dialog.mode === 'edit' ? '저장' : '등록'}
                    listenOption={dialog.mode === 'edit' ? null : { defaultRelisten: listenCount > 0 }}
                    onSubmit={submitReview}
                    onClose={() => {
                        setDialog(null)
                        showPendingToast()
                    }}
                />
            )}
        </PageShell>
    )
}
