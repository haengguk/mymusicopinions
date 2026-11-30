import { useEffect, useRef, useState } from 'react'
import api from '../api/axios'
import NotificationRow from '../components/notifications/NotificationRow'
import { Button, EmptyState, ErrorNotice, Skeleton } from '../components/ui'
import { useCursorList } from '../hooks/useCursorList'
import useDocumentTitle from '../hooks/useDocumentTitle'
import { announceNotificationsRead } from '../hooks/useUnreadCount'
import { logError } from '../utils/logError'

const URL = '/api/notifications'
const PAGE_SIZE = 20
const PANEL = 'divide-y divide-mb-border overflow-hidden rounded-lg bg-mb-surface'

function NotificationSkeleton() {
    return (
        <div className={PANEL} aria-busy="true">
            {Array.from({ length: 5 }, (_, index) => (
                <div key={index} className="flex gap-3 p-4">
                    <Skeleton circle width={40} height={40} />
                    <div className="flex-1">
                        <Skeleton width="75%" />
                        <Skeleton width={64} />
                    </div>
                </div>
            ))}
        </div>
    )
}

export default function NotificationsPage() {
    useDocumentTitle('알림')
    const list = useCursorList(URL, PAGE_SIZE)
    // 상대 시각의 기준 시점. 화면을 연 순간으로 고정
    const [now] = useState(() => Date.now())
    const markedRef = useRef(false)

    // 첫 목록 수신 뒤 한 번만 전체 읽음 처리. 이미 받은 항목은 read=false 그대로라 막대 표시에 사용
    useEffect(() => {
        if (list.state !== 'ready' || markedRef.current) return
        markedRef.current = true
        api.post(`${URL}/read-all`)
            .then(announceNotificationsRead)
            .catch((error) => logError('Failed to mark notifications as read', error))
    }, [list.state])

    return (
        <div className="mx-auto max-w-[760px] px-4 pb-16 pt-8 md:px-6">
            <h1 className="text-[28px] font-bold leading-tight text-mb-text sm:text-[40px]">알림</h1>

            <section className="mt-6" aria-label="알림 목록">
                {list.state === 'loading' && <NotificationSkeleton />}
                {list.state === 'error' && (
                    <div className="flex items-center gap-2">
                        <ErrorNotice>알림을 불러오지 못했습니다.</ErrorNotice>
                        <Button variant="ghost" className="h-11 px-3" onClick={list.retry}>다시 시도</Button>
                    </div>
                )}
                {list.state === 'ready' && list.items.length === 0 && (
                    <EmptyState title="아직 알림이 없습니다" description="팔로우, 좋아요, 댓글이 생기면 여기에 모입니다." />
                )}
                {list.state === 'ready' && list.items.length > 0 && (
                    <ul className={PANEL}>
                        {list.items.map((item) => <NotificationRow key={item.id} item={item} now={now} />)}
                    </ul>
                )}
                {list.moreError && <ErrorNotice className="mt-3">더 불러오지 못했습니다. 다시 시도해 주세요.</ErrorNotice>}
                {list.state === 'ready' && list.hasMore && (
                    <div className="mt-4 flex justify-center">
                        <Button variant="secondary" loading={list.loadingMore} onClick={list.loadMore}>더 보기</Button>
                    </div>
                )}
            </section>
        </div>
    )
}
