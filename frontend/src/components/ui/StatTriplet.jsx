import RollingNumber from './RollingNumber'

// 판 배치. 4칸은 모바일 2×2 → 1×4, 7칸은 모바일 4열(마지막 칸이 두 칸 폭) → 1×7
const PANEL_GRID = {
    4: 'grid-cols-2 md:grid-cols-4',
    7: 'grid-cols-4 md:grid-cols-7 [&>*:last-child]:col-span-2 md:[&>*:last-child]:col-span-1',
}

// items: [{ label, value, suffix, note }]. note는 라벨 아래 보조 줄(비교 값 등).
// variant "panel"은 칸들을 흰 판 하나에 담아 PANEL_GRID대로 배치하고 왼쪽 정렬
export default function StatTriplet({ items, variant = 'inline', className = '' }) {
    const panel = variant === 'panel'
    const hasNote = items.some((item) => item.note !== undefined)
    return (
        <dl
            className={panel
                ? `grid gap-px overflow-hidden rounded-lg bg-mb-border ${PANEL_GRID[items.length] ?? PANEL_GRID[4]} ${className}`
                : `grid divide-x divide-mb-border ${className}`}
            style={panel ? undefined : { gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        >
            {items.map((item) => (
                <div
                    key={item.label}
                    className={panel
                        ? 'flex flex-col bg-mb-surface px-4 py-4 md:px-5'
                        : 'flex flex-col px-3 text-center first:pl-0 last:pr-0'}
                >
                    <dt className="mt-0.5 text-sm text-mb-text-2">{item.label}</dt>
                    <dd className={`order-first text-[22px] font-bold leading-tight text-mb-text ${panel ? 'tabular-nums' : ''}`}>
                        {item.value == null ? '—' : <RollingNumber value={item.value} />}
                        {item.suffix && <span className="font-normal text-mb-text-2"> {item.suffix}</span>}
                    </dd>
                    {/* 비교 줄이 없는 칸도 높이를 맞춰 칸끼리 기준선 유지 */}
                    {hasNote && <dd className="mt-1 min-h-5 text-sm text-mb-text-2">{item.note}</dd>}
                </div>
            ))}
        </dl>
    )
}
