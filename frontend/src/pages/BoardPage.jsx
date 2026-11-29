import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Music } from 'lucide-react'
import api from '../api/axios'
import { Button, CoverArt, EmptyState, ErrorNotice, Skeleton, Tabs, tabPanelProps } from '../components/ui'
import { useAuth } from '../context/authState'
import { useScrollRestoration } from '../hooks/useScrollRestoration'
import { formatDate } from '../utils/formatDate'
import { logError } from '../utils/logError'
import useDocumentTitle from '../hooks/useDocumentTitle'

const TAB_ITEMS = [
    { key: 'FREE', label: '자유글' },
    { key: 'RECOMMEND', label: '추천글' },
]

const readSavedTab = () => {
    const saved = sessionStorage.getItem('board_active_tab')
    return TAB_ITEMS.some((item) => item.key === saved) ? saved : 'FREE'
}

function PostRow({ post }) {
    const hasSong = post.category === 'RECOMMEND' && Boolean(post.songTitle)

    return (
        <Link
            to={`/board/${post.id}`}
            className="flex gap-4 rounded-lg bg-mb-surface p-4 hover:bg-mb-surface-2"
        >
            {hasSong && <CoverArt src={post.songImageUrl} alt="" size={64} />}
            <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold leading-snug text-mb-text">{post.title}</p>
                {post.content && <p className="mt-0.5 truncate text-sm text-mb-text-2">{post.content}</p>}
                <p className="mt-2 flex flex-wrap gap-x-3 text-sm text-mb-text-2">
                    {hasSong && (
                        <span className="inline-flex max-w-[40%] items-center gap-1">
                            <Music className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="truncate">{post.songTitle}</span>
                        </span>
                    )}
                    <span>{post.username || '익명'}</span>
                    <span>{formatDate(post.createdAt)}</span>
                    <span>댓글 <b className="font-semibold">{post.commentCount || 0}</b></span>
                    <span>좋아요 <b className="font-semibold">{post.likeCount || 0}</b></span>
                </p>
            </div>
        </Link>
    )
}

export default function BoardPage() {
    useDocumentTitle('커뮤니티')
    const [activeTab, setActiveTab] = useState(readSavedTab)
    const [posts, setPosts] = useState([])
    const [hasMore, setHasMore] = useState(true)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)
    const pageRef = useRef(0)
    const loadingRef = useRef(false)
    const hasMoreRef = useRef(true)
    const requestIdRef = useRef(0)
    const initializedTabRef = useRef(null)

    const { user } = useAuth()
    const navigate = useNavigate()

    useScrollRestoration(`board_scroll_${activeTab}`, posts, !loading)

    const fetchPosts = useCallback(async (category, pageNum, replace = false) => {
        if (loadingRef.current) return

        const requestId = ++requestIdRef.current
        loadingRef.current = true
        setLoading(true)
        setError(false)
        try {
            const response = await api.get(`/api/board?category=${category}&size=20&page=${pageNum}&sort=createdAt,desc`)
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
        if (initializedTabRef.current === activeTab) return

        initializedTabRef.current = activeTab
        requestIdRef.current += 1
        loadingRef.current = false
        pageRef.current = 0
        hasMoreRef.current = true
        sessionStorage.setItem('board_active_tab', activeTab)
        setHasMore(true)
        setPosts([])
        fetchPosts(activeTab, 0, true)
    }, [activeTab, fetchPosts])

    useEffect(() => {
        if (loading || !hasMore) return

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && hasMoreRef.current && !loadingRef.current) {
                    fetchPosts(activeTab, pageRef.current + 1)
                }
            },
            { threshold: 1.0 }
        )

        const sentinel = document.getElementById('scroll-sentinel')
        if (sentinel) observer.observe(sentinel)

        return () => observer.disconnect()
    }, [activeTab, fetchPosts, hasMore, loading])

    const handleTabChange = (next) => {
        if (next === activeTab) return
        setPosts([])
        setError(false)
        setLoading(true)
        setActiveTab(next)
    }

    const retry = () => {
        hasMoreRef.current = true
        setHasMore(true)
        if (posts.length === 0) fetchPosts(activeTab, 0, true)
        else fetchPosts(activeTab, pageRef.current + 1)
    }

    const handleWrite = () => {
        if (!user) {
            navigate('/login', { state: { from: { pathname: '/board/write' } } })
            return
        }
        navigate('/board/write', { state: { category: activeTab } })
    }

    return (
        <div className="mx-auto max-w-[760px] px-4 pb-16 pt-8 md:px-6">
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-[28px] font-bold text-mb-text sm:text-[40px]">커뮤니티</h1>
                <Button onClick={handleWrite}>글쓰기</Button>
            </div>

            <Tabs className="mt-4" label="게시글 분류" idBase="board-category" value={activeTab} onChange={handleTabChange} items={TAB_ITEMS} />

            <div {...tabPanelProps('board-category', activeTab)} className="mt-6 space-y-3">
                {posts.map((post) => <PostRow key={post.id} post={post} />)}

                {loading && posts.length === 0 && (
                    <div className="space-y-3" aria-busy="true">
                        {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} height={96} borderRadius={8} />)}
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
    )
}
