import { Link } from 'react-router-dom'
import { useAuth } from '../../context/authState'

const WITHDRAWN_NAME = '탈퇴한 사용자'

// 본인은 내 프로필로, 탈퇴했거나 번호가 없는 작성자는 링크 없이 그린다.
export default function UserLink({ userId, username, className = '', children }) {
    const { user } = useAuth()

    if (!userId || !username || username === WITHDRAWN_NAME) {
        return <span className={className}>{children}</span>
    }

    const to = user?.username === username ? '/profile' : `/users/${userId}`
    return <Link to={to} className={`rounded ${className}`}>{children}</Link>
}
