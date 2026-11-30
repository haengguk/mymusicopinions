import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    AUTH_EXPIRED_EVENT,
    clearStoredAuth,
    loadStoredUser,
    saveStoredAuth,
} from '../utils/authStorage'
import { clearUserSummaryCache } from '../utils/userSummary'
import { AuthContext } from './authState'

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(loadStoredUser)
    const navigate = useNavigate()
    const loading = false

    useEffect(() => {
        const handleExpiredSession = () => {
            setUser(null)

            const { pathname, search, hash } = window.location
            if (pathname !== '/login' && pathname !== '/signup') {
                navigate('/login', {
                    replace: true,
                    state: { from: { pathname, search, hash } },
                })
            }
        }

        window.addEventListener(AUTH_EXPIRED_EVENT, handleExpiredSession)
        return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpiredSession)
    }, [navigate])

    const login = (token, username) => {
        saveStoredAuth(token, username)
        clearUserSummaryCache()
        setUser({ username })
    }

    const logout = () => {
        clearStoredAuth()
        clearUserSummaryCache()
        setUser(null)
    }

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    )
}
