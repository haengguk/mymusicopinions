import { useApiList } from '../../hooks/useApiList'
import { targetPath, targetTypeLabel } from '../../utils/listenTarget'
import { CoverCard, SectionHeader } from '../ui'

const GRID = 'grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6'
const SHOWN = 6

// 담아 둔 음악이 없거나 불러오지 못하면 홈에서 조용히 숨김
export default function ListenLaterSection({ userId }) {
    const list = useApiList(userId ? `/api/users/${userId}/listen-later?size=${SHOWN}` : null)
    if (list.state !== 'ready' || list.items.length === 0) return null

    return (
        <section>
            <SectionHeader title="나중에 들을 곡" to="/profile" state={{ tab: 'listenLater' }} moreLabel="전체 보기" />
            <div className={GRID}>
                {list.items.slice(0, SHOWN).map(({ target }) => (
                    <CoverCard
                        key={`${target.type}-${target.itunesId}`}
                        to={targetPath(target)}
                        cover={target.imageUrl?.replace('100x100', '300x300')}
                        title={target.title}
                        artist={`${targetTypeLabel(target)} · ${target.artist}`}
                    />
                ))}
            </div>
        </section>
    )
}
