import { ArrowUpRight } from 'lucide-react'
import { Button, ErrorNotice, Skeleton } from '../ui'
import { useApiData } from '../../hooks/useApiData'
import { formatConcertPeriod } from '../../utils/concert'

// setlist.fm 데이터는 저장하지 않고 서버 캐시로만 받음. 실패해도 공연 상세의 나머지는 그대로
export default function ConcertSetlists({ kopisId }) {
    const { data, state, retry } = useApiData(`/api/concerts/${kopisId}/setlists`)

    // 서버에 setlist.fm 키가 없으면 구역 자체를 숨김
    if (state === 'ready' && !data?.enabled) return null

    return (
        <section aria-labelledby="concert-setlists-heading">
            <h2 id="concert-setlists-heading" className="mb-3 text-xl font-semibold text-mb-text">이 공연의 세트리스트</h2>

            {state === 'loading' && (
                <div className="rounded-lg bg-mb-surface p-4" aria-busy="true">
                    <Skeleton height={20} width="40%" />
                    <Skeleton height={16} width="70%" className="mt-2" />
                </div>
            )}

            {state === 'error' && (
                <div className="flex items-center gap-2">
                    <ErrorNotice>세트리스트를 불러오지 못했습니다.</ErrorNotice>
                    <Button variant="ghost" className="h-11 px-3" onClick={retry}>다시 시도</Button>
                </div>
            )}

            {state === 'ready' && data.setlists.length === 0 && (
                <p className="rounded-lg bg-mb-surface px-4 py-5 text-sm text-mb-text-2">
                    이 공연 기간의 세트리스트가 setlist.fm에 아직 없습니다.
                </p>
            )}

            {state === 'ready' && data.setlists.length > 0 && (
                <ul className="divide-y divide-mb-border overflow-hidden rounded-lg bg-mb-surface">
                    {data.setlists.map(({ artist, setlist }) => {
                        const place = [setlist.venueName, setlist.cityName].filter(Boolean).join(', ')
                        return (
                            <li key={setlist.id}>
                                <a
                                    href={setlist.url}
                                    target="_blank"
                                    rel="noopener"
                                    className="mb-ext block px-4 py-3 transition-colors hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]"
                                >
                                    <span className="flex items-baseline justify-between gap-3">
                                        <span className="font-semibold text-mb-text">
                                            {formatConcertPeriod(setlist.eventDate, setlist.eventDate, { full: true })}
                                        </span>
                                        <span className="shrink-0 text-sm text-mb-text-2">{setlist.songCount > 0 ? `${setlist.songCount}곡` : '곡 목록 없음'}</span>
                                    </span>
                                    {(place || setlist.tourName) && (
                                        <span className="mt-0.5 block text-sm text-mb-text-2">
                                            {[place, setlist.tourName].filter(Boolean).join(' · ')}
                                        </span>
                                    )}
                                    <span className="mt-1 inline-flex items-center gap-0.5 text-sm text-mb-accent-text">
                                        {artist.name} setlist on setlist.fm
                                        <ArrowUpRight className="mb-ext-arrow h-3.5 w-3.5" aria-hidden="true" />
                                    </span>
                                </a>
                            </li>
                        )
                    })}
                </ul>
            )}
        </section>
    )
}
