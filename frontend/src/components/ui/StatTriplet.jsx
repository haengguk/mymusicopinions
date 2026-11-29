import RollingNumber from './RollingNumber'

// items: [{ label, value, suffix }]
export default function StatTriplet({ items, className = '' }) {
    return (
        <dl
            className={`grid divide-x divide-mb-border ${className}`}
            style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        >
            {items.map((item) => (
                <div key={item.label} className="flex flex-col-reverse px-3 text-center first:pl-0 last:pr-0">
                    <dt className="mt-0.5 text-sm text-mb-text-2">{item.label}</dt>
                    <dd className="text-[22px] font-bold leading-tight text-mb-text">
                        {item.value == null ? '—' : <RollingNumber value={item.value} />}
                        {item.suffix && <span className="font-normal text-mb-text-2"> {item.suffix}</span>}
                    </dd>
                </div>
            ))}
        </dl>
    )
}
