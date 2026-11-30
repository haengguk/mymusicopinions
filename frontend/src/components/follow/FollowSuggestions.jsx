import { useApiData } from '../../hooks/useApiData'
import { Avatar, Button, Card, CoverArt, ErrorNotice, Skeleton, UserLink } from '../ui'
import FollowButton from './FollowButton'

// 추천 카드는 프로필 링크 없이 근거(겹치는 장르, 최근 평가한 곡 표지)만 보여 주고 팔로우를 받음.
function SuggestionCard({ person, onFollowChange }) {
    const genres = person.overlappingGenres || []
    const songs = person.recentSongs || []

    return (
        <Card className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar name={person.username} size={48} />
                <div className="min-w-0">
                    <UserLink userId={person.id} username={person.username} className="block truncate font-semibold text-mb-text hover:underline">
                        {person.username}
                    </UserLink>
                    <p className="truncate text-sm text-mb-text-2">
                        {genres.length > 0 ? `겹치는 장르 ${genres.join(', ')}` : person.bio || '최근 활동이 있는 사용자'}
                    </p>
                </div>
            </div>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
                {songs.length > 0 && (
                    <ul className="flex gap-1.5" aria-label={`${person.username}이 최근 평가한 곡`}>
                        {songs.slice(0, 3).map((song) => (
                            <li key={song.songId} title={song.title}>
                                <CoverArt src={song.imageUrl?.replace('100x100', '200x200')} alt={song.title} size={44} />
                            </li>
                        ))}
                    </ul>
                )}
                <FollowButton userId={person.id} username={person.username} emphasis="quiet" onChange={(next) => onFollowChange?.(person.id, next)} />
            </div>
        </Card>
    )
}

// 추천이 없으면 empty를 그림(기본은 아무것도 안 그림). 부가 영역이라 오류도 짧게만 알림.
export default function FollowSuggestions({ size = 5, onFollowChange, empty = null, className = '' }) {
    const { data, state, retry } = useApiData(`/api/users/me/follow-suggestions?size=${size}`)

    if (state === 'loading') {
        return (
            <div className={className} aria-busy="true">
                <Skeleton height={76} borderRadius={8} count={3} className="mb-3" />
            </div>
        )
    }
    if (state === 'error') {
        return (
            <div className={`flex items-center gap-2 ${className}`}>
                <ErrorNotice>추천을 불러오지 못했습니다.</ErrorNotice>
                <Button variant="ghost" className="h-11 px-3" onClick={retry}>다시 시도</Button>
            </div>
        )
    }
    if (!Array.isArray(data) || data.length === 0) return empty

    return (
        <ul className={`space-y-3 ${className}`}>
            {data.map((person) => (
                <li key={person.id}><SuggestionCard person={person} onFollowChange={onFollowChange} /></li>
            ))}
        </ul>
    )
}
