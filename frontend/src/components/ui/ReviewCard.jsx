import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, LoaderCircle, MessageSquare } from 'lucide-react'
import ReportButton from '../content/ReportButton'
import Avatar from './Avatar'
import Button from './Button'
import CoverArt from './CoverArt'
import ErrorNotice from './ErrorNotice'
import ExpandableComment from './ExpandableComment'
import LikeIcon from './LikeIcon'
import RatingStars from './RatingStars'
import RollingNumber from './RollingNumber'
import UserLink from './UserLink'
import { isAlbumReview, reviewSubject } from '../../utils/reviewSubject'

const formatDate = (value) => {
    if (!value) return ''
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    const pad = (n) => String(n).padStart(2, '0')
    return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`
}

// 눌림 영역을 위아래로 넓혀 44px를 채움
const META_LINK = "relative inline-flex h-9 items-center rounded hover:text-mb-text hover:underline before:absolute before:-inset-y-1 before:inset-x-0 before:content-['']"

// 링크 대상이 없으면 링크가 아닌 요소로 그린다.
function SongLink({ to, children }) {
    const className = 'mb-4 flex items-center gap-3 rounded'
    return to ? <Link to={to} className={className}>{children}</Link> : <div className={className}>{children}</div>
}

// review: { id, username, rating, comment, likeCount, liked, createdAt, song 정보(showSong일 때) }
export default function ReviewCard({
    review,
    showSong = false,
    songTo,
    songTitle,
    songArtist,
    songCover,
    isOwner = false,
    reportable = false,
    busy = false,
    error = '',
    onToggleLike,
    onEdit,
    onDelete,
    id,
}) {
    const [confirming, setConfirming] = useState(false)
    const comment = review.comment || ''
    // 앨범 리뷰는 곡 props 대신 리뷰 자체의 앨범 정보 사용
    const subject = isAlbumReview(review)
        ? reviewSubject(review)
        : { to: songTo, title: songTitle, sub: songArtist, cover: songCover }

    return (
        <article id={id} className="rounded-lg bg-mb-surface p-4">
            {showSong && (
                <SongLink to={subject.to}>
                    <CoverArt src={subject.cover} alt="" size={56} />
                    <span className="min-w-0">
                        <span className="block truncate font-semibold text-mb-text">{subject.title}</span>
                        <span className="block truncate text-sm text-mb-text-2">{subject.sub}</span>
                    </span>
                </SongLink>
            )}

            <div className="flex items-center gap-3">
                <UserLink userId={review.userId} username={review.username} className="shrink-0">
                    <Avatar name={review.username || '익명'} size={48} />
                </UserLink>
                <div className="min-w-0">
                    <p className="text-mb-text-2">
                        리뷰 · <UserLink userId={review.userId} username={review.username} className="font-semibold text-mb-text hover:underline">{review.username || '익명'}</UserLink>
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 text-sm text-mb-text-2">
                        <Link to={`/reviews/${review.id}`} className={META_LINK}>
                            {formatDate(review.createdAt)} 작성
                        </Link>
                        <Link
                            to={`/reviews/${review.id}#comments`}
                            aria-label={`댓글 ${review.commentCount || 0}개`}
                            className={`${META_LINK} gap-1`}
                        >
                            <MessageSquare className="h-4 w-4" aria-hidden="true" />
                            <b className="font-semibold">{review.commentCount || 0}</b>
                        </Link>
                    </p>
                </div>
            </div>

            {review.headline && (
                <p className="mt-3 font-semibold leading-snug text-mb-text [overflow-wrap:anywhere]">{review.headline}</p>
            )}
            <RatingStars value={review.rating} className={review.headline ? 'mt-1.5' : 'mt-3'} />

            {comment.trim() !== '' && <ExpandableComment text={comment} />}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {onToggleLike ? (
                    <button
                        type="button"
                        aria-pressed={Boolean(review.liked)}
                        onClick={onToggleLike}
                        className={`mb-press relative inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] hover:bg-mb-surface-2 ${review.liked ? 'font-semibold text-mb-accent-text' : 'text-mb-text-2'}`}
                    >
                        <LikeIcon icon={Heart} liked={review.liked} className="h-4 w-4" />
                        좋아요 <RollingNumber value={review.likeCount || 0} />
                    </button>
                ) : (
                    <span className="inline-flex h-9 items-center gap-1.5 px-2 text-sm text-mb-text-2">
                        <Heart className="h-4 w-4" aria-hidden="true" />
                        좋아요 {review.likeCount || 0}
                    </span>
                )}

                {reportable && !isOwner && <ReportButton targetType="REVIEW" targetId={review.id} />}

                {isOwner && (
                    confirming ? (
                        <span className="inline-flex items-center gap-1">
                            <span className="mr-1 text-sm text-mb-text">리뷰를 삭제할까요?</span>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="text-mb-danger hover:text-mb-danger"
                                onClick={onDelete}
                                disabled={busy}
                            >
                                {busy && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
                                삭제
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} disabled={busy}>
                                취소
                            </Button>
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1">
                            <Button variant="ghost" size="sm" onClick={onEdit}>수정</Button>
                            <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>삭제</Button>
                        </span>
                    )
                )}
            </div>

            <ErrorNotice className="mt-2">{error}</ErrorNotice>
        </article>
    )
}
