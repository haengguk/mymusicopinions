import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import AuthCard from '../components/auth/AuthCard'
import { EMPTY_AGREEMENTS } from '../components/auth/agreementItems'
import { ProviderMark } from '../components/auth/SocialMarks'
import SignupAgreements from '../components/auth/SignupAgreements'
import { Button, ErrorNotice } from '../components/ui'
import { useAuth } from '../context/authState'
import { useToast } from '../context/toastState'
import useDocumentTitle from '../hooks/useDocumentTitle'
import useNoIndex from '../hooks/useNoIndex'
import { USERNAME_HINT, validateUsername } from '../utils/credentialRules'
import { logError } from '../utils/logError'
import { isRateLimited, rateLimitMessage } from '../utils/rateLimit'
import { providerLabel } from '../utils/socialLogin'

const FIELD = 'mt-2 h-11 w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 text-[15px] text-mb-text placeholder:text-mb-text-2'
const HINT = 'mt-1 text-sm text-mb-text-2'

// 소셜 계정으로 처음 온 사람이 아이디와 약관 동의만 마치는 화면. 제공자 정보는 서버가 서명한 쿠키에 있고 여기서는 읽어 보여 줄 뿐
export default function SocialSignupPage() {
    useDocumentTitle('소셜 계정으로 가입')
    useNoIndex()
    const navigate = useNavigate()
    const { login } = useAuth()
    const toast = useToast()

    // loading | ready | expired | error
    const [phase, setPhase] = useState('loading')
    const [pending, setPending] = useState(null)
    const [username, setUsername] = useState('')
    const [usernameTouched, setUsernameTouched] = useState(false)
    const [agreements, setAgreements] = useState(EMPTY_AGREEMENTS)
    const [agreementsTouched, setAgreementsTouched] = useState(false)
    const [error, setError] = useState('')
    const [submitting, setSubmitting] = useState(false)

    const fetchPending = () => {
        api.get('/api/auth/social/pending')
            .then((response) => {
                setPending(response.data)
                setUsername(response.data.suggestedUsername || '')
                setPhase('ready')
            })
            .catch((err) => {
                logError('소셜 가입 정보를 불러오지 못했습니다.', err)
                setPhase(err.response?.status === 404 ? 'expired' : 'error')
            })
    }

    useEffect(() => {
        fetchPending()
    }, [])

    const retryPending = () => {
        setPhase('loading')
        fetchPending()
    }

    const usernameError = validateUsername(username)
    const shownUsernameError = usernameTouched ? usernameError : ''
    const agreementsComplete = Object.values(agreements).every(Boolean)
    const agreementsError = agreementsTouched && !agreementsComplete ? '필수 약관에 모두 동의해 주세요.' : ''

    const handleSubmit = async (event) => {
        event.preventDefault()
        setError('')

        if (usernameError || !agreementsComplete) {
            setUsernameTouched(true)
            setAgreementsTouched(true)
            const firstMissing = Object.keys(agreements).find((key) => !agreements[key])
            document.getElementById(usernameError ? 'social-signup-username' : `signup-agree-${firstMissing}`)?.focus()
            return
        }

        setSubmitting(true)
        try {
            const response = await api.post('/api/auth/social/signup', { username, agreements })
            const auth = response.data
            login(auth)
            if (auth.user?.email && !auth.user.emailVerified) {
                toast('인증 메일을 보냈어요. 메일함에서 인증을 마쳐 주세요.')
            }
            navigate('/welcome/1', { replace: true })
        } catch (err) {
            logError('소셜 가입에 실패했습니다.', err)
            if (err.response?.status === 404) {
                setPhase('expired')
            } else {
                setError(
                    isRateLimited(err)
                        ? rateLimitMessage(err, '가입')
                        : err.response?.data?.message || '가입하지 못했습니다. 잠시 후 다시 시도해 주세요.',
                )
                setSubmitting(false)
            }
        }
    }

    if (phase === 'loading') {
        return (
            <AuthCard title="가입 정보를 확인하고 있어요">
                <p role="status" className="mt-3 text-[15px] text-mb-text-2">잠시만 기다려 주세요.</p>
            </AuthCard>
        )
    }

    if (phase === 'expired') {
        return (
            <AuthCard title="가입 시간이 지났어요">
                <p className="mt-3 text-[15px] leading-relaxed text-mb-text-2">
                    소셜 계정 확인 뒤 10분 안에 가입을 마쳐야 해요. 로그인 화면에서 다시 시도해 주세요.
                </p>
                <Button to="/login" className="mt-5 w-full">로그인 화면으로 이동</Button>
            </AuthCard>
        )
    }

    if (phase === 'error') {
        return (
            <AuthCard title="가입 정보를 불러오지 못했어요">
                <p className="mt-3 text-[15px] leading-relaxed text-mb-text-2">네트워크 상태를 확인하고 다시 시도해 주세요.</p>
                <Button className="mt-5 w-full" onClick={retryPending}>다시 시도</Button>
            </AuthCard>
        )
    }

    const label = providerLabel(pending.provider)

    return (
        <AuthCard
            title={`${label} 계정으로 가입`}
            footer={<>다른 방법으로 계속하려면 <Link to="/login" className="font-semibold text-mb-accent-text hover:underline">로그인 화면으로</Link></>}
        >
            <p className="mt-3 flex items-center gap-2 text-[15px] text-mb-text-2">
                <ProviderMark provider={pending.provider} size={20} />
                {label} 계정 확인을 마쳤어요. 사용할 아이디만 정하면 가입이 끝나요.
            </p>

            <form onSubmit={handleSubmit} className="mt-5" noValidate>
                {pending.email && (
                    <>
                        <p className="text-[15px] font-semibold">이메일</p>
                        <p className="mt-2 text-[15px] text-mb-text [overflow-wrap:anywhere]">{pending.email}</p>
                        <p className={HINT}>{label}에서 받은 주소예요. 다른 이용자에게 보이지 않아요.</p>
                    </>
                )}

                <label htmlFor="social-signup-username" className={`block text-[15px] font-semibold ${pending.email ? 'mt-4' : ''}`}>아이디</label>
                <input
                    id="social-signup-username"
                    type="text"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    onBlur={() => setUsernameTouched(true)}
                    className={FIELD}
                    autoComplete="username"
                    aria-invalid={Boolean(shownUsernameError)}
                    aria-describedby="social-signup-username-note"
                    required
                />
                {shownUsernameError
                    ? <ErrorNotice id="social-signup-username-note" className="mt-1">{shownUsernameError}</ErrorNotice>
                    : <p id="social-signup-username-note" className={HINT}>{USERNAME_HINT}</p>}

                <SignupAgreements
                    value={agreements}
                    onChange={(next) => { setAgreements(next); setAgreementsTouched(true) }}
                    error={agreementsError}
                    noteId="social-signup-agreements-note"
                />
                <ErrorNotice id="social-signup-agreements-note" className="mt-1">{agreementsError}</ErrorNotice>

                <ErrorNotice className="mt-3">{error}</ErrorNotice>

                <Button type="submit" loading={submitting} className="mt-5 w-full">
                    {submitting ? '가입 중' : '가입하기'}
                </Button>
            </form>
        </AuthCard>
    )
}
