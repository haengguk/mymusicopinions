import Avatar from './Avatar'
import CoverArt from './CoverArt'

// 리뷰 대상 이미지. 아티스트(round)는 이름 이니셜 원, 곡·앨범은 커버.
// size가 없으면 className 너비를 따르는 유동 크기
export default function SubjectArt({ shape = 'square', name = '', src, size, className = '' }) {
    if (shape === 'round') return <Avatar name={name} size={size ?? null} className={className} />
    return <CoverArt src={src} alt="" size={size} className={className} />
}
