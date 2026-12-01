import logoUrl from '../../assets/brand/wavespace-logo.png'
import { SITE_NAME } from '../../brand'

// 원본 644×108(표시 높이 36px의 3배). 폭과 높이를 넘겨 이미지가 늦게 와도 자리가 밀리지 않음
const RATIO = 644 / 108

export default function BrandLogo({ height = 28, alt = SITE_NAME, className = '' }) {
    return (
        <img
            src={logoUrl}
            alt={alt}
            width={Math.round(height * RATIO)}
            height={height}
            decoding="async"
            className={`block shrink-0 ${className}`}
        />
    )
}
