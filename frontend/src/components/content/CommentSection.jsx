import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import { useAuth } from '../../context/authState'
import { Avatar, Button, Card, EmptyState, ErrorNotice, UserLink } from '../ui'
import { formatDateTime } from '../../utils/formatDate'
import { logError } from '../../utils/logError'
import LikeButton from './LikeButton'
import OwnerActions from './OwnerActions'
import ReportButton from './ReportButton'

const FIELD = 'w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 py-2 text-[15px] text-mb-text placeholder:text-mb-text-2'
const COMMENT_PAGE_SIZE = 50

// 게시글·리스트 공용 댓글 영역. baseUrl 아래 /comments 를 쓰며, 댓글 좋아요는 withLikes 일 때만 그림.
// onChanged 는 댓글을 더하거나 지운 뒤 부모가 댓글 수를 다시 읽도록 알림.
export default function CommentSection({ baseUrl, reportType, withLikes = false, count, onChanged }) {
    const navigate = useNavigate()
    const location = useLocation()
    const { user } = useAuth()

    const [comments, setComments] = useState([])
    const [commentsFailed, setCommentsFailed] = useState(false)
    const [commentsLast, setCommentsLast] = useState(true)
    const commentPageRef = useRef(0)
    const [newComment, setNewComment] = useState('')
    const [commentLoading, setCommentLoading] = useState(false)
    const [editingCommentId, setEditingCommentId] = useState(null)
    const [editingComment, setEditingComment] = useState('')
    const [commentActionLoadingId, setCommentActionLoadingId] = useState(null)
    const [confirmCommentDeleteId, setConfirmCommentDeleteId] = useState(null)
    const [commentError, setCommentError] = useState('')

    const commentsUrl = `${baseUrl}/comments`
    const goLogin = () => navigate('/login', { state: { from: location } })

    // 더 보기로 늘린 범위를 유지하려고 지금까지 읽은 페이지 수만큼 다시 요청
    const fetchComments = useCallback(async () => {
        try {
            const pages = commentPageRef.current + 1
            let items = []
            let last = true
            for (let page = 0; page < pages; page += 1) {
                const res = await api.get(`${commentsUrl}?size=${COMMENT_PAGE_SIZE}&page=${page}`)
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
    }, [commentsUrl])

    const loadMoreComments = async () => {
        try {
            const nextPage = commentPageRef.current + 1
            const res = await api.get(`${commentsUrl}?size=${COMMENT_PAGE_SIZE}&page=${nextPage}`)
            commentPageRef.current = nextPage
            setComments((prev) => prev.concat(res.data.content || []))
            setCommentsLast(res.data.last ?? true)
        } catch (err) {
            logError('Failed to load more comments', err)
            setCommentError('댓글을 더 불러오지 못했습니다.')
        }
    }

    useEffect(() => {
        fetchComments()
    }, [fetchComments])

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
            await api.post(`${commentsUrl}/${commentId}/like`)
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
            await api.post(commentsUrl, { comment: commentToSubmit })
            fetchComments()
            onChanged?.()
        } catch (err) {
            logError(err)
            setCommentError('댓글 작성에 실패했습니다.')
            setComments((prev) => prev.filter((comment) => comment.id !== tempId))
            setNewComment(commentToSubmit)
        } finally {
            setCommentLoading(false)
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
            const res = await api.put(`${commentsUrl}/${commentId}`, { comment: editingComment.trim() })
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
            await api.delete(`${commentsUrl}/${commentId}`)
            setComments((prev) => prev.filter((comment) => comment.id !== commentId))
            setConfirmCommentDeleteId(null)
            onChanged?.()
        } catch (err) {
            logError(err)
            setCommentError(err.response?.data?.message || '댓글 삭제에 실패했습니다.')
        } finally {
            setCommentActionLoadingId(null)
        }
    }

    return (
        <section className="mt-8" aria-labelledby="comments-title">
            <h2 id="comments-title" className="mb-3 text-xl font-semibold">댓글 {count ?? comments.length}</h2>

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
                                        {withLikes && !comment.pending ? (
                                            <LikeButton label="댓글 좋아요" count={comment.likeCount} liked={comment.liked} onClick={() => handleCommentLike(comment.id)} />
                                        ) : <span />}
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
                                            <ReportButton targetType={reportType} targetId={comment.id} />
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
    )
}
