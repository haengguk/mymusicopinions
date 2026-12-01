import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, MessageSquare } from 'lucide-react'
import EmailVerifyBanner from '../components/auth/EmailVerifyBanner'
import FriendsFeed from '../components/home/FriendsFeed'
import { Card, EmptyState, ErrorNotice, SectionHeader, Skeleton, Tabs, tabPanelProps } from '../components/ui'
import RecentSongsSection from '../components/home/RecentSongsSection'
import PopularReviewsSection from '../components/home/PopularReviewsSection'
import MyRecentReviewsSection from '../components/home/MyRecentReviewsSection'
import ListenLaterSection from '../components/home/ListenLaterSection'
import { useAuth } from '../context/authState'
import { useApiData } from '../hooks/useApiData'
import { useApiList } from '../hooks/useApiList'
import { useScrollRestoration } from '../hooks/useScrollRestoration'
import useDocumentTitle from '../hooks/useDocumentTitle'

const MY_REVIEWS_URL = '/api/users/me/reviews'
const ME_URL = '/api/users/me'
const POPULAR_URL = '/api/songs/popular?size=12&excludeReviewed=true'
const REVIEWS_URL = '/api/reviews?size=3&sort=likeCount,desc'
const POSTS_URL = '/api/board?size=5&sort=createdAt,desc'
const HOME_TAB_KEY = 'wavespace_home_tab'
const HOME_TABS = [
    { key: 'friends', label: '친구' },
    { key: 'popular', label: '인기' },
]
const RECENT_REVIEW_COUNT = 6

// 내 리뷰 API는 전체 목록을 최신순으로 주므로 앞의 여섯 개만 쓴다.
const latestSix = (reviews) => reviews.slice(0, RECENT_REVIEW_COUNT)
// 테스트용 데이터가 섞이지 않도록 iTunes ID가 있는 곡만 쓴다.
const onlyItunes = (songs) => songs.filter((song) => song.itunesTrackId)

const formatDate = (value) => {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
}

const readStoredTab = () => {
    try {
        const stored = localStorage.getItem(HOME_TAB_KEY)
        return HOME_TABS.some((tab) => tab.key === stored) ? stored : null
    } catch {
        return null
    }
}

const storeTab = (key) => {
    try {
        localStorage.setItem(HOME_TAB_KEY, key)
    } catch {
        // 저장하지 못해도 이번 방문의 선택은 유지
    }
}

// 인기 탭: 기존 홈 섹션 구성 그대로. 내 정보(me)는 상위에서 받아 중복 요청 방지.
function PopularHome({ me }) {
    const mine = useApiList(MY_REVIEWS_URL, latestSix)
    const reviews = useApiList(REVIEWS_URL)
    const posts = useApiList(POSTS_URL)

    // 선호 장르를 알아야 추천 곡을 부를 수 있다. 장르를 못 불러오면 장르 없이 인기 곡을 보여 준다.
    const popularUrl = useMemo(() => {
        if (me.state === 'loading') return null
        const codes = me.state === 'ready' ? me.data?.preferredGenres || [] : []
        return codes.reduce((url, code) => `${url}&genres=${encodeURIComponent(code)}`, POPULAR_URL)
    }, [me.state, me.data])
    const songs = useApiList(popularUrl, onlyItunes)

    // 상세 화면에서 돌아왔을 때 이전 스크롤 위치를 복원한다.
    const allLoaded = [mine, songs, reviews, posts].every((result) => result.state !== 'loading')
    useScrollRestoration('dashboard_scroll', songs.items, allLoaded)

    const noReviews = mine.state === 'ready' && mine.items.length === 0

    const popularSongs = (
        <RecentSongsSection
            title="아직 평가하지 않은 인기 곡"
            emptyTitle="평가할 인기 곡을 모두 평가했습니다"
            emptyDescription="곡을 직접 찾아 새로운 리뷰를 남겨 보세요."
            songs={songs.items}
            state={songs.state}
            onRetry={songs.retry}
        />
    )

    return (
        <div className="space-y-12">
            {noReviews && (
                <EmptyState title="첫 평가를 남겨 보세요" description="마음에 남은 곡에 별점 하나와 한 줄을 남기면 여기에 기록이 쌓입니다." actionLabel="곡 찾기" actionTo="/songs" />
            )}
            {!noReviews && <MyRecentReviewsSection reviews={mine.items} state={mine.state} onRetry={mine.retry} />}
            <ListenLaterSection userId={me.data?.id} />
            {popularSongs}
            <PopularReviewsSection reviews={reviews.items} state={reviews.state} onRetry={reviews.retry} />

            <section>
                <SectionHeader title="커뮤니티 최근 글" to="/board" />
                {posts.state === 'error' && <ErrorNotice>게시글을 불러오지 못했습니다.</ErrorNotice>}
                {posts.state === 'loading' && <Skeleton height={200} borderRadius={8} />}
                {posts.state === 'ready' && posts.items.length === 0 && (
                    <EmptyState title="아직 게시글이 없습니다" description="첫 글을 써서 이야기를 시작해 보세요." actionLabel="글쓰기" actionTo="/board/write" />
                )}
                {posts.state === 'ready' && posts.items.length > 0 && (
                    <Card padded={false} className="divide-y divide-mb-border overflow-hidden">
                        {posts.items.map((post) => (
                            <Link key={post.id} to={`/board/${post.id}`} className="block px-4 py-3 hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]">
                                <p className="truncate font-semibold leading-snug">{post.title}</p>
                                <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-mb-text-2">
                                    <span>{post.category === 'RECOMMEND' ? '추천글' : '자유글'}</span>
                                    <span>{post.username || '익명'}</span>
                                    <span>{formatDate(post.createdAt)}</span>
                                    <span className="inline-flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" aria-hidden="true" /><b className="font-semibold">{post.commentCount || 0}</b></span>
                                    <span className="inline-flex items-center gap-1"><Heart className="h-3.5 w-3.5" aria-hidden="true" /><b className="font-semibold">{post.likeCount || 0}</b></span>
                                </p>
                            </Link>
                        ))}
                    </Card>
                )}
            </section>
        </div>
    )
}

export default function Dashboard() {
    useDocumentTitle(null)
    const { user } = useAuth()
    const me = useApiData(ME_URL)
    // 기본 탭을 정하려면 내 팔로잉 수가 필요함. 공개 프로필 응답에만 수가 있어 내 번호로 한 번 더 부름.
    const profile = useApiData(me.data?.id ? `/api/users/${me.data.id}` : null)
    const [chosen, setChosen] = useState(readStoredTab)

    const followingCount = profile.state === 'ready' ? profile.data.followingCount : null
    // 저장된 선택이 없을 때만 팔로잉 수를 기다림. 나를 못 불러오면 인기 탭.
    const waiting = chosen == null && me.state !== 'error' && profile.state === 'loading'
    let tab = chosen
    if (tab == null && !waiting) tab = followingCount > 0 ? 'friends' : 'popular'

    const handleChange = (key) => {
        setChosen(key)
        storeTab(key)
    }

    return (
        <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 md:px-6">
            {me.state === 'ready' && (
                <EmailVerifyBanner email={me.data.email} verified={Boolean(me.data.emailVerified)} className="mb-6" />
            )}
            <h1 className="text-[28px] font-bold leading-tight text-mb-text [overflow-wrap:anywhere]">{user?.username}님의 기록</h1>

            <Tabs
                className="mt-6"
                label="홈 피드"
                idBase="home-feed"
                value={tab}
                onChange={handleChange}
                items={HOME_TABS}
            />

            <div {...tabPanelProps('home-feed', tab ?? 'popular')} className="mt-6">
                {waiting && <Skeleton height={176} borderRadius={8} count={2} className="mb-3" />}
                {tab === 'friends' && (
                    <div className="mx-auto max-w-[760px]">
                        <FriendsFeed followingCount={followingCount} />
                    </div>
                )}
                {tab === 'popular' && <PopularHome me={me} />}
            </div>
        </div>
    )
}
