import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LoaderCircle, ThumbsUp } from 'lucide-react'
import Avatar from './Avatar'
import Button from './Button'
import CoverArt from './CoverArt'
import ErrorNotice from './ErrorNotice'
import LikeIcon from './LikeIcon'
import RatingStars from './RatingStars'
import RollingNumber from './RollingNumber'
import UserLink from './UserLink'

const formatDate = (value) => {
    if (!value) return ''
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    const pad = (n) => String(n).padStart(2, '0')
    return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`
}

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
    busy = false,
    error = '',
    onToggleLike,
    onEdit,
    onDelete,
    id,
}) {
    const [expanded, setExpanded] = useState(false)
    const [confirming, setConfirming] = useState(false)
    const [overflowing, setOverflowing] = useState(false)
    const comment = review.comment || ''

    return (
        <article id={id} className="rounded-lg bg-mb-surface p-4">
            {showSong && (
                <SongLink to={songTo}>
                    <CoverArt src={songCover} alt="" size={56} />
                    <span className="min-w-0">
                        <span className="block truncate font-semibold text-mb-text">{songTitle}</span>
                        <span className="block truncate text-sm text-mb-text-2">{songArtist}</span>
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
                    <p className="text-sm text-mb-text-2">{formatDate(review.createdAt)} 작성</p>
                </div>
            </div>

            <RatingStars value={review.rating} className="mt-3" />

            {comment.trim() !== '' && (
                <p
                    ref={(node) => {
                        if (node && !expanded && overflowing !== node.scrollHeight > node.clientHeight + 1) {
                            setOverflowing(!overflowing)
                        }
                    }}
                    className={`mt-2 max-w-[68ch] whitespace-pre-wrap text-[15px] leading-relaxed text-mb-text [overflow-wrap:break-word] ${expanded ? '' : 'line-clamp-6'}`}>
                    {comment}
                </p>
            )}
            {comment.trim() !== '' && (expanded || overflowing) && (
                <button
                    type="button"
                    onClick={() => setExpanded((prev) => !prev)}
                    className="relative mt-1 rounded text-sm font-semibold text-mb-accent-text before:absolute before:-inset-y-3 before:inset-x-0 before:content-[''] hover:underline"
                >
                    {expanded ? '접기' : '더 보기'}
                </button>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {onToggleLike ? (
                    <button
                        type="button"
                        aria-pressed={Boolean(review.liked)}
                        onClick={onToggleLike}
                        className={`mb-press relative inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] hover:bg-mb-surface-2 ${review.liked ? 'font-semibold text-mb-accent-text' : 'text-mb-text-2'}`}
                    >
                        <LikeIcon icon={ThumbsUp} liked={review.liked} className="h-4 w-4" />
                        도움돼요 <RollingNumber value={review.likeCount || 0} />
                    </button>
                ) : (
                    <span className="inline-flex h-9 items-center gap-1.5 px-2 text-sm text-mb-text-2">
                        <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                        도움돼요 {review.likeCount || 0}
                    </span>
                )}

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
