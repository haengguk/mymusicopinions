import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import AuthCard from '../components/auth/AuthCard'
import SocialLoginButtons from '../components/auth/SocialLoginButtons'
import { EMPTY_AGREEMENTS } from '../components/auth/agreementItems'
import SignupAgreements from '../components/auth/SignupAgreements'
import { Button, ErrorNotice } from '../components/ui'
import { useAuth } from '../context/authState'
import { useToast } from '../context/toastState'
import { PASSWORD_HINT, USERNAME_HINT, validatePassword, validateUsername } from '../utils/credentialRules'
import { EMAIL_HINT, validateEmail } from '../utils/emailRules'
import { logError } from '../utils/logError'
import { isRateLimited, rateLimitMessage } from '../utils/rateLimit'
import useDocumentTitle from '../hooks/useDocumentTitle'

const FIELD = 'mt-2 h-11 w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 text-[15px] text-mb-text placeholder:text-mb-text-2'
const HINT = 'mt-1 text-sm text-mb-text-2'

export default function SignupPage() {
    useDocumentTitle('회원가입')
    const [formData, setFormData] = useState({ username: '', password: '', email: '' })
    const [agreements, setAgreements] = useState(EMPTY_AGREEMENTS)
    const [agreementsTouched, setAgreementsTouched] = useState(false)
    // 입력칸을 한 번 벗어났거나 제출을 시도한 뒤부터 오류를 보여 준다.
    const [touched, setTouched] = useState({ username: false, password: false, email: false })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
    const navigate = useNavigate()
    const { login } = useAuth()
    const toast = useToast()

    const fieldErrors = {
        username: validateUsername(formData.username),
        password: validatePassword(formData.password),
        email: validateEmail(formData.email),
    }
    const shown = {
        username: touched.username ? fieldErrors.username : '',
        password: touched.password ? fieldErrors.password : '',
        email: touched.email ? fieldErrors.email : '',
    }
    const agreementsComplete = Object.values(agreements).every(Boolean)
    const agreementsError = agreementsTouched && !agreementsComplete ? '필수 약관에 모두 동의해 주세요.' : ''

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError('')

        const invalidField = ['username', 'password', 'email'].find((name) => fieldErrors[name])
        if (invalidField || !agreementsComplete) {
            setTouched({ username: true, password: true, email: true })
            setAgreementsTouched(true)
            const firstMissing = Object.keys(agreements).find((key) => !agreements[key])
            document.getElementById(invalidField ? `signup-${invalidField}` : `signup-agree-${firstMissing}`)?.focus()
            return
        }

        const credentials = { username: formData.username, password: formData.password }
        setLoading(true)
        try {
            await api.post('/api/auth/signup', { ...credentials, email: formData.email.trim(), agreements })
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
            const response = await api.post('/api/auth/login', credentials)
            if (response.data?.accessToken && response.data.user) {
                login(response.data)
                toast('인증 메일을 보냈어요. 메일함에서 인증을 마쳐 주세요.')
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
                <p className="mt-3 text-[15px] text-mb-text-2" role="status">같은 아이디와 비밀번호로 로그인할 수 있습니다. 인증 메일도 보냈으니 메일함을 확인해 주세요.</p>
                <Button to="/login" className="mt-5 w-full">로그인 화면으로 이동</Button>
            </AuthCard>
        )
    }

    return (
        <AuthCard
            title="회원가입"
            footer={<>이미 계정이 있나요? <Link to="/login" className="font-semibold text-mb-accent-text hover:underline">로그인</Link></>}
        >
            <SocialLoginButtons redirect="/" />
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

                <label htmlFor="signup-email" className="mt-4 block text-[15px] font-semibold">이메일</label>
                <input
                    id="signup-email"
                    type="email"
                    inputMode="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                    className={FIELD}
                    autoComplete="email"
                    aria-invalid={Boolean(shown.email)}
                    aria-describedby="signup-email-note"
                    required
                />
                {shown.email
                    ? <ErrorNotice id="signup-email-note" className="mt-1">{shown.email}</ErrorNotice>
                    : <p id="signup-email-note" className={HINT}>{EMAIL_HINT} 인증 메일을 보내 드려요.</p>}

                <SignupAgreements
                    value={agreements}
                    onChange={(next) => { setAgreements(next); setAgreementsTouched(true) }}
                    error={agreementsError}
                    noteId="signup-agreements-note"
                />
                <ErrorNotice id="signup-agreements-note" className="mt-1">{agreementsError}</ErrorNotice>

                <ErrorNotice className="mt-3">{error}</ErrorNotice>

                <Button type="submit" loading={loading} className="mt-5 w-full">
                    {loading ? '가입 중' : '회원가입'}
                </Button>
            </form>
        </AuthCard>
    )
}
