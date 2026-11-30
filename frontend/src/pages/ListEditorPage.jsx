import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, Plus, X } from 'lucide-react'
import api from '../api/axios'
import { useAuth } from '../context/authState'
import { useToast } from '../context/toastState'
import UnsavedDialog from '../components/content/UnsavedDialog'
import PickDialog from '../components/profile/PickDialog'
import { itemKey, TYPE_LABEL } from '../components/lists/listItemUtils'
import { Button, Card, CoverArt, EmptyState, ErrorNotice, Skeleton, SubmitButton } from '../components/ui'
import useDocumentTitle from '../hooks/useDocumentTitle'
import useUnsavedGuard from '../hooks/useUnsavedGuard'
import { kick } from '../utils/kick'
import { logError } from '../utils/logError'

const FIELD = 'w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 py-2 text-[15px] text-mb-text placeholder:text-mb-text-2'
const ICON_BUTTON = 'mb-press inline-flex h-11 w-11 items-center justify-center rounded-lg text-mb-text-2 hover:bg-mb-surface-2 hover:text-mb-text disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent'
const SHELL = 'mx-auto max-w-[760px] px-4 pb-0 md:px-6'
const MAX_ITEMS = 100
const MAX_TITLE = 100
const MAX_DESCRIPTION = 1000
const MAX_NOTE = 300
// 저장됨 표시를 잠깐 보여 준 뒤 이동
const DONE_HOLD_MS = 500

const signatureOf = (title, description, ranked, items) =>
    JSON.stringify([title, description, ranked, items.map((item) => [itemKey(item), item.note])])
const EMPTY_SIGNATURE = signatureOf('', '', false, [])

// 새 리스트와 기존 리스트 편집이 한 화면. 주소가 바뀌면 상태를 새로 시작하도록 key 사용.
export default function ListEditorPage() {
    const { listId } = useParams()
    return <ListEditor key={listId ?? 'new'} listId={listId} />
}

function ListEditor({ listId }) {
    const { user } = useAuth()
    const toast = useToast()
    useDocumentTitle(listId ? '리스트 편집' : '리스트 만들기')

    const [loadState, setLoadState] = useState(listId ? 'loading' : 'ready')
    const [title, setTitle] = useState('')
    const [description, setDescription] = useState('')
    const [ranked, setRanked] = useState(false)
    const [items, setItems] = useState([])
    const [baseline, setBaseline] = useState(EMPTY_SIGNATURE)
    // 새 리스트를 만든 뒤 항목 담기에서 실패해도 다시 저장할 때 같은 리스트를 이어서 씀
    const [createdId, setCreatedId] = useState(null)
    const [saved, setSaved] = useState(false)
    const [status, setStatus] = useState('idle')
    const [attempted, setAttempted] = useState(false)
    const [submitError, setSubmitError] = useState('')
    const [pickerOpen, setPickerOpen] = useState(false)
    const [pickerNotice, setPickerNotice] = useState('')
    const [announcement, setAnnouncement] = useState('')
    const [focusRequest, setFocusRequest] = useState(null)

    const titleRef = useRef(null)
    const listRef = useRef(null)
    const addButtonRef = useRef(null)
    const uidRef = useRef(0)
    const holdTimerRef = useRef(null)
    useEffect(() => () => clearTimeout(holdTimerRef.current), [])

    const targetId = listId ?? createdId
    const dirty = loadState === 'ready' && !saved && signatureOf(title, description, ranked, items) !== baseline
    const { pending, confirmLeave, stay, leave } = useUnsavedGuard(dirty)

    useEffect(() => {
        if (!listId) return undefined
        let cancelled = false
        api.get(`/api/lists/${listId}`)
            .then((res) => {
                if (cancelled) return
                const data = res.data
                if (!user?.username || user.username !== data.owner.username) {
                    setLoadState('forbidden')
                    return
                }
                const loaded = data.items.map((item) => ({
                    uid: `i${item.itemId}`,
                    itemId: item.itemId,
                    type: item.type,
                    itunesId: item.itunesId,
                    title: item.title,
                    artist: item.artist,
                    imageUrl: item.imageUrl,
                    note: item.note || '',
                }))
                setTitle(data.title)
                setDescription(data.description || '')
                setRanked(data.ranked)
                setItems(loaded)
                setBaseline(signatureOf(data.title, data.description || '', data.ranked, loaded))
                setLoadState('ready')
            })
            .catch((error) => {
                if (cancelled) return
                logError('리스트를 불러오지 못했습니다.', error)
                setLoadState(error.response?.status === 404 ? 'notfound' : 'failed')
            })
        return () => { cancelled = true }
    }, [listId, user?.username])

    // 위치를 바꾼 뒤에도 키보드 초점이 같은 항목에 남도록 렌더 후 복원
    useEffect(() => {
        if (!focusRequest) return
        const root = listRef.current
        const find = (part) => root?.querySelector(`[data-uid="${focusRequest.uid}"][data-part="${part}"]`)
        const target = [find(focusRequest.part), find(focusRequest.fallback)].find((el) => el && !el.disabled)
        if (target) target.focus()
        else addButtonRef.current?.focus()
    }, [focusRequest])

    const takenKeys = new Set(items.map(itemKey))

    const handlePick = (picked) => {
        if (items.length >= MAX_ITEMS) {
            setPickerNotice(`항목은 최대 ${MAX_ITEMS}개까지 담을 수 있습니다.`)
            return
        }
        setPickerNotice('')
        uidRef.current += 1
        setItems((prev) => prev.concat({
            uid: `n${uidRef.current}`,
            itemId: null,
            type: picked.type,
            itunesId: picked.itunesId,
            title: picked.title,
            artist: picked.sub,
            imageUrl: picked.cover,
            note: '',
        }))
        setAnnouncement(`${picked.title} 담음, 모두 ${items.length + 1}개`)
    }

    const move = (index, delta) => {
        const target = index + delta
        if (target < 0 || target >= items.length) return
        const moved = items[index]
        setItems((prev) => {
            const next = prev.slice()
            next.splice(index, 1)
            next.splice(target, 0, moved)
            return next
        })
        const towardTop = delta < 0
        const atEdge = towardTop ? target === 0 : target === items.length - 1
        setFocusRequest({
            uid: moved.uid,
            part: towardTop ? 'up' : 'down',
            fallback: atEdge ? (towardTop ? 'down' : 'up') : 'remove',
        })
        setAnnouncement(`${moved.title} ${target + 1}번째로 이동`)
    }

    const remove = (index) => {
        const removed = items[index]
        const neighbor = items[index + 1] || items[index - 1]
        setItems((prev) => prev.filter((item) => item.uid !== removed.uid))
        setFocusRequest(neighbor ? { uid: neighbor.uid, part: 'remove', fallback: 'up' } : { uid: '', part: 'none', fallback: 'none' })
        setAnnouncement(`${removed.title} 뺌, 모두 ${items.length - 1}개`)
    }

    const updateNote = (uid, note) => {
        setItems((prev) => prev.map((item) => (item.uid === uid ? { ...item, note } : item)))
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        if (status !== 'idle') return
        if (!title.trim()) {
            setAttempted(true)
            titleRef.current?.focus()
            kick(titleRef.current)
            return
        }
        setStatus('loading')
        setSubmitError('')

        let id = targetId
        const createdNow = !id
        try {
            const body = { title: title.trim(), description: description.trim(), ranked }
            if (id) {
                await api.put(`/api/lists/${id}`, body)
            } else {
                const res = await api.post('/api/lists', body)
                id = res.data.id
                setCreatedId(id)
            }

            const order = []
            for (const item of items) {
                const note = item.note.trim() || null
                let itemId = item.itemId
                if (!itemId) {
                    const res = await api.post(`/api/lists/${id}/items`, { type: item.type, itunesId: item.itunesId, note })
                    itemId = res.data.itemId
                    setItems((prev) => prev.map((entry) => (entry.uid === item.uid ? { ...entry, itemId } : entry)))
                }
                order.push({ itemId, note })
            }
            if (!createdNow || order.length > 0) {
                await api.put(`/api/lists/${id}/items`, order)
            }

            setSaved(true)
            setStatus('done')
            holdTimerRef.current = setTimeout(() => {
                toast('리스트를 저장했습니다')
                leave(`/lists/${id}`)
            }, DONE_HOLD_MS)
        } catch (error) {
            logError('리스트를 저장하지 못했습니다.', error)
            const reason = error.response?.data?.message || '리스트를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.'
            setSubmitError(createdNow && id ? `${reason} 리스트는 만들어졌으니 저장을 다시 누르면 이어서 담습니다.` : reason)
            setStatus('idle')
        }
    }

    const backTo = listId ? `/lists/${listId}` : '/lists'

    if (loadState === 'loading') {
        return (
            <div className={`${SHELL} pt-8`} aria-busy="true">
                <Skeleton height={36} width="40%" />
                <Skeleton height={200} borderRadius={8} className="mt-6" />
                <Skeleton height={64} borderRadius={8} className="mt-4" count={3} />
            </div>
        )
    }

    if (loadState !== 'ready') {
        const failed = loadState === 'failed'
        const forbidden = loadState === 'forbidden'
        return (
            <div className={`${SHELL} pt-10`}>
                <EmptyState
                    title={failed ? '리스트를 불러오지 못했습니다' : forbidden ? '내 리스트만 편집할 수 있습니다' : '리스트를 찾을 수 없습니다'}
                    description={failed ? '네트워크 상태를 확인하고 다시 시도해 주세요.' : forbidden ? '다른 사람의 리스트는 볼 수만 있습니다.' : '삭제되었거나 주소가 잘못되었을 수 있습니다.'}
                    actionLabel={failed ? '다시 시도' : forbidden ? '리스트 보기' : '리스트 둘러보기'}
                    actionTo={failed ? undefined : forbidden ? `/lists/${listId}` : '/lists'}
                    onAction={failed ? () => window.location.reload() : undefined}
                />
            </div>
        )
    }

    const titleError = attempted && !title.trim() ? '제목을 입력해 주세요.' : ''

    return (
        <div className={`${SHELL} pt-6`}>
            <Button to={backTo} variant="ghost" className="-ml-3">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {listId ? '리스트로 돌아가기' : '리스트'}
            </Button>
            <h1 className="mt-2 text-[28px] font-bold text-mb-text">{listId ? '리스트 편집' : '리스트 만들기'}</h1>

            <form onSubmit={handleSubmit} noValidate>
                <Card className="mt-4 space-y-4 sm:p-6">
                    <div>
                        <label htmlFor="list-title" className="mb-1 block text-sm font-semibold text-mb-text">제목</label>
                        <input
                            id="list-title"
                            ref={titleRef}
                            type="text"
                            value={title}
                            maxLength={MAX_TITLE}
                            onChange={(event) => setTitle(event.target.value)}
                            placeholder="예: 비 오는 날 듣는 노래"
                            aria-invalid={titleError ? true : undefined}
                            aria-describedby={titleError ? 'list-title-error' : undefined}
                            autoComplete="off"
                            className={`${FIELD} h-12 text-base`}
                        />
                        <ErrorNotice id="list-title-error" className="mt-1">{titleError}</ErrorNotice>
                    </div>

                    <div>
                        <label htmlFor="list-description" className="mb-1 block text-sm font-semibold text-mb-text">
                            설명 <span className="font-normal text-mb-text-2">(선택)</span>
                        </label>
                        <textarea
                            id="list-description"
                            value={description}
                            maxLength={MAX_DESCRIPTION}
                            onChange={(event) => setDescription(event.target.value)}
                            placeholder="이 리스트를 만든 이유나 듣는 방법을 적어 보세요."
                            className={`${FIELD} h-28 resize-y`}
                        />
                    </div>

                    <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                            <p id="list-ranked-label" className="font-semibold text-mb-text">순위 리스트</p>
                            <p id="list-ranked-hint" className="text-sm text-mb-text-2">켜면 항목에 1, 2, 3… 번호가 붙고 순서가 순위가 됩니다.</p>
                        </div>
                        <button
                            type="button"
                            role="switch"
                            aria-checked={ranked}
                            aria-labelledby="list-ranked-label"
                            aria-describedby="list-ranked-hint"
                            onClick={() => setRanked((value) => !value)}
                            className="inline-flex h-11 w-14 shrink-0 items-center justify-center"
                        >
                            <span
                                aria-hidden="true"
                                className={`relative h-7 w-12 rounded-full border-2 transition-colors ${ranked ? 'border-mb-accent bg-mb-accent' : 'border-mb-input-border bg-mb-surface-2'}`}
                            >
                                <span
                                    className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full transition-transform duration-[560ms] ease-[var(--mb-spring-soft)] motion-reduce:transition-none ${ranked ? 'translate-x-5 bg-white' : 'translate-x-0 bg-mb-text-2'}`}
                                />
                            </span>
                        </button>
                    </div>
                </Card>

                <section className="mt-8" aria-labelledby="list-items-title">
                    <div className="flex items-center justify-between gap-3">
                        <h2 id="list-items-title" className="text-xl font-semibold text-mb-text">
                            항목 <span className="text-mb-text-2">{items.length}/{MAX_ITEMS}</span>
                        </h2>
                        <Button
                            variant="secondary"
                            onClick={() => { setPickerNotice(''); setPickerOpen(true) }}
                            ref={addButtonRef}
                        >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            곡·앨범 담기
                        </Button>
                    </div>

                    <p className="sr-only" role="status">{announcement}</p>

                    {items.length === 0 ? (
                        <p className="mt-3 rounded-lg bg-mb-surface px-4 py-8 text-center text-mb-text-2">
                            아직 담긴 항목이 없습니다. 항목이 없는 리스트는 나만 볼 수 있습니다.
                        </p>
                    ) : (
                        <Card padded={false} className="mt-3 overflow-hidden">
                            <ol ref={listRef} className="divide-y divide-mb-border">
                                {items.map((item, index) => (
                                    <li
                                        key={item.uid}
                                        className={`grid items-center gap-x-3 gap-y-1 px-4 py-3 ${ranked ? 'grid-cols-[1.5rem_auto_minmax(0,1fr)] sm:grid-cols-[1.5rem_auto_minmax(0,1fr)_auto]' : 'grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_minmax(0,1fr)_auto]'}`}
                                    >
                                        {ranked && (
                                            <span className="text-right text-lg font-bold text-mb-text-2" aria-hidden="true">{index + 1}</span>
                                        )}
                                        <CoverArt src={item.imageUrl} alt="" size={48} />
                                        <div className="min-w-0">
                                            <p className="truncate font-semibold text-mb-text">{item.title}</p>
                                            <p className="truncate text-sm text-mb-text-2">{[TYPE_LABEL[item.type], item.artist].filter(Boolean).join(' · ')}</p>
                                        </div>
                                        <div className="col-span-full flex items-center justify-end sm:col-span-1">
                                            <button
                                                type="button"
                                                data-uid={item.uid}
                                                data-part="up"
                                                className={ICON_BUTTON}
                                                disabled={index === 0}
                                                onClick={() => move(index, -1)}
                                                aria-label={`${item.title} 위로 옮기기`}
                                            >
                                                <ArrowUp className="h-5 w-5" aria-hidden="true" />
                                            </button>
                                            <button
                                                type="button"
                                                data-uid={item.uid}
                                                data-part="down"
                                                className={ICON_BUTTON}
                                                disabled={index === items.length - 1}
                                                onClick={() => move(index, 1)}
                                                aria-label={`${item.title} 아래로 옮기기`}
                                            >
                                                <ArrowDown className="h-5 w-5" aria-hidden="true" />
                                            </button>
                                            <button
                                                type="button"
                                                data-uid={item.uid}
                                                data-part="remove"
                                                className={ICON_BUTTON}
                                                onClick={() => remove(index)}
                                                aria-label={`${item.title} 빼기`}
                                            >
                                                <X className="h-5 w-5" aria-hidden="true" />
                                            </button>
                                        </div>
                                        <div className="col-span-full">
                                            <label htmlFor={`note-${item.uid}`} className="sr-only">{item.title} 메모</label>
                                            <textarea
                                                id={`note-${item.uid}`}
                                                value={item.note}
                                                maxLength={MAX_NOTE}
                                                rows={2}
                                                onChange={(event) => updateNote(item.uid, event.target.value)}
                                                placeholder="한 줄 메모 (선택)"
                                                className={`${FIELD} resize-none`}
                                            />
                                            {item.note.length >= MAX_NOTE - 50 && (
                                                <p className="mt-1 text-right text-xs text-mb-text-2">{item.note.length}/{MAX_NOTE}</p>
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </Card>
                    )}
                </section>

                <div className="sticky bottom-0 z-10 -mx-4 mt-6 border-t border-mb-border bg-mb-bg px-4 py-3 md:-mx-6 md:px-6">
                    <ErrorNotice className="mb-2">{submitError}</ErrorNotice>
                    <div className="flex items-center justify-end gap-2">
                        <Button to={backTo} variant="ghost">취소</Button>
                        <SubmitButton status={status} label="저장" loadingLabel="저장 중" doneLabel="저장됨" />
                    </div>
                </div>
            </form>

            {pickerOpen && (
                <PickDialog
                    title="곡·앨범 담기"
                    hint="리스트에 담을 앨범이나 곡 이름을 입력하세요"
                    takenKeys={takenKeys}
                    takenLabel="담김"
                    pickLabel="담기"
                    notice={pickerNotice}
                    onPick={handlePick}
                    onClose={() => setPickerOpen(false)}
                />
            )}
            {pending && <UnsavedDialog onStay={stay} onLeave={confirmLeave} />}
        </div>
    )
}
