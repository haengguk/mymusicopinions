import googleSquare from '../../assets/social/google-signin-assets/Android + Web/SVG/Light/Theme=Light, Show text=No, Shape=Square, Platform=Android+Web.svg'
import naverIcon from '../../assets/social/NAVER_login_KR/NAVER_login_Light_KR_green_icon_H48.png'

// 공식 자산은 40px 버튼 안에 20px 로고가 들어 있는 모양이라, 버튼 바탕을 잘라 내고 로고 영역(가운데 20px)만 보임
export function GoogleMark({ size = 20 }) {
    return (
        <span className="relative block shrink-0 overflow-hidden" style={{ width: size, height: size }} aria-hidden="true">
            <img
                src={googleSquare}
                alt=""
                className="absolute max-w-none"
                style={{ width: size * 2, height: size * 2, left: -size / 2, top: -size / 2 }}
            />
        </span>
    )
}

export function NaverMark({ size = 24 }) {
    return <img src={naverIcon} alt="" width={size} height={size} className="shrink-0" aria-hidden="true" />
}

const MARKS = {
    google: GoogleMark,
    naver: NaverMark,
}

export function ProviderMark({ provider, size }) {
    const Mark = MARKS[provider]
    return Mark ? <Mark size={size} /> : null
}
