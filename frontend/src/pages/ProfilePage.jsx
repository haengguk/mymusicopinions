import { useEffect, useState } from 'react'
import { motion as Motion, AnimatePresence } from 'framer-motion'
import {
    AlertCircle,
    ArrowRight,
    Calendar,
    LoaderCircle,
    MessageSquare,
    Pencil,
    RefreshCw,
    Save,
    Star,
    X,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { useAuth } from '../context/authState'
import SongActivityList from '../components/profile/SongActivityList'

const formatDate = (dateString) =>
    new Date(dateString).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    })

const truncate = (text, limit = 90) => {
    if (!text) return ''
    return text.length > limit ? `${text.slice(0, limit)}...` : text
}

const activityTabs = [
    { id: 'reviews', label: '나의 리뷰' },
    { id: 'posts', label: '나의 게시글' },
    { id: 'favorites', label: '보관한 곡' },
    { id: 'liked', label: '좋아요한 곡' },
]

export default function ProfilePage() {
    const navigate = useNavigate()
    const { logout } = useAuth()
    const [withdrawOpen, setWithdrawOpen] = useState(false)
    const [withdrawPassword, setWithdrawPassword] = useState('')
    const [withdrawError, setWithdrawError] = useState('')
    const [withdrawing, setWithdrawing] = useState(false)

    const [userInfo, setUserInfo] = useState({ username: '', bio: '' })
    const [savedBio, setSavedBio] = useState('')
    const [currentPassword, setCurrentPassword] = useState('')
    const [password, setPassword] = useState('')
    const [passwordConfirm, setPasswordConfirm] = useState('')
    const [loading, setLoading] = useState(true)
    const [activityLoading, setActivityLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [editingProfile, setEditingProfile] = useState(false)
    const [message, setMessage] = useState({ type: '', text: '' })
    const [activityError, setActivityError] = useState('')
    const [activeTab, setActiveTab] = useState('reviews')
    const [myReviews, setMyReviews] = useState([])
    const [myPosts, setMyPosts] = useState([])
    const [myFavorites, setMyFavorites] = useState([])
    const [likedSongs, setLikedSongs] = useState([])
    const [removingSong, setRemovingSong] = useState({ type: '', id: null })

    const fetchUserInfo = async () => {
        try {
            const response = await api.get('/api/users/me')
            const bio = response.data.bio || ''
            setUserInfo({ username: response.data.username, bio })
            setSavedBio(bio)
        } catch (error) {
            console.error('내 정보를 불러오지 못했습니다.', error)
            setMessage({ type: 'error', text: '내 정보를 불러오지 못했습니다.' })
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
            console.error('내 활동을 불러오지 못했습니다.', error)
            setActivityError('활동 내역을 불러오지 못했습니다.')
        } finally {
            setActivityLoading(false)
        }
    }

    useEffect(() => {
        fetchUserInfo()
        fetchMyActivity()
    }, [])

    const closeProfileEditor = () => {
        setUserInfo((current) => ({ ...current, bio: savedBio }))
        setCurrentPassword('')
        setPassword('')
        setPasswordConfirm('')
        setMessage({ type: '', text: '' })
        setEditingProfile(false)
    }

    const handleUpdate = async (event) => {
        event.preventDefault()
        setMessage({ type: '', text: '' })

        if (password && password !== passwordConfirm) {
            setMessage({ type: 'error', text: '새 비밀번호가 서로 일치하지 않습니다.' })
            return
        }

        if (password && !currentPassword) {
            setMessage({ type: 'error', text: '현재 비밀번호를 입력해주세요.' })
            return
        }

        setSaving(true)
        try {
            const response = await api.put('/api/users/me', {
                bio: userInfo.bio.trim(),
                currentPassword: password ? currentPassword : undefined,
                password: password || undefined,
            })
            const bio = response.data.bio || ''
            setUserInfo((current) => ({ ...current, bio }))
            setSavedBio(bio)
            setCurrentPassword('')
            setPassword('')
            setPasswordConfirm('')
            setEditingProfile(false)
            setMessage({ type: 'success', text: '프로필을 저장했습니다.' })
        } catch (error) {
            console.error('프로필 수정에 실패했습니다.', error)
            setMessage({ type: 'error', text: error.response?.data?.message || '정보 수정에 실패했습니다.' })
        } finally {
            setSaving(false)
        }
    }

    const closeWithdraw = () => {
        setWithdrawOpen(false)
        setWithdrawPassword('')
        setWithdrawError('')
    }

    const handleWithdraw = async (event) => {
        event.preventDefault()
        if (!withdrawPassword) {
            setWithdrawError('현재 비밀번호를 입력해주세요.')
            return
        }

        setWithdrawing(true)
        setWithdrawError('')
        try {
            await api.post('/api/users/me/withdrawal', { currentPassword: withdrawPassword })
            logout()
            navigate('/', { replace: true })
        } catch (error) {
            console.error('회원 탈퇴에 실패했습니다.', error)
            setWithdrawError(error.response?.data?.message || '회원 탈퇴에 실패했습니다.')
            setWithdrawing(false)
        }
    }

    const openSong = (song) => {
        navigate(`/songs/${song.itunesTrackId || song.id}`)
    }

    const handleRemoveSong = async (type, song) => {
        setRemovingSong({ type, id: song.id })
        try {
            const endpoint = type === 'favorites' ? 'favorite' : 'like'
            await api.post(`/api/songs/${song.id}/${endpoint}`)

            if (type === 'favorites') {
                setMyFavorites((current) => current.filter((item) => item.id !== song.id))
            } else {
                setLikedSongs((current) => current.filter((item) => item.id !== song.id))
                setMyFavorites((current) =>
                    current.map((item) =>
                        item.id === song.id
                            ? { ...item, likeCount: Math.max((item.likeCount || 0) - 1, 0) }
                            : item
                    )
                )
            }
        } catch (error) {
            console.error('곡 활동을 변경하지 못했습니다.', error)
            setActivityError('곡 상태를 변경하지 못했습니다. 잠시 후 다시 시도해주세요.')
        } finally {
            setRemovingSong({ type: '', id: null })
        }
    }

    const activityCounts = {
        reviews: myReviews.length,
        posts: myPosts.length,
        favorites: myFavorites.length,
        liked: likedSongs.length,
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-transparent px-6 pt-28 text-center text-[var(--mmo-muted)]">
                마이페이지를 불러오는 중입니다.
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-transparent pb-16 pt-24 text-[var(--mmo-ink)]">
            <div className="mx-auto max-w-7xl px-6">
                <div className="grid gap-10 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-14">
                    <Motion.aside
                        initial={{ opacity: 0, x: -14 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="h-fit lg:sticky lg:top-28"
                    >
                        <p className="text-[11px] uppercase tracking-[0.32em] text-[var(--mmo-accent)]">My page</p>
                        <h1 className="font-display balance-keep mt-4 max-w-[10ch] text-[2.8rem] font-extrabold leading-[1.02] tracking-[-0.055em] text-[var(--mmo-ink)] sm:text-[3.2rem]">
                            {userInfo.username}
                        </h1>

                        <div className="mt-8 flex h-28 w-28 items-center justify-center border border-[color:var(--mmo-rule)] bg-[var(--mmo-paper-deep)] text-4xl font-extrabold text-[var(--mmo-ink)]">
                            {userInfo.username?.charAt(0)?.toUpperCase() || 'M'}
                        </div>

                        <div className="mt-6 border-t border-[color:var(--mmo-rule)] pt-5 text-sm leading-7 text-[var(--mmo-muted)]">
                            {savedBio || '아직 소개글이 없습니다.'}
                        </div>

                        <div className="mt-8 grid grid-cols-2 border-t border-[color:var(--mmo-rule)] pt-5">
                            {activityTabs.map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    className="border-b border-[color:var(--mmo-rule)] py-4 text-left transition-colors hover:text-[var(--mmo-accent)]"
                                >
                                    <div className="font-display text-[2rem] font-bold leading-none tracking-[-0.05em]">
                                        {activityCounts[tab.id]}
                                    </div>
                                    <div className="mt-2 text-[10px] uppercase tracking-[0.2em] text-[var(--mmo-muted)]">
                                        {tab.label}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </Motion.aside>

                    <main className="space-y-12 border-t border-[color:var(--mmo-rule)] pt-8">
                        <section>
                            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                                <div>
                                    <p className="text-[11px] uppercase tracking-[0.32em] text-[var(--mmo-accent)]">Profile</p>
                                    <h2 className="font-display mt-3 text-[2.3rem] font-bold tracking-[-0.05em] md:text-[3rem]">
                                        내 정보
                                    </h2>
                                </div>
                                {!editingProfile && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMessage({ type: '', text: '' })
                                            setEditingProfile(true)
                                        }}
                                        className="inline-flex items-center gap-2 self-start border-b border-[color:var(--mmo-rule)] pb-2 text-[11px] uppercase tracking-[0.24em] text-[var(--mmo-muted)] hover:text-[var(--mmo-ink)] md:self-auto"
                                    >
                                        <Pencil className="h-4 w-4" />
                                        정보 수정
                                    </button>
                                )}
                            </div>

                            <AnimatePresence mode="wait">
                                {editingProfile ? (
                                    <Motion.form
                                        key="profile-editor"
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        onSubmit={handleUpdate}
                                        className="overflow-hidden"
                                    >
                                        <div className="mt-8 border-y border-[color:var(--mmo-rule)]">
                                            <div className="grid gap-5 border-b border-[color:var(--mmo-rule)] py-6 lg:grid-cols-[170px_minmax(0,1fr)]">
                                                <label htmlFor="profile-bio" className="text-[11px] uppercase tracking-[0.28em] text-[var(--mmo-accent)]">Bio</label>
                                                <textarea
                                                    id="profile-bio"
                                                    value={userInfo.bio}
                                                    onChange={(event) => setUserInfo({ ...userInfo, bio: event.target.value })}
                                                    maxLength={200}
                                                    className="h-28 w-full resize-none border border-[color:var(--mmo-rule)] bg-transparent px-4 py-4 text-base leading-8 outline-none placeholder:text-[#988d82]"
                                                    placeholder="나를 표현하는 소개를 입력하세요."
                                                />
                                            </div>
                                            <div className="grid gap-5 py-6 lg:grid-cols-[170px_minmax(0,1fr)]">
                                                <div>
                                                    <div className="text-[11px] uppercase tracking-[0.28em] text-[var(--mmo-accent)]">Password</div>
                                                    <div className="mt-3 inline-flex items-start gap-2 text-sm leading-7 text-[var(--mmo-muted)]">
                                                        <AlertCircle className="mt-1 h-4 w-4 shrink-0" />
                                                        변경할 때만 입력하세요.
                                                    </div>
                                                </div>
                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <input
                                                        type="password"
                                                        value={currentPassword}
                                                        onChange={(event) => setCurrentPassword(event.target.value)}
                                                        className="w-full border-b border-[color:var(--mmo-rule)] bg-transparent py-3 text-[1.05rem] outline-none placeholder:text-[#988d82] sm:col-span-2"
                                                        placeholder="현재 비밀번호"
                                                        autoComplete="current-password"
                                                    />
                                                    <input
                                                        type="password"
                                                        value={password}
                                                        onChange={(event) => setPassword(event.target.value)}
                                                        className="w-full border-b border-[color:var(--mmo-rule)] bg-transparent py-3 text-[1.05rem] outline-none placeholder:text-[#988d82]"
                                                        placeholder="새 비밀번호"
                                                        autoComplete="new-password"
                                                    />
                                                    <input
                                                        type="password"
                                                        value={passwordConfirm}
                                                        onChange={(event) => setPasswordConfirm(event.target.value)}
                                                        className="w-full border-b border-[color:var(--mmo-rule)] bg-transparent py-3 text-[1.05rem] outline-none placeholder:text-[#988d82]"
                                                        placeholder="새 비밀번호 확인"
                                                        autoComplete="new-password"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="mt-6 flex justify-end gap-6">
                                            <button type="button" onClick={closeProfileEditor} disabled={saving} className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-[var(--mmo-muted)] hover:text-[var(--mmo-ink)]">
                                                <X className="h-4 w-4" /> 취소
                                            </button>
                                            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 border-b-2 border-[var(--mmo-ink)] pb-2 text-[12px] font-semibold uppercase tracking-[0.28em] hover:text-[var(--mmo-accent)] disabled:opacity-50">
                                                {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                                                {saving ? '저장 중' : '저장하기'}
                                            </button>
                                        </div>
                                    </Motion.form>
                                ) : (
                                    <Motion.div key="profile-summary" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 grid gap-5 border-y border-[color:var(--mmo-rule)] py-6 lg:grid-cols-[170px_minmax(0,1fr)]">
                                        <div className="text-[11px] uppercase tracking-[0.28em] text-[var(--mmo-accent)]">Introduction</div>
                                        <p className="text-base leading-8 text-[var(--mmo-muted)]">{savedBio || '소개글을 추가해 나의 음악 취향을 알려보세요.'}</p>
                                    </Motion.div>
                                )}
                            </AnimatePresence>

                            {message.text && (
                                <p className={`mt-5 text-sm leading-7 ${message.type === 'success' ? 'text-[var(--mmo-accent)]' : 'text-[#a84635]'}`}>
                                    {message.text}
                                </p>
                            )}
                        </section>

                        <section className="border-t border-[color:var(--mmo-rule)] pt-8">
                            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                                <div>
                                    <p className="text-[11px] uppercase tracking-[0.32em] text-[var(--mmo-accent)]">Activity</p>
                                    <h2 className="font-display mt-3 text-[2.3rem] font-bold tracking-[-0.05em] md:text-[3rem]">내 활동</h2>
                                </div>
                                <div className="flex max-w-full gap-5 overflow-x-auto border-b border-[color:var(--mmo-rule)] pb-2">
                                    {activityTabs.map((tab) => (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => setActiveTab(tab.id)}
                                            className={`shrink-0 text-[11px] uppercase tracking-[0.22em] transition-colors ${activeTab === tab.id ? 'text-[var(--mmo-ink)]' : 'text-[var(--mmo-muted)] hover:text-[var(--mmo-ink)]'}`}
                                        >
                                            {tab.label} {activityCounts[tab.id]}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {activityError && (
                                <div className="mt-6 flex items-center justify-between gap-4 border-y border-[color:var(--mmo-rule)] py-4 text-sm text-[#a84635]">
                                    <span>{activityError}</span>
                                    <button type="button" onClick={fetchMyActivity} className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.22em]">
                                        <RefreshCw className="h-4 w-4" /> 다시 불러오기
                                    </button>
                                </div>
                            )}

                            {activityLoading ? (
                                <div className="mt-6 flex items-center justify-center gap-3 border-y border-[color:var(--mmo-rule)] py-16 text-[var(--mmo-muted)]">
                                    <LoaderCircle className="h-5 w-5 animate-spin" /> 활동 내역을 불러오는 중입니다.
                                </div>
                            ) : (
                                <AnimatePresence mode="wait">
                                    <Motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }} className="mt-6">
                                        {activeTab === 'reviews' && (
                                            <div className="border-b border-[color:var(--mmo-rule)]">
                                                {myReviews.length ? myReviews.map((review, index) => (
                                                    <Motion.button key={review.id} type="button" onClick={() => navigate(`/songs/${review.songId}`)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.035 }} className="group grid w-full gap-5 border-t border-[color:var(--mmo-rule)] py-6 text-left hover:bg-[rgba(23,19,16,0.03)] lg:grid-cols-[88px_minmax(0,1fr)_130px]">
                                                        <img src={review.songImageUrl} alt={review.songTitle} className="h-[88px] w-[88px] object-cover" />
                                                        <div className="min-w-0">
                                                            <div className="flex gap-1 text-[var(--mmo-accent)]">{[...Array(review.rating)].map((_, starIndex) => <Star key={starIndex} className="h-4 w-4 fill-current" />)}</div>
                                                            <h3 className="font-display mt-3 truncate text-[1.8rem] leading-[1.06] tracking-[-0.045em]">{review.songTitle}</h3>
                                                            <p className="mt-3 text-base leading-8 text-[var(--mmo-muted)]">{truncate(review.comment)}</p>
                                                        </div>
                                                        <div className="flex flex-col items-start gap-3 text-sm text-[var(--mmo-muted)] lg:items-end">
                                                            <span>{formatDate(review.createdAt)}</span>
                                                            <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] group-hover:text-[var(--mmo-ink)]">상세 보기 <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                                                        </div>
                                                    </Motion.button>
                                                )) : <div className="border-y border-[color:var(--mmo-rule)] py-16 text-center text-[var(--mmo-muted)]">작성한 리뷰가 없습니다.</div>}
                                            </div>
                                        )}

                                        {activeTab === 'posts' && (
                                            <div className="border-b border-[color:var(--mmo-rule)]">
                                                {myPosts.length ? myPosts.map((post, index) => (
                                                    <Motion.button key={post.id} type="button" onClick={() => navigate(`/board/${post.id}`)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.035 }} className="group grid w-full gap-5 border-t border-[color:var(--mmo-rule)] py-6 text-left hover:bg-[rgba(23,19,16,0.03)] lg:grid-cols-[150px_minmax(0,1fr)_130px]">
                                                        <div className="text-[11px] uppercase tracking-[0.24em] text-[var(--mmo-muted)]">{post.category === 'RECOMMEND' ? 'Song pick' : 'Free board'}</div>
                                                        <div className="min-w-0">
                                                            <h3 className="font-display text-[1.9rem] leading-[1.06] tracking-[-0.045em]">{post.title}</h3>
                                                            <div className="mt-3 flex gap-4 text-sm text-[var(--mmo-muted)]">
                                                                <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4" />{formatDate(post.createdAt)}</span>
                                                                <span className="inline-flex items-center gap-1.5"><MessageSquare className="h-4 w-4" />댓글 {post.commentCount || 0}</span>
                                                            </div>
                                                        </div>
                                                        <span className="inline-flex items-start justify-end gap-2 text-[11px] uppercase tracking-[0.24em] text-[var(--mmo-muted)] group-hover:text-[var(--mmo-ink)]">상세 보기 <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                                                    </Motion.button>
                                                )) : <div className="border-y border-[color:var(--mmo-rule)] py-16 text-center text-[var(--mmo-muted)]">작성한 게시글이 없습니다.</div>}
                                            </div>
                                        )}

                                        {activeTab === 'favorites' && (
                                            <SongActivityList items={myFavorites} emptyMessage="보관한 곡이 없습니다." actionLabel="보관 해제" removingId={removingSong.type === 'favorites' ? removingSong.id : null} onOpen={openSong} onRemove={(song) => handleRemoveSong('favorites', song)} />
                                        )}

                                        {activeTab === 'liked' && (
                                            <SongActivityList items={likedSongs} emptyMessage="좋아요한 곡이 없습니다." actionLabel="좋아요 취소" removingId={removingSong.type === 'liked' ? removingSong.id : null} onOpen={openSong} onRemove={(song) => handleRemoveSong('liked', song)} />
                                        )}
                                    </Motion.div>
                                </AnimatePresence>
                            )}
                        </section>

                        <section className="border-t border-[color:var(--mmo-rule)] pt-8">
                            <div className="grid gap-5 lg:grid-cols-[170px_minmax(0,1fr)]">
                                <p className="text-[11px] uppercase tracking-[0.28em] text-[var(--mmo-accent)]">Account</p>
                                {withdrawOpen ? (
                                    <form onSubmit={handleWithdraw} className="max-w-xl">
                                        <p className="text-sm leading-7 text-[var(--mmo-muted)]">
                                            탈퇴하면 좋아요와 보관한 곡이 삭제되고 같은 계정으로 다시 로그인할 수 없습니다.
                                            작성한 리뷰, 게시글, 댓글은 &apos;탈퇴한 사용자&apos;로 표시되어 남습니다.
                                        </p>
                                        <input
                                            type="password"
                                            value={withdrawPassword}
                                            onChange={(event) => setWithdrawPassword(event.target.value)}
                                            className="mt-5 w-full border-b border-[color:var(--mmo-rule)] bg-transparent py-3 text-[1.05rem] outline-none placeholder:text-[#988d82]"
                                            placeholder="현재 비밀번호"
                                            autoComplete="current-password"
                                        />
                                        {withdrawError && <p className="mt-4 text-sm leading-7 text-[#a84635]">{withdrawError}</p>}
                                        <div className="mt-6 flex gap-6">
                                            <button type="button" onClick={closeWithdraw} disabled={withdrawing} className="text-[11px] uppercase tracking-[0.24em] text-[var(--mmo-muted)] hover:text-[var(--mmo-ink)]">
                                                취소
                                            </button>
                                            <button type="submit" disabled={withdrawing} className="inline-flex items-center gap-2 border-b-2 border-[#a84635] pb-2 text-[12px] font-semibold uppercase tracking-[0.28em] text-[#a84635] disabled:opacity-50">
                                                {withdrawing && <LoaderCircle className="h-4 w-4 animate-spin" />}
                                                {withdrawing ? '처리 중' : '회원 탈퇴'}
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <div>
                                        <button type="button" onClick={() => setWithdrawOpen(true)} className="text-[11px] uppercase tracking-[0.24em] text-[var(--mmo-muted)] hover:text-[#a84635]">
                                            회원 탈퇴
                                        </button>
                                    </div>
                                )}
                            </div>
                        </section>
                    </main>
                </div>
            </div>
        </div>
    )
}
