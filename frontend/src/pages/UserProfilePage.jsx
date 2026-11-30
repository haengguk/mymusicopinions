import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/authState'
import RatingSummaryCard from '../components/profile/RatingSummaryCard'
import PostRows from '../components/profile/PostRows'
import { Avatar, Button, EmptyState, ErrorNotice, ReviewCard, Skeleton, StatTriplet, Tabs, tabPanelProps } from '../components/ui'
import { logError } from '../utils/logError'
import useDocumentTitle from '../hooks/useDocumentTitle'

const TAB_ITEMS = [
    { key: 'reviews', label: '리뷰' },
    { key: 'posts', label: '게시글' },
]

const PAGE_SIZE = 10

// 공개 목록을 페이지 단위로 불러와 이어 붙인다.
function usePagedList(url) {
    const [state, setState] = useState({ items: [], page: 0, last: true, loading: true, error: false })

    const load = (page) => api.get(url, { params: { page, size: PAGE_SIZE } })
        .then((response) => {
            setState((prev) => ({
                items: page === 0 ? response.data.content : [...prev.items, ...response.data.content],
                page,
                last: response.data.last,
                loading: false,
                error: false,
            }))
        })
        .catch((error) => {
            logError('목록을 불러오지 못했습니다.', error)
            setState((prev) => ({ ...prev, loading: false, error: true }))
        })

    useEffect(() => {
        load(0)
    }, [url]) // eslint-disable-line react-hooks/exhaustive-deps

    const start = (page) => {
        setState((prev) => ({ ...prev, loading: true, error: false }))
        load(page)
    }

    return { ...state, reload: () => start(0), loadMore: () => start(state.page + 1) }
}

// 사용자가 바뀌면 상태를 새로 시작하도록 번호를 key로 쓴다.
export default function UserProfilePage() {
    const { userId } = useParams()
    return <UserProfileView key={userId} userId={userId} />
}

function UserProfileView({ userId }) {
    const { user } = useAuth()
    const [profile, setProfile] = useState(null)
    useDocumentTitle(profile?.username || '프로필')
    const [status, setStatus] = useState('loading')
    const [activeTab, setActiveTab] = useState('reviews')
    const reviews = usePagedList(`/api/users/${userId}/reviews`)
    const posts = usePagedList(`/api/users/${userId}/posts`)

    const fetchProfile = () => api.get(`/api/users/${userId}`)
        .then((response) => {
            setProfile(response.data)
            setStatus('ready')
        })
        .catch((error) => {
            logError('프로필을 불러오지 못했습니다.', error)
            setStatus(error.response?.status === 404 ? 'notFound' : 'error')
        })

    useEffect(() => {
        fetchProfile()
    }, [userId]) // eslint-disable-line react-hooks/exhaustive-deps

    if (status === 'loading') {
        return (
            <div className="mx-auto max-w-[960px] px-4 pb-16 pt-8 md:px-6" aria-busy="true">
                <Skeleton height={120} borderRadius={8} />
                <Skeleton height={300} borderRadius={8} className="mt-6" />
            </div>
        )
    }

    if (status !== 'ready') {
        const notFound = status === 'notFound'
        return (
            <div className="mx-auto max-w-[960px] px-4 pb-16 pt-10 md:px-6">
                <EmptyState
                    title={notFound ? '사용자를 찾을 수 없습니다' : '프로필을 불러오지 못했습니다'}
                    description={notFound ? '탈퇴했거나 존재하지 않는 사용자입니다.' : '네트워크 상태를 확인하고 다시 시도해 주세요.'}
                    actionLabel={notFound ? '커뮤니티로' : '다시 시도'}
                    actionTo={notFound ? '/board' : undefined}
                    onAction={notFound ? undefined : () => { setStatus('loading'); fetchProfile() }}
                />
            </div>
        )
    }

    if (user?.username === profile.username) {
        return <Navigate to="/profile" replace />
    }

    const stats = [
        { label: '리뷰', value: profile.reviewCount },
        { label: '게시글', value: profile.postCount },
    ]
    const list = activeTab === 'reviews' ? reviews : posts

    return (
        <div className="mx-auto max-w-[960px] px-4 pb-16 pt-8 md:px-6">
            <header className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <Avatar name={profile.username} size={96} />
                <div className="min-w-0 flex-1">
                    <h1 className="text-[28px] font-bold leading-tight text-mb-text [overflow-wrap:anywhere]">{profile.username}</h1>
                    <p className="mt-1 max-w-[68ch] text-[15px] leading-relaxed text-mb-text-2 [overflow-wrap:anywhere]">
                        {profile.bio || '아직 소개글이 없습니다.'}
                    </p>
                </div>
            </header>

            <StatTriplet items={stats} className="mt-6 rounded-lg bg-mb-surface py-4" />

            <Tabs className="mt-6" label={`${profile.username}의 활동`} idBase="user-activity" value={activeTab} onChange={setActiveTab} items={TAB_ITEMS} />

            <div {...tabPanelProps('user-activity', activeTab)} className="mt-6">
                {list.error && (
                    <div className="mb-4 flex items-center gap-2">
                        <ErrorNotice>목록을 불러오지 못했습니다.</ErrorNotice>
                        <Button variant="ghost" className="h-11 px-3" onClick={list.items.length === 0 ? list.reload : list.loadMore}>다시 불러오기</Button>
                    </div>
                )}

                {activeTab === 'reviews' && !(reviews.loading && reviews.items.length === 0) && !(reviews.error && reviews.items.length === 0) && (
                    reviews.items.length > 0 ? (
                        <>
                        <RatingSummaryCard url={`/api/users/${userId}/rating-stats`} className="mb-4" />
                        <ul className="space-y-3">
                            {reviews.items.map((review) => (
                                <li key={review.id}>
                                    <ReviewCard
                                        review={review}
                                        showSong
                                        songTo={`/songs/${review.songId}`}
                                        songTitle={review.songTitle}
                                        songArtist={review.songArtist}
                                        songCover={review.songImageUrl}
                                    />
                                </li>
                            ))}
                        </ul>
                        </>
                    ) : (
                        <EmptyState title="작성한 리뷰가 없습니다" description="아직 남긴 리뷰가 없는 사용자입니다." />
                    )
                )}

                {activeTab === 'posts' && !(posts.loading && posts.items.length === 0) && !(posts.error && posts.items.length === 0) && (
                    <PostRows
                        posts={posts.items}
                        empty={<EmptyState title="작성한 게시글이 없습니다" description="아직 남긴 게시글이 없는 사용자입니다." />}
                    />
                )}

                {list.loading && (
                    <div className="space-y-3" aria-busy="true">
                        <Skeleton height={140} borderRadius={8} count={list.items.length === 0 ? 2 : 1} />
                    </div>
                )}

                {!list.loading && !list.last && !list.error && (
                    <div className="mt-4 flex justify-center">
                        <Button variant="secondary" onClick={list.loadMore}>더 보기</Button>
                    </div>
                )}
            </div>
        </div>
    )
}
