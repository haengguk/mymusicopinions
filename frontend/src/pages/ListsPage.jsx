import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useAuth } from '../context/authState'
import ListCard from '../components/lists/ListCard'
import { Button, EmptyState, ErrorNotice, Skeleton, Tabs, tabPanelProps } from '../components/ui'
import { usePagedList } from '../hooks/usePagedList'
import useDocumentTitle from '../hooks/useDocumentTitle'

const PAGE_SIZE = 12
const GRID = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
const SORT_ITEMS = [
    { key: 'popular', label: '인기' },
    { key: 'recent', label: '최근' },
]

function ListGrid({ sort, canCreate, onCreate }) {
    const lists = usePagedList(`/api/lists?sort=${sort}`, PAGE_SIZE)
    const firstLoad = lists.loading && lists.items.length === 0

    return (
        <>
            {lists.error && (
                <div className="mb-4 flex items-center gap-2">
                    <ErrorNotice>리스트를 불러오지 못했습니다.</ErrorNotice>
                    <Button variant="ghost" className="h-11 px-3" onClick={lists.items.length === 0 ? lists.reload : lists.loadMore}>다시 시도</Button>
                </div>
            )}

            {firstLoad && (
                <div className={GRID} aria-busy="true">
                    {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} height={196} borderRadius={8} />)}
                </div>
            )}

            {!lists.loading && !lists.error && lists.items.length === 0 && (
                <EmptyState
                    title="아직 공개된 리스트가 없습니다"
                    description="좋아하는 곡과 앨범을 모아 첫 리스트를 만들어 보세요."
                    actionLabel={canCreate ? '리스트 만들기' : '로그인하고 만들기'}
                    onAction={onCreate}
                />
            )}

            {lists.items.length > 0 && (
                <ul className={GRID}>
                    {lists.items.map((list) => (
                        <li key={list.id} className="min-w-0"><ListCard list={list} owner={list.owner} /></li>
                    ))}
                </ul>
            )}

            {lists.items.length > 0 && lists.loading && <Skeleton height={196} borderRadius={8} className="mt-4" />}

            {!lists.loading && !lists.last && !lists.error && (
                <div className="mt-6 flex justify-center">
                    <Button variant="secondary" onClick={lists.loadMore}>더 보기</Button>
                </div>
            )}
        </>
    )
}

export default function ListsPage() {
    useDocumentTitle('리스트')
    const { user } = useAuth()
    const navigate = useNavigate()
    const [searchParams, setSearchParams] = useSearchParams()
    const sort = searchParams.get('sort') === 'recent' ? 'recent' : 'popular'

    const changeSort = (key) => setSearchParams(key === 'recent' ? { sort: 'recent' } : {}, { replace: true })
    // 만들기는 로그인이 필요해 로그인 뒤 편집기로 돌아오게 보냄
    const create = () => navigate(user ? '/lists/new' : '/login', user ? undefined : { state: { from: { pathname: '/lists/new' } } })

    return (
        <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 md:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-[28px] font-bold leading-tight text-mb-text sm:text-[40px]">리스트</h1>
                <Button onClick={create}>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    리스트 만들기
                </Button>
            </div>
            <p className="mt-1 text-mb-text-2">곡과 앨범을 모아 순서와 한마디를 붙인 모음입니다.</p>

            <Tabs variant="segment" className="mt-6" label="리스트 정렬" idBase="lists" value={sort} onChange={changeSort} items={SORT_ITEMS} />

            <div {...tabPanelProps('lists', sort)} className="mt-4">
                <ListGrid key={sort} sort={sort} canCreate={Boolean(user)} onCreate={create} />
            </div>
        </div>
    )
}
