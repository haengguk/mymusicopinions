import { Link } from 'react-router-dom'
import { Card, CoverArt, CoverCard } from '../ui'
import { itemPath, itemSub } from './listItemUtils'


// 순위 리스트: 번호 → 커버 → 제목 → "곡·앨범 · 아티스트" → 메모. 행 전체가 링크이고 메모는 그 위에 얹어 선택할 수 있게 둠.
export function RankedItems({ items }) {
    return (
        <Card padded={false} className="overflow-hidden">
            <ol className="divide-y divide-mb-border">
                {items.map((item) => (
                    <li key={item.itemId} className="relative flex items-start gap-3 px-4 py-3 hover:bg-mb-surface-2">
                        <span className="w-8 shrink-0 pt-3 text-right text-lg font-bold text-mb-text-2">
                            <span className="sr-only">{item.position}번째, </span>
                            <span aria-hidden="true">{item.position}</span>
                        </span>
                        <CoverArt src={item.imageUrl?.replace('100x100', '200x200')} alt="" size={56} />
                        <div className="min-w-0 flex-1 self-center">
                            <Link to={itemPath(item)} className="block truncate font-semibold text-mb-text after:absolute after:inset-0 hover:underline focus-visible:outline-offset-[-2px]">
                                {item.title}
                            </Link>
                            <p className="truncate text-sm text-mb-text-2">{itemSub(item)}</p>
                            {item.note && (
                                <p className="relative mt-1 max-w-[68ch] whitespace-pre-wrap text-[15px] leading-relaxed text-mb-text [overflow-wrap:anywhere]">{item.note}</p>
                            )}
                        </div>
                    </li>
                ))}
            </ol>
        </Card>
    )
}

// 순위가 없는 리스트: 커버 그리드(모바일 2열, 데스크톱 5열). 메모는 카드 아래에 이어서 보임.
export function ItemGrid({ items }) {
    return (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-5">
            {items.map((item) => (
                <li key={item.itemId} className="min-w-0">
                    <CoverCard
                        to={itemPath(item)}
                        cover={item.imageUrl?.replace('100x100', '300x300')}
                        title={item.title}
                        artist={itemSub(item)}
                        footer={item.note ? <p className="mt-1 line-clamp-2 text-sm text-mb-text [overflow-wrap:anywhere]">{item.note}</p> : null}
                    />
                </li>
            ))}
        </ul>
    )
}
