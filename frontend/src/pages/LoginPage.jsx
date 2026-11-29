import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import AuthCard from '../components/auth/AuthCard'
import { Button, ErrorNotice } from '../components/ui'
import { useAuth } from '../context/authState'
import { logError } from '../utils/logError'
import useDocumentTitle from '../hooks/useDocumentTitle'

const FIELD = 'mt-2 h-11 w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 text-[15px] text-mb-text placeholder:text-mb-text-2'

export default function LoginPage() {
    useDocumentTitle('로그인')
    const [formData, setFormData] = useState({ username: '', password: '' })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()
    const location = useLocation()
    const { login } = useAuth()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            const response = await api.post('/api/auth/login', formData)

            const token = response.data?.accessToken
            if (token) {
                login(token, formData.username)

                // 온보딩을 마치지 않은 계정은 로그인 직후에만 온보딩으로 보낸다. 확인에 실패하면 원래 흐름을 따른다.
                const onboardingCompleted = await api.get('/api/users/me')
                    .then((meResponse) => meResponse.data?.onboardingCompleted !== false)
                    .catch(() => true)
                if (!onboardingCompleted) {
                    navigate('/welcome/1', { replace: true })
                    return
                }

                const from = location.state?.from
                const destination = from?.pathname
                    ? from.pathname + (from.search || '') + (from.hash || '')
                    : '/'
                navigate(destination, { replace: true })
            } else {
                setError('로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.')
            }
        } catch (err) {
            logError(err)
            const status = err.response?.status
            setError(
                status === 400 || status === 401 || status === 403
                    ? '아이디 또는 비밀번호가 올바르지 않습니다.'
                    : '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.'
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <AuthCard
            title="로그인"
            footer={<>계정이 없나요? <Link to="/signup" className="font-semibold text-mb-accent-text hover:underline">회원가입</Link></>}
        >
            <form onSubmit={handleSubmit} className="mt-5">
                <label htmlFor="login-username" className="block text-[15px] font-semibold">아이디</label>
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
            </form>
        </AuthCard>
    )
}
