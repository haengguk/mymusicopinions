import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import api from '../api/axios'
import { RankingList, RankingListSkeleton } from '../components/rankings/RankingList'
import { Button, EmptyState, ErrorNotice, Skeleton, Tabs, tabPanelProps } from '../components/ui'
import useDocumentTitle from '../hooks/useDocumentTitle'
import useRankings from '../hooks/useRankings'
import { logError } from '../utils/logError'

const TYPE_ITEMS = [
    { key: 'album', label: '앨범' },
    { key: 'song', label: '곡' },
]
const TYPE_LABEL = { album: '앨범', song: '곡' }
const FIRST_YEAR = 2020
const DECADES = [2010, 2000, 1990, 1980]
const SELECT = 'h-11 w-full appearance-none rounded-lg border border-mb-input-border bg-mb-surface pl-3 pr-10 text-[15px] text-mb-text'

const isYear = (value) => /^\d{4}$/.test(value || '')
const isDecade = (value) => /^\d{3}0$/.test(value || '')

function buildYearOptions(currentYear, extra) {
    const options = [{ value: '', label: '전체 연도' }]
    for (let year = currentYear; year >= FIRST_YEAR; year -= 1) {
        options.push({ value: `year:${year}`, label: `${year}년` })
    }
    DECADES.forEach((decade) => options.push({ value: `decade:${decade}`, label: `${decade}년대` }))
    // 주소에 직접 적힌 목록 밖의 값도 선택칸에 그대로 보이게 함
    if (extra && !options.some((option) => option.value === extra.value)) options.push(extra)
    return options
}

function FilterSelect({ label, value, onChange, options, disabled = false }) {
    return (
        <label className="relative block min-w-0 flex-1 sm:max-w-[200px]">
            <span className="sr-only">{label}</span>
            <select value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled} className={`${SELECT} disabled:cursor-not-allowed disabled:opacity-50`}>
                {options.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mb-text-2" aria-hidden="true" />
        </label>
    )
}

export default function RankingsPage() {
    useDocumentTitle('순위')
    const [searchParams, setSearchParams] = useSearchParams()
    const type = searchParams.get('type') === 'song' ? 'song' : 'album'
    const yearParam = searchParams.get('year')
    const decadeParam = searchParams.get('decade')
    const year = isYear(yearParam) ? yearParam : ''
    const decade = !year && isDecade(decadeParam) ? decadeParam : ''
    const genreParam = searchParams.get('genre') || ''
    const periodValue = year ? `year:${year}` : decade ? `decade:${decade}` : ''

    const [genreState, setGenreState] = useState({ status: 'loading', genres: [] })
    useEffect(() => {
        let active = true
        api.get('/api/genres/preferred')
            .then((response) => {
                if (active) setGenreState({ status: 'ready', genres: response.data })
            })
            .catch((error) => {
                logError('Failed to fetch preferred genres', error)
                if (active) setGenreState({ status: 'error', genres: [] })
            })
        return () => { active = false }
    }, [])

    // 목록에 없는 장르 코드가 주소에 있으면 무시. 목록을 받기 전에는 요청을 미룸
    const genreKnown = genreState.genres.some(({ code }) => code === genreParam)
    const genre = genreState.status === 'ready' && !genreKnown ? '' : genreParam
    const genreSettled = !genreParam || genreState.status !== 'loading'

    const currentYear = useMemo(() => new Date().getFullYear(), [])
    const yearOptions = useMemo(() => {
        const extra = year ? { value: `year:${year}`, label: `${year}년` } : decade ? { value: `decade:${decade}`, label: `${decade}년대` } : null
        return buildYearOptions(currentYear, extra)
    }, [currentYear, year, decade])
    const genreOptions = useMemo(() => {
        const options = [{ value: '', label: '전체 장르' }, ...genreState.genres.map(({ code, label }) => ({ value: code, label }))]
        if (genre && !genreKnown) options.push({ value: genre, label: genre })
        return options
    }, [genreState.genres, genre, genreKnown])

    const rankings = useRankings(genreSettled ? {
        type: type.toUpperCase(),
        ...(year ? { year } : {}),
        ...(decade ? { decade } : {}),
        ...(genre ? { genre } : {}),
    } : null)
    const filtered = Boolean(periodValue || genre)

    // 공유·뒤로 가기 유지를 위해 필터는 URL 쿼리에 보관. 기본값(앨범, 전체)은 주소에서 생략
    const updateParams = (next) => {
        setSearchParams((previous) => {
            const merged = {
                type: previous.get('type'),
                year: previous.get('year') || '',
                decade: previous.get('decade') || '',
                genre: previous.get('genre') || '',
                ...next,
            }
            const params = {}
            if (merged.type === 'song') params.type = 'song'
            if (merged.year) params.year = merged.year
            if (merged.decade) params.decade = merged.decade
            if (merged.genre) params.genre = merged.genre
            return params
        }, { replace: true })
    }

    const changePeriod = (value) => {
        const [kind, number] = value.split(':')
        updateParams({ year: kind === 'year' ? number : '', decade: kind === 'decade' ? number : '' })
    }

    const items = rankings.data?.items || []
    const minRatings = rankings.data?.minRatings

    return (
        <div className="mx-auto max-w-[960px] px-4 pb-16 pt-8 md:px-6">
            <h1 className="text-[28px] font-bold leading-tight text-mb-text sm:text-[40px]">순위</h1>

            <Tabs className="mt-6" label="순위 대상" idBase="rankings" value={type} onChange={(next) => updateParams({ type: next })} items={TYPE_ITEMS} />

            <div className="mt-4 flex gap-3">
                <FilterSelect label="발매 연도" value={periodValue} onChange={changePeriod} options={yearOptions} />
                <FilterSelect label="장르" value={genre} onChange={(next) => updateParams({ genre: next })} options={genreOptions} />
            </div>
            {genreState.status === 'error' && (
                <ErrorNotice className="mt-2">장르 목록을 불러오지 못했습니다. 연도 필터는 그대로 쓸 수 있습니다.</ErrorNotice>
            )}

            <p className="sr-only" role="status">
                {rankings.status === 'loading' ? '순위를 불러오는 중입니다' : rankings.status === 'ready' ? `${TYPE_LABEL[type]} 순위 ${items.length}건` : ''}
            </p>

            <div {...tabPanelProps('rankings', type)} className="mt-4">
                {rankings.status === 'loading' && (
                    <>
                        <Skeleton width="70%" className="mb-3" />
                        <RankingListSkeleton />
                    </>
                )}

                {rankings.status === 'error' && (
                    <div className="flex flex-wrap items-center gap-2">
                        <ErrorNotice>순위를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</ErrorNotice>
                        <Button variant="ghost" className="px-3" onClick={rankings.retry}>다시 시도</Button>
                    </div>
                )}

                {rankings.status === 'ready' && items.length === 0 && (
                    <EmptyState
                        title="아직 순위를 매길 만큼 평가가 모이지 않았습니다"
                        description={filtered ? `조건에 맞는 ${TYPE_LABEL[type]} 중 평가가 ${minRatings}개 이상인 것이 없습니다. 연도나 장르를 바꿔 보세요.` : `평가가 ${minRatings}개 이상 모이면 순위에 올라갑니다.`}
                        actionLabel="곡 찾기"
                        actionTo="/songs"
                    />
                )}

                {rankings.status === 'ready' && items.length > 0 && (
                    <>
                        <p className="mb-3 max-w-[68ch] text-sm text-mb-text-2">
                            평가 {minRatings}개 이상인 {TYPE_LABEL[type]}만 보입니다. 평가가 적으면 전체 평균 쪽으로 보정한 점수로 정렬합니다.
                        </p>
                        <RankingList items={items} />
                    </>
                )}
            </div>
        </div>
    )
}
