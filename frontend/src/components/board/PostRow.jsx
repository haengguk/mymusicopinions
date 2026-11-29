import { Link } from 'react-router-dom'
import { Heart, MessageSquare } from 'lucide-react'
import { Avatar, CoverArt } from '../ui'
import { formatDate } from '../../utils/formatDate'

function Count({ icon, label, value }) {
    return (
        <span className="inline-flex items-center gap-1 font-semibold text-mb-text-2">
            {icon}
            <span className="sr-only">{label}</span>
            {value || 0}
        </span>
    )
}

// 목록 패널 안의 한 행. 추천글은 곡 표지, 자유글은 작성자 아바타를 앞에 둔다.
export default function PostRow({ post }) {
    const hasSong = post.category === 'RECOMMEND' && Boolean(post.songTitle)
    const author = post.username || '익명'

    return (
        <li>
            <Link
                to={`/board/${post.id}`}
                className="flex gap-4 p-4 hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]"
            >
                {hasSong ? <CoverArt src={post.songImageUrl} alt="" size={72} /> : <Avatar name={author} size={40} />}
                <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold leading-snug text-mb-text">{post.title}</p>
                    {hasSong && (
                        <p className="truncate text-sm text-mb-text-2">
                            {post.songTitle}{post.songArtist ? ` · ${post.songArtist}` : ''}
                        </p>
                    )}
                    {post.content && <p className="mt-1 line-clamp-2 text-sm leading-5 text-mb-text-2">{post.content}</p>}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-mb-text-2">
                        <span className="min-w-0 truncate">{author} · {formatDate(post.createdAt)}</span>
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
