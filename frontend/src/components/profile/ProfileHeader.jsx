import { useSyncExternalStore } from 'react'
import FollowCounts from '../follow/FollowCounts'
import { Avatar, Skeleton, StatTriplet } from '../ui'

const WIDE_QUERY = '(min-width: 640px)'
const subscribe = (callback) => {
    const query = window.matchMedia(WIDE_QUERY)
    query.addEventListener('change', callback)
    return () => query.removeEventListener('change', callback)
}
const isWide = () => window.matchMedia(WIDE_QUERY).matches

// 아바타는 인라인 크기라 화면 폭을 읽어 바꿈. 좁은 화면에서 이름 줄 폭 확보
const useAvatarSize = () => (useSyncExternalStore(subscribe, isWide, () => true) ? 128 : 88)

// 내비 바로 아래 전폭 흰 띠. 안쪽은 내비와 같은 1200px·거터라 좌우 끝선이 맞음
function Band({ children, ...rest }) {
    return (
        <div className="border-b border-mb-border bg-mb-surface" {...rest}>
            <div className="mx-auto max-w-[1200px] px-4 py-10 md:px-6 md:py-14">{children}</div>
        </div>
    )
}

// 왼쪽은 아바타와 이름·소개·팔로우 수 한 덩어리(아바타 높이에 맞춰 가운데 정렬), 오른쪽은 활동 수와 그 아래 전폭 동작 단추.
// 통계 열은 칸마다 112px라 칸 수가 달라도 숫자 간격 유지
export default function ProfileHeader({ username, bio, followerCount, followingCount, onOpenFollow, stats, action }) {
    const avatarSize = useAvatarSize()
    return (
        <Band>
            <header className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
                <div className="flex min-w-0 items-center gap-5 sm:gap-7">
                    <Avatar name={username} size={avatarSize} />
                    <div className="min-w-0">
                        <h1 className="text-headline font-bold leading-tight text-mb-text [overflow-wrap:anywhere] sm:text-display-md">{username}</h1>
                        <p className="mt-1.5 max-w-[52ch] text-body leading-relaxed text-mb-text-2 [overflow-wrap:anywhere]">
                            {bio || '아직 소개글이 없습니다.'}
                        </p>
                        {/* 수 버튼의 44px 눌림 영역 가운데 글자가 소개 바로 아래에 오도록 위로 당김 */}
                        <FollowCounts followerCount={followerCount} followingCount={followingCount} onOpen={onOpenFollow} className="-mb-2.5 -mt-1" />
                    </div>
                </div>

                <div className="w-full shrink-0 md:w-[calc(var(--stat-cols)*7rem)]" style={{ '--stat-cols': stats.length }}>
                    <StatTriplet items={stats} />
                    <div className="mt-5">{action}</div>
                </div>
            </header>
        </Band>
    )
}

export function ProfileHeaderSkeleton() {
    const avatarSize = useAvatarSize()
    return (
        <Band aria-hidden="true">
            <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-1 items-center gap-5 sm:gap-7">
                    <Skeleton circle width={avatarSize} height={avatarSize} />
                    <div className="flex-1">
                        <Skeleton height={40} width="45%" />
                        <Skeleton height={20} width="70%" className="mt-2" />
                        <Skeleton height={20} width="40%" className="mt-2" />
                    </div>
                </div>
                <div className="w-full md:w-[28rem]">
                    <Skeleton height={52} />
                    <Skeleton height={48} borderRadius={8} className="mt-5" />
                </div>
            </div>
        </Band>
    )
}
