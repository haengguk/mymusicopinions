import { Link } from 'react-router-dom'
import { Check } from 'lucide-react'
import LikeIcon from './LikeIcon'

// items: [{ key, label, onClick, to, disabled, active, danger }]
export default function ActionList({ items, className = '' }) {
    return (
        <ul className={`divide-y divide-mb-border overflow-hidden rounded-xl bg-mb-surface ${className}`}>
            {items.map((item) => {
                const tone = item.active ? 'text-mb-accent-text' : item.danger ? 'text-mb-danger' : 'text-mb-text'
                const classes = `flex min-h-12 w-full items-center justify-center px-4 text-[15px] font-medium mb-press transition-colors focus-visible:outline-offset-[-2px] hover:bg-mb-surface-2 disabled:cursor-not-allowed disabled:text-mb-text-2 disabled:hover:bg-transparent ${tone}`
                return (
                    <li key={item.key}>
                        {item.to ? (
                            <Link to={item.to} className={classes}>{item.label}</Link>
                        ) : (
                            <button
                                type="button"
                                onClick={item.onClick}
                                disabled={item.disabled}
                                aria-pressed={item.active}
                                className={classes}
                            >
                                <span className={item.active ? 'mr-1.5' : ''}>
                                    <LikeIcon icon={Check} liked={item.active} hideWhenOff className="h-4 w-4" />
                                </span>
                                {item.label}
                            </button>
                        )}
                    </li>
                )
            })}
        </ul>
    )
}
