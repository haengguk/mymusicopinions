import { Link } from 'react-router-dom'
import { ChevronRight, Heart, MessageSquare } from 'lucide-react'
import { useApiData } from '../../hooks/useApiData'
import { formatDate } from '../../utils/formatDate'
import FollowButton from '../follow/FollowButton'
import { Avatar, CoverArt, ErrorNotice, Skeleton, UserLink } from '../ui'

const POPULAR_SONGS_URL = '/api/songs/popular?size=6'
const POPULAR_LISTS_URL = '/api/lists?sort=popular&size=3'
const SUGGESTIONS_URL = '/api/users/me/follow-suggestions?size=3'
const POSTS_URL = '/api/board?size=4&sort=createdAt,desc'

const pageItems = (data) => (Array.isArray(data) ? data : data?.content || [])

// 사이드바 묶음 공통 틀. 부가 영역이라 비면 통째로 숨기고 오류는 한 줄로만 알림
function Panel({ title, to, moreLabel = '더 보기', state, empty, children }) {
    if (state === 'ready' && empty) return null
    return (
        <section className="rounded-lg bg-mb-surface p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-[17px] font-semibold text-mb-text">{title}</h2>
                {to && (
                    <Link to={to} className="inline-flex min-h-9 items-center gap-0.5 rounded text-sm font-medium text-mb-text-2 hover:text-mb-text">
                        {moreLabel}
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                )}
            </div>
            {state === 'loading' && <Skeleton height={120} borderRadius={8} />}
            {state === 'error' && <ErrorNotice>불러오지 못했습니다.</ErrorNotice>}
            {state === 'ready' && children}
        </section>
    )
}

function PopularSongs() {
    const { data, state } = useApiData(POPULAR_SONGS_URL)
    const songs = pageItems(data).filter((song) => song.itunesTrackId)
    return (
        <Panel title="지금 인기 곡" to="/rankings" state={state} empty={songs.length === 0}>
            <ul className="grid grid-cols-3 gap-x-3 gap-y-4">
                {songs.map((song) => (
                    <li key={song.itunesTrackId} className="min-w-0">
                        <Link to={`/songs/${song.itunesTrackId}`} className="group block rounded">
                            <CoverArt src={song.imageUrl?.replace('100x100', '200x200')} alt="" className="w-full transition-transform group-hover:-translate-y-0.5" />
                            <span className="mt-1.5 block truncate text-sm font-semibold text-mb-text">{song.title}</span>
                            <span className="block truncate text-xs text-mb-text-2">{song.artist}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </Panel>
    )
}

function PopularLists() {
    const { data, state } = useApiData(POPULAR_LISTS_URL)
    const lists = pageItems(data)
    return (
        <Panel title="인기 리스트" to="/lists" state={state} empty={lists.length === 0}>
            <ul className="-mx-2">
                {lists.map((list) => (
                    <li key={list.id}>
                        <Link to={`/lists/${list.id}`} className="flex items-center gap-3 rounded-lg p-2 hover:bg-mb-surface-2">
                            <span className="grid h-16 w-16 shrink-0 grid-cols-2 gap-0.5 overflow-hidden rounded" aria-hidden="true">
                                {Array.from({ length: 4 }, (_, index) => {
                                    const cover = list.previewImages?.[index]
                                    return cover
                                        ? <img key={index} src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
                                        : <span key={index} className="bg-mb-bg" />
                                })}
                            </span>
                            <span className="min-w-0">
                                <span className="line-clamp-2 font-semibold leading-snug text-mb-text">{list.title}</span>
                                <span className="mt-0.5 block truncate text-sm text-mb-text-2">
                                    {[list.owner?.username, `${list.itemCount}개`].filter(Boolean).join(' · ')}
                                </span>
                                <span className="mt-0.5 flex items-center gap-3 text-xs text-mb-text-2">
                                    <span className="inline-flex items-center gap-1"><Heart className="h-3.5 w-3.5" aria-hidden="true" />{list.likeCount}<span className="sr-only">명이 좋아함</span></span>
                                    <span className="inline-flex items-center gap-1"><MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />{list.commentCount}<span className="sr-only">개 댓글</span></span>
                                </span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </Panel>
    )
}

function RecommendedUsers() {
    const { data, state } = useApiData(SUGGESTIONS_URL)
    const people = Array.isArray(data) ? data : []
    return (
        <Panel title="추천 사용자" state={state} empty={people.length === 0}>
            <ul className="space-y-3">
                {people.map((person) => {
                    const genres = person.overlappingGenres || []
                    return (
                        <li key={person.id} className="flex items-center gap-3">
                            <Avatar name={person.username} size={40} />
                            <div className="min-w-0 flex-1">
                                <UserLink userId={person.id} username={person.username} className="block truncate font-semibold text-mb-text hover:underline">
                                    {person.username}
                                </UserLink>
                                <p className="truncate text-xs text-mb-text-2">
                                    {genres.length > 0 ? `겹치는 장르 ${genres.join(', ')}` : person.bio || '최근 활동이 있는 사용자'}
                                </p>
                            </div>
                            <FollowButton userId={person.id} username={person.username} size="sm" />
                        </li>
                    )
                })}
            </ul>
        </Panel>
    )
}

function RecentPosts() {
    const { data, state } = useApiData(POSTS_URL)
    const posts = pageItems(data)
    return (
        <Panel title="커뮤니티 최근 글" to="/board" state={state} empty={posts.length === 0}>
            <ul className="-mx-2">
                {posts.map((post) => (
                    <li key={post.id}>
                        <Link to={`/board/${post.id}`} className="block rounded-lg px-2 py-2 hover:bg-mb-surface-2">
                            <span className="block truncate font-semibold leading-snug text-mb-text">{post.title}</span>
                            <span className="mt-0.5 flex items-center gap-2 text-xs text-mb-text-2">
                                <span className="truncate">{post.username || '익명'}</span>
                                <span>{formatDate(post.createdAt)}</span>
                                <span className="inline-flex items-center gap-1"><MessageSquare className="h-3 w-3" aria-hidden="true" />{post.commentCount || 0}<span className="sr-only">개 댓글</span></span>
                            </span>
                        </Link>
                    </li>
                ))}
            </ul>
        </Panel>
    )
}

export default function HomeSidebar() {
    return (
        <div className="space-y-4">
            <PopularSongs />
            <PopularLists />
            <RecommendedUsers />
            <RecentPosts />
        </div>
    )
}
