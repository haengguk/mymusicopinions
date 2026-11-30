import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, Search, X } from 'lucide-react'
import { useSearchResults } from '../../hooks/useSearchResults'
import { addRecentSearch, readRecentSearches, removeRecentSearch } from '../../utils/recentSearches'
import { Avatar, CoverArt, ErrorNotice, Skeleton } from '../ui'

const CLOSE_MS = 150
const LISTBOX_ID = 'palette-listbox'
const optionId = (key) => `palette-option-${key}`

const allResultsPath = (query) => `/songs?q=${encodeURIComponent(query)}&type=song`

function OptionRow({ option, active, busy, onSelect, onHover, rowRef }) {
    return (
        <div
            ref={rowRef}
            id={optionId(option.key)}
            role="option"
            aria-selected={active}
            aria-busy={busy || undefined}
            onMouseDown={(event) => event.preventDefault()}
            onMouseMove={onHover}
            onClick={onSelect}
            className={`relative z-10 flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2 ${busy ? 'opacity-60' : ''}`}
        >
            {option.lead}
            <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-mb-text">{option.label}</span>
                {option.sub && <span className="block truncate text-sm text-mb-text-2">{option.sub}</span>}
            </span>
        </div>
    )
}

function Group({ id, title, children }) {
    return (
        <div role="group" aria-labelledby={id}>
            <p id={id} className="px-4 pb-1 pt-3 text-sm font-semibold text-mb-text-2">{title}</p>
            {children}
        </div>
    )
}

// 열 때마다 새로 마운트해 입력값과 활성 행을 처음 상태로 시작한다.
export default function CommandPalette({ onClose }) {
    const navigate = useNavigate()
    const dialogRef = useRef(null)
    const pressedBackdrop = useRef(false)
    const closeTimerRef = useRef(null)
    const listRef = useRef(null)
    const indicatorRef = useRef(null)
    const rowRefs = useRef(new Map())
    const lastSignature = useRef('')
    const [query, setQuery] = useState('')
    const [closing, setClosing] = useState(false)
    const [recents, setRecents] = useState(readRecentSearches)
    const [activeKey, setActiveKey] = useState(null)
    const trimmed = query.trim()
    const { albums, songs, artists, error, stale } = useSearchResults(query)

    const options = useMemo(() => {
        if (!trimmed) {
            return recents.map((term) => ({
                key: `r-${term}`,
                kind: 'recent',
                term,
                label: term,
                lead: <Clock className="h-5 w-5 shrink-0 text-mb-text-2" aria-hidden="true" />,
            }))
        }
        const list = [
            ...albums.map((album) => ({
                key: album.key,
                kind: 'album',
                to: album.to,
                label: album.title,
                sub: album.sub,
                lead: <CoverArt src={album.cover} alt="" size={40} />,
            })),
            ...songs.map((song) => ({
                key: song.key,
                kind: 'song',
                to: song.to,
                state: song.state,
                label: song.title,
                sub: song.artist,
                lead: <CoverArt src={song.cover} alt="" size={40} />,
            })),
            ...artists.map((name) => ({
                key: `a-${name}`,
                kind: 'artist',
                to: `/artists/${encodeURIComponent(name)}`,
                label: name,
                lead: <Avatar name={name} size={40} />,
            })),
            {
                key: 'all',
                kind: 'all',
                label: `‘${trimmed}’ 전체 결과 보기`,
                lead: <Search className="h-5 w-5 shrink-0 text-mb-text-2" aria-hidden="true" />,
            },
        ]
        return list
    }, [trimmed, recents, albums, songs, artists])

    const found = trimmed !== '' && !stale
    const activeIndex = Math.max(0, options.findIndex((option) => option.key === activeKey))
    const active = options[activeIndex]

    const requestClose = () => {
        const dialog = dialogRef.current
        if (!dialog || closeTimerRef.current) return
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            dialog.close()
            return
        }
        setClosing(true)
        closeTimerRef.current = setTimeout(() => dialog.close(), CLOSE_MS)
    }

    const mountDialog = (node) => {
        dialogRef.current = node
        if (node && !node.open) node.showModal()
    }

    // 활성 행 배경 하나가 행 사이를 옮겨 다닌다. 목록이 바뀐 순간에는 전환 없이 자리만 잡는다.
    useLayoutEffect(() => {
        const indicator = indicatorRef.current
        const row = active ? rowRefs.current.get(active.key) : null
        if (!indicator) return
        if (!row) {
            indicator.style.opacity = '0'
            return
        }
        const signature = options.map((option) => option.key).join('|')
        const jump = signature !== lastSignature.current
        lastSignature.current = signature
        if (jump) indicator.style.transition = 'none'
        indicator.style.opacity = '1'
        indicator.style.height = `${row.offsetHeight}px`
        indicator.style.transform = `translateY(${row.offsetTop}px)`
        if (jump) {
            void indicator.offsetHeight
            indicator.style.transition = ''
        }
        row.scrollIntoView({ block: 'nearest' })
    }, [active, options])

    const go = (option) => {
        if (!option) return
        if (option.kind === 'recent') {
            setRecents(addRecentSearch(option.term))
            navigate(allResultsPath(option.term))
        } else if (option.kind === 'all') {
            addRecentSearch(trimmed)
            navigate(allResultsPath(trimmed))
        } else {
            addRecentSearch(trimmed)
            navigate(option.to, option.state ? { state: option.state } : undefined)
        }
        requestClose()
    }

    const move = (step) => {
        if (options.length === 0) return
        setActiveKey(options[(activeIndex + step + options.length) % options.length].key)
    }

    const handleKeyDown = (event) => {
        if (event.nativeEvent.isComposing) return
        if (event.key === 'ArrowDown') {
            event.preventDefault()
            move(1)
        } else if (event.key === 'ArrowUp') {
            event.preventDefault()
            move(-1)
        } else if (event.key === 'Enter') {
            event.preventDefault()
            // 입력이 결과보다 앞서 있으면 낡은 행 대신 전체 결과로 보낸다.
            go(trimmed && stale ? options[options.length - 1] : active)
        } else if (event.key === 'Delete' && !trimmed && active) {
            event.preventDefault()
            setRecents(removeRecentSearch(active.term))
        }
    }

    const showAlbums = albums.length > 0
    const showSongs = songs.length > 0
    const showArtists = artists.length > 0
    const loadingEmpty = trimmed !== '' && stale && !showAlbums && !showSongs && !showArtists
    const noMatch = found && !error && !showAlbums && !showSongs && !showArtists
    const status = !trimmed
        ? ''
        : stale ? '검색 중입니다'
            : error ? '검색하지 못했습니다'
                : noMatch ? '맞는 결과가 없습니다'
                    : `앨범 ${albums.length}개, 곡 ${songs.length}개, 아티스트 ${artists.length}명`

    return (
        <dialog
            ref={mountDialog}
            onClose={onClose}
            onMouseDown={(event) => { pressedBackdrop.current = event.target === dialogRef.current }}
            onClick={(event) => {
                if (event.target === dialogRef.current && pressedBackdrop.current) requestClose()
            }}
            onCancel={(event) => {
                event.preventDefault()
                requestClose()
            }}
            aria-label="검색"
            className={`mb-dialog ${closing ? 'mb-dialog-closing' : ''} mb-auto mt-[15vh] max-h-[calc(100dvh-15vh-16px)] w-[min(640px,calc(100%-32px))] overflow-hidden rounded-lg bg-mb-surface p-0 text-mb-text backdrop:bg-black/40 max-md:m-0 max-md:h-full max-md:max-h-none max-md:w-full max-md:max-w-none max-md:rounded-none`}
        >
            <div className="flex max-h-[inherit] flex-col max-md:h-full">
                <div className="flex items-center gap-3 border-b border-mb-border pl-4 pr-2">
                    <Search className="h-5 w-5 shrink-0 text-mb-text-2" aria-hidden="true" />
                    <input
                        type="text"
                        role="combobox"
                        aria-expanded="true"
                        aria-controls={LISTBOX_ID}
                        aria-autocomplete="list"
                        aria-activedescendant={active ? optionId(active.key) : undefined}
                        aria-label="앨범, 곡, 아티스트 검색"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="앨범, 곡, 아티스트 이름"
                        autoComplete="off"
                        spellCheck={false}
                        className="h-14 min-w-0 flex-1 bg-transparent text-base text-mb-text placeholder:text-mb-text-2 focus-visible:outline-none"
                    />
                    <button
                        type="button"
                        onClick={requestClose}
                        aria-label="검색 닫기"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-mb-text-2 hover:bg-mb-surface-2 hover:text-mb-text"
                    >
                        <X className="h-5 w-5" aria-hidden="true" />
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto md:max-h-[420px]">
                    {!trimmed && recents.length === 0 && (
                        <p className="px-4 py-8 text-center text-mb-text-2">앨범, 곡, 아티스트 이름을 입력하세요</p>
                    )}
                    {loadingEmpty && (
                        <div className="space-y-3 px-4 py-4" aria-hidden="true">
                            {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} height={40} borderRadius={4} />)}
                        </div>
                    )}
                    {noMatch && (
                        <p className="px-4 pt-4 text-mb-text-2">‘{trimmed}’와 맞는 결과가 없습니다</p>
                    )}
                    {found && error && <ErrorNotice className="px-4 pt-4">검색하지 못했습니다. 잠시 뒤 다시 시도해 주세요.</ErrorNotice>}

                    <div
                        id={LISTBOX_ID}
                        ref={listRef}
                        role="listbox"
                        aria-label={trimmed ? '검색 결과' : '최근 검색'}
                        aria-busy={stale || undefined}
                        className={`relative pb-2 ${options.length === 0 ? 'hidden' : ''}`}
                    >
                        <div
                            ref={indicatorRef}
                            aria-hidden="true"
                            className="mb-cmd-active pointer-events-none absolute inset-x-0 top-0 bg-mb-accent-soft opacity-0"
                        />
                        {!trimmed && options.length > 0 && (
                            <Group id="palette-recent" title="최근 검색">
                                {options.map((option) => (
                                    <div key={option.key} className="flex items-center">
                                        <div className="min-w-0 flex-1">
                                            <OptionRow
                                                option={option}
                                                active={option.key === active?.key}
                                                onSelect={() => go(option)}
                                                onHover={() => setActiveKey(option.key)}
                                                rowRef={(node) => { if (node) rowRefs.current.set(option.key, node); else rowRefs.current.delete(option.key) }}
                                            />
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setRecents(removeRecentSearch(option.term))}
                                            aria-label={`최근 검색 ${option.term} 지우기`}
                                            className="relative z-10 mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-mb-text-2 hover:bg-mb-surface-2 hover:text-mb-text"
                                        >
                                            <X className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </div>
                                ))}
                            </Group>
                        )}
                        {trimmed && (
                            <>
                                {[
                                    { id: 'palette-albums', title: '앨범', kind: 'album' },
                                    { id: 'palette-songs', title: '곡', kind: 'song' },
                                    { id: 'palette-artists', title: '아티스트', kind: 'artist' },
                                ].map((group) => {
                                    const rows = options.filter((option) => option.kind === group.kind)
                                    if (rows.length === 0) return null
                                    return (
                                        <Group key={group.id} id={group.id} title={group.title}>
                                            {rows.map((option) => (
                                                <OptionRow
                                                    key={option.key}
                                                    option={option}
                                                    busy={stale}
                                                    active={option.key === active?.key}
                                                    onSelect={() => go(option)}
                                                    onHover={() => setActiveKey(option.key)}
                                                    rowRef={(node) => { if (node) rowRefs.current.set(option.key, node); else rowRefs.current.delete(option.key) }}
                                                />
                                            ))}
                                        </Group>
                                    )
                                })}
                                <div className="mt-2 border-t border-mb-border pt-2">
                                    <OptionRow
                                        option={options[options.length - 1]}
                                        active={options[options.length - 1].key === active?.key}
                                        onSelect={() => go(options[options.length - 1])}
                                        onHover={() => setActiveKey('all')}
                                        rowRef={(node) => { if (node) rowRefs.current.set('all', node); else rowRefs.current.delete('all') }}
                                    />
                                </div>
                            </>
                        )}
                    </div>
                </div>

                <p className="hidden shrink-0 gap-4 border-t border-mb-border px-4 py-2 text-sm text-mb-text-2 md:flex" aria-hidden="true">
                    <span><kbd className="mb-kbd">↑</kbd> <kbd className="mb-kbd">↓</kbd> 이동</span>
                    <span><kbd className="mb-kbd">Enter</kbd> 열기</span>
                    <span><kbd className="mb-kbd">Esc</kbd> 닫기</span>
                </p>
                <div className="sr-only" role="status" aria-live="polite">{status}</div>
            </div>
        </dialog>
    )
}
