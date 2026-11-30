import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Heart } from 'lucide-react'
import api from '../api/axios'
import { useAuth } from '../context/authState'
import { useToast } from '../context/toastState'
import BoardSidebar from '../components/board/BoardSidebar'
import { CATEGORY_STORAGE_KEY, SORT_STORAGE_KEY, readSavedSort, saveBoardFilter } from '../components/board/boardFilters'
import OwnerActions from '../components/content/OwnerActions'
import ReportButton from '../components/content/ReportButton'
import useGoWrite from '../hooks/useGoWrite'
import { Avatar, Button, Card, CoverArt, EmptyState, ErrorNotice, LikeIcon, RollingNumber, Skeleton, UserLink } from '../components/ui'
import { formatDateTime } from '../utils/formatDate'
import { logError } from '../utils/logError'
import useDocumentTitle from '../hooks/useDocumentTitle'

const FIELD = 'w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 py-2 text-[15px] text-mb-text placeholder:text-mb-text-2'

const COMMENT_PAGE_SIZE = 50

function LikeButton({ count, liked, onClick, label }) {
    return (
        <button
            type="button"
            aria-label={`${label} ${count || 0}`}
            aria-pressed={Boolean(liked)}
            onClick={onClick}
            className={`mb-press relative inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] hover:bg-mb-surface-2 ${liked ? 'font-semibold text-mb-accent-text' : 'text-mb-text-2'}`}
        >
            <LikeIcon icon={Heart} liked={liked} className="h-4 w-4" />
            좋아요 <RollingNumber value={count || 0} />
        </button>
    )
}

export default function PostDetailPage() {
    const { postId } = useParams()
    const navigate = useNavigate()
    const toast = useToast()
    const location = useLocation()
    const { user } = useAuth()

    const [post, setPost] = useState(null)
    useDocumentTitle(post?.title || '게시글')
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState('')
    const [comments, setComments] = useState([])
    const [commentsFailed, setCommentsFailed] = useState(false)
    const [commentsLast, setCommentsLast] = useState(true)
    const commentPageRef = useRef(0)
    const hasPostRef = useRef(false)
    const likePendingRef = useRef(false)
    const [newComment, setNewComment] = useState('')
    const [commentLoading, setCommentLoading] = useState(false)
    const [isEditingPost, setIsEditingPost] = useState(false)
    const [editTitle, setEditTitle] = useState('')
    const [editContent, setEditContent] = useState('')
    const [postActionLoading, setPostActionLoading] = useState(false)
    const [confirmPostDelete, setConfirmPostDelete] = useState(false)
    const [editingCommentId, setEditingCommentId] = useState(null)
    const [editingComment, setEditingComment] = useState('')
    const [commentActionLoadingId, setCommentActionLoadingId] = useState(null)
    const [confirmCommentDeleteId, setConfirmCommentDeleteId] = useState(null)
    const [postError, setPostError] = useState('')
    const [commentError, setCommentError] = useState('')

    const goLogin = () => navigate('/login', { state: { from: location } })
    const goWrite = useGoWrite()

    // 사이드의 필터는 선택한 값을 저장해 두고 목록 화면에서 보여 준다.
    const goBoardWith = (storageKey, value) => {
        saveBoardFilter(storageKey, value)
        navigate('/board')
    }

    const fetchPost = useCallback(async () => {
        try {
            const res = await api.get(`/api/board/${postId}`)
            setPost(res.data)
            hasPostRef.current = true
            setLoadError('')
        } catch (err) {
            logError(err)
            // 본문을 이미 보여 주는 중이면 갱신 실패로 화면을 바꾸지 않는다.
            if (!hasPostRef.current) setLoadError(err.response?.status === 404 ? 'notfound' : 'failed')
        } finally {
            setLoading(false)
        }
    }, [postId])

    // 더 보기로 늘린 범위를 유지하려고 지금까지 읽은 페이지 수만큼 다시 요청한다.
    const fetchComments = useCallback(async () => {
        try {
            const pages = commentPageRef.current + 1
            let items = []
            let last = true
            for (let page = 0; page < pages; page += 1) {
                const res = await api.get(`/api/board/${postId}/comments?size=${COMMENT_PAGE_SIZE}&page=${page}`)
                items = items.concat(res.data.content || res.data)
                last = res.data.last ?? true
                if (last) break
            }
            setComments(items)
            setCommentsLast(last)
            setCommentsFailed(false)
        } catch (err) {
            logError('Failed to fetch comments', err)
            setCommentsFailed(true)
            setComments((prev) => prev.filter((comment) => !comment.pending))
        }
    }, [postId])

    const loadMoreComments = async () => {
        try {
            const nextPage = commentPageRef.current + 1
            const res = await api.get(`/api/board/${postId}/comments?size=${COMMENT_PAGE_SIZE}&page=${nextPage}`)
            commentPageRef.current = nextPage
            setComments((prev) => prev.concat(res.data.content || []))
            setCommentsLast(res.data.last ?? true)
        } catch (err) {
            logError('Failed to load more comments', err)
            setCommentError('댓글을 더 불러오지 못했습니다.')
        }
    }

    useEffect(() => {
        fetchPost()
        fetchComments()
    }, [fetchComments, fetchPost])

    const handlePostLike = async () => {
        if (!user) {
            goLogin()
            return
        }
        if (likePendingRef.current) return
        likePendingRef.current = true

        const previousPost = { ...post }
        setPostError('')
        setPost((prev) => ({
            ...prev,
            liked: !prev.liked,
            likeCount: Math.max((prev.likeCount || 0) + (prev.liked ? -1 : 1), 0),
        }))

        try {
            await api.post(`/api/board/${postId}/like`)
            fetchPost()
        } catch (err) {
            logError(err)
            setPostError('좋아요 처리에 실패했습니다.')
            setPost(previousPost)
        } finally {
            likePendingRef.current = false
        }
    }

    const handleCommentLike = async (commentId) => {
        if (!user) {
            goLogin()
            return
        }

        const previousComments = [...comments]
        setCommentError('')
        setComments((prev) =>
            prev.map((comment) =>
                comment.id === commentId
                    ? {
                        ...comment,
                        liked: !comment.liked,
                        likeCount: Math.max((comment.likeCount || 0) + (comment.liked ? -1 : 1), 0),
                    }
                    : comment
            )
        )

        try {
            await api.post(`/api/board/${postId}/comments/${commentId}/like`)
            fetchComments()
        } catch (err) {
            logError(err)
            setCommentError('댓글 좋아요 처리에 실패했습니다.')
            setComments(previousComments)
        }
    }

    const handleAddComment = async (e) => {
        e.preventDefault()

        if (!newComment.trim()) return
        if (!user) {
            goLogin()
            return
        }

        const tempId = Date.now()
        const optimisticComment = {
            id: tempId,
            content: newComment,
            username: user.username || '나',
            createdAt: new Date().toISOString(),
            likeCount: 0,
            pending: true,
        }

        setComments((prev) => [...prev, optimisticComment])
        const commentToSubmit = newComment
        setNewComment('')
        setCommentError('')
        setCommentLoading(true)

        try {
            await api.post(`/api/board/${postId}/comments`, { comment: commentToSubmit })
            fetchComments()
        } catch (err) {
            logError(err)
            setCommentError('댓글 작성에 실패했습니다.')
            setComments((prev) => prev.filter((comment) => comment.id !== tempId))
            setNewComment(commentToSubmit)
        } finally {
            setCommentLoading(false)
        }
    }

    const startPostEdit = () => {
        setEditTitle(post.title)
        setEditContent(post.content)
        setConfirmPostDelete(false)
        setPostError('')
        setIsEditingPost(true)
    }

    const cancelPostEdit = () => {
        setIsEditingPost(false)
        setEditTitle('')
        setEditContent('')
    }

    const handleUpdatePost = async (e) => {
        e.preventDefault()
        if (!editTitle.trim() || !editContent.trim()) return

        setPostActionLoading(true)
        setPostError('')
        try {
            const res = await api.put(`/api/board/${postId}`, {
                title: editTitle.trim(),
                content: editContent.trim(),
                category: post.category,
            })
            setPost(res.data)
            setIsEditingPost(false)
            toast('글을 수정했습니다')
        } catch (err) {
            logError(err)
            setPostError(err.response?.data?.message || '게시글 수정에 실패했습니다.')
        } finally {
            setPostActionLoading(false)
        }
    }

    const handleDeletePost = async () => {
        setPostActionLoading(true)
        setPostError('')
        try {
            await api.delete(`/api/board/${postId}`)
            toast('글을 삭제했습니다')
            navigate('/board', { replace: true })
        } catch (err) {
            logError(err)
            setPostError(err.response?.data?.message || '게시글 삭제에 실패했습니다.')
            setPostActionLoading(false)
            setConfirmPostDelete(false)
        }
    }

    const startCommentEdit = (comment) => {
        setEditingCommentId(comment.id)
        setEditingComment(comment.content)
        setConfirmCommentDeleteId(null)
        setCommentError('')
    }

    const cancelCommentEdit = () => {
        setEditingCommentId(null)
        setEditingComment('')
    }

    const handleUpdateComment = async (commentId) => {
        if (!editingComment.trim()) return

        setCommentActionLoadingId(commentId)
        setCommentError('')
        try {
            const res = await api.put(`/api/board/${postId}/comments/${commentId}`, { comment: editingComment.trim() })
            setComments((prev) => prev.map((comment) => (comment.id === commentId ? res.data : comment)))
            cancelCommentEdit()
        } catch (err) {
            logError(err)
            setCommentError(err.response?.data?.message || '댓글 수정에 실패했습니다.')
        } finally {
            setCommentActionLoadingId(null)
        }
    }

    const handleDeleteComment = async (commentId) => {
        setCommentActionLoadingId(commentId)
        setCommentError('')
        try {
            await api.delete(`/api/board/${postId}/comments/${commentId}`)
            setComments((prev) => prev.filter((comment) => comment.id !== commentId))
            setConfirmCommentDeleteId(null)
            fetchPost()
        } catch (err) {
            logError(err)
            setCommentError(err.response?.data?.message || '댓글 삭제에 실패했습니다.')
        } finally {
            setCommentActionLoadingId(null)
        }
    }

    const isPostOwner = Boolean(user?.username && post?.username === user.username)

    if (loading) {
        return (
            <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 md:px-6" aria-busy="true">
                <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
                    <Skeleton height={320} borderRadius={8} />
                    <div className="hidden lg:block">
                        <Skeleton height={180} borderRadius={8} />
                    </div>
                </div>
            </div>
        )
    }

    if (loadError || !post) {
        return (
            <div className="mx-auto max-w-[760px] px-4 pb-16 pt-10 md:px-6">
                <EmptyState
                    title={loadError === 'failed' ? '게시글을 불러오지 못했습니다' : '게시글을 찾을 수 없습니다'}
                    description={loadError === 'failed' ? '네트워크 상태를 확인하고 다시 시도해 주세요.' : '삭제되었거나 주소가 잘못되었을 수 있습니다.'}
                    actionLabel={loadError === 'failed' ? '다시 시도' : '목록으로'}
                    actionTo={loadError === 'failed' ? undefined : '/board'}
                    onAction={loadError === 'failed' ? () => { setLoading(true); fetchPost() } : undefined}
                />
            </div>
        )
    }

    return (
        <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-6 md:px-6">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="min-w-0">
                    <Button
                        variant="ghost"
                        className="-ml-3"
                        onClick={() => (location.key !== 'default' ? navigate(-1) : navigate('/board'))}
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        목록
                    </Button>

                    <article className="mt-2 rounded-lg bg-mb-surface p-5">
                        <div className="flex items-center gap-3">
                            <UserLink userId={post.userId} username={post.username} className="shrink-0">
                                <Avatar name={post.username || '익명'} size={40} />
                            </UserLink>
                            <div className="min-w-0">
                                <p className="font-semibold text-mb-text">
                                    <UserLink userId={post.userId} username={post.username} className="hover:underline">{post.username || '익명'}</UserLink>
                                </p>
                                <p className="text-sm text-mb-text-2">
                                    {post.category === 'RECOMMEND' ? '추천글' : '자유글'} · {formatDateTime(post.createdAt)}
                                </p>
                            </div>
                        </div>

                        {isEditingPost ? (
                            <form onSubmit={handleUpdatePost} className="mt-4">
                                <label htmlFor="edit-title" className="block text-[15px] font-semibold">제목</label>
                                <input
                                    id="edit-title"
                                    autoFocus
                                    type="text"
                                    value={editTitle}
                                    onChange={(e) => setEditTitle(e.target.value)}
                                    className={`${FIELD} mt-2`}
                                    required
                                />
                                <label htmlFor="edit-content" className="mt-4 block text-[15px] font-semibold">본문</label>
                                <textarea
                                    id="edit-content"
                                    value={editContent}
                                    onChange={(e) => setEditContent(e.target.value)}
                                    className={`${FIELD} mt-2 min-h-64 resize-y leading-relaxed`}
                                    required
                                />
                                <ErrorNotice className="mt-2">{postError}</ErrorNotice>
                                <div className="mt-4 flex justify-end gap-2">
                                    <Button variant="secondary" onClick={cancelPostEdit} disabled={postActionLoading}>취소</Button>
                                    <Button type="submit" loading={postActionLoading} disabled={!editTitle.trim() || !editContent.trim()}>
                                        {postActionLoading ? '저장 중' : '변경 저장'}
                                    </Button>
                                </div>
                            </form>
                        ) : (
                            <>
                                <h1 className="mt-4 text-[28px] font-bold leading-tight text-mb-text [overflow-wrap:anywhere]">{post.title}</h1>
                                <p className="mt-3 max-w-[68ch] whitespace-pre-wrap text-base leading-relaxed text-mb-text [overflow-wrap:anywhere]">
                                    {post.content}
                                </p>

                                {post.songTitle && (
                                    <Link
                                        to={`/songs/${post.itunesTrackId || post.songId}`}
                                        className="mt-4 flex items-center gap-3 rounded-lg bg-mb-surface-2 p-3 hover:bg-mb-border"
                                    >
                                        <CoverArt src={post.songImageUrl} alt="" size={48} />
                                        <span className="min-w-0">
                                            <span className="block truncate font-semibold text-mb-text">{post.songTitle}</span>
                                            <span className="block truncate text-sm text-mb-text-2">{post.songArtist}</span>
                                        </span>
                                    </Link>
                                )}

                                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                                    <LikeButton label="게시글 좋아요" count={post.likeCount} liked={post.liked} onClick={handlePostLike} />
                                    {isPostOwner && (
                                        <OwnerActions
                                            itemLabel="게시글"
                                            confirming={confirmPostDelete}
                                            loading={postActionLoading}
                                            onEdit={startPostEdit}
                                            onRequestDelete={() => setConfirmPostDelete(true)}
                                            onConfirmDelete={handleDeletePost}
                                            onCancelDelete={() => setConfirmPostDelete(false)}
                                        />
                                    )}
                                    {!isPostOwner && <ReportButton targetType="POST" targetId={post.id} />}
                                </div>
                                <ErrorNotice className="mt-2">{postError}</ErrorNotice>
                            </>
                        )}
                    </article>

                    <section className="mt-8" aria-labelledby="comments-title">
                        <h2 id="comments-title" className="mb-3 text-xl font-semibold">댓글 {post.commentCount ?? comments.length}</h2>

                        <Card>
                            {user ? (
                                <form onSubmit={handleAddComment}>
                                    <label htmlFor="new-comment" className="sr-only">댓글</label>
                                    <textarea
                                        id="new-comment"
                                        className={`${FIELD} h-20 resize-none`}
                                        placeholder="댓글을 입력하세요."
                                        value={newComment}
                                        onChange={(e) => setNewComment(e.target.value)}
                                        disabled={commentLoading}
                                    />
                                    <div className="mt-2 flex justify-end">
                                        <Button type="submit" loading={commentLoading} disabled={!newComment.trim()}>
                                            {commentLoading ? '등록 중' : '등록'}
                                        </Button>
                                    </div>
                                </form>
                            ) : (
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <p className="text-sm text-mb-text-2">로그인하면 댓글을 남길 수 있습니다.</p>
                                    <Button variant="secondary" onClick={goLogin}>로그인</Button>
                                </div>
                            )}
                        </Card>

                        <ErrorNotice className="mt-3">{commentError}</ErrorNotice>
                        {commentsFailed && (
                            <div className="mt-3 flex items-center gap-2">
                                <ErrorNotice>댓글을 불러오지 못했습니다.</ErrorNotice>
                                <Button variant="ghost" className="h-11 px-3" onClick={fetchComments}>다시 시도</Button>
                            </div>
                        )}

                        {comments.length > 0 ? (
                            <ul className="mt-3 space-y-3">
                                {comments.map((comment) => (
                                    <li key={comment.id} className="rounded-lg bg-mb-surface p-4">
                                        <div className="flex items-center gap-2">
                                            <UserLink userId={comment.userId} username={comment.username} className="shrink-0">
                                                <Avatar name={comment.username || '익명'} size={32} />
                                            </UserLink>
                                            <p className="text-sm text-mb-text-2">
                                                <UserLink userId={comment.userId} username={comment.username} className="font-semibold text-mb-text hover:underline">{comment.username || '익명'}</UserLink>
                                                {' · '}{formatDateTime(comment.createdAt)}
                                            </p>
                                        </div>

                                        {editingCommentId === comment.id ? (
                                            <div className="mt-2">
                                                <label htmlFor={`edit-comment-${comment.id}`} className="sr-only">댓글 수정</label>
                                                <textarea
                                                    id={`edit-comment-${comment.id}`}
                                                    autoFocus
                                                    value={editingComment}
                                                    onChange={(e) => setEditingComment(e.target.value)}
                                                    className={`${FIELD} min-h-24 resize-y`}
                                                />
                                                <div className="mt-2 flex justify-end gap-2">
                                                    <Button variant="secondary" onClick={cancelCommentEdit}>취소</Button>
                                                    <Button
                                                        onClick={() => handleUpdateComment(comment.id)}
                                                        loading={commentActionLoadingId === comment.id}
                                                        disabled={!editingComment.trim()}
                                                    >
                                                        {commentActionLoadingId === comment.id ? '저장 중' : '저장'}
                                                    </Button>
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                <p className="mt-2 max-w-[68ch] whitespace-pre-wrap text-[15px] leading-relaxed text-mb-text [overflow-wrap:anywhere]">
                                                    {comment.content}
                                                </p>
                                                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                                                    {comment.pending ? <span /> : (
                                                        <LikeButton label="댓글 좋아요" count={comment.likeCount} liked={comment.liked} onClick={() => handleCommentLike(comment.id)} />
                                                    )}
                                                    {!comment.pending && user?.username === comment.username && (
                                                        <OwnerActions
                                                            itemLabel="댓글"
                                                            confirming={confirmCommentDeleteId === comment.id}
                                                            loading={commentActionLoadingId === comment.id}
                                                            onEdit={() => startCommentEdit(comment)}
                                                            onRequestDelete={() => setConfirmCommentDeleteId(comment.id)}
                                                            onConfirmDelete={() => handleDeleteComment(comment.id)}
                                                            onCancelDelete={() => setConfirmCommentDeleteId(null)}
                                                        />
                                                    )}
                                                    {!comment.pending && user?.username !== comment.username && (
                                                        <ReportButton targetType="POST_COMMENT" targetId={comment.id} />
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            !commentsFailed && <EmptyState className="mt-3" title="아직 댓글이 없습니다" description="첫 댓글을 남겨 보세요." />
                        )}
                        {!commentsLast && (
                            <div className="mt-3 flex justify-center">
                                <Button variant="secondary" onClick={loadMoreComments}>댓글 더 보기</Button>
                            </div>
                        )}
                    </section>
                </div>

                <aside className="hidden lg:sticky lg:top-20 lg:block lg:self-start">
                    <BoardSidebar
                        category={post.category}
                        sort={readSavedSort()}
                        onCategoryChange={(next) => goBoardWith(CATEGORY_STORAGE_KEY, next)}
                        onSortChange={(next) => goBoardWith(SORT_STORAGE_KEY, next)}
                        onWrite={() => goWrite(post.category)}
                    />
                </aside>
            </div>
        </div>
    )
}
