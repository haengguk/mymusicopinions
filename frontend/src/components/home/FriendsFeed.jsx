import { useState } from 'react'
import { useCursorList } from '../../hooks/useCursorList'
import FollowSuggestions from '../follow/FollowSuggestions'
import { Button, ErrorNotice, Skeleton } from '../ui'
import FeedItem from './FeedItem'

const FEED_URL = '/api/feed'
const PAGE_SIZE = 20

function FeedSkeleton() {
    return (
        <div aria-busy="true" className="space-y-3">
            <Skeleton height={176} borderRadius={8} count={3} className="mb-3" />
        </div>
    )
}

// followingCount가 null이면 아직 모르거나 불러오지 못한 상태이며, 빈 안내는 팔로잉이 있는 경우의 문구를 씀.
export default function FriendsFeed({ followingCount }) {
    const list = useCursorList(FEED_URL, PAGE_SIZE)
    // 추천 카드에서 새로 팔로우하면 피드를 다시 불러올 수 있게 안내
    const [followedNew, setFollowedNew] = useState(false)

    const handleSuggestionFollow = (_id, next) => {
        if (next) setFollowedNew(true)
    }

    if (list.state === 'loading') return <FeedSkeleton />

    if (list.state === 'error') {
        return (
            <div className="flex items-center gap-2">
                <ErrorNotice>친구 피드를 불러오지 못했습니다.</ErrorNotice>
                <Button variant="ghost" className="h-11 px-3" onClick={list.retry}>다시 시도</Button>
            </div>
        )
    }

    if (list.items.length === 0) {
        const none = followingCount === 0
        return (
            <section aria-labelledby="feed-empty-title">
                <h2 id="feed-empty-title" className="text-xl font-semibold text-mb-text">
                    {none ? '아직 팔로우하는 사람이 없어요' : '친구들의 새 활동이 아직 없어요'}
                </h2>
                <p className="mt-1 text-[15px] text-mb-text-2">
                    {none
                        ? '취향이 비슷한 사람을 팔로우하면 그 사람의 리뷰와 추천글이 여기에 모여요.'
                        : '팔로우한 사람이 리뷰나 추천글을 남기면 여기에 나타나요. 다른 사람도 둘러보세요.'}
                </p>
                {followedNew && (
                    <Button variant="secondary" className="mt-4" onClick={list.retry}>피드 새로 불러오기</Button>
                )}
                <FollowSuggestions className="mt-4" onFollowChange={handleSuggestionFollow} />
            </section>
        )
    }

    return (
        <section aria-label="친구 피드">
            <ul className="space-y-3">
                {list.items.map((item) => (
                    <li key={item.activityId}><FeedItem item={item} /></li>
                ))}
            </ul>
            {list.moreError && <ErrorNotice className="mt-3">더 불러오지 못했습니다. 다시 시도해 주세요.</ErrorNotice>}
            {list.hasMore ? (
                <div className="mt-4 flex justify-center">
                    <Button variant="secondary" loading={list.loadingMore} onClick={list.loadMore}>더 보기</Button>
                </div>
            ) : (
                <p className="mt-6 text-center text-sm text-mb-text-2">모든 활동을 확인했어요.</p>
            )}
        </section>
    )
}
