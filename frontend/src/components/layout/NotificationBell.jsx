import { NavLink } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { RollingNumber } from '../ui'

const MAX_SHOWN = 9

// 알림 종과 관리 링크가 함께 쓰는 개수 배지. 0이면 그리지 않고, 읽는 문구는 감싼 링크의 aria-label이 맡음
export function CountBadge({ count, className = '' }) {
    if (count <= 0) return null
    return (
        <span
            aria-hidden="true"
            className={`flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-mb-accent px-1 text-xs font-semibold leading-none text-white ${className}`}
        >
            {count > MAX_SHOWN ? `${MAX_SHOWN}+` : <RollingNumber value={count} />}
        </span>
    )
}

export default function NotificationBell({ count }) {
    return (
        <NavLink
            to="/notifications"
            aria-label={count > 0 ? `알림, 안 읽음 ${count}개` : '알림'}
            className={({ isActive }) =>
                `relative flex h-11 w-11 items-center justify-center rounded-lg hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px] ${isActive ? 'text-mb-accent-text' : 'text-mb-text'}`}
        >
            <Bell className="h-5 w-5" aria-hidden="true" />
            <CountBadge count={count} className="absolute right-0.5 top-0.5" />
        </NavLink>
    )
}
