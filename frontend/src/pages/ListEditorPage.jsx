import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, Check, Search, X } from 'lucide-react'
import api from '../api/axios'
import { useAuth } from '../context/authState'
import { useToast } from '../context/toastState'
import UnsavedDialog from '../components/content/UnsavedDialog'
import ListMusicPicker from '../components/lists/ListMusicPicker'
import { itemKey, TYPE_LABEL } from '../components/lists/listItemUtils'
import { Button, Card, CoverArt, EmptyState, ErrorNotice, Skeleton, SubmitButton } from '../components/ui'
import useDocumentTitle from '../hooks/useDocumentTitle'
import useUnsavedGuard from '../hooks/useUnsavedGuard'
import { kick } from '../utils/kick'
import { logError } from '../utils/logError'

const FIELD = 'w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 py-2 text-[15px] text-mb-text placeholder:text-mb-text-2'
const ICON_BUTTON = 'mb-press inline-flex h-11 w-11 items-center justify-center rounded-lg text-mb-text-2 hover:bg-mb-surface-2 hover:text-mb-text disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent'
const SHELL = 'mx-auto max-w-[1100px] px-4 pb-16 md:px-6'
const MAX_ITEMS = 100
const MAX_TITLE = 100
const MAX_DESCRIPTION = 1000
const MAX_NOTE = 300
// 저장됨 표시를 잠깐 보여 준 뒤 이동
const DONE_HOLD_MS = 500

const signatureOf = (title, description, options, items) =>
    JSON.stringify([title, description, options, items.map((item) => [itemKey(item), item.note])])
const EMPTY_OPTIONS = { ranked: false, private: false, pinned: false }
const EMPTY_SIGNATURE = signatureOf('', '', EMPTY_OPTIONS, [])

function CheckOption({ label, checked, onChange, hint, hintId }) {
    return (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] text-mb-text-2">
            <input
                type="checkbox"
                checked={checked}
                onChange={(event) => onChange(event.target.checked)}
                aria-describedby={hint ? hintId : undefined}
                className="peer sr-only"
            />
            <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-mb-input-border bg-mb-surface-2 text-white transition-colors peer-checked:border-mb-accent peer-checked:bg-mb-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-mb-accent"
            >
                <Check className={`h-4 w-4 ${checked ? '' : 'invisible'}`} strokeWidth={3} />
            </span>
            {label}
            {hint && <span id={hintId} className="sr-only">{hint}</span>}
        </label>
    )
}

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
    const [options, setOptions] = useState(EMPTY_OPTIONS)
    const [items, setItems] = useState([])
    const [baseline, setBaseline] = useState(EMPTY_SIGNATURE)
    // 새 리스트를 만든 뒤 항목 담기에서 실패해도 다시 저장할 때 같은 리스트를 이어서 씀
    const [createdId, setCreatedId] = useState(null)
    const [saved, setSaved] = useState(false)
    const [status, setStatus] = useState('idle')
    const [attempted, setAttempted] = useState(false)
    const [submitError, setSubmitError] = useState('')
    const [pickerOpen, setPickerOpen] = useState(false)
    const [announcement, setAnnouncement] = useState('')
    const [focusRequest, setFocusRequest] = useState(null)

    const titleRef = useRef(null)
    const listRef = useRef(null)
    const addButtonRef = useRef(null)
    const uidRef = useRef(0)
    const holdTimerRef = useRef(null)
    useEffect(() => () => clearTimeout(holdTimerRef.current), [])

    const targetId = listId ?? createdId
    const dirty = loadState === 'ready' && !saved && signatureOf(title, description, options, items) !== baseline
    const setOption = (name) => (value) => setOptions((prev) => ({ ...prev, [name]: value }))
    const { ranked } = options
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
                const loadedOptions = { ranked: data.ranked, private: data.private, pinned: data.pinned }
                setTitle(data.title)
                setDescription(data.description || '')
                setOptions(loadedOptions)
                setItems(loaded)
                setBaseline(signatureOf(data.title, data.description || '', loadedOptions, loaded))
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

    // 남긴 항목은 순서·메모를 그대로 두고 새로 고른 항목은 고른 순서대로 뒤에 붙임
    const handlePickDone = (selection) => {
        const selectedKeys = new Set(selection.map(itemKey))
        const kept = items.filter((item) => selectedKeys.has(itemKey(item)))
        const keptKeys = new Set(kept.map(itemKey))
        const added = selection.filter((entry) => !keptKeys.has(itemKey(entry))).map((entry) => {
            uidRef.current += 1
            return { ...entry, uid: `n${uidRef.current}`, itemId: null, note: '' }
        })
        const removedCount = items.length - kept.length
        if (added.length === 0 && removedCount === 0) return
        setItems(kept.concat(added))
        setAnnouncement([
            added.length > 0 && `${added.length}개 담음`,
            removedCount > 0 && `${removedCount}개 뺌`,
            `모두 ${kept.length + added.length}개`,
        ].filter(Boolean).join(', '))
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
        if (status !== 'idle' || items.length === 0) return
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
            const body = { title: title.trim(), description: description.trim(), ...options }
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
    const empty = items.length === 0
    const submitLabel = empty ? '음악을 담아 주세요' : listId ? '저장' : '리스트 만들기'

    return (
        <div className={`${SHELL} pt-6`}>
            <Button to={backTo} variant="ghost" className="-ml-3">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {listId ? '리스트로 돌아가기' : '리스트'}
            </Button>
            <h1 className="mt-2 text-[28px] font-bold text-mb-text">{listId ? '리스트 편집' : '리스트 만들기'}</h1>

            <form onSubmit={handleSubmit} noValidate className="mt-6 grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_340px]">
                <section aria-labelledby="list-items-title" className="min-w-0">
                    <h2 id="list-items-title" className="text-xl font-semibold text-mb-text">
                        음악 <span className="text-base font-normal text-mb-text-2">{items.length}/{MAX_ITEMS}</span>
                    </h2>
                    <button
                        type="button"
                        ref={addButtonRef}
                        onClick={() => setPickerOpen(true)}
                        aria-haspopup="dialog"
                        className="mt-3 flex h-12 w-full items-center gap-3 rounded-lg border border-mb-input-border bg-mb-surface px-3 text-left text-[15px] text-mb-text-2 transition-colors hover:border-mb-text-2 hover:bg-mb-surface-2"
                    >
                        <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
                        이 리스트에 음악 담기…
                    </button>

                    <p className="sr-only" role="status">{announcement}</p>

                    {empty ? (
                        <div className="mt-3 rounded-lg bg-mb-surface px-4 py-14 text-center">
                            <p className="text-mb-text">리스트가 비어 있습니다.</p>
                            <p className="mt-1 text-sm text-mb-text-2">위 검색창에서 앨범이나 곡을 찾아 여러 개를 한 번에 담을 수 있습니다.</p>
                        </div>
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

                <section aria-labelledby="list-info-title" className="lg:sticky lg:top-24 lg:self-start">
                    <h2 id="list-info-title" className="text-xl font-semibold text-mb-text">정보</h2>

                    <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
                        <div>
                            <p className="text-sm font-semibold text-mb-text">공개 범위</p>
                            <CheckOption
                                label="비공개 리스트"
                                checked={options.private}
                                onChange={setOption('private')}
                                hint="켜면 나만 볼 수 있고 다른 사람의 탐색·피드·프로필에는 나오지 않습니다."
                                hintId="list-private-hint"
                            />
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-mb-text">고정</p>
                            <CheckOption
                                label="내 프로필에 고정"
                                checked={options.pinned}
                                onChange={setOption('pinned')}
                                hint="프로필 리스트 탭 맨 앞에 놓입니다. 최대 3개까지 고정할 수 있습니다."
                                hintId="list-pinned-hint"
                            />
                        </div>
                        <div className="col-span-2">
                            <p className="text-sm font-semibold text-mb-text">순위</p>
                            <CheckOption
                                label="리스트에 순위 표시"
                                checked={ranked}
                                onChange={setOption('ranked')}
                                hint="켜면 항목에 1, 2, 3… 번호가 붙고 순서가 순위가 됩니다."
                                hintId="list-ranked-hint"
                            />
                        </div>
                    </div>

                    <p className="mt-4 text-sm font-semibold text-mb-text">내용</p>
                    <div className="mt-2">
                        <label htmlFor="list-title" className="sr-only">제목 (필수)</label>
                        <input
                            id="list-title"
                            ref={titleRef}
                            type="text"
                            value={title}
                            maxLength={MAX_TITLE}
                            onChange={(event) => setTitle(event.target.value)}
                            placeholder="제목 *"
                            aria-invalid={titleError ? true : undefined}
                            aria-describedby={titleError ? 'list-title-error' : undefined}
                            autoComplete="off"
                            className={`${FIELD} h-12`}
                        />
                        <ErrorNotice id="list-title-error" className="mt-1">{titleError}</ErrorNotice>
                    </div>
                    <div className="mt-3">
                        <label htmlFor="list-description" className="sr-only">설명 (선택)</label>
                        <textarea
                            id="list-description"
                            value={description}
                            maxLength={MAX_DESCRIPTION}
                            onChange={(event) => setDescription(event.target.value)}
                            placeholder="설명을 적어 보세요…"
                            aria-describedby="list-description-count"
                            className={`${FIELD} h-48 resize-y`}
                        />
                        <p id="list-description-count" className="mt-1 text-right text-xs text-mb-text-2">
                            {description.length}/{MAX_DESCRIPTION}
                        </p>
                    </div>

                    <ErrorNotice className="mt-3">{submitError}</ErrorNotice>
                    <SubmitButton
                        status={status}
                        label={submitLabel}
                        loadingLabel="저장 중"
                        doneLabel="저장됨"
                        disabled={status !== 'idle' || empty}
                        className={`mt-3 w-full ${empty ? 'disabled:!opacity-50' : ''}`}
                    />
                </section>
            </form>

            {pickerOpen && (
                <ListMusicPicker
                    initial={items}
                    max={MAX_ITEMS}
                    onDone={handlePickDone}
                    onClose={() => setPickerOpen(false)}
                />
            )}
            {pending && <UnsavedDialog onStay={stay} onLeave={confirmLeave} />}
        </div>
    )
}

