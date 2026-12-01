import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import AuthCard from '../components/auth/AuthCard'
import { Button, ErrorNotice } from '../components/ui'
import { useAuth } from '../context/authState'
import { logError } from '../utils/logError'
import { isRateLimited, rateLimitMessage } from '../utils/rateLimit'
import useDocumentTitle from '../hooks/useDocumentTitle'

const FIELD = 'mt-2 h-11 w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 text-[15px] text-mb-text placeholder:text-mb-text-2'

export default function LoginPage() {
    useDocumentTitle('로그인')
    const [formData, setFormData] = useState({ username: '', password: '' })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()
    const location = useLocation()
    const { user, notice, login } = useAuth()
    const from = location.state?.from
    const destination = from?.pathname
        ? from.pathname + (from.search || '') + (from.hash || '')
        : '/'

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const response = await api.post('/api/auth/login', formData)
            const auth = response.data
            if (!auth?.accessToken || !auth.user) {
                setError('로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.')
                return
            }
            login(auth)

            // 온보딩을 마치지 않은 계정은 로그인 직후에만 온보딩으로 보낸다.
            if (auth.user.onboardingCompleted === false) {
                navigate('/welcome/1', { replace: true })
                return
            }

            navigate(destination, { replace: true })
        } catch (err) {
            logError(err)
            const status = err.response?.status
            if (isRateLimited(err)) {
                setError(rateLimitMessage(err, '로그인'))
            } else {
                setError(
                    status === 400 || status === 401 || status === 403
                        ? '아이디 또는 비밀번호가 올바르지 않습니다.'
                        : '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.'
                )
            }
        } finally {
            setLoading(false)
        }
    }

    // 다른 탭에서 로그인했거나 이미 로그인한 상태로 들어온 경우. 제출 중에는 아래의 직접 이동이 맡음
    if (user && !loading) return <Navigate to={destination} replace />

    return (
        <AuthCard
            title="로그인"
            footer={<>계정이 없나요? <Link to="/signup" className="font-semibold text-mb-accent-text hover:underline">회원가입</Link></>}
        >
            {notice === 'passwordChanged' && (
                <p role="status" className="mt-3 text-[15px] text-mb-text-2">
                    비밀번호를 바꿨어요. 새 비밀번호로 다시 로그인해 주세요.
                </p>
            )}
            <form onSubmit={handleSubmit} className="mt-5">
                <label htmlFor="login-username" className="block text-[15px] font-semibold">아이디 또는 이메일</label>
                <input
                    id="login-username"
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className={FIELD}
                    autoComplete="username"
                    required
                />

                <label htmlFor="login-password" className="mt-4 block text-[15px] font-semibold">비밀번호</label>
                <input
                    id="login-password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className={FIELD}
                    autoComplete="current-password"
                    required
                />

                <ErrorNotice className="mt-3">{error}</ErrorNotice>

                <Button type="submit" loading={loading} className="mt-5 w-full">
                    {loading ? '로그인 중' : '로그인'}
                </Button>
                <p className="mt-2 text-center">
                    <Link to="/find-account" className="inline-flex h-11 items-center px-2 text-[15px] font-semibold text-mb-accent-text hover:underline">아이디·비밀번호 찾기</Link>
                </p>
            </form>
        </AuthCard>
    )
}
