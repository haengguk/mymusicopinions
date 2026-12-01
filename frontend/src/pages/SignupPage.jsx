import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import AuthCard from '../components/auth/AuthCard'
import { Button, ErrorNotice } from '../components/ui'
import { useAuth } from '../context/authState'
import { PASSWORD_HINT, USERNAME_HINT, validatePassword, validateUsername } from '../utils/credentialRules'
import { logError } from '../utils/logError'
import { isRateLimited, rateLimitMessage } from '../utils/rateLimit'
import useDocumentTitle from '../hooks/useDocumentTitle'

const FIELD = 'mt-2 h-11 w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 text-[15px] text-mb-text placeholder:text-mb-text-2'
const HINT = 'mt-1 text-sm text-mb-text-2'

export default function SignupPage() {
    useDocumentTitle('회원가입')
    const [formData, setFormData] = useState({ username: '', password: '' })
    // 입력칸을 한 번 벗어났거나 제출을 시도한 뒤부터 오류를 보여 준다.
    const [touched, setTouched] = useState({ username: false, password: false })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
    const navigate = useNavigate()
    const { login } = useAuth()

    const fieldErrors = {
        username: validateUsername(formData.username),
        password: validatePassword(formData.password),
    }
    const shown = {
        username: touched.username ? fieldErrors.username : '',
        password: touched.password ? fieldErrors.password : '',
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        if (fieldErrors.username || fieldErrors.password) {
            setTouched({ username: true, password: true })
            document.getElementById(fieldErrors.username ? 'signup-username' : 'signup-password')?.focus()
            return
        }

        setLoading(true)
        try {
            await api.post('/api/auth/signup', formData)
        } catch (err) {
            logError(err)
            setError(
                isRateLimited(err)
                    ? rateLimitMessage(err, '가입')
                    : err.response?.data?.message || '회원가입하지 못했습니다. 잠시 후 다시 시도해 주세요.',
            )
            setLoading(false)
            return
        }

        // 가입 직후 같은 자격 증명으로 로그인해 온보딩으로 이어 간다. 로그인에 실패하면 로그인 화면 안내로 돌아간다.
        try {
            const response = await api.post('/api/auth/login', formData)
            if (response.data?.accessToken && response.data.user) {
                login(response.data)
                navigate('/welcome/1', { replace: true })
                return
            }
        } catch (err) {
            logError(err)
        }
        setSuccess(true)
        setLoading(false)
    }

    if (success) {
        return (
            <AuthCard title="가입이 완료되었습니다">
                <p className="mt-3 text-[15px] text-mb-text-2" role="status">같은 아이디와 비밀번호로 로그인할 수 있습니다.</p>
                <Button to="/login" className="mt-5 w-full">로그인 화면으로 이동</Button>
            </AuthCard>
        )
    }

    return (
        <AuthCard
            title="회원가입"
            footer={<>이미 계정이 있나요? <Link to="/login" className="font-semibold text-mb-accent-text hover:underline">로그인</Link></>}
        >
            <form onSubmit={handleSubmit} className="mt-5" noValidate>
                <label htmlFor="signup-username" className="block text-[15px] font-semibold">아이디</label>
                <input
                    id="signup-username"
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    onBlur={() => setTouched((prev) => ({ ...prev, username: true }))}
                    className={FIELD}
                    autoComplete="username"
                    aria-invalid={Boolean(shown.username)}
                    aria-describedby="signup-username-note"
                    required
                />
                {shown.username
                    ? <ErrorNotice id="signup-username-note" className="mt-1">{shown.username}</ErrorNotice>
                    : <p id="signup-username-note" className={HINT}>{USERNAME_HINT}</p>}

                <label htmlFor="signup-password" className="mt-4 block text-[15px] font-semibold">비밀번호</label>
                <input
                    id="signup-password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                    className={FIELD}
                    autoComplete="new-password"
                    aria-invalid={Boolean(shown.password)}
                    aria-describedby="signup-password-note"
                    required
                />
                {shown.password
                    ? <ErrorNotice id="signup-password-note" className="mt-1">{shown.password}</ErrorNotice>
                    : <p id="signup-password-note" className={HINT}>{PASSWORD_HINT}</p>}

                <ErrorNotice className="mt-3">{error}</ErrorNotice>

                <Button type="submit" loading={loading} className="mt-5 w-full">
                    {loading ? '가입 중' : '회원가입'}
                </Button>
            </form>
        </AuthCard>
    )
}
