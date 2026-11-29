import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'

export default function SectionHeader({ title, to, onMore, moreLabel = '더 보기', className = '' }) {
    const heading = <h2 className="text-xl font-semibold text-mb-text">{title}</h2>
    const label = `${title} ${moreLabel}`
    const chevron = <ChevronRight className="h-5 w-5 text-mb-text-2" aria-hidden="true" />

    let content = heading
    if (to) {
        content = (
            <Link to={to} className="inline-flex items-center gap-1" aria-label={label}>
                {heading}
                {chevron}
            </Link>
        )
    } else if (onMore) {
        content = (
            <button type="button" onClick={onMore} className="inline-flex items-center gap-1" aria-label={label}>
                {heading}
                {chevron}
            </button>
        )
    }

    return <div className={`mb-3 flex items-center justify-between ${className}`}>{content}</div>
}
