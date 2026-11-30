import { useApiList } from '../../hooks/useApiList'
import { Button, ErrorNotice, Skeleton } from '../ui'
import ListCard from './ListCard'

const SHOWN = 3
const toOthers = (currentId) => (items) => items.filter((list) => list.id !== currentId).slice(0, SHOWN)

// 같은 작성자의 다른 공개 리스트. 없으면 섹션을 통째로 숨김.
export default function OtherLists({ ownerId, ownerName, currentId }) {
    // 현재 리스트를 걸러도 SHOWN개가 남도록 한 개 더 받음
    const { items, state, retry } = useApiList(`/api/users/${ownerId}/lists?size=${SHOWN + 1}`, toOthers(currentId))

    if (state === 'ready' && items.length === 0) return null

    return (
        <section className="mt-12" aria-labelledby="other-lists-title">
            <h2 id="other-lists-title" className="mb-3 text-xl font-semibold">{ownerName}의 다른 리스트</h2>
            {state === 'loading' && (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
                    <Skeleton height={176} borderRadius={8} />
                </div>
            )}
            {state === 'error' && (
                <div className="flex items-center gap-2">
                    <ErrorNotice>다른 리스트를 불러오지 못했습니다.</ErrorNotice>
                    <Button variant="ghost" className="h-11 px-3" onClick={retry}>다시 시도</Button>
                </div>
            )}
            {state === 'ready' && (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((list) => <li key={list.id} className="min-w-0"><ListCard list={list} /></li>)}
                </ul>
            )}
        </section>
    )
}
