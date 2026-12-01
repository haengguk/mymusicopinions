import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import { SITE_NAME } from '../brand'
import EmailVerifyBanner from '../components/auth/EmailVerifyBanner'
import FollowCounts from '../components/follow/FollowCounts'
import FollowListDialog from '../components/follow/FollowListDialog'
import RecentActivity from '../components/follow/RecentActivity'
import UserLists from '../components/lists/UserLists'
import DiaryTab from '../components/profile/DiaryTab'
import ListenLaterTab from '../components/profile/ListenLaterTab'
import PostRows from '../components/profile/PostRows'
import ProfilePicks from '../components/profile/ProfilePicks'
import ProfileSettings from '../components/profile/ProfileSettings'
import RatingSummaryCard from '../components/profile/RatingSummaryCard'
import { Avatar, Button, CoverCard, EmptyState, ErrorNotice, ReviewCard, Skeleton, StatTriplet, Tabs, tabPanelProps } from '../components/ui'
import { useToast } from '../context/toastState'
import { logError } from '../utils/logError'
import { linkErrorMessage, providerLabel } from '../utils/socialLogin'
import useDocumentTitle from '../hooks/useDocumentTitle'

const TAB_ITEMS = [
    { key: 'reviews', label: '리뷰' },
    { key: 'diary', label: '다이어리' },
    { key: 'listenLater', label: '나중에 듣기' },
    { key: 'liked', label: '좋아요한 곡' },
    { key: 'posts', label: '게시글' },
    { key: 'lists', label: '리스트' },
    { key: 'settings', label: '설정' },
]

// 한 번에 불러오는 활동(리뷰·좋아요한 곡·게시글) 탭. 다이어리·나중에 듣기·리스트는 탭이 직접 불러옴
const ACTIVITY_TABS = ['reviews', 'liked', 'posts']

const GRID ='grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4'

// 좋아요한 곡 그리드
function SongGrid({ items, emptyTitle, emptyDescription, actionLabel, removingId, onRemove }) {
    if (items.length === 0) {
        return <EmptyState title={emptyTitle} description={emptyDescription} actionLabel="곡 찾기" actionTo="/songs" />
    }

    return (
        <ul className={GRID}>
            {items.map((song) => (
                <li key={song.id} className="min-w-0">
                    <CoverCard
                        to={`/songs/${song.itunesTrackId || song.id}`}
                        cover={song.imageUrl?.replace('100x100', '300x300')}
                        title={song.title}
                        artist={song.artist}
                        averageRating={song.averageRating}
                        reviewCount={song.reviewCount || 0}
                    />
                    <Button
                        variant="ghost"
                        className="mt-1 px-2"
                        onClick={() => onRemove(song)}
                        loading={removingId === song.id}
                    >
                        {actionLabel}
                    </Button>
                </li>
            ))}
        </ul>
    )
}

export default function ProfilePage() {
    useDocumentTitle('내 프로필')
    const [userInfo, setUserInfo] = useState({ id: null, username: '', bio: '', listenCount: null, email: null, emailVerified: false, hasPassword: true, linkedProviders: [] })
    const [followCounts, setFollowCounts] = useState({ followerCount: null, followingCount: null })
    const [followDialog, setFollowDialog] = useState(null)
    const [loading, setLoading] = useState(true)
    const [infoError, setInfoError] = useState(false)
    const [activityLoading, setActivityLoading] = useState(true)
    const [activityError, setActivityError] = useState('')
    const location = useLocation()
    const [searchParams, setSearchParams] = useSearchParams()
    const toast = useToast()
    // 소셜 연결을 마치고 돌아오면 ?tab=settings로 설정 탭에서 시작
    const [activeTab, setActiveTab] = useState(() => {
        const requested = location.state?.tab ?? searchParams.get('tab')
        return TAB_ITEMS.some((item) => item.key === requested) ? requested : 'reviews'
    })
    const linkResultHandled = useRef(false)
    const [myReviews, setMyReviews] = useState([])
    const [myPosts, setMyPosts] = useState([])
    const [likedSongs, setLikedSongs] = useState([])
    const [removingSongId, setRemovingSongId] = useState(null)
    const panelRef = useRef(null)

    const fetchUserInfo = async () => {
        setInfoError(false)
        try {
            const response = await api.get('/api/users/me')
            setUserInfo({
                id: response.data.id,
                username: response.data.username,
                bio: response.data.bio || '',
                listenCount: response.data.listenCount ?? null,
                email: response.data.email || null,
                emailVerified: Boolean(response.data.emailVerified),
                hasPassword: response.data.hasPassword !== false,
                linkedProviders: response.data.linkedProviders || [],
            })
            // 팔로워·팔로잉 수는 공개 프로필 응답에만 있음. 실패해도 프로필은 보여 주고 수만 '—'
            api.get(`/api/users/${response.data.id}`)
                .then((profile) => setFollowCounts({ followerCount: profile.data.followerCount, followingCount: profile.data.followingCount }))
                .catch((countError) => logError('팔로우 수를 불러오지 못했습니다.', countError))
        } catch (error) {
            logError('내 정보를 불러오지 못했습니다.', error)
            setInfoError(true)
        } finally {
            setLoading(false)
        }
    }

    // 이메일이나 로그인 연결을 바꾼 뒤 서버 값을 다시 읽음. 실패해도 화면은 그대로 둠
    const refreshAccount = async () => {
        try {
            const response = await api.get('/api/users/me')
            setUserInfo((current) => ({
                ...current,
                email: response.data.email || null,
                emailVerified: Boolean(response.data.emailVerified),
                hasPassword: response.data.hasPassword !== false,
                linkedProviders: response.data.linkedProviders || [],
            }))
        } catch (error) {
            logError('계정 정보를 다시 불러오지 못했습니다.', error)
        }
    }

    const fetchMyActivity = async () => {
        setActivityLoading(true)
        setActivityError('')
        try {
            const [reviewsResponse, postsResponse, likedResponse] = await Promise.all([
                api.get('/api/users/me/reviews'),
                api.get('/api/users/me/posts'),
                api.get('/api/users/me/liked-songs'),
            ])
            setMyReviews(reviewsResponse.data)
            setMyPosts(postsResponse.data)
            setLikedSongs(likedResponse.data)
        } catch (error) {
            logError('내 활동을 불러오지 못했습니다.', error)
            setActivityError('활동 내역을 불러오지 못했습니다.')
        } finally {
            setActivityLoading(false)
        }
    }

    useEffect(() => {
        fetchUserInfo()
        fetchMyActivity()
    }, [])

    // 소셜 계정 연결 결과 안내는 한 번만 띄우고 주소에서 지움. 새로고침해도 다시 뜨지 않음
    useEffect(() => {
        const linked = searchParams.get('linked')
        const linkError = searchParams.get('linkError')
        if (linkResultHandled.current || (!linked && !linkError)) return
        linkResultHandled.current = true
        toast(linked ? `${providerLabel(linked)} 계정을 연결했어요.` : linkErrorMessage(linkError))
        const rest = new URLSearchParams(searchParams)
        ;['linked', 'linkError', 'tab'].forEach((key) => rest.delete(key))
        setSearchParams(rest, { replace: true })
    }, [searchParams, setSearchParams, toast])

    const handleRemoveLiked = async (song) => {
        setRemovingSongId(song.id)
        try {
            await api.post(`/api/songs/${song.id}/like`)
            setLikedSongs((current) => current.filter((item) => item.id !== song.id))
            // 누른 버튼이 사라지므로 목록 영역으로 포커스를 옮긴다.
            panelRef.current?.focus()
        } catch (error) {
            logError('곡 활동을 변경하지 못했습니다.', error)
            setActivityError('곡 상태를 변경하지 못했습니다. 잠시 후 다시 시도해 주세요.')
        } finally {
            setRemovingSongId(null)
        }
    }

    // 다이어리 기록을 지우면 통계의 들은 기록 수를 맞추고, 사라진 버튼 대신 목록 영역으로 포커스를 옮김
    const handleDiaryRemoved = () => {
        setUserInfo((current) => ({ ...current, listenCount: current.listenCount == null ? null : Math.max(0, current.listenCount - 1) }))
        panelRef.current?.focus()
    }

    const openEmailSettings = () => {
        setActiveTab('settings')
        requestAnimationFrame(() => document.getElementById('profile-email-edit')?.focus())
    }

    if (loading) {
        return (
            <div className="mx-auto max-w-[960px] px-4 pb-16 pt-8 md:px-6" aria-busy="true">
                <Skeleton height={120} borderRadius={8} />
                <Skeleton height={300} borderRadius={8} className="mt-6" />
            </div>
        )
    }

    if (infoError) {
        return (
            <div className="mx-auto max-w-[960px] px-4 pb-16 pt-10 md:px-6">
                <EmptyState
                    title="프로필을 불러오지 못했습니다"
                    description="네트워크 상태를 확인하고 다시 시도해 주세요."
                    actionLabel="다시 시도"
                    onAction={() => { setLoading(true); fetchUserInfo() }}
                />
            </div>
        )
    }

    const known = !activityLoading && !activityError
    const count = (items) => (known ? items.length : null)
    const stats = [
        { label: '리뷰', value: count(myReviews) },
        { label: '좋아요한 곡', value: count(likedSongs) },
        { label: '들은 기록', value: userInfo.listenCount },
        { label: '게시글', value: count(myPosts) },
    ]

    return (
        <div className="mx-auto max-w-[960px] px-4 pb-16 pt-8 md:px-6">
            <EmailVerifyBanner
                email={userInfo.email}
                verified={userInfo.emailVerified}
                onRegister={openEmailSettings}
                className="mb-6"
            />
            <header className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <Avatar name={userInfo.username} size={96} />
                <div className="min-w-0 flex-1">
                    <h1 className="text-[28px] font-bold leading-tight text-mb-text [overflow-wrap:anywhere]">{userInfo.username}</h1>
                    <p className="mt-1 max-w-[68ch] text-[15px] leading-relaxed text-mb-text-2 [overflow-wrap:anywhere]">
                        {userInfo.bio || '아직 소개글이 없습니다.'}
                    </p>
                    <FollowCounts {...followCounts} onOpen={setFollowDialog} />
                </div>
                <Button variant="secondary" className="self-start" onClick={() => {
                    setActiveTab('settings')
                    requestAnimationFrame(() => document.getElementById('profile-bio')?.focus())
                }}>프로필 수정</Button>
            </header>

            <p className="mt-2 flex flex-wrap gap-x-4 text-[15px]">
                <Link to="/welcome/3" className="inline-flex h-11 items-center font-semibold text-mb-accent-text hover:underline">선호 장르 바꾸기</Link>
                <Link to="/welcome/6" className="inline-flex h-11 items-center font-semibold text-mb-accent-text hover:underline">{SITE_NAME} 둘러보기 다시 보기</Link>
            </p>

            <StatTriplet items={stats} className="mt-6 rounded-lg bg-mb-surface py-4" />

            <ProfilePicks userId={userInfo.id} editable />

            <RecentActivity userId={userInfo.id} />

            <Tabs className="mt-6" label="내 활동" idBase="my-activity" value={activeTab} onChange={setActiveTab} items={TAB_ITEMS} />

            <div {...tabPanelProps('my-activity', activeTab)} ref={panelRef} tabIndex={-1} className="mt-6 outline-none">
                {ACTIVITY_TABS.includes(activeTab) && activityError && (
                    <div className="mb-4 flex items-center gap-2">
                        <ErrorNotice>{activityError}</ErrorNotice>
                        <Button variant="ghost" className="h-11 px-3" onClick={fetchMyActivity}>다시 불러오기</Button>
                    </div>
                )}

                {ACTIVITY_TABS.includes(activeTab) && activityLoading && (
                    <div className="space-y-3" aria-busy="true">
                        <Skeleton height={140} borderRadius={8} count={2} />
                    </div>
                )}

                {activeTab === 'reviews' && !activityLoading && (
                    myReviews.length > 0 ? (
                        <>
                        <RatingSummaryCard url="/api/users/me/rating-stats" className="mb-4" />
                        <ul className="space-y-3">
                            {myReviews.map((review) => (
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
                        <EmptyState title="작성한 리뷰가 없습니다" description="곡을 찾아 첫 평점과 리뷰를 남겨 보세요." actionLabel="곡 찾기" actionTo="/songs" />
                    )
                )}

                {activeTab === 'liked' && !activityLoading && (
                    <SongGrid
                        items={likedSongs}
                        emptyTitle="좋아요한 곡이 없습니다"
                        emptyDescription="마음에 드는 곡에 좋아요를 눌러 보세요."
                        actionLabel="좋아요 취소"
                        removingId={removingSongId}
                        onRemove={handleRemoveLiked}
                    />
                )}

                {activeTab === 'posts' && !activityLoading && (
                    <PostRows
                        posts={myPosts}
                        empty={<EmptyState title="작성한 게시글이 없습니다" description="커뮤니티에 첫 글을 남겨 보세요." actionLabel="글쓰기" actionTo="/board/write" />}
                    />
                )}

                {activeTab === 'diary' && <DiaryTab userId={userInfo.id} mine onRemoved={handleDiaryRemoved} />}

                {activeTab === 'listenLater' && <ListenLaterTab userId={userInfo.id} mine onRemoved={() => panelRef.current?.focus()} />}

                {activeTab === 'lists' && <UserLists userId={userInfo.id} mine />}

                {activeTab === 'settings' && (
                    <ProfileSettings
                        bio={userInfo.bio}
                        email={userInfo.email}
                        emailVerified={userInfo.emailVerified}
                        hasPassword={userInfo.hasPassword}
                        linkedProviders={userInfo.linkedProviders}
                        onSaved={(bio) => setUserInfo((current) => ({ ...current, bio }))}
                        onEmailChanged={refreshAccount}
                        onAccountChanged={refreshAccount}
                    />
                )}
            </div>

            {followDialog && (
                <FollowListDialog
                    userId={userInfo.id}
                    username={userInfo.username}
                    initialTab={followDialog}
                    mine
                    onMyFollowingChange={(delta) => setFollowCounts((current) => ({ ...current, followingCount: Math.max(0, (current.followingCount ?? 0) + delta) }))}
                    onClose={() => setFollowDialog(null)}
                />
            )}
        </div>
    )
}
