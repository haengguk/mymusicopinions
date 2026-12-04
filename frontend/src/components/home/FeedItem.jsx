import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Heart, MessageSquare } from 'lucide-react'
import api from '../../api/axios'
import { useAuth } from '../../context/authState'
import { useToast } from '../../context/toastState'
import { formatDate } from '../../utils/formatDate'
import { logError } from '../../utils/logError'
import { ArtistLink, Avatar, CoverArt, RatingStars, SubjectArt, SubjectSubline, UserLink } from '../ui'
import LikeButton from '../content/LikeButton'
import { reviewSubject } from '../../utils/reviewSubject'
import ListCard from '../lists/ListCard'
import PreviewButton from '../review/PreviewButton'
import { useCardLink } from '../../hooks/useCardLink'
import { previewTargetOf } from '../../utils/reviewPreview'

const largeCover = (song) => song?.imageUrl?.replace('100x100', '200x200')

// 낙관적으로 먼저 뒤집고, 실패하면 이전 값으로 되돌림. 응답 전 연타는 무시.
// 공개 화면(리뷰 탐색)에서도 쓰여 로그인 전이면 로그인 뒤 이 화면으로 복귀
function useLikeToggle(url, liked, likeCount, failMessage) {
    const [state, setState] = useState({ liked: Boolean(liked), count: likeCount || 0 })
    const pendingRef = useRef(false)
    const toast = useToast()
    const { user } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()

    const toggle = async () => {
        if (!user) {
            navigate('/login', { state: { from: location } })
            return
        }
        if (pendingRef.current) return
        pendingRef.current = true
        const previous = state
        setState({ liked: !previous.liked, count: Math.max(previous.count + (previous.liked ? -1 : 1), 0) })
        try {
            await api.post(url)
        } catch (error) {
            logError(failMessage, error)
            setState(previous)
            toast(failMessage)
        } finally {
            pendingRef.current = false
        }
    }
    return [state, toggle]
}

function CommentLink({ to, count }) {
    return (
        <Link
            to={to}
            aria-label={`댓글 ${count || 0}개 보기`}
            className="mb-press relative inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm text-mb-text-2 before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] hover:bg-mb-surface-2 hover:text-mb-text"
        >
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            댓글 {count || 0}
        </Link>
    )
}

function Actor({ actor, verb, children }) {
    return (
        <div className="flex items-center gap-3">
            <UserLink userId={actor.id} username={actor.username} className="shrink-0">
                <Avatar name={actor.username} path={actor.avatarPath} size={40} />
            </UserLink>
            <div className="min-w-0 flex-1">
                <p className="text-body text-mb-text-2">
                    <UserLink userId={actor.id} username={actor.username} className="font-semibold text-mb-text hover:underline">{actor.username}</UserLink>
                    님이 {verb}
                </p>
                {children}
            </div>
        </div>
    )
}

function Actions({ children, createdAt }) {
    return (
        <div className="-ml-2 mt-3 flex flex-wrap items-center gap-x-1 gap-y-1">
            {children}
            <span className="ml-auto text-sm text-mb-text-2">{formatDate(createdAt)}</span>
        </div>
    )
}

// 본문이 다섯 줄을 넘으면 아래를 흐리게 자르고 전체 리뷰로 가는 더 보기 표시
function useOverflow(text) {
    const ref = useRef(null)
    const [overflowing, setOverflowing] = useState(false)
    useLayoutEffect(() => {
        const node = ref.current
        if (!node) return undefined
        const check = () => setOverflowing(node.scrollHeight > node.clientHeight + 1)
        check()
        const observer = new ResizeObserver(check)
        observer.observe(node)
        return () => observer.disconnect()
    }, [text])
    return [ref, overflowing]
}

// 무엇을 평가했는지 위에 두고, 카드 빈 곳 어디를 눌러도 리뷰 상세로 이동.
// 제목·별점·본문 링크는 키보드와 가운데 클릭용으로 유지
function ReviewItem({ item }) {
    const { actor, review } = item
    const subject = reviewSubject(review)
    const reviewUrl = `/reviews/${review.id}`
    const openReview = useCardLink(reviewUrl)
    const previewTarget = previewTargetOf(review)
    const text = review.comment?.trim()
    const [excerptRef, overflowing] = useOverflow(text)
    const [like, toggleLike] = useLikeToggle(`/api/reviews/${review.id}/like`, review.liked, review.likeCount, '좋아요를 반영하지 못했습니다.')

    return (
        <article onClick={openReview} className="mb-card-hover rounded-lg bg-mb-surface p-4 sm:p-5">
            <div className="flex items-center gap-3">
                <Link to={subject.to} tabIndex={-1} aria-hidden="true" className="shrink-0 rounded">
                    <SubjectArt shape={subject.imageShape} name={subject.title} src={subject.cover?.replace('100x100', '200x200')} photo={subject.photo} size={56} />
                </Link>
                <div className="min-w-0 flex-1">
                    <Link to={subject.to} className="block truncate rounded font-semibold text-mb-text hover:underline">{subject.title}</Link>
                    <SubjectSubline subject={subject} withKind className="truncate text-sm text-mb-text-2" />
                </div>
                {previewTarget && <PreviewButton target={previewTarget} title={subject.title} />}
            </div>

            <Link to={reviewUrl} className="mt-4 block rounded">
                {review.headline && (
                    <h3 className="text-lead font-semibold leading-snug text-mb-text [overflow-wrap:anywhere]">{review.headline}</h3>
                )}
                <RatingStars value={review.rating} size="sm" className={review.headline ? 'mt-1.5' : ''} />
                {text && (
                    <p
                        ref={excerptRef}
                        className={`mt-2 line-clamp-5 whitespace-pre-wrap text-body leading-relaxed text-mb-text [overflow-wrap:break-word] ${overflowing ? '[mask-image:linear-gradient(to_bottom,#000_55%,transparent)]' : ''}`}
                    >
                        {text}
                    </p>
                )}
            </Link>
            {overflowing && (
                <Link
                    to={reviewUrl}
                    className="mb-press mt-2 flex h-10 items-center justify-center rounded-lg border border-mb-border text-sm font-semibold text-mb-text hover:bg-mb-surface-2"
                >
                    더 보기
                </Link>
            )}

            <div className="mt-4 flex items-center">
                <UserLink userId={actor.id} username={actor.username} className="flex min-w-0 items-center gap-2 font-semibold text-mb-text hover:underline">
                    <Avatar name={actor.username} path={actor.avatarPath} size={28} />
                    <span className="truncate">{actor.username}</span>
                </UserLink>
            </div>
            <Actions createdAt={item.createdAt}>
                <LikeButton label="좋아요" count={like.count} liked={like.liked} onClick={toggleLike} />
                <CommentLink to={`${reviewUrl}#comments`} count={review.commentCount} />
            </Actions>
        </article>
    )
}

function PostItem({ item }) {
    const { actor, post } = item
    const postUrl = `/board/${post.id}`
    const [like, toggleLike] = useLikeToggle(`/api/board/${post.id}/like`, post.liked, post.likeCount, '좋아요를 반영하지 못했습니다.')
    return (
        <article className="rounded-lg bg-mb-surface p-4">
            <Actor actor={actor} verb="커뮤니티에 글을 썼어요" />
            {/* 글 링크가 묶음 전체를 덮고, 첨부 곡의 아티스트만 그 위로 올라와 따로 눌림 */}
            <div className="relative mt-3 flex items-center gap-3">
                {post.song && <CoverArt src={largeCover(post.song)} alt="" size={56} />}
                <div className="min-w-0">
                    <Link
                        to={postUrl}
                        className="block rounded font-semibold leading-snug text-mb-text [overflow-wrap:anywhere] after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-mb-accent"
                    >
                        {post.title}
                    </Link>
                    {post.song && (
                        <p className="truncate text-sm text-mb-text-2">
                            {post.song.title} · <ArtistLink name={post.song.artist} itunesArtistId={post.song.itunesArtistId} />
                        </p>
                    )}
                </div>
            </div>
            <Actions createdAt={item.createdAt}>
                <LikeButton label="좋아요" count={like.count} liked={like.liked} onClick={toggleLike} />
                <CommentLink to={`${postUrl}#comments`} count={post.commentCount} />
            </Actions>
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
            <Actions createdAt={item.createdAt}>
                <span className="inline-flex h-9 items-center gap-1.5 px-2 text-sm text-mb-text-2">
                    <Heart className="h-4 w-4" aria-hidden="true" />좋아요 {list.likeCount}
                </span>
                <CommentLink to={`/lists/${list.id}#comments`} count={list.commentCount} />
            </Actions>
        </article>
    )
}

export default function FeedItem({ item }) {
    if (item.type === 'REVIEW' && item.review) return <ReviewItem item={item} />
    if (item.type === 'POST' && item.post) return <PostItem item={item} />
    if (item.type === 'LIST' && item.list) return <ListItem item={item} />
    return null
}
