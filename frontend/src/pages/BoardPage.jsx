import { useCallback, useEffect, useRef, useState } from 'react'
import api from '../api/axios'
import BoardSidebar from '../components/board/BoardSidebar'
import PostRow from '../components/board/PostRow'
import {
    CATEGORY_STORAGE_KEY,
    SORT_ITEMS,
    SORT_STORAGE_KEY,
    readSavedCategory,
    readSavedSort,
    saveBoardFilter,
} from '../components/board/boardFilters'
import { Button, EmptyState, ErrorNotice, Skeleton, tabPanelProps } from '../components/ui'
import { useScrollRestoration } from '../hooks/useScrollRestoration'
import useGoWrite from '../hooks/useGoWrite'
import { logError } from '../utils/logError'
import useDocumentTitle from '../hooks/useDocumentTitle'

export default function BoardPage() {
    useDocumentTitle('커뮤니티')
    const [activeTab, setActiveTab] = useState(readSavedCategory)
    const [sort, setSort] = useState(readSavedSort)
    const [posts, setPosts] = useState([])
    const [hasMore, setHasMore] = useState(true)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)
    const [now] = useState(() => Date.now())
    const pageRef = useRef(0)
    const loadingRef = useRef(false)
    const hasMoreRef = useRef(true)
    const requestIdRef = useRef(0)
    const initializedKeyRef = useRef(null)
    const goWrite = useGoWrite()
    const filterKey = `${activeTab}:${sort}`

    useScrollRestoration(`board_scroll_${filterKey}`, posts, !loading)

    const fetchPosts = useCallback(async (category, sortKey, pageNum, replace = false) => {
        if (loadingRef.current) return

        const requestId = ++requestIdRef.current
        loadingRef.current = true
        setLoading(true)
        setError(false)
        try {
            const sortParam = SORT_ITEMS.find((item) => item.key === sortKey).param
            const response = await api.get(`/api/board?category=${category}&size=20&page=${pageNum}&sort=${sortParam}`)
            if (requestId !== requestIdRef.current) return

            const newPosts = response.data.content
            const isLast = response.data.last

            pageRef.current = pageNum
            hasMoreRef.current = !isLast
            setPosts((prev) => (replace ? newPosts : [...prev, ...newPosts]))
            setHasMore(!isLast)
        } catch (fetchError) {
            if (requestId !== requestIdRef.current) return

            logError('Failed to fetch posts', fetchError)
            hasMoreRef.current = false
            setHasMore(false)
            setError(true)
        } finally {
            if (requestId === requestIdRef.current) {
                loadingRef.current = false
                setLoading(false)
            }
        }
    }, [])

    useEffect(() => {
        if (initializedKeyRef.current === filterKey) return

        initializedKeyRef.current = filterKey
        requestIdRef.current += 1
        loadingRef.current = false
        pageRef.current = 0
        hasMoreRef.current = true
        saveBoardFilter(CATEGORY_STORAGE_KEY, activeTab)
        saveBoardFilter(SORT_STORAGE_KEY, sort)
        setHasMore(true)
        setPosts([])
        fetchPosts(activeTab, sort, 0, true)
    }, [activeTab, sort, filterKey, fetchPosts])

    useEffect(() => {
        if (loading || !hasMore) return

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMoreRef.current && !loadingRef.current) {
                    fetchPosts(activeTab, sort, pageRef.current + 1)
                }
            },
            { threshold: 1.0 }
        )

        const sentinel = document.getElementById('scroll-sentinel')
        if (sentinel) observer.observe(sentinel)

        return () => observer.disconnect()
    }, [activeTab, sort, fetchPosts, hasMore, loading])

    const resetList = () => {
        setPosts([])
        setError(false)
        setLoading(true)
    }

    const handleTabChange = (next) => {
        if (next === activeTab) return
        resetList()
        setActiveTab(next)
    }

    const handleSortChange = (next) => {
        if (next === sort) return
        resetList()
        setSort(next)
    }

    const retry = () => {
        hasMoreRef.current = true
        setHasMore(true)
        if (posts.length === 0) fetchPosts(activeTab, sort, 0, true)
        else fetchPosts(activeTab, sort, pageRef.current + 1)
    }

    const handleWrite = () => goWrite(activeTab)

    return (
        <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 md:px-6">
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-xl font-semibold text-mb-text">커뮤니티</h1>
                <Button size="sm" className="lg:hidden" onClick={handleWrite}>글쓰기</Button>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
                <aside className="lg:sticky lg:top-20 lg:col-start-2 lg:row-start-1 lg:self-start">
                    <BoardSidebar
                        category={activeTab}
                        sort={sort}
                        categoryIdBase="board-category"
                        onCategoryChange={handleTabChange}
                        onSortChange={handleSortChange}
                        onWrite={handleWrite}
                    />
                </aside>

                <div className="min-w-0 lg:col-start-1 lg:row-start-1">
                    <div {...tabPanelProps('board-category', activeTab)}>
                        {posts.length > 0 && (
                            <ul className="divide-y divide-mb-border overflow-hidden rounded-lg bg-mb-surface">
                                {posts.map((post) => <PostRow key={post.id} post={post} now={now} />)}
                            </ul>
                        )}

                        {loading && posts.length === 0 && (
                            <div className="divide-y divide-mb-border overflow-hidden rounded-lg bg-mb-surface" aria-busy="true">
                                {Array.from({ length: 4 }, (_, index) => (
                                    <div key={index} className="flex gap-4 p-4">
                                        <Skeleton width={72} height={72} borderRadius={4} />
                                        <div className="flex-1">
                                            <Skeleton width="60%" />
                                            <Skeleton count={2} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {!loading && !error && posts.length === 0 && (
                            <EmptyState
                                title="아직 게시글이 없습니다"
                                description={activeTab === 'RECOMMEND' ? '추천하고 싶은 곡을 첫 글로 남겨 보세요.' : '첫 글을 남겨 이야기를 시작해 보세요.'}
                                actionLabel="글쓰기"
                                onAction={handleWrite}
                            />
                        )}

                        {error && (
                            <div className="flex items-center gap-2">
                                <ErrorNotice>게시글을 불러오지 못했습니다.</ErrorNotice>
                                <Button variant="ghost" className="h-11 px-3" onClick={retry}>다시 시도</Button>
                            </div>
                        )}
                    </div>

                    <div id="scroll-sentinel" className="flex h-12 items-center text-sm text-mb-text-2" role="status">
                        {loading && posts.length > 0 ? '게시글을 더 불러오는 중입니다' : ''}
                    </div>
                </div>
            </div>
        </div>
    )
}
