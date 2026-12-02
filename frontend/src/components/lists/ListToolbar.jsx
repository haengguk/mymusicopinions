import { LayoutGrid, List } from 'lucide-react'
import { InlineSelect } from '../ui'
import { ITEM_SORTS, ITEM_TYPES } from './listItemUtils'

const yearLabel = (year) => (year === 'all' ? '전체' : year.endsWith('s') ? `${year.slice(0, -1)}년대` : year)

const VIEW_BUTTON = 'mb-press flex h-11 w-11 items-center justify-center rounded-lg'

// 리스트 항목 막대: 정렬·종류·장르·발매 연도와 격자/목록 전환. 장르·연도는 이 리스트에 있는 값만 고를 수 있음
export default function ListToolbar({ filters, genres, years, onChange, view, onView }) {
    return (
        <div className="flex flex-wrap items-center gap-x-1 rounded-lg bg-mb-surface px-1">
            <InlineSelect label="정렬" value={filters.sort} display={ITEM_SORTS.find((item) => item.key === filters.sort)?.label} onChange={(value) => onChange('sort', value)}>
                {ITEM_SORTS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
            </InlineSelect>
            <InlineSelect label="종류" value={filters.type} display={ITEM_TYPES.find((item) => item.key === filters.type)?.label} onChange={(value) => onChange('type', value)}>
                {ITEM_TYPES.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
            </InlineSelect>
            <InlineSelect label="장르" value={filters.genre} display={filters.genre === 'all' ? '전체' : filters.genre} onChange={(value) => onChange('genre', value)} disabled={genres.length === 0}>
                <option value="all">전체</option>
                {genres.map((genre) => <option key={genre} value={genre}>{genre}</option>)}
            </InlineSelect>
            <InlineSelect label="발매 연도" value={filters.year} display={yearLabel(filters.year)} onChange={(value) => onChange('year', value)} disabled={years.length === 0}>
                <option value="all">전체</option>
                {years.map(({ decade, years: decadeYears }) => (
                    <optgroup key={decade} label={`${decade}년대`}>
                        <option value={`${decade}s`}>{decade}년대 전체</option>
                        {decadeYears.map((year) => <option key={year} value={String(year)}>{year}</option>)}
                    </optgroup>
                ))}
            </InlineSelect>

            <div role="group" aria-label="보기 방식" className="ml-auto flex">
                <button
                    type="button"
                    onClick={() => onView('grid')}
                    aria-pressed={view === 'grid'}
                    aria-label="격자로 보기"
                    className={`${VIEW_BUTTON} ${view === 'grid' ? 'text-mb-accent-text' : 'text-mb-text-2 hover:bg-mb-surface-2 hover:text-mb-text'}`}
                >
                    <LayoutGrid className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                    type="button"
                    onClick={() => onView('rows')}
                    aria-pressed={view === 'rows'}
                    aria-label="목록으로 보기"
                    className={`${VIEW_BUTTON} ${view === 'rows' ? 'text-mb-accent-text' : 'text-mb-text-2 hover:bg-mb-surface-2 hover:text-mb-text'}`}
                >
                    <List className="h-5 w-5" aria-hidden="true" />
                </button>
            </div>
        </div>
    )
}
