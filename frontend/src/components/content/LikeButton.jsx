import { Heart } from 'lucide-react'
import { LikeIcon, RollingNumber } from '../ui'

export default function LikeButton({ count, liked, onClick, label, disabled = false }) {
    return (
        <button
            type="button"
            aria-label={`${label} ${count || 0}`}
            aria-pressed={Boolean(liked)}
            disabled={disabled}
            onClick={onClick}
            className={`mb-press relative inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] hover:bg-mb-surface-2 disabled:cursor-not-allowed ${liked ? 'font-semibold text-mb-accent-text' : 'text-mb-text-2'}`}
        >
            <LikeIcon icon={Heart} liked={liked} className="h-4 w-4" />
            좋아요 <RollingNumber value={count || 0} />
        </button>
    )
}
