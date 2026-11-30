import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api from '../api/axios'
import { useToast } from '../context/toastState'
import FollowCounts from '../components/follow/FollowCounts'
import FollowListDialog from '../components/follow/FollowListDialog'
import RecentActivity from '../components/follow/RecentActivity'
import UserLists from '../components/lists/UserLists'
import PostRows from '../components/profile/PostRows'
import ProfilePicks from '../components/profile/ProfilePicks'
import ProfileSettings from '../components/profile/ProfileSettings'
import RatingSummaryCard from '../components/profile/RatingSummaryCard'
import { Avatar, Button, CoverCard, EmptyState, ErrorNotice, ReviewCard, Skeleton, StatTriplet, Tabs, tabPanelProps } from '../components/ui'
import { logError } from '../utils/logError'
import useDocumentTitle from '../hooks/useDocumentTitle'

const TAB_ITEMS = [
    { key: 'reviews', label: '리뷰' },
    { key: 'liked', label: '좋아요한 곡' },
    { key: 'favorites', label: '보관함' },
    { key: 'posts', label: '게시글' },
    { key: 'lists', label: '리스트' },
    { key: 'settings', label: '설정' },
]

const GRID = 'grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4'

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
    const [userInfo, setUserInfo] = useState({ id: null, username: '', bio: '' })
    const [followCounts, setFollowCounts] = useState({ followerCount: null, followingCount: null })
    const [followDialog, setFollowDialog] = useState(null)
    const [loading, setLoading] = useState(true)
    const [infoError, setInfoError] = useState(false)
    const [activityLoading, setActivityLoading] = useState(true)
    const [activityError, setActivityError] = useState('')
    const location = useLocation()
    const toast = useToast()
    const [activeTab, setActiveTab] = useState(() => (TAB_ITEMS.some((item) => item.key === location.state?.tab) ? location.state.tab : 'reviews'))
    const [myReviews, setMyReviews] = useState([])
    const [myPosts, setMyPosts] = useState([])
    const [myFavorites, setMyFavorites] = useState([])
    const [likedSongs, setLikedSongs] = useState([])
    const [removingSong, setRemovingSong] = useState({ type: '', id: null })
    const panelRef = useRef(null)

    const fetchUserInfo = async () => {
        setInfoError(false)
        try {
            const response = await api.get('/api/users/me')
            setUserInfo({ id: response.data.id, username: response.data.username, bio: response.data.bio || '' })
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

    const fetchMyActivity = async () => {
        setActivityLoading(true)
        setActivityError('')
        try {
            const [reviewsResponse, postsResponse, favoritesResponse, likedResponse] = await Promise.all([
                api.get('/api/users/me/reviews'),
                api.get('/api/users/me/posts'),
                api.get('/api/users/me/favorites'),
                api.get('/api/users/me/liked-songs'),
            ])
            setMyReviews(reviewsResponse.data)
            setMyPosts(postsResponse.data)
            setMyFavorites(favoritesResponse.data)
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

    const handleRemoveSong = async (type, song) => {
        setRemovingSong({ type, id: song.id })
        try {
            const endpoint = type === 'favorites' ? 'favorite' : 'like'
            await api.post(`/api/songs/${song.id}/${endpoint}`)

            if (type === 'favorites') {
                setMyFavorites((current) => current.filter((item) => item.id !== song.id))
                toast('보관함에서 뺐습니다')
            } else {
                setLikedSongs((current) => current.filter((item) => item.id !== song.id))
            }
            // 누른 버튼이 사라지므로 목록 영역으로 포커스를 옮긴다.
            panelRef.current?.focus()
        } catch (error) {
            logError('곡 활동을 변경하지 못했습니다.', error)
            setActivityError('곡 상태를 변경하지 못했습니다. 잠시 후 다시 시도해 주세요.')
        } finally {
            setRemovingSong({ type: '', id: null })
        }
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
        { label: '보관함', value: count(myFavorites) },
        { label: '게시글', value: count(myPosts) },
    ]

    return (
        <div className="mx-auto max-w-[960px] px-4 pb-16 pt-8 md:px-6">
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
                <Link to="/welcome/6" className="inline-flex h-11 items-center font-semibold text-mb-accent-text hover:underline">MMO 둘러보기 다시 보기</Link>
            </p>

            <StatTriplet items={stats} className="mt-6 rounded-lg bg-mb-surface py-4" />

            <ProfilePicks userId={userInfo.id} editable />

            <RecentActivity userId={userInfo.id} />

            <Tabs className="mt-6" label="내 활동" idBase="my-activity" value={activeTab} onChange={setActiveTab} items={TAB_ITEMS} />

            <div {...tabPanelProps('my-activity', activeTab)} ref={panelRef} tabIndex={-1} className="mt-6 outline-none">
                {activeTab !== 'settings' && activeTab !== 'lists' && activityError && (
                    <div className="mb-4 flex items-center gap-2">
                        <ErrorNotice>{activityError}</ErrorNotice>
                        <Button variant="ghost" className="h-11 px-3" onClick={fetchMyActivity}>다시 불러오기</Button>
                    </div>
                )}

                {activeTab !== 'settings' && activeTab !== 'lists' && activityLoading && (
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
                        removingId={removingSong.type === 'liked' ? removingSong.id : null}
                        onRemove={(song) => handleRemoveSong('liked', song)}
                    />
                )}

                {activeTab === 'favorites' && !activityLoading && (
                    <SongGrid
                        items={myFavorites}
                        emptyTitle="보관한 곡이 없습니다"
                        emptyDescription="나중에 다시 듣고 싶은 곡을 보관해 보세요."
                        actionLabel="보관 해제"
                        removingId={removingSong.type === 'favorites' ? removingSong.id : null}
                        onRemove={(song) => handleRemoveSong('favorites', song)}
                    />
                )}

                {activeTab === 'posts' && !activityLoading && (
                    <PostRows
                        posts={myPosts}
                        empty={<EmptyState title="작성한 게시글이 없습니다" description="커뮤니티에 첫 글을 남겨 보세요." actionLabel="글쓰기" actionTo="/board/write" />}
                    />
                )}

                {activeTab === 'lists' && <UserLists userId={userInfo.id} mine />}

                {activeTab === 'settings' && (
                    <ProfileSettings
                        bio={userInfo.bio}
                        onSaved={(bio) => setUserInfo((current) => ({ ...current, bio }))}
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
