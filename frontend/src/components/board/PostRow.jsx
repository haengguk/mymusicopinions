import { Link } from 'react-router-dom'
import { Heart, MessageSquare, Music } from 'lucide-react'
import { Avatar, CoverArt } from '../ui'
import { formatDateTime } from '../../utils/formatDate'
import { formatRelativeTime } from '../../utils/formatRelativeTime'

const NEW_POST_MS = 24 * 60 * 60 * 1000
const HOT_POST_SCORE = 10

const BADGE_STYLES = {
    hot: 'bg-orange-100 text-orange-800',
    new: 'bg-mb-accent-soft text-mb-accent-text',
}

function Badge({ tone, children }) {
    return (
        <span className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold leading-4 ${BADGE_STYLES[tone]}`}>
            {children}
        </span>
    )
}

function Count({ icon, label, value }) {
    return (
        <span className="inline-flex items-center gap-1 font-semibold text-mb-text-2">
            {icon}
            <span className="sr-only">{label}</span>
            {value || 0}
        </span>
    )
}

// 행 전체가 링크라 곡 링크를 중첩하지 않는 표시 전용 카드
function SongCard({ title, artist, imageUrl }) {
    return (
        <div className="relative mt-3 flex max-w-md items-center gap-3 overflow-hidden rounded-lg border border-mb-border bg-mb-surface-2 p-2 pr-4">
            {imageUrl && (
                <img
                    src={imageUrl}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="pointer-events-none absolute inset-0 h-full w-full scale-150 object-cover opacity-15 blur-2xl saturate-150"
                />
            )}
            <CoverArt src={imageUrl} alt="" size={56} className="relative shadow-sm" />
            <div className="relative min-w-0 flex-1">
                <p className="inline-flex items-center gap-1 text-xs font-semibold text-mb-accent-text">
                    <Music className="h-3 w-3" aria-hidden="true" />
                    추천곡
                </p>
                <p className="truncate text-sm font-semibold text-mb-text">{title}</p>
                {artist && <p className="truncate text-sm text-mb-text-2">{artist}</p>}
            </div>
        </div>
    )
}

// 목록 패널 안의 한 행. 추천글은 본문 아래 곡 카드 첨부
export default function PostRow({ post, now }) {
    const hasSong = post.category === 'RECOMMEND' && Boolean(post.songTitle)
    const author = post.username || '익명'
    const createdAt = new Date(post.createdAt).getTime()
    const isNew = now - createdAt < NEW_POST_MS
    const isHot = (post.likeCount || 0) + (post.commentCount || 0) >= HOT_POST_SCORE

    return (
        <li>
            <Link
                to={`/board/${post.id}`}
                className="flex gap-4 p-4 hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]"
            >
                <Avatar name={author} size={40} />
                <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5">
                        {isHot && <Badge tone="hot">인기</Badge>}
                        {isNew && <Badge tone="new">새 글</Badge>}
                        <span className="truncate text-base font-semibold leading-snug text-mb-text">{post.title}</span>
                    </p>
                    {post.content && <p className="mt-1 line-clamp-2 text-sm leading-5 text-mb-text-2">{post.content}</p>}
                    {hasSong && <SongCard title={post.songTitle} artist={post.songArtist} imageUrl={post.songImageUrl} />}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-mb-text-2">
                        <span className="min-w-0 truncate">
                            {author} · <time dateTime={post.createdAt} title={formatDateTime(post.createdAt)}>{formatRelativeTime(post.createdAt, now)}</time>
                        </span>
                        <span className="flex items-center gap-3">
                            <Count icon={<Heart className="h-4 w-4" aria-hidden="true" />} label="좋아요" value={post.likeCount} />
                            <Count icon={<MessageSquare className="h-4 w-4" aria-hidden="true" />} label="댓글" value={post.commentCount} />
                        </span>
                    </div>
                </div>
            </Link>
        </li>
    )
}
