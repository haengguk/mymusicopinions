import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import api from '../api/axios'
import { useAuth } from '../context/authState'
import { useToast } from '../context/toastState'
import BoardSidebar from '../components/board/BoardSidebar'
import { CATEGORY_STORAGE_KEY, SORT_STORAGE_KEY, readSavedSort, saveBoardFilter } from '../components/board/boardFilters'
import CommentSection from '../components/content/CommentSection'
import LikeButton from '../components/content/LikeButton'
import OwnerActions from '../components/content/OwnerActions'
import ReportButton from '../components/content/ReportButton'
import useGoWrite from '../hooks/useGoWrite'
import { Avatar, Button, CoverArt, EmptyState, ErrorNotice, Skeleton, UserLink } from '../components/ui'
import { formatDateTime } from '../utils/formatDate'
import { logError } from '../utils/logError'
import useDocumentTitle from '../hooks/useDocumentTitle'

const FIELD = 'w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 py-2 text-[15px] text-mb-text placeholder:text-mb-text-2'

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
    const hasPostRef = useRef(false)
    const likePendingRef = useRef(false)
    const [isEditingPost, setIsEditingPost] = useState(false)
    const [editTitle, setEditTitle] = useState('')
    const [editContent, setEditContent] = useState('')
    const [postActionLoading, setPostActionLoading] = useState(false)
    const [confirmPostDelete, setConfirmPostDelete] = useState(false)
    const [postError, setPostError] = useState('')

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

    useEffect(() => {
        fetchPost()
    }, [fetchPost])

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

                    <CommentSection
                        key={postId}
                        baseUrl={`/api/board/${postId}`}
                        reportType="POST_COMMENT"
                        withLikes
                        count={post.commentCount}
                        onChanged={fetchPost}
                    />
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
