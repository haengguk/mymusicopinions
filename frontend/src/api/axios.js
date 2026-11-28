import axios from 'axios'
import { expireStoredSession, isTokenExpired } from '../utils/authStorage'

// 환경변수에 등록된 백엔드 주소를 사용한다.
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

// 각 요청에서 /api를 붙이므로 기본 주소 끝의 /api는 제거한다.
const baseURL = rawBaseUrl.endsWith('/api')
    ? rawBaseUrl.slice(0, -4)
    : rawBaseUrl

const api = axios.create({
    baseURL,
    headers: {
        'Content-Type': 'application/json',
    },
})

// 로그인한 요청에는 유효한 토큰만 함께 보낸다.
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token')

        if (token && isTokenExpired(token)) {
            expireStoredSession()
        } else if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }

        return config
    },
    (error) => Promise.reject(error),
)

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            expireStoredSession()
        }
        return Promise.reject(error)
    },
)

export default api
