import { useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
    Button,
    Card,
    CoverArt,
    EmptyState,
    ErrorNotice,
    FilterDisclosure,
    InlineSelect,
    OptionList,
    SegmentedControl,
    Skeleton,
    Tabs,
    tabPanelProps,
} from '../components/ui'
import StarIcon from '../components/ui/StarIcon'
import { useApiData } from '../hooks/useApiData'
import useDocumentTitle from '../hooks/useDocumentTitle'
import { useRetainedData } from '../hooks/useRetainedData'
import { YEAR_OPTIONS, genreOptions as toGenreOptions, optionLabel, periodParams, readPeriod } from '../utils/filterOptions'
import { formatAverage } from '../utils/rating'

// 서버 상한(100위)까지 한 번에 받음. 조건별 10분 캐시라 페이지를 나눠 부를 이유가 없음
const RANK_LIMIT = 100
const TOP_RANKS = 3

const TYPES = [
    { key: 'ALBUM', label: '앨범', noun: '앨범' },
    { key: 'SONG', label: '곡', noun: '곡' },
]

const SORTS = [
    { key: 'rating', label: '평점', option: '평점 높은 순', heading: (noun) => `평점 높은 ${noun}` },
    { key: 'popular', label: '평가 수', option: '평가 많은 순', heading: (noun) => `많이 평가된 ${noun}` },
    { key: 'week', label: '이번 주', option: '이번 주 인기 순', heading: (noun) => `이번 주 인기 ${noun}` },
]

const HELP = {
    rating: (minRatings, noun) => `평가 ${minRatings}개 이상인 ${noun}만 보입니다. 평가가 적으면 전체 평균 쪽으로 보정한 점수로 정렬합니다.`,
    popular: () => '지금까지 받은 평가가 많은 순서입니다. 수가 같으면 평균이 높은 쪽이 위에 옵니다.',
    week: () => '최근 7일 동안 받은 평가가 많은 순서입니다. 평균과 평가 수도 이 기간의 값입니다.',
}

function readFilters(searchParams) {
    const type = searchParams.get('type')
    const sort = searchParams.get('sort')
    return {
        type: TYPES.some((item) => item.key === type) ? type : 'ALBUM',
        sort: SORTS.some((item) => item.key === sort) ? sort : 'rating',
        period: readPeriod(searchParams),
        genre: searchParams.get('genre') || '',
    }
}

// 기본값은 주소에서 빼서 '/rankings'가 평점 높은 앨범 그대로 남음
function writeFilters(filters) {
    const params = periodParams(filters.period)
    if (filters.type !== 'ALBUM') params.type = filters.type
    if (filters.sort !== 'rating') params.sort = filters.sort
    if (filters.genre) params.genre = filters.genre
    return params
}

function apiUrl(filters) {
    const params = new URLSearchParams({ type: filters.type, sort: filters.sort, size: String(RANK_LIMIT), ...periodParams(filters.period) })
    if (filters.genre) params.set('genre', filters.genre)
    return `/api/rankings?${params}`
}

// lg 이상 오른쪽 열. 정렬은 늘 펼친 목록, 장르·발매 연도는 각자 접히는 카드
function SideFilters({ filters, genreOptions, onChange }) {
    return (
        <div className="hidden flex-col gap-3 lg:flex">
            <h2 className="sr-only">필터</h2>
            <div className="rounded-lg bg-mb-surface">
                <p className="px-4 pb-1 pt-4 text-[15px] text-mb-text-2">정렬</p>
                <OptionList
                    label="정렬"
                    options={SORTS.map((item) => ({ value: item.key, label: item.option }))}
                    value={filters.sort}
                    onChange={(sort) => onChange({ sort })}
                />
            </div>
            <FilterDisclosure
                label="장르"
                valueLabel={optionLabel(genreOptions, filters.genre)}
                options={genreOptions}
                value={filters.genre}
                onChange={(genre) => onChange({ genre })}
            />
            <FilterDisclosure
                label="발매 연도"
                valueLabel={optionLabel(YEAR_OPTIONS, filters.period)}
                options={YEAR_OPTIONS}
                value={filters.period}
                onChange={(period) => onChange({ period })}
            />
        </div>
    )
}

// lg 미만에서는 목록 위 한 줄. 펼침 카드를 쌓으면 순위가 화면 아래로 밀림
function CompactFilters({ filters, genreOptions, onChange, onReset }) {
    const filtered = Boolean(filters.period || filters.genre)
    return (
        <div className="lg:hidden">
            <h2 className="sr-only">필터</h2>
            <SegmentedControl
                label="정렬"
                items={SORTS}
                value={filters.sort}
                onChange={(sort) => onChange({ sort })}
                className="w-full sm:w-auto"
            />
            <div className="mt-3 flex flex-wrap items-center gap-1">
                <InlineSelect
                    label="발매 연도"
                    value={filters.period}
                    display={optionLabel(YEAR_OPTIONS, filters.period)}
                    onChange={(period) => onChange({ period })}
                    className="-ml-2"
                >
                    {YEAR_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </InlineSelect>
                <InlineSelect
                    label="장르"
                    value={filters.genre}
                    display={optionLabel(genreOptions, filters.genre)}
                    onChange={(genre) => onChange({ genre })}
                >
                    {genreOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </InlineSelect>
                {filtered && <Button variant="ghost" className="h-11 px-3" onClick={onReset}>필터 초기화</Button>}
            </div>
        </div>
    )
}

function RankingRow({ item }) {
    const to = item.type === 'ALBUM' ? `/albums/${item.itunesId}` : `/songs/${item.itunesId}`
    const top = item.rank <= TOP_RANKS
    return (
        <li>
            <Link
                to={to}
                className="flex min-h-[4.5rem] items-center gap-3 px-3 py-2.5 hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px] sm:gap-4 sm:px-4"
            >
                <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-semibold ${top ? 'bg-mb-accent-soft text-mb-accent-text' : 'text-mb-text-2'}`}
                >
                    {item.rank}
                    <span className="sr-only">위</span>
                </span>
                <CoverArt src={item.imageUrl?.replace('100x100', '200x200')} alt="" size={52} />
                <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-mb-text">{item.title}</span>
                    <span className="block truncate text-sm text-mb-text-2">
                        {item.artist}{item.releaseYear ? ` · ${item.releaseYear}` : ''}
                    </span>
                </span>
                <span className="shrink-0 text-right">
                    <span className="flex items-center justify-end gap-1 font-semibold text-mb-text">
                        <StarIcon fill={1} className="h-4 w-4" />
                        <span className="sr-only">평균</span>
                        {formatAverage(item.averageRating)}
                    </span>
                    <span className="block text-sm text-mb-text-2">평가 {item.ratingCount.toLocaleString()}</span>
                </span>
            </Link>
        </li>
    )
}

function RowSkeletons() {
    return (
        <Card padded={false} aria-hidden="true" className="divide-y divide-mb-border">
            {Array.from({ length: 8 }, (_, index) => (
                <div key={index} className="flex items-center gap-4 px-4 py-2.5">
                    <Skeleton circle width={32} height={32} />
                    <Skeleton width={52} height={52} borderRadius={4} />
                    <div className="flex-1">
                        <Skeleton height={18} width="55%" />
                        <Skeleton height={16} width="35%" />
                    </div>
                </div>
            ))}
        </Card>
    )
}

export default function RankingsPage() {
    const [searchParams, setSearchParams] = useSearchParams()
    const filters = readFilters(searchParams)
    const rankings = useRetainedData(apiUrl(filters), '순위를 불러오지 못했습니다.')
    const genreOptions = toGenreOptions(useApiData('/api/genres/preferred').data)
    const listRef = useRef(null)

    const type = TYPES.find((item) => item.key === filters.type)
    const sort = SORTS.find((item) => item.key === filters.sort)
    const heading = sort.heading(type.noun)
    useDocumentTitle(heading)

    const data = rankings.data
    const minRatings = data?.minRatings ?? 2
    const items = data?.items ?? []
    const filtered = Boolean(filters.period || filters.genre)
    const firstLoad = !data && !rankings.error
    const enter = rankings.changed ? 'mb-rise' : 'mb-fade-in'

    const update = (patch) => {
        setSearchParams(writeFilters({ ...filters, ...patch }), { replace: true })
        // 긴 목록 아래에서 조건을 바꾸면 새 1위부터 보이도록 목록 머리로
        const top = listRef.current?.getBoundingClientRect().top
        if (top !== undefined && top < 0) window.scrollTo({ top: window.scrollY + top - 96 })
    }
    const resetFilters = () => update({ period: '', genre: '' })

    const emptyCopy = filtered
        ? {
            title: '조건에 맞는 순위가 없습니다',
            description: '발매 연도나 장르를 넓혀 보세요.',
            actionLabel: '필터 초기화',
            onAction: resetFilters,
        }
        : {
            rating: {
                title: '아직 순위를 매길 만큼 평가가 모이지 않았습니다',
                description: `평가가 ${minRatings}개 이상 모인 ${type.noun}부터 순위에 오릅니다.`,
                actionLabel: '곡 찾기',
                actionTo: '/songs',
            },
            popular: {
                title: `아직 평가된 ${type.noun}이 없습니다`,
                description: '곡을 찾아 첫 평가를 남겨 보세요.',
                actionLabel: '곡 찾기',
                actionTo: '/songs',
            },
            week: {
                title: '최근 7일 동안 들어온 평가가 없습니다',
                description: '전체 기간 순위는 평가 수 정렬에서 볼 수 있습니다.',
                actionLabel: '평가 수 순으로 보기',
                onAction: () => update({ sort: 'popular' }),
            },
        }[filters.sort]

    return (
        <div className="mx-auto max-w-[1200px] px-4 pb-16 pt-8 md:px-6">
            <h1 className="text-[28px] font-bold leading-tight text-mb-text sm:text-[40px]">{heading}</h1>
            <p className="mt-1 max-w-[68ch] text-mb-text-2">{HELP[filters.sort](minRatings, type.noun)}</p>

            <Tabs
                className="mt-6"
                label="순위 대상"
                idBase="ranking-type"
                value={filters.type}
                onChange={(next) => update({ type: next })}
                items={TYPES}
            />

            <div
                {...tabPanelProps('ranking-type', filters.type)}
                className="grid gap-5 pt-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8"
            >
                <aside aria-label="순위 조건" className="lg:col-start-2 lg:row-start-1 lg:self-start">
                    <SideFilters filters={filters} genreOptions={genreOptions} onChange={update} />
                    <CompactFilters filters={filters} genreOptions={genreOptions} onChange={update} onReset={resetFilters} />
                </aside>

                <section ref={listRef} aria-label={heading} className="min-w-0 scroll-mt-24 lg:col-start-1 lg:row-start-1">
                    {rankings.error && (
                        <div className="flex flex-wrap items-center gap-2">
                            <ErrorNotice>순위를 불러오지 못했습니다.</ErrorNotice>
                            <Button variant="ghost" className="h-11 px-3" onClick={rankings.retry}>다시 시도</Button>
                            {filtered && <Button variant="ghost" className="h-11 px-3" onClick={resetFilters}>필터 초기화</Button>}
                        </div>
                    )}

                    {firstLoad && <RowSkeletons />}

                    {data && !rankings.error && items.length === 0 && (
                        <EmptyState className={`mb-results ${rankings.busy ? '' : enter}`} {...emptyCopy} />
                    )}

                    {data && !rankings.error && items.length > 0 && (
                        <div className="mb-results" aria-busy={rankings.busy}>
                            <Card padded={false} key={rankings.url} className={`overflow-hidden ${enter}`}>
                                <ol className="divide-y divide-mb-border">
                                    {items.map((item) => <RankingRow key={`${item.type}-${item.itunesId}`} item={item} />)}
                                </ol>
                            </Card>
                            {items.length >= RANK_LIMIT && (
                                <p className="mt-4 text-center text-sm text-mb-text-2">순위는 {RANK_LIMIT}위까지 보여 줍니다.</p>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </div>
    )
}
