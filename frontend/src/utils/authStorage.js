const TOKEN_KEY = 'token'
const USERNAME_KEY = 'username'

export const AUTH_EXPIRED_EVENT = 'auth:expired'

export const clearStoredAuth = () => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USERNAME_KEY)
}

export const saveStoredAuth = (token, username) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USERNAME_KEY, username)
}

export const isTokenExpired = (token) => {
    try {
        const payload = token.split('.')[1]
        if (!payload) return true

        const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
        const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
        const { exp } = JSON.parse(atob(padded))

        return typeof exp !== 'number' || exp * 1000 <= Date.now()
    } catch {
        return true
    }
}

export const loadStoredUser = () => {
    const token = localStorage.getItem(TOKEN_KEY)
    const username = localStorage.getItem(USERNAME_KEY)

    if (!token || !username || isTokenExpired(token)) {
        clearStoredAuth()
        return null
    }

    return { username }
}

export const expireStoredSession = () => {
    const hadSession = Boolean(localStorage.getItem(TOKEN_KEY))
    clearStoredAuth()

    if (hadSession) {
        window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
    }
}
