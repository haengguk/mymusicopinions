import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Lock, Pencil } from 'lucide-react'
import api from '../api/axios'
import { useAuth } from '../context/authState'
import { useToast } from '../context/toastState'
import CommentSection from '../components/content/CommentSection'
import CopyLinkButton from '../components/content/CopyLinkButton'
import LikeButton from '../components/content/LikeButton'
import OwnerActions from '../components/content/OwnerActions'
import ReportButton from '../components/content/ReportButton'
import { ItemGrid, RankedItems } from '../components/lists/ListItems'
import OtherLists from '../components/lists/OtherLists'
import { Avatar, Button, EmptyState, ErrorNotice, Skeleton, UserLink } from '../components/ui'
import { formatDate } from '../utils/formatDate'
import { logError } from '../utils/logError'
import useDocumentTitle from '../hooks/useDocumentTitle'

const SHELL = 'mx-auto max-w-[960px] px-4 pb-16 md:px-6'

// 리스트가 바뀌면 상태를 새로 시작하도록 번호를 key로 씀.
export default function ListDetailPage() {
    const { listId } = useParams()
    return <ListDetailView key={listId} listId={listId} />
}

function ListDetailView({ listId }) {
    const navigate = useNavigate()
    const location = useLocation()
    const toast = useToast()
    const { user } = useAuth()

    const [list, setList] = useState(null)
    const [loadError, setLoadError] = useState('')
    const [confirmDelete, setConfirmDelete] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const [actionError, setActionError] = useState('')
    const hasListRef = useRef(false)
    const likePendingRef = useRef(false)
    useDocumentTitle(list?.title || '리스트')

    const fetchList = useCallback(async () => {
        try {
            const res = await api.get(`/api/lists/${listId}`)
            setList(res.data)
            hasListRef.current = true
            setLoadError('')
        } catch (error) {
            logError('리스트를 불러오지 못했습니다.', error)
            // 이미 보여 주는 중이면 갱신 실패로 화면을 바꾸지 않음
            if (!hasListRef.current) setLoadError(error.response?.status === 404 ? 'notfound' : 'failed')
        }
    }, [listId])

    useEffect(() => {
        fetchList()
    }, [fetchList])

    const goBack = () => (location.key !== 'default' ? navigate(-1) : navigate('/lists'))

    const handleLike = async () => {
        if (!user) {
            navigate('/login', { state: { from: location } })
            return
        }
        if (likePendingRef.current) return
        likePendingRef.current = true
        const previous = list
        setActionError('')
        setList((current) => ({
            ...current,
            liked: !current.liked,
            likeCount: Math.max(current.likeCount + (current.liked ? -1 : 1), 0),
        }))
        try {
            const res = await api.post(`/api/lists/${listId}/like`)
            setList((current) => ({ ...current, liked: res.data.liked, likeCount: res.data.likeCount }))
        } catch (error) {
            logError('리스트 좋아요에 실패했습니다.', error)
            setActionError('좋아요를 반영하지 못했습니다. 잠시 후 다시 시도해 주세요.')
            setList(previous)
        } finally {
            likePendingRef.current = false
        }
    }

    const handleDelete = async () => {
        setDeleting(true)
        setActionError('')
        try {
            await api.delete(`/api/lists/${listId}`)
            toast('리스트를 삭제했습니다')
            navigate('/lists', { replace: true })
        } catch (error) {
            logError('리스트를 삭제하지 못했습니다.', error)
            setActionError(error.response?.data?.message || '리스트를 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.')
            setDeleting(false)
            setConfirmDelete(false)
        }
    }

    if (!list && !loadError) {
        return (
            <div className={`${SHELL} pt-8`} aria-busy="true">
                <Skeleton height={44} width="55%" />
                <Skeleton height={20} width="35%" className="mt-3" />
                <Skeleton height={20} width="70%" className="mt-3" />
                <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-5">
                    {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} height="auto" borderRadius={4} style={{ aspectRatio: '1 / 1' }} />)}
                </div>
            </div>
        )
    }

    if (!list) {
        const failed = loadError === 'failed'
        return (
            <div className={`${SHELL} pt-10`}>
                <EmptyState
                    title={failed ? '리스트를 불러오지 못했습니다' : '리스트를 찾을 수 없습니다'}
                    description={failed ? '네트워크 상태를 확인하고 다시 시도해 주세요.' : '삭제되었거나 아직 공개되지 않은 리스트일 수 있습니다.'}
                    actionLabel={failed ? '다시 시도' : '리스트 둘러보기'}
                    actionTo={failed ? undefined : '/lists'}
                    onAction={failed ? () => { setLoadError(''); fetchList() } : undefined}
                />
            </div>
        )
    }

    const isOwner = Boolean(user?.username) && user.username === list.owner.username
    const kind = list.ranked ? '순위 리스트' : '리스트'

    return (
        <div className={`${SHELL} pt-6`}>
            <Button variant="ghost" className="-ml-3" onClick={goBack}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                리스트
            </Button>

            <header className="mt-2">
                <h1 className="text-[28px] font-bold leading-tight text-mb-text sm:text-[40px] [overflow-wrap:anywhere]">{list.title}</h1>
                <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] text-mb-text-2">
                    <UserLink userId={list.owner.id} username={list.owner.username} className="shrink-0">
                        <Avatar name={list.owner.username} size={32} />
                    </UserLink>
                    <UserLink userId={list.owner.id} username={list.owner.username} className="font-semibold text-mb-text hover:underline">{list.owner.username}</UserLink>
                    <span aria-hidden="true">·</span>
                    <span>업데이트 {formatDate(list.updatedAt)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{kind} · 항목 {list.itemCount}개</span>
                    {list.private && (
                        <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                                <Lock className="h-4 w-4" aria-hidden="true" />
                                비공개
                            </span>
                        </>
                    )}
                </p>
                {list.description && (
                    <p className="mt-4 max-w-[68ch] whitespace-pre-wrap text-base leading-relaxed text-mb-text [overflow-wrap:anywhere]">{list.description}</p>
                )}

                <div className="-ml-2 mt-4 flex flex-wrap items-center gap-1">
                    <LikeButton label="리스트 좋아요" count={list.likeCount} liked={list.liked} onClick={handleLike} />
                    <CopyLinkButton />
                    {isOwner ? (
                        <>
                            <Button variant="ghost" size="sm" to={`/lists/${list.id}/edit`}>
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                                편집
                            </Button>
                            <OwnerActions
                                itemLabel="리스트"
                                confirming={confirmDelete}
                                loading={deleting}
                                hideEdit
                                onRequestDelete={() => setConfirmDelete(true)}
                                onConfirmDelete={handleDelete}
                                onCancelDelete={() => setConfirmDelete(false)}
                            />
                        </>
                    ) : (
                        <ReportButton targetType="LIST" targetId={list.id} />
                    )}
                </div>
                <ErrorNotice className="mt-2">{actionError}</ErrorNotice>
            </header>

            <section className="mt-8" aria-label={`${list.title} 항목`}>
                {list.items.length === 0 ? (
                    <EmptyState
                        title="아직 담긴 항목이 없습니다"
                        description="항목이 없는 리스트는 나만 볼 수 있습니다. 곡이나 앨범을 담으면 모두에게 공개됩니다."
                        actionLabel="곡·앨범 담기"
                        actionTo={`/lists/${list.id}/edit`}
                    />
                ) : list.ranked ? (
                    <RankedItems items={list.items} />
                ) : (
                    <ItemGrid items={list.items} />
                )}
            </section>

            <div className="max-w-[760px]">
                <CommentSection
                    baseUrl={`/api/lists/${listId}`}
                    reportType="LIST_COMMENT"
                    count={list.commentCount}
                    onChanged={fetchList}
                />
            </div>

            <OtherLists key={list.id} ownerId={list.owner.id} ownerName={list.owner.username} currentId={list.id} />
        </div>
    )
}
