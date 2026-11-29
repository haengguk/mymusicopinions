import { useState, useEffect } from 'react'
import { useParams, useLocation, useNavigate } from 'react-router-dom'
import { motion as Motion, useReducedMotion } from 'framer-motion'
import {
    Star,
    ArrowLeft,
    Play,
    Pause,
    Heart,
    Bookmark,
    ThumbsUp,
    Pencil,
    Trash2,
    LoaderCircle,
    Music,
} from 'lucide-react'
import YouTube from 'react-youtube'
import api from '../api/axios'
import { useAuth } from '../context/authState'

const STARS = [1, 2, 3, 4, 5]
const emptyStatus = { liked: false, favorited: false, reviewed: false, myReview: null }

const focusRing =
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--song-accent)]'
const buttonBase = `inline-flex h-11 items-center justify-center gap-2 rounded-md border px-4 text-[15px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`
const buttonPrimary = `${buttonBase} border-[var(--song-accent)] bg-[var(--song-accent)] text-white hover:bg-[var(--song-accent-strong)]`
const buttonSecondary = `${buttonBase} border-[var(--song-border)] bg-white text-[var(--song-ink)] hover:bg-[var(--song-fill)]`
const buttonToggled = `${buttonBase} border-[var(--song-accent)] bg-[var(--song-accent-tint)] text-[var(--song-accent)]`
const textareaStyle = `w-full rounded-md border border-[var(--song-border)] bg-white px-4 py-3 text-base leading-7 text-[var(--song-ink)] placeholder:text-[var(--song-muted)] ${focusRing}`

const mapSongData = (rawSong = {}) => ({
    ...rawSong,
    trackName: rawSong.trackName || rawSong.title || '',
    artistName: rawSong.artistName || rawSong.artist || '',
    collectionName: rawSong.collectionName || rawSong.album || '',
    artworkUrl100: rawSong.artworkUrl100 || rawSong.imageUrl || null,
    primaryGenreName: rawSong.primaryGenreName || rawSong.genre || '',
    releaseDate: rawSong.releaseDate
        ? rawSong.releaseDate
        : rawSong.releaseYear
            ? new Date(rawSong.releaseYear, 0, 1).toISOString()
            : null,
    trackId: rawSong.itunesTrackId || rawSong.trackId || rawSong.id,
    itunesTrackId: rawSong.itunesTrackId || rawSong.trackId || null,
    previewUrl: rawSong.previewUrl || null,
    likeCount: rawSong.likeCount || 0,
})

const formatDate = (dateString) => {
    if (!dateString) return '날짜 정보 없음'
    return new Date(dateString).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    })
}

const formatYear = (dateString) => {
    if (!dateString) return null
    return new Date(dateString).getFullYear()
}

const resolveSongRecord = async (trackKey) => {
    if (!trackKey) return null

    try {
        const response = await api.get(`/api/songs/itunes/${trackKey}`)
        return mapSongData(response.data)
    } catch {
        try {
            const fallbackResponse = await api.get(`/api/songs/${trackKey}`)
            return mapSongData(fallbackResponse.data)
        } catch (fallbackError) {
            console.error('Failed to resolve song record', fallbackError)
            return null
        }
    }
}

const fetchRatingSummary = async (songId) => {
    const { data } = await api.get(`/api/songs/${songId}/ratings`)
    return {
        reviewCount: data.reviewCount || 0,
        averageRating: data.averageRating || 0,
        counts: data.counts || {},
    }
}

function Stars({ value }) {
    return (
        <span
            className="inline-flex items-center gap-0.5 text-[var(--song-accent)]"
            role="img"
            aria-label={`5점 만점에 ${value}점`}
        >
            {STARS.map((star) => (
                <Star
                    key={star}
                    aria-hidden="true"
                    className={`h-4 w-4 ${star <= value ? 'fill-current' : 'fill-transparent opacity-30'}`}
                />
            ))}
        </span>
    )
}

function RatingInput({ value, onChange, label }) {
    return (
        <div role="radiogroup" aria-label={label} className="flex gap-1">
            {STARS.map((star) => (
                <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={star === value}
                    aria-label={`${star}점`}
                    onClick={() => onChange(star)}
                    className={`rounded p-1 text-[var(--song-accent)] ${focusRing}`}
                >
                    <Star
                        className={`h-7 w-7 ${star <= value ? 'fill-current' : 'fill-transparent opacity-35'}`}
                    />
                </button>
            ))}
        </div>
    )
}

function RatingHistogram({ counts, total }) {
    const reduceMotion = useReducedMotion()
    const max = Math.max(1, ...STARS.map((star) => counts[star] || 0))
    const summary = STARS.map((star) => `${star}점 ${counts[star] || 0}명`).join(', ')

    return (
        <div role="img" aria-label={`평점 분포: ${summary}`}>
            <div className="flex h-24 items-end gap-2 border-b border-[var(--song-border)]">
                {STARS.map((star) => {
                    const count = counts[star] || 0
                    return (
                        <div key={star} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                            <span className="text-xs tabular-nums text-[var(--song-muted)]">{count}</span>
                            <Motion.div
                                initial={reduceMotion ? false : { scaleY: 0 }}
                                animate={{ scaleY: 1 }}
                                transition={{ duration: 0.5, delay: star * 0.04, ease: [0.16, 1, 0.3, 1] }}
                                style={{
                                    height: count ? `${Math.max(8, (count / max) * 56)}px` : '3px',
                                    transformOrigin: 'bottom',
                                }}
                                className={`w-full rounded-t-sm ${
                                    count ? 'bg-[var(--song-accent)]' : 'bg-[var(--song-border)]'
                                }`}
                            />
                        </div>
                    )
                })}
            </div>
            <div className="mt-1.5 flex gap-2 text-xs tabular-nums text-[var(--song-muted)]">
                {STARS.map((star) => (
                    <span key={star} className="flex-1 text-center">
                        {star}점
                    </span>
                ))}
            </div>
            <span className="sr-only">총 {total}명이 평가했습니다.</span>
        </div>
    )
}

export default function SongDetailPage() {
    const { itunesTrackId } = useParams()
    const location = useLocation()
    const navigate = useNavigate()
    const { user } = useAuth()

    const [songInfo, setSongInfo] = useState(() =>
        location.state?.track ? mapSongData(location.state.track) : null
    )
    const [resolvedSongRecord, setResolvedSongRecord] = useState(() => ({
        trackKey: itunesTrackId,
        id: location.state?.track?.id || null,
    }))
    const resolvedSongId = resolvedSongRecord.trackKey === itunesTrackId
        ? resolvedSongRecord.id
        : null
    const [songLoading, setSongLoading] = useState(!location.state?.track)
    const [songError, setSongError] = useState('')

    const [reviews, setReviews] = useState([])
    const [reviewsState, setReviewsState] = useState('loading')
    const [ratingSummary, setRatingSummary] = useState(null)
    const [summaryError, setSummaryError] = useState(false)
    const [actionError, setActionError] = useState(null)
    const [status, setStatus] = useState(emptyStatus)
    const [likeCount, setLikeCount] = useState(location.state?.track?.likeCount || 0)
    const [videoId, setVideoId] = useState(null)
    const [reviewSort, setReviewSort] = useState('latest')
    const [showReviewForm, setShowReviewForm] = useState(false)
    const [rating, setRating] = useState(0)
    const [comment, setComment] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState('')
    const [playing, setPlaying] = useState(false)
    const [editingReviewId, setEditingReviewId] = useState(null)
    const [editingReviewRating, setEditingReviewRating] = useState(5)
    const [editingReviewComment, setEditingReviewComment] = useState('')
    const [reviewActionLoadingId, setReviewActionLoadingId] = useState(null)
    const [confirmReviewDeleteId, setConfirmReviewDeleteId] = useState(null)

    // 로그인 후 이 곡으로 돌아오도록 현재 위치를 넘긴다.
    const requireLogin = () => navigate('/login', { state: { from: location } })

    const refreshSummary = async (songId) => {
        try {
            setRatingSummary(await fetchRatingSummary(songId))
            setSummaryError(false)
        } catch (error) {
            console.error('Failed to fetch rating summary', error)
            setSummaryError(true)
        }
    }

    const refreshStatus = async (songId) => {
        if (!user) return
        try {
            const statusRes = await api.get(`/api/songs/${songId}/status`)
            setStatus({ ...emptyStatus, ...statusRes.data })
        } catch (error) {
            console.error('Failed to fetch song status', error)
        }
    }

    const refreshReviews = async (songId) => {
        const reviewResponse = await api.get(`/api/reviews?songId=${songId}&sort=${reviewSort}`)
        setReviews(reviewResponse.data.content || reviewResponse.data)
        setReviewsState('ready')
    }

    const ensureSongId = async () => {
        if (resolvedSongId) return resolvedSongId

        const resolvedSong = await resolveSongRecord(itunesTrackId)
        if (!resolvedSong?.id) return null

        setSongInfo((prev) => ({ ...(prev || {}), ...resolvedSong }))
        setResolvedSongRecord({ trackKey: itunesTrackId, id: resolvedSong.id })
        return resolvedSong.id
    }

    useEffect(() => {
        let active = true

        if (!itunesTrackId) {
            navigate('/songs')
            return undefined
        }

        const fetchSongDetailsAndStatus = async () => {
            setSongLoading(true)
            setSongError('')
            setVideoId(null)

            const dbSong = await resolveSongRecord(itunesTrackId)

            if (!active) return

            if (!dbSong) {
                setSongError('곡 정보를 찾을 수 없습니다.')
                setSongLoading(false)
                return
            }

            setSongInfo(dbSong)
            setResolvedSongRecord({ trackKey: itunesTrackId, id: dbSong.id || null })
            setLikeCount(dbSong.likeCount || 0)

            if (user && dbSong.id) {
                try {
                    const statusRes = await api.get(`/api/songs/${dbSong.id}/status`)
                    if (active) {
                        setStatus({ ...emptyStatus, ...statusRes.data })
                    }
                } catch (error) {
                    console.error('Failed to fetch song status', error)
                    if (active) {
                        setStatus(emptyStatus)
                    }
                }
            } else {
                setStatus(emptyStatus)
            }

            if (active) {
                setSongLoading(false)
            }
        }

        fetchSongDetailsAndStatus()

        return () => {
            active = false
        }
    }, [itunesTrackId, navigate, user])

    useEffect(() => {
        if (!resolvedSongId) return undefined

        let active = true

        const loadSummary = async () => {
            try {
                const summary = await fetchRatingSummary(resolvedSongId)
                if (!active) return
                setRatingSummary(summary)
                setSummaryError(false)
            } catch (error) {
                console.error('Failed to fetch rating summary', error)
                if (active) setSummaryError(true)
            }
        }

        loadSummary()

        return () => {
            active = false
        }
    }, [resolvedSongId])

    useEffect(() => {
        if (!resolvedSongId) return undefined

        let active = true

        const fetchReviews = async () => {
            setReviewsState('loading')
            try {
                const reviewResponse = await api.get(`/api/reviews?songId=${resolvedSongId}&sort=${reviewSort}`)
                if (!active) return
                setReviews(reviewResponse.data.content || reviewResponse.data)
                setReviewsState('ready')
            } catch (error) {
                console.error('Failed to fetch reviews', error)
                if (active) setReviewsState('error')
            }
        }

        fetchReviews()

        return () => {
            active = false
        }
    }, [resolvedSongId, reviewSort])

    useEffect(() => {
        let active = true

        const fetchYoutubeVideo = async () => {
            if (!songInfo?.artistName || !songInfo?.trackName) return

            try {
                const queryTerm = `${songInfo.artistName} ${songInfo.trackName} official audio`
                const res = await api.get(`/api/music/youtube-video?term=${encodeURIComponent(queryTerm)}`)
                if (active && res.data?.videoId) {
                    setVideoId(res.data.videoId)
                }
            } catch (error) {
                console.error('Failed to fetch YouTube video ID', error)
            }
        }

        if (songInfo) {
            fetchYoutubeVideo()
        }

        return () => {
            active = false
        }
    }, [songInfo])

    const handleToggleLike = async () => {
        if (!user) {
            requireLogin()
            return
        }

        const songId = await ensureSongId()
        if (!songId) return

        setActionError(null)
        try {
            await api.post(`/api/songs/${songId}/like`)
            setLikeCount((prev) => (status.liked ? Math.max(prev - 1, 0) : prev + 1))
            setStatus((prev) => ({ ...prev, liked: !prev.liked }))
        } catch (error) {
            console.error('Like failed', error)
            setActionError({ key: 'panel', message: '좋아요를 반영하지 못했습니다. 잠시 후 다시 시도해 주세요.' })
        }
    }

    const handleToggleFavorite = async () => {
        if (!user) {
            requireLogin()
            return
        }

        const songId = await ensureSongId()
        if (!songId) return

        setActionError(null)
        try {
            await api.post(`/api/songs/${songId}/favorite`)
            setStatus((prev) => ({ ...prev, favorited: !prev.favorited }))
        } catch (error) {
            console.error('Favorite failed', error)
            setActionError({ key: 'panel', message: '보관함에 반영하지 못했습니다. 잠시 후 다시 시도해 주세요.' })
        }
    }

    const handleToggleReviewLike = async (reviewId) => {
        if (!user) {
            requireLogin()
            return
        }

        setActionError(null)
        try {
            await api.post(`/api/reviews/${reviewId}/like`)
            const songId = resolvedSongId || (await ensureSongId())
            if (!songId) return

            await refreshReviews(songId)
            await refreshStatus(songId)
        } catch (error) {
            console.error('Review like failed', error)
            setActionError({ key: reviewId, message: '도움돼요를 반영하지 못했습니다. 잠시 후 다시 시도해 주세요.' })
        }
    }

    const handleWriteReview = () => {
        if (!user) {
            requireLogin()
            return
        }

        if (status.myReview) {
            startReviewEdit(status.myReview)
            document.getElementById('my-review')?.scrollIntoView({ block: 'center' })
            return
        }

        setShowReviewForm((prev) => !prev)
    }

    const handleReviewSubmit = async (e) => {
        e.preventDefault()

        if (!user) {
            requireLogin()
            return
        }

        if (status.reviewed) {
            setSubmitError('이미 리뷰를 작성하셨습니다.')
            return
        }

        if (rating < 1) {
            setSubmitError('평점을 선택해 주세요.')
            return
        }

        if (!songInfo) return

        setIsSubmitting(true)
        setSubmitError('')

        const payload = {
            itunesTrackId: songInfo.itunesTrackId || songInfo.trackId,
            title: songInfo.trackName,
            artist: songInfo.artistName,
            album: songInfo.collectionName,
            imageUrl: songInfo.artworkUrl100,
            releaseYear: formatYear(songInfo.releaseDate),
            genre: songInfo.primaryGenreName,
            rating: Number.parseInt(rating, 10),
            comment,
        }

        try {
            await api.post('/api/reviews', payload)
            setShowReviewForm(false)
            setComment('')
            setRating(0)

            const songId = resolvedSongId || (await ensureSongId())
            if (songId) {
                await refreshReviews(songId)
                await refreshStatus(songId)
                await refreshSummary(songId)
            }
        } catch (error) {
            console.error('Review submit failed', error)
            setSubmitError(error.response?.data?.message || '리뷰를 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.')
        } finally {
            setIsSubmitting(false)
        }
    }

    const startReviewEdit = (review) => {
        setEditingReviewId(review.id)
        setEditingReviewRating(review.rating)
        setEditingReviewComment(review.comment)
        setConfirmReviewDeleteId(null)
    }

    const cancelReviewEdit = () => {
        setEditingReviewId(null)
        setEditingReviewComment('')
    }

    const handleUpdateReview = async (reviewId) => {
        const trimmedComment = editingReviewComment.trim()
        if (!trimmedComment) return

        setReviewActionLoadingId(reviewId)
        setActionError(null)
        try {
            const response = await api.put(`/api/reviews/${reviewId}`, {
                rating: editingReviewRating,
                comment: trimmedComment,
            })
            setReviews((prev) => prev.map((review) => (review.id === reviewId ? response.data : review)))
            cancelReviewEdit()
            if (resolvedSongId) {
                await refreshStatus(resolvedSongId)
                await refreshSummary(resolvedSongId)
            }
        } catch (error) {
            console.error('Review update failed', error)
            setActionError({
                key: reviewId,
                message: error.response?.data?.message || '리뷰를 수정하지 못했습니다. 잠시 후 다시 시도해 주세요.',
            })
        } finally {
            setReviewActionLoadingId(null)
        }
    }

    const handleDeleteReview = async (reviewId) => {
        setReviewActionLoadingId(reviewId)
        setActionError(null)
        try {
            await api.delete(`/api/reviews/${reviewId}`)
            setReviews((prev) => prev.filter((review) => review.id !== reviewId))
            setStatus((prev) => ({ ...prev, reviewed: false, myReview: null }))
            setConfirmReviewDeleteId(null)
            if (resolvedSongId) {
                await refreshSummary(resolvedSongId)
            }
        } catch (error) {
            console.error('Review delete failed', error)
            setActionError({
                key: reviewId,
                message: error.response?.data?.message || '리뷰를 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.',
            })
        } finally {
            setReviewActionLoadingId(null)
        }
    }

    const toggleAudio = () => {
        const audio = document.getElementById('audio-detail')
        if (!audio) return

        if (audio.paused) {
            audio.play()
        } else {
            audio.pause()
        }
    }

    if (!songInfo) {
        const message = songLoading
            ? '곡 정보를 불러오는 중입니다.'
            : songError || '곡 정보를 찾을 수 없습니다.'

        return (
            <div className="song-page min-h-screen px-6 pt-28 text-center text-[var(--song-muted)]">
                {message}
            </div>
        )
    }

    const myReview = status.myReview
    const otherReviews = myReview ? reviews.filter((review) => review.id !== myReview.id) : reviews
    // 아직 리뷰가 없어 DB에 저장되지 않은 곡은 조회할 평점·리뷰가 없으므로 0건으로 확정한다.
    const isUnsavedSong = !songLoading && !resolvedSongId
    const summaryData = isUnsavedSong ? { reviewCount: 0, averageRating: 0, counts: {} } : ratingSummary
    const listState = isUnsavedSong ? 'ready' : reviewsState
    const hasRatings = Boolean(summaryData) && summaryData.reviewCount > 0
    const summaryValue = (value) => (summaryData ? value : '—')
    const metaLine = [songInfo.collectionName, formatYear(songInfo.releaseDate), songInfo.primaryGenreName]
        .filter(Boolean)
        .join(' · ')
    const artworkUrl = songInfo.artworkUrl100 ? songInfo.artworkUrl100.replace('100x100', '800x800') : null

    const goBack = () => {
        // 외부에서 바로 들어온 경우에는 되돌아갈 기록이 없으므로 곡 목록으로 보낸다.
        if (location.key === 'default') {
            navigate('/songs')
        } else {
            navigate(-1)
        }
    }

    const renderReview = (review, isMyBlock = false) => {
        const isOwner = Boolean(user) && user.username === review.username
        const isEditing = editingReviewId === review.id
        const isBusy = reviewActionLoadingId === review.id
        const rowError = actionError?.key === review.id ? actionError.message : ''

        return (
            <li
                key={review.id}
                id={isMyBlock ? 'my-review' : undefined}
                className={isMyBlock ? 'pb-5 pt-2' : 'border-b border-[var(--song-line)] py-5'}
            >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--song-muted)]">
                    <span className="font-semibold text-[var(--song-ink)]">{review.username || '익명'}</span>
                    {!isEditing && <Stars value={review.rating} />}
                    <span className="tabular-nums">{formatDate(review.createdAt)}</span>
                </div>

                {isEditing ? (
                    <div className="mt-3">
                        <RatingInput
                            value={editingReviewRating}
                            onChange={setEditingReviewRating}
                            label="내 평점 수정"
                        />
                        <textarea
                            value={editingReviewComment}
                            onChange={(event) => setEditingReviewComment(event.target.value)}
                            className={`mt-3 h-28 ${textareaStyle}`}
                            aria-label="리뷰 내용"
                        />
                        <div className="mt-3 flex justify-end gap-2">
                            <button type="button" onClick={cancelReviewEdit} className={buttonSecondary}>
                                취소
                            </button>
                            <button
                                type="button"
                                onClick={() => handleUpdateReview(review.id)}
                                disabled={isBusy || !editingReviewComment.trim()}
                                className={buttonPrimary}
                            >
                                {isBusy && <LoaderCircle className="h-4 w-4 animate-spin" />}
                                {isBusy ? '저장 중' : '저장'}
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        <p className="mt-3 max-w-[68ch] whitespace-pre-wrap text-base leading-7 text-[var(--song-ink)] [overflow-wrap:break-word] [word-break:keep-all]">
                            {review.comment}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                            <button
                                type="button"
                                onClick={() => handleToggleReviewLike(review.id)}
                                className={`inline-flex items-center gap-1.5 rounded text-[var(--song-muted)] transition-colors hover:text-[var(--song-ink)] ${focusRing}`}
                            >
                                <ThumbsUp className="h-4 w-4" />
                                도움돼요 <span className="tabular-nums">{review.likeCount || 0}</span>
                            </button>

                            {isOwner && confirmReviewDeleteId === review.id ? (
                                <span className="inline-flex items-center gap-3">
                                    <span className="text-[var(--song-ink)]">리뷰를 삭제할까요?</span>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteReview(review.id)}
                                        disabled={isBusy}
                                        className={`inline-flex items-center gap-1.5 rounded font-semibold text-[var(--song-danger)] disabled:opacity-50 ${focusRing}`}
                                    >
                                        {isBusy && <LoaderCircle className="h-4 w-4 animate-spin" />}
                                        삭제
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setConfirmReviewDeleteId(null)}
                                        disabled={isBusy}
                                        className={`rounded text-[var(--song-muted)] hover:text-[var(--song-ink)] ${focusRing}`}
                                    >
                                        취소
                                    </button>
                                </span>
                            ) : (
                                isOwner && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => startReviewEdit(review)}
                                            className={`inline-flex items-center gap-1.5 rounded text-[var(--song-muted)] transition-colors hover:text-[var(--song-ink)] ${focusRing}`}
                                        >
                                            <Pencil className="h-4 w-4" />
                                            수정
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setConfirmReviewDeleteId(review.id)}
                                            className={`inline-flex items-center gap-1.5 rounded text-[var(--song-muted)] transition-colors hover:text-[var(--song-danger)] ${focusRing}`}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                            삭제
                                        </button>
                                    </>
                                )
                            )}
                        </div>
                    </>
                )}

                {rowError && (
                    <p role="alert" className="mt-2 text-sm text-[var(--song-danger)]">
                        {rowError}
                    </p>
                )}
            </li>
        )
    }

    return (
        <div className="song-page min-h-screen pb-20 pt-24">
            <audio
                id="audio-detail"
                src={songInfo.previewUrl || undefined}
                onEnded={() => setPlaying(false)}
                onPause={() => setPlaying(false)}
                onPlay={() => setPlaying(true)}
            />

            <div className="mx-auto max-w-7xl px-6">
                <button
                    type="button"
                    onClick={goBack}
                    className={`mb-6 inline-flex items-center gap-1.5 rounded text-sm text-[var(--song-muted)] transition-colors hover:text-[var(--song-ink)] ${focusRing}`}
                >
                    <ArrowLeft className="h-4 w-4" />
                    목록으로
                </button>

                <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-5 gap-y-6 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-x-8 lg:grid-cols-[280px_minmax(0,1fr)_300px] lg:gap-x-12 lg:gap-y-8">
                    <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
                        {artworkUrl ? (
                            <img
                                src={artworkUrl}
                                alt={`${songInfo.trackName || '곡'} 커버`}
                                className="aspect-square w-full rounded-lg bg-[var(--song-fill)] object-cover shadow-[0_2px_10px_rgba(20,24,28,0.12)]"
                            />
                        ) : (
                            <div
                                role="img"
                                aria-label="커버 이미지 없음"
                                className="flex aspect-square w-full items-center justify-center rounded-lg bg-[var(--song-fill)] text-[var(--song-muted)]"
                            >
                                <Music className="h-1/4 w-1/4" aria-hidden="true" />
                            </div>
                        )}
                    </div>

                    <header className="self-center lg:col-start-2 lg:row-start-1 lg:self-start">
                        <h1 className="balance-keep text-[1.75rem] font-bold leading-[1.15] tracking-[-0.03em] text-[var(--song-ink)] sm:text-[2.5rem] md:text-5xl">
                            {songInfo.trackName || '제목 정보 없음'}
                        </h1>
                        {songInfo.artistName && (
                            <button
                                type="button"
                                onClick={() => navigate(`/artists/${encodeURIComponent(songInfo.artistName)}`)}
                                className={`mt-2 rounded text-xl text-[var(--song-accent)] underline-offset-4 hover:underline ${focusRing}`}
                            >
                                {songInfo.artistName}
                            </button>
                        )}
                        {metaLine && <p className="mt-2 text-sm text-[var(--song-muted)]">{metaLine}</p>}
                    </header>

                    <aside className="col-span-2 lg:col-span-1 lg:col-start-3 lg:row-span-2 lg:row-start-1 lg:sticky lg:top-24 lg:self-start">
                        <div className="rounded-lg border border-[var(--song-border)] p-5">
                            <dl className="grid grid-cols-3 divide-x divide-[var(--song-border)] text-center">
                                <div>
                                    <dd className="text-3xl font-bold tabular-nums text-[var(--song-ink)]">
                                        {summaryValue(summaryData?.reviewCount)}
                                    </dd>
                                    <dt className="mt-0.5 text-[13px] text-[var(--song-muted)]">평가</dt>
                                </div>
                                <div>
                                    <dd className="text-3xl font-bold tabular-nums text-[var(--song-ink)]">
                                        {hasRatings ? Number(summaryData.averageRating).toFixed(1) : '—'}
                                    </dd>
                                    <dt className="mt-0.5 text-[13px] text-[var(--song-muted)]">평균</dt>
                                </div>
                                <div>
                                    <dd className="text-3xl font-bold tabular-nums text-[var(--song-ink)]">
                                        {myReview ? myReview.rating : '—'}
                                    </dd>
                                    <dt className="mt-0.5 text-[13px] text-[var(--song-muted)]">내 평점</dt>
                                </div>
                            </dl>

                            <div className="mt-6">
                                <h2 className="mb-3 text-[15px] font-semibold text-[var(--song-ink)]">평점 분포</h2>
                                {summaryData ? (
                                    <RatingHistogram counts={summaryData.counts} total={summaryData.reviewCount} />
                                ) : (
                                    <p
                                        role={summaryError ? 'alert' : 'status'}
                                        className="flex h-[118px] items-center justify-center rounded-md bg-[var(--song-fill)] px-4 text-center text-sm text-[var(--song-muted)]"
                                    >
                                        {summaryError ? '평점 정보를 불러오지 못했습니다.' : '평점 정보를 불러오는 중입니다.'}
                                    </p>
                                )}
                            </div>

                            <div className="mt-6 grid gap-2">
                                <button type="button" onClick={handleWriteReview} className={buttonPrimary}>
                                    {myReview ? '내 리뷰 수정' : showReviewForm ? '입력 닫기' : '리뷰 쓰기'}
                                </button>

                                {songInfo.previewUrl ? (
                                    <button type="button" onClick={toggleAudio} className={buttonSecondary}>
                                        {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                                        {playing ? '미리듣기 중지' : '미리듣기'}
                                    </button>
                                ) : (
                                    <button type="button" disabled className={buttonSecondary}>
                                        <Play className="h-4 w-4" />
                                        미리듣기 없음
                                    </button>
                                )}

                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={handleToggleLike}
                                        aria-pressed={status.liked}
                                        className={status.liked ? buttonToggled : buttonSecondary}
                                    >
                                        <Heart className={`h-4 w-4 ${status.liked ? 'fill-current' : ''}`} />
                                        좋아요 <span className="tabular-nums">{likeCount}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleToggleFavorite}
                                        aria-pressed={status.favorited}
                                        className={status.favorited ? buttonToggled : buttonSecondary}
                                    >
                                        <Bookmark className={`h-4 w-4 ${status.favorited ? 'fill-current' : ''}`} />
                                        {status.favorited ? '보관 중' : '보관함'}
                                    </button>
                                </div>

                                {actionError?.key === 'panel' && (
                                    <p role="alert" className="text-sm text-[var(--song-danger)]">
                                        {actionError.message}
                                    </p>
                                )}
                            </div>
                        </div>
                    </aside>

                    <section className="col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-2" aria-labelledby="reviews-heading">
                        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--song-border)]">
                            <h2 id="reviews-heading" className="pb-3 text-xl font-bold text-[var(--song-ink)]">
                                리뷰{' '}
                                {summaryData && <span className="tabular-nums">{summaryData.reviewCount}</span>}
                            </h2>
                            <div className="flex gap-5" role="group" aria-label="리뷰 정렬">
                                {[
                                    { key: 'latest', label: '최신순' },
                                    { key: 'likes', label: '추천순' },
                                ].map((option) => (
                                    <button
                                        key={option.key}
                                        type="button"
                                        onClick={() => setReviewSort(option.key)}
                                        aria-pressed={reviewSort === option.key}
                                        className={`-mb-px border-b-2 pb-3 text-[15px] transition-colors ${focusRing} ${
                                            reviewSort === option.key
                                                ? 'border-[var(--song-ink)] font-semibold text-[var(--song-ink)]'
                                                : 'border-transparent text-[var(--song-muted)] hover:text-[var(--song-ink)]'
                                        }`}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {showReviewForm && !myReview && (
                            <form onSubmit={handleReviewSubmit} className="border-b border-[var(--song-line)] py-6">
                                <h3 className="text-[15px] font-semibold text-[var(--song-ink)]">이 곡의 평점</h3>
                                <div className="mt-2">
                                    <RatingInput value={rating} onChange={setRating} label="평점 선택" />
                                </div>
                                <label htmlFor="review-comment" className="mt-5 block text-[15px] font-semibold text-[var(--song-ink)]">
                                    리뷰
                                </label>
                                <textarea
                                    id="review-comment"
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    placeholder="이 곡에 대한 생각을 남겨 주세요."
                                    className={`mt-2 h-32 ${textareaStyle}`}
                                    required
                                    autoFocus
                                />
                                {submitError && (
                                    <p role="alert" className="mt-3 text-sm text-[var(--song-danger)]">
                                        {submitError}
                                    </p>
                                )}
                                <div className="mt-4 flex justify-end gap-2">
                                    <button type="button" onClick={() => setShowReviewForm(false)} className={buttonSecondary}>
                                        취소
                                    </button>
                                    <button type="submit" disabled={isSubmitting} className={buttonPrimary}>
                                        {isSubmitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
                                        {isSubmitting ? '등록 중' : '등록'}
                                    </button>
                                </div>
                            </form>
                        )}

                        {myReview && (
                            <div className="border-b border-[var(--song-line)] pt-5">
                                <h3 className="text-[15px] font-semibold text-[var(--song-ink)]">내 리뷰</h3>
                                <ul>{renderReview(myReview, true)}</ul>
                            </div>
                        )}

                        {listState === 'loading' && reviews.length === 0 && (
                            <p role="status" className="py-14 text-center text-sm text-[var(--song-muted)]">
                                리뷰를 불러오는 중입니다.
                            </p>
                        )}

                        {listState === 'error' && (
                            <p role="alert" className="py-14 text-center text-sm text-[var(--song-danger)]">
                                리뷰를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
                            </p>
                        )}

                        {otherReviews.length > 0 && listState !== 'error' && (
                            <ul>{otherReviews.map((review) => renderReview(review))}</ul>
                        )}

                        {listState === 'ready' && otherReviews.length === 0 && !myReview && !showReviewForm && (
                            <div className="py-14 text-center">
                                <p className="text-base font-medium text-[var(--song-ink)]">아직 리뷰가 없습니다.</p>
                                <p className="mt-1 text-sm text-[var(--song-muted)]">
                                    이 곡을 들었다면 첫 리뷰를 남겨 주세요.
                                </p>
                                <button type="button" onClick={handleWriteReview} className={`mt-5 ${buttonPrimary}`}>
                                    리뷰 쓰기
                                </button>
                            </div>
                        )}

                        {videoId && (
                            <div className="mt-12">
                                <h2 className="text-xl font-bold text-[var(--song-ink)]">연결된 영상</h2>
                                <p className="mt-1 text-sm text-[var(--song-muted)]">YouTube에서 자동으로 찾은 결과입니다.</p>
                                <div className="mt-4 aspect-video overflow-hidden rounded-lg border border-[var(--song-border)] bg-[var(--song-fill)]">
                                    <YouTube
                                        videoId={videoId}
                                        className="h-full w-full"
                                        iframeClassName="h-full w-full"
                                        opts={{
                                            width: '100%',
                                            height: '100%',
                                            playerVars: {
                                                autoplay: 0,
                                                modestbranding: 1,
                                                rel: 0,
                                            },
                                        }}
                                    />
                                </div>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    )
}
