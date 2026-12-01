import { Link } from 'react-router-dom'
import { MessageSquare, ThumbsUp } from 'lucide-react'
import { formatDate } from '../../utils/formatDate'
import { Avatar, CoverArt, ExpandableComment, RatingStars, UserLink } from '../ui'
import { reviewSubject } from '../../utils/reviewSubject'
import ListCard from '../lists/ListCard'

const largeCover = (song) => song?.imageUrl?.replace('100x100', '200x200')

function Actor({ actor, verb, children }) {
    return (
        <div className="flex items-center gap-3">
            <UserLink userId={actor.id} username={actor.username} className="shrink-0">
                <Avatar name={actor.username} size={40} />
            </UserLink>
            <div className="min-w-0 flex-1">
                <p className="text-[15px] text-mb-text-2">
                    <UserLink userId={actor.id} username={actor.username} className="font-semibold text-mb-text hover:underline">{actor.username}</UserLink>
                    님이 {verb}
                </p>
                {children}
            </div>
        </div>
    )
}

// to가 있으면 날짜가 그 주소로 가는 링크. 눌림 영역은 위아래로 넓혀 44px를 채움
function Meta({ children, createdAt, to }) {
    return (
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-mb-text-2">
            {children}
            {to ? (
                <Link
                    to={to}
                    className="relative ml-auto inline-flex h-9 items-center rounded hover:text-mb-text hover:underline before:absolute before:-inset-y-1 before:inset-x-0 before:content-['']"
                >
                    {formatDate(createdAt)}
                </Link>
            ) : (
                <span className="ml-auto">{formatDate(createdAt)}</span>
            )}
        </p>
    )
}

function ReviewItem({ item }) {
    const { actor, review } = item
    const subject = reviewSubject(review)
    return (
        <article className="rounded-lg bg-mb-surface p-4">
            <Actor actor={actor} verb="평가했어요">
                <RatingStars value={review.rating} size="sm" className="mt-0.5" />
            </Actor>
            <Link to={subject.to} className="mt-3 flex items-center gap-3 rounded">
                <CoverArt src={subject.cover?.replace('100x100', '200x200')} alt="" size={56} />
                <span className="min-w-0">
                    <span className="block truncate font-semibold text-mb-text">{subject.title}</span>
                    <span className="block truncate text-sm text-mb-text-2">{subject.sub}</span>
                </span>
            </Link>
            {review.comment?.trim() && <ExpandableComment text={review.comment} />}
            <Meta createdAt={item.createdAt} to={`/reviews/${review.id}`}>
                <span className="inline-flex items-center gap-1.5">
                    <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                    도움돼요 {review.likeCount}
                </span>
            </Meta>
        </article>
    )
}

function PostItem({ item }) {
    const { actor, post } = item
    return (
        <article className="rounded-lg bg-mb-surface p-4">
            <Actor actor={actor} verb="추천글을 썼어요" />
            <Link to={`/board/${post.id}`} className="mt-3 flex items-center gap-3 rounded">
                <CoverArt src={largeCover(post.song)} alt="" size={56} />
                <span className="min-w-0">
                    <span className="block font-semibold leading-snug text-mb-text [overflow-wrap:anywhere]">{post.title}</span>
                    {post.song && <span className="block truncate text-sm text-mb-text-2">{post.song.title} · {post.song.artist}</span>}
                </span>
            </Link>
            <Meta createdAt={item.createdAt}>
                <span className="inline-flex items-center gap-1.5"><ThumbsUp className="h-4 w-4" aria-hidden="true" />좋아요 {post.likeCount}</span>
                <span className="inline-flex items-center gap-1.5"><MessageSquare className="h-4 w-4" aria-hidden="true" />댓글 {post.commentCount}</span>
            </Meta>
        </article>
    )
}

function ListItem({ item }) {
    const { actor, list } = item
    return (
        <article className="rounded-lg bg-mb-surface p-4">
            <Actor actor={actor} verb="리스트를 만들었어요" />
            <div className="-ml-3 mt-2 max-w-[372px]">
                <ListCard list={list} />
            </div>
            <Meta createdAt={item.createdAt}>
                <span className="inline-flex items-center gap-1.5"><ThumbsUp className="h-4 w-4" aria-hidden="true" />좋아요 {list.likeCount}</span>
                <span className="inline-flex items-center gap-1.5"><MessageSquare className="h-4 w-4" aria-hidden="true" />댓글 {list.commentCount}</span>
            </Meta>
        </article>
    )
}

export default function FeedItem({ item }) {
    if (item.type === 'REVIEW' && item.review) return <ReviewItem item={item} />
    if (item.type === 'POST' && item.post) return <PostItem item={item} />
    if (item.type === 'LIST' && item.list) return <ListItem item={item} />
    return null
}
