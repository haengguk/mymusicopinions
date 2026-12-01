import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import { Button, Card, CoverArt, Skeleton, Tabs } from '../ui'
import { logError } from '../../utils/logError'
import { CATEGORY_ITEMS, SORT_ITEMS } from './boardFilters'

const TOP_RANKS = 3

function SortToggle({ value, onChange }) {
    return (
        <div role="group" aria-label="정렬" className="inline-flex gap-1 rounded-lg bg-mb-surface-2 p-1">
            {SORT_ITEMS.map((item) => {
                const active = item.key === value
                return (
                    <button
                        key={item.key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange(item.key)}
                        className={`relative rounded-md px-4 py-1.5 text-sm font-semibold before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] ${active ? 'bg-mb-surface text-mb-text' : 'text-mb-text-2 hover:text-mb-text'}`}
                    >
                        {item.label}
                    </button>
                )
            })}
        </div>
    )
}

export function BoardFilterPanel({ category, sort, onCategoryChange, onSortChange, categoryIdBase }) {
    return (
        <Card>
            <h2 className="sr-only text-xl font-semibold text-mb-text lg:not-sr-only">필터</h2>
            <div className="flex flex-wrap gap-x-6 gap-y-3 lg:mt-4 lg:block">
                <div>
                    <p className="text-sm font-semibold text-mb-text">분류</p>
                    <Tabs
                        variant="segment"
                        className="mt-2"
                        label="게시글 분류"
                        idBase={categoryIdBase}
                        value={category}
                        onChange={onCategoryChange}
                        items={CATEGORY_ITEMS}
                    />
                </div>
                <div className="lg:mt-4">
                    <p className="text-sm font-semibold text-mb-text">정렬</p>
                    <div className="mt-2">
                        <SortToggle value={sort} onChange={onSortChange} />
                    </div>
                </div>
            </div>
        </Card>
    )
}

export function PopularSongsPanel() {
    const [state, setState] = useState({ status: 'loading', songs: [] })

    useEffect(() => {
        let active = true
        api.get('/api/board/popular-songs', { params: { size: 5 } })
            .then((response) => {
                if (active) setState({ status: 'ready', songs: response.data })
            })
            .catch((error) => {
                logError('많이 추천된 곡을 불러오지 못했습니다.', error)
                if (active) setState({ status: 'error', songs: [] })
            })
        return () => {
            active = false
        }
    }, [])

    if (state.status === 'error' || (state.status === 'ready' && state.songs.length === 0)) return null

    return (
        <Card padded={false}>
            <h2 className="px-4 pb-1 pt-4 text-xl font-semibold text-mb-text">많이 추천된 곡</h2>
            {state.status === 'loading' ? (
                <div className="px-4 pb-4" aria-busy="true">
                    <Skeleton height={44} count={3} className="mt-2" />
                </div>
            ) : (
                <ol className="pb-2">
                    {state.songs.map((song, index) => (
                        <li key={song.songId}>
                            <Link
                                to={`/songs/${song.itunesTrackId || song.songId}`}
                                className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]"
                            >
                                <span
                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${index < TOP_RANKS ? 'bg-mb-accent-soft text-mb-accent-text' : 'text-mb-text-2'}`}
                                >
                                    {index + 1}
                                </span>
                                <CoverArt src={song.imageUrl} alt="" size={40} />
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-semibold leading-snug text-mb-text">{song.title}</span>
                                    <span className="block truncate text-sm text-mb-text-2">{song.artist}</span>
                                </span>
                                <span className="shrink-0 text-sm font-semibold text-mb-text-2">추천 {song.postCount}</span>
                            </Link>
                        </li>
                    ))}
                </ol>
            )}
        </Card>
    )
}

// 필터, 글쓰기, 많이 추천된 곡 순서다. 곡 목록은 좁은 화면에서 숨긴다.
export default function BoardSidebar({ onWrite, ...filterProps }) {
    return (
        <div className="space-y-4">
            <BoardFilterPanel {...filterProps} />
            <Button className="hidden w-full lg:flex" onClick={onWrite}>글쓰기</Button>
            <div className="hidden lg:block">
                <PopularSongsPanel />
            </div>
        </div>
    )
}
