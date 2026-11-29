import { Link } from 'react-router-dom'
import { Heart, MessageSquare } from 'lucide-react'
import { Card, EmptyState, ErrorNotice, SectionHeader, Skeleton } from '../components/ui'
import RecentSongsSection from '../components/home/RecentSongsSection'
import PopularReviewsSection from '../components/home/PopularReviewsSection'
import { useApiList } from '../hooks/useApiList'
import { useScrollRestoration } from '../hooks/useScrollRestoration'
import useDocumentTitle from '../hooks/useDocumentTitle'

const RECENT_URL = '/api/songs?hasReviews=true&size=12&sort=id,desc'
const REVIEWS_URL = '/api/reviews?size=3&sort=likeCount,desc'
const POSTS_URL = '/api/board?size=5&sort=createdAt,desc'
// 테스트용 데이터가 섞이지 않도록 iTunes ID가 있는 곡만 쓴다.
const onlyItunes = (songs) => songs.filter((song) => song.itunesTrackId)

const formatDate = (value) => {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
}

export default function Dashboard() {
    useDocumentTitle(null)
    const songs = useApiList(RECENT_URL, onlyItunes)
    const reviews = useApiList(REVIEWS_URL)
    const posts = useApiList(POSTS_URL)

    // 상세 화면에서 돌아왔을 때 이전 스크롤 위치를 복원한다.
    const allLoaded = [songs, reviews, posts].every((result) => result.state !== 'loading')
    useScrollRestoration('dashboard_scroll', songs.items, allLoaded)

    return (
        <div className="mx-auto max-w-[1200px] space-y-12 px-4 pb-16 pt-8 md:px-6">
            <h1 className="sr-only">홈</h1>
            <RecentSongsSection songs={songs.items} state={songs.state} onRetry={songs.retry} />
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
