import { useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Search } from 'lucide-react'
import api from '../api/axios'
import { Button, CoverArt, ErrorNotice, Skeleton, Tabs } from '../components/ui'
import { logError } from '../utils/logError'
import useDocumentTitle from '../hooks/useDocumentTitle'

const CATEGORY_ITEMS = [
    { key: 'FREE', label: '자유글' },
    { key: 'RECOMMEND', label: '추천글' },
]
const PLACEHOLDERS = {
    FREE: '자유롭게 이야기를 나누어 보세요.',
    RECOMMEND: '이 곡을 추천하는 이유를 적어 주세요.',
}
const FIELD = 'w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 py-2 text-[15px] text-mb-text placeholder:text-mb-text-2'
const MAX_RESULTS = 10

export default function PostWritePage() {
    useDocumentTitle('글쓰기')
    const navigate = useNavigate()
    const location = useLocation()

    const [title, setTitle] = useState('')
    const [content, setContent] = useState('')
    const [category, setCategory] = useState(location.state?.category === 'RECOMMEND' ? 'RECOMMEND' : 'FREE')
    const [loading, setLoading] = useState(false)
    const [submitError, setSubmitError] = useState('')
    // 곡 상세에서 넘어온 곡은 추천글에 미리 연결한다.
    const [selectedSong, setSelectedSong] = useState(location.state?.song || null)
    const [searching, setSearching] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [searchResults, setSearchResults] = useState(null)
    const [searchLoading, setSearchLoading] = useState(false)
    const [searchError, setSearchError] = useState('')
    const searchIdRef = useRef(0)

    const isRecommend = category === 'RECOMMEND'
    const missing = !title.trim()
        ? '제목을 입력해 주세요.'
        : isRecommend && !selectedSong
            ? '추천글에는 곡을 하나 연결해야 합니다.'
            : !content.trim()
                ? '본문을 입력해 주세요.'
                : ''

    const handleCategory = (next) => {
        if (next === 'FREE') {
            setSelectedSong(null)
            setSearching(false)
        }
        setCategory(next)
    }

    const handleSearch = async (e) => {
        e.preventDefault()
        const term = searchQuery.trim()
        if (!term) return

        const searchId = ++searchIdRef.current
        setSearchLoading(true)
        setSearchError('')
        try {
            const res = await api.get(`/api/music/search?term=${encodeURIComponent(term)}`)
            if (searchId === searchIdRef.current) setSearchResults(res.data.slice(0, MAX_RESULTS))
        } catch (err) {
            logError(err)
            if (searchId === searchIdRef.current) setSearchError('검색하지 못했습니다. 잠시 후 다시 시도해 주세요.')
        } finally {
            if (searchId === searchIdRef.current) setSearchLoading(false)
        }
    }

    const handleSelectSong = (song) => {
        setSelectedSong(song)
        setSearching(false)
        setSearchResults(null)
        setSearchQuery('')
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (missing) return
        setLoading(true)
        setSubmitError('')

        try {
            const payload = {
                title: title.trim(),
                content: content.trim(),
                category,
                ...(isRecommend &&
                    selectedSong && {
                        itunesTrackId: selectedSong.trackId,
                        songTitle: selectedSong.trackName,
                        songArtist: selectedSong.artistName,
                        songImageUrl: selectedSong.artworkUrl100,
                        previewUrl: selectedSong.previewUrl,
                    }),
            }

            const res = await api.post('/api/board', payload)
            if (res.data?.id) {
                navigate(`/board/${res.data.id}`, { replace: true })
            } else {
                sessionStorage.setItem('board_active_tab', category)
                navigate('/board')
            }
        } catch (err) {
            logError(err)
            setSubmitError(err.response?.data?.message || '글 작성에 실패했습니다. 잠시 후 다시 시도해 주세요.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="mx-auto max-w-[760px] px-4 pb-16 pt-6 md:px-6">
            <Button to="/board" variant="ghost" className="-ml-3">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                커뮤니티
            </Button>

            <h1 className="mt-2 text-[28px] font-bold text-mb-text">글쓰기</h1>

            <form onSubmit={handleSubmit} className="mt-4 rounded-lg bg-mb-surface p-5">
                <Tabs variant="segment" label="게시글 분류" value={category} onChange={handleCategory} items={CATEGORY_ITEMS} />

                {isRecommend && (
                    <div className="mt-5">
                        <p className="text-[15px] font-semibold">연결할 곡</p>

                        {selectedSong && !searching ? (
                            <div className="mt-2 flex items-center gap-3 rounded-lg bg-mb-surface-2 p-3">
                                <CoverArt src={selectedSong.artworkUrl100} alt="" size={48} />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-semibold text-mb-text">{selectedSong.trackName}</p>
                                    <p className="truncate text-sm text-mb-text-2">{selectedSong.artistName}</p>
                                </div>
                                <Button variant="secondary" onClick={() => setSearching(true)}>변경</Button>
                            </div>
                        ) : (
                            <div className="mt-2">
                                <div className="flex gap-2">
                                    <div className="relative flex-1">
                                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mb-text-2" aria-hidden="true" />
                                        <input
                                            type="search"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) handleSearch(e) }}
                                            autoFocus={searching}
                                            aria-label="연결할 곡 검색"
                                            placeholder="곡 제목 또는 아티스트"
                                            className={`${FIELD} h-11 pl-9`}
                                        />
                                    </div>
                                    <Button variant="secondary" onClick={handleSearch} loading={searchLoading} disabled={!searchQuery.trim()}>검색</Button>
                                    {selectedSong && <Button variant="ghost" onClick={() => setSearching(false)}>취소</Button>}
                                </div>

                                <ErrorNotice className="mt-2">{searchError}</ErrorNotice>
                                <p className="sr-only" role="status">
                                    {searchLoading ? '검색 중입니다' : searchResults ? `검색 결과 ${searchResults.length}건` : ''}
                                </p>

                                {searchLoading && <Skeleton height={48} count={3} className="mt-2" />}
                                {!searchLoading && searchResults && searchResults.length === 0 && (
                                    <p className="mt-2 text-sm text-mb-text-2">검색 결과가 없습니다. 철자를 확인해 보세요.</p>
                                )}
                                {!searchLoading && searchResults && searchResults.length > 0 && (
                                    <ul className="mt-2 max-h-72 divide-y divide-mb-border overflow-y-auto rounded-lg border border-mb-border">
                                        {searchResults.map((song) => (
                                            <li key={song.trackId}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectSong(song)}
                                                    className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]"
                                                >
                                                    <CoverArt src={song.artworkUrl100} alt="" size={40} />
                                                    <span className="min-w-0">
                                                        <span className="block truncate font-semibold text-mb-text">{song.trackName}</span>
                                                        <span className="block truncate text-sm text-mb-text-2">{song.artistName}</span>
                                                    </span>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        )}
                    </div>
                )}

                <label htmlFor="post-title" className="mt-5 block text-[15px] font-semibold">제목</label>
                <input
                    id="post-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={`${FIELD} mt-2 h-11`}
                    placeholder="제목을 입력하세요"
                />

                <label htmlFor="post-content" className="mt-5 block text-[15px] font-semibold">본문</label>
                <textarea
                    id="post-content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className={`${FIELD} mt-2 h-64 resize-y leading-relaxed`}
                    placeholder={PLACEHOLDERS[category]}
                />

                <ErrorNotice className="mt-3">{submitError}</ErrorNotice>

                <div className="mt-5 flex flex-col items-end gap-2">
                    <Button type="submit" loading={loading} disabled={Boolean(missing)} aria-describedby={missing ? 'post-missing' : undefined}>
                        {loading ? '등록 중' : '등록하기'}
                    </Button>
                    {missing && <p id="post-missing" className="text-sm text-mb-text-2">{missing}</p>}
                </div>
            </form>
        </div>
    )
}
