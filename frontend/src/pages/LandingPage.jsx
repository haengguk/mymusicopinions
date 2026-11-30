import { MessageSquare, Search, Star } from 'lucide-react'
import { SITE_FULL_NAME } from '../brand'
import { Button, CoverArt } from '../components/ui'
import RecentSongsSection from '../components/home/RecentSongsSection'
import PopularReviewsSection from '../components/home/PopularReviewsSection'
import { useApiList } from '../hooks/useApiList'
import useDocumentTitle from '../hooks/useDocumentTitle'

const RECENT_URL = '/api/songs?hasReviews=true&size=12&sort=id,desc'
const REVIEWS_URL = '/api/reviews?size=3&sort=likeCount,desc'
// 테스트용 데이터가 섞이지 않도록 iTunes ID가 있는 곡만 쓴다.
const onlyItunes = (songs) => songs.filter((song) => song.itunesTrackId)

const features = [
    { icon: Search, title: '곡 검색', desc: 'iTunes에서 곡과 아티스트를 찾습니다.' },
    { icon: Star, title: '평점과 리뷰', desc: '별점과 글로 들은 감상을 남깁니다.' },
    { icon: MessageSquare, title: '추천글과 댓글', desc: '곡을 묶어 추천하고 댓글로 이야기합니다.' },
]

// 가장자리에 흩어 둘 커버 위치. 화면이 좁을수록 앞쪽 몇 장만 보인다.
const scatter = [
    'left-[3%] top-8 -rotate-6',
    'right-[4%] top-12 rotate-6',
    'left-[12%] bottom-10 rotate-3',
    'right-[13%] bottom-8 -rotate-3',
    'left-[-2%] top-[46%] rotate-6 max-lg:hidden',
    'right-[-2%] top-[44%] -rotate-6 max-lg:hidden',
    'left-[24%] top-4 -rotate-3 max-xl:hidden',
    'right-[25%] top-6 rotate-3 max-xl:hidden',
]

export default function LandingPage() {
    useDocumentTitle(null)
    const songs = useApiList(RECENT_URL, onlyItunes)
    const reviews = useApiList(REVIEWS_URL)

    return (
        <div>
            <section className="relative overflow-hidden bg-mb-surface">
                <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden="true">
                    {songs.items.slice(6, 6 + scatter.length).map((song, index) => (
                        <CoverArt
                            key={song.id}
                            src={song.imageUrl?.replace('100x100', '300x300')}
                            alt=""
                            className={`absolute w-24 opacity-90 lg:w-32 ${scatter[index]}`}
                        />
                    ))}
                </div>
                <div className="relative mx-auto flex max-w-[1200px] flex-col items-center px-4 py-16 text-center md:px-6 md:py-24">
                    <h1 className="text-[28px] font-bold leading-tight text-mb-text min-[360px]:text-[32px] sm:text-[44px]">
                        곡을 찾고,<br />평점과 리뷰를 남기고,<br />추천글로 이야기하세요.
                    </h1>
                    <p className="mt-4 max-w-md text-mb-text-2">
                        iTunes에서 곡을 검색해 평점과 리뷰를 남기고, 추천글과 댓글로 다른 리스너와 이야기합니다.
                    </p>
                    <div className="mt-8 flex flex-wrap justify-center gap-3">
                        <Button to="/signup" className="h-12 px-6">무료로 시작하기</Button>
                        <Button to="/songs" variant="secondary" className="h-12 px-6">곡 둘러보기</Button>
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-[1200px] space-y-12 px-4 py-10 md:px-6">
                <RecentSongsSection songs={songs.items} state={songs.state} onRetry={songs.retry} />

                <section aria-labelledby="features">
                    <h2 id="features" className="mb-3 text-xl font-semibold">MMO에서 할 수 있는 것</h2>
                    <ul className="grid gap-4 md:grid-cols-3">
                        {features.map((feature) => (
                            <li key={feature.title} className="flex gap-3 rounded-lg bg-mb-surface p-4">
                                <feature.icon className="mt-0.5 h-5 w-5 shrink-0 text-mb-accent-text" aria-hidden="true" />
                                <div>
                                    <p className="font-semibold">{feature.title}</p>
                                    <p className="text-sm text-mb-text-2">{feature.desc}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>

                <PopularReviewsSection reviews={reviews.items} state={reviews.state} onRetry={reviews.retry} />
            </div>

            <footer className="border-t border-mb-border py-8 text-center text-sm text-mb-text-2">
                &copy; 2026 {SITE_FULL_NAME}
            </footer>
        </div>
    )
}
