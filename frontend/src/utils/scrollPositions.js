const STORAGE_KEY = 'mb-scroll-positions'
const MAX_ENTRIES = 50

let positions = null

// 새로고침 뒤 뒤로 가기에도 쓰도록 세션 저장소와 함께 유지
const load = () => {
    if (positions) return positions
    try {
        positions = JSON.parse(sessionStorage.getItem(STORAGE_KEY)) || {}
    } catch {
        positions = {}
    }
    return positions
}

export function readScroll(key) {
    return load()[key]
}

export function hasSavedScroll(key) {
    return readScroll(key) !== undefined
}

// 오래된 기록부터 지워 개수 제한. 최근 기록이 뒤로 가도록 지웠다가 다시 넣음
export function rememberScroll(key, y) {
    const map = load()
    delete map[key]
    map[key] = y
    const keys = Object.keys(map)
    keys.slice(0, Math.max(keys.length - MAX_ENTRIES, 0)).forEach((old) => delete map[old])
}

export function persistScroll() {
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(load()))
    } catch {
        // 저장소를 못 쓰면 새로고침 뒤 복원만 생략
    }
}
