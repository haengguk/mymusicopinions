const FADE_MS = 300

// index.html 시작 화면을 흐리게 걷어 낸 뒤 제거. 여러 번 불러도 한 번만 동작
export function hideBootSplash() {
    const splash = document.getElementById('boot-splash')
    if (!splash || splash.hasAttribute('data-hide')) return
    splash.setAttribute('data-hide', '')
    // 백그라운드 탭에서는 transitionend가 오지 않을 수 있어 시간 기준 제거
    window.setTimeout(() => splash.remove(), FADE_MS)
}
