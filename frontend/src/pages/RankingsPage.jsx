import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import {
    Button,
    Card,
    CoverArt,
    EmptyState,
    ErrorNotice,
    InlineSelect,
    SegmentedControl,
    Skeleton,
    Tabs,
    tabPanelProps,
} from '../components/ui'
import StarIcon from '../components/ui/StarIcon'
import { useApiData } from '../hooks/useApiData'
import useDocumentTitle from '../hooks/useDocumentTitle'
import { logError } from '../utils/logError'
import { formatAverage } from '../utils/rating'

// 서버 상한(100위)까지 한 번에 받음. 조건별 10분 캐시라 페이지를 나눠 부를 이유가 없음
const RANK_LIMIT = 100
const TOP_RANKS = 3
const FIRST_DECADE = 1960
const NEWEST_SINGLE_YEAR_FLOOR = 2020

const TYPES = [
    { key: 'ALBUM', label: '앨범', noun: '앨범' },
    { key: 'SONG', label: '곡', noun: '곡' },
]

const SORTS = [
    { key: 'rating', label: '평점', heading: (noun) => `평점 높은 ${noun}` },
    { key: 'popular', label: '평가 수', heading: (noun) => `많이 평가된 ${noun}` },
    { key: 'week', label: '이번 주', heading: (noun) => `이번 주 인기 ${noun}` },
]

const HELP = {
    rating: (minRatings, noun) => `평가 ${minRatings}개 이상인 ${noun}만 보입니다. 평가가 적으면 전체 평균 쪽으로 보정한 점수로 정렬합니다.`,
    popular: () => '지금까지 받은 평가가 많은 순서입니다. 수가 같으면 평균이 높은 쪽이 위에 옵니다.',
    week: () => '최근 7일 동안 받은 평가가 많은 순서입니다. 평균과 평가 수도 이 기간의 값입니다.',
}

// 최근 몇 해는 한 해씩, 그 앞은 연대로 묶음
function yearOptions() {
    const thisYear = new Date().getFullYear()
    const options = [{ value: '', label: '전체' }]
    for (let year = thisYear; year >= NEWEST_SINGLE_YEAR_FLOOR; year -= 1) {
        options.push({ value: `y${year}`, label: `${year}년` })
    }
    for (let decade = NEWEST_SINGLE_YEAR_FLOOR - 10; decade >= FIRST_DECADE; decade -= 10) {
        options.push({ value: `d${decade}`, label: `${decade}년대` })
    }
    return options
}

const YEAR_OPTIONS = yearOptions()

function readFilters(searchParams) {
    const type = searchParams.get('type')
    const sort = searchParams.get('sort')
    const year = Number(searchParams.get('year'))
    const decade = Number(searchParams.get('decade'))
    let period = ''
    if (Number.isInteger(year) && year >= 1900 && year <= 2100) period = `y${year}`
    else if (Number.isInteger(decade) && decade >= 1900 && decade <= 2100 && decade % 10 === 0) period = `d${decade}`
    return {
        type: TYPES.some((item) => item.key === type) ? type : 'ALBUM',
        sort: SORTS.some((item) => item.key === sort) ? sort : 'rating',
        period,
        genre: searchParams.get('genre') || '',
    }
}

// 기본값은 주소에서 빼서 '/rankings'가 평점 높은 앨범 그대로 남음
function writeFilters(filters) {
    const params = {}
    if (filters.type !== 'ALBUM') params.type = filters.type
    if (filters.sort !== 'rating') params.sort = filters.sort
    if (filters.period.startsWith('y')) params.year = filters.period.slice(1)
    if (filters.period.startsWith('d')) params.decade = filters.period.slice(1)
    if (filters.genre) params.genre = filters.genre
    return params
}

function apiUrl(filters) {
    const params = new URLSearchParams({ type: filters.type, sort: filters.sort, size: String(RANK_LIMIT) })
    if (filters.period.startsWith('y')) params.set('year', filters.period.slice(1))
    if (filters.period.startsWith('d')) params.set('decade', filters.period.slice(1))
    if (filters.genre) params.set('genre', filters.genre)
    return `/api/rankings?${params}`
}

const periodLabel = (period) => YEAR_OPTIONS.find((option) => option.value === period)?.label ?? '전체'

// 조건이 바뀌어도 이전 순위를 지우지 않고 새 응답이 올 때까지 흐리게 둠. 첫 로딩만 스켈레톤
function useRankings(url) {
    const [result, setResult] = useState({ url: null, data: null, error: false, changed: false })
    const [retryKey, setRetryKey] = useState(0)

    useEffect(() => {
        let active = true
        api.get(url)
            .then((response) => {
                if (active) setResult((prev) => ({ url, data: response.data, error: false, changed: prev.data !== null }))
            })
            .catch((error) => {
                logError('순위를 불러오지 못했습니다.', error)
                if (active) setResult((prev) => ({ ...prev, url, error: true }))
            })
        return () => { active = false }
    }, [url, retryKey])

    const retry = () => {
        setResult((prev) => ({ ...prev, url: null, error: false }))
        setRetryKey((key) => key + 1)
    }

    return { ...result, busy: result.url !== url, retry }
}

function RankingFilters({ filters, genres, onChange, onReset }) {
    const filtered = Boolean(filters.period || filters.genre)
    const genreLabel = genres.find((genre) => genre.code === filters.genre)?.label ?? (filters.genre ? filters.genre : '전체')

    return (
        <div className="lg:rounded-lg lg:bg-mb-surface lg:p-4">
            <h2 className="sr-only text-xl font-semibold text-mb-text lg:not-sr-only">필터</h2>
            <p className="mb-2 hidden text-sm font-semibold text-mb-text-2 lg:mt-4 lg:block">정렬</p>
            <SegmentedControl
                label="정렬"
                items={SORTS}
                value={filters.sort}
                onChange={(sort) => onChange({ sort })}
                className="w-full sm:w-auto lg:w-full"
            />
            <div className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-1 lg:mt-4 lg:flex-col lg:items-stretch lg:border-t lg:border-mb-border lg:pt-3">
                <InlineSelect
                    label="발매 연도"
                    value={filters.period}
                    display={periodLabel(filters.period)}
                    onChange={(period) => onChange({ period })}
                    className="-ml-2 lg:ml-0"
                >
                    {YEAR_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </InlineSelect>
                <InlineSelect
                    label="장르"
                    value={filters.genre}
                    display={genreLabel}
                    onChange={(genre) => onChange({ genre })}
                >
                    <option value="">전체</option>
                    {genres.map((genre) => <option key={genre.code} value={genre.code}>{genre.label}</option>)}
                </InlineSelect>
                {filtered && (
                    <Button variant="ghost" className="h-11 px-3 lg:mt-1 lg:self-start lg:px-2" onClick={onReset}>필터 초기화</Button>
                )}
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
    const rankings = useRankings(apiUrl(filters))
    const genreData = useApiData('/api/genres/preferred')
    const genres = Array.isArray(genreData.data) ? genreData.data : []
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
                <aside aria-label="순위 조건" className="lg:sticky lg:top-20 lg:col-start-2 lg:row-start-1 lg:self-start">
                    <RankingFilters filters={filters} genres={genres} onChange={update} onReset={resetFilters} />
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
