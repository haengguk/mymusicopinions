import { Star } from 'lucide-react'

// distribution: { 1: n, ... 5: n } 또는 길이 5 배열(1점부터)
export default function RatingHistogram({ distribution, className = '' }) {
    const counts = [1, 2, 3, 4, 5].map((n) => Number(Array.isArray(distribution) ? distribution[n - 1] : distribution?.[n]) || 0)
    const total = counts.reduce((a, b) => a + b, 0)
    const max = Math.max(...counts, 1)
    const summary = total === 0
        ? '아직 평가가 없습니다'
        : `평점 분포: ${counts.map((c, i) => `${i + 1}점 ${c}명`).join(', ')}`

    return (
        <div className={className}>
            <div className="flex h-24 items-end gap-2" role="img" aria-label={summary}>
                {counts.map((count, i) => (
                    <div
                        key={i}
                        className={`mb-bar flex-1 rounded-t ${total === 0 ? 'bg-mb-border' : 'bg-mb-star'}`}
                        style={{ height: total === 0 ? '12%' : `${Math.max((count / max) * 100, count > 0 ? 6 : 2)}%` }}
                    />
                ))}
            </div>
            <div className="mt-1 flex justify-between text-sm text-mb-text-2" aria-hidden="true">
                <span className="inline-flex items-center gap-0.5">1<Star className="h-3 w-3 fill-current" /></span>
                <span className="inline-flex items-center gap-0.5">5<Star className="h-3 w-3 fill-current" /></span>
            </div>
            {total === 0 && <p className="mt-2 text-sm text-mb-text-2">아직 평가가 없습니다</p>}
        </div>
    )
}
