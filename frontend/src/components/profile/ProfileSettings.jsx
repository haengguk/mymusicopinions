import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import { useAuth } from '../../context/authState'
import { useToast } from '../../context/toastState'
import { Button, Card, ErrorNotice, FIELD_CLASS } from '../ui'
import {
    LOGIN_ID_HINT,
    PASSWORD_HINT,
    normalizeLoginId,
    validateLoginId,
    validatePassword,
} from '../../utils/credentialRules'
import { logError } from '../../utils/logError'
import AccountNameSettings from './AccountNameSettings'
import EmailSettings from './EmailSettings'
import IdentitySettings from './IdentitySettings'
import LogoutEverywhereDialog from './LogoutEverywhereDialog'

const FIELD = `mt-2 h-11 ${FIELD_CLASS}`

export default function ProfileSettings({
    bio: savedBio,
    username,
    loginId,
    usernameChangeableAt,
    email,
    emailVerified,
    hasPassword,
    linkedProviders,
    onSaved,
    onUsernameChanged,
    onEmailChanged,
    onAccountChanged,
}) {
    const navigate = useNavigate()
    const { logout, logoutEverywhere } = useAuth()
    const toast = useToast()

    const [bio, setBio] = useState(savedBio)
    const [currentPassword, setCurrentPassword] = useState('')
    const [password, setPassword] = useState('')
    const [passwordConfirm, setPasswordConfirm] = useState('')
    const [newLoginId, setNewLoginId] = useState('')
    const [saving, setSaving] = useState(false)
    const [message, setMessage] = useState({ type: '', text: '' })

    const [logoutAllOpen, setLogoutAllOpen] = useState(false)
    // 소셜 전용 계정은 비밀번호를 처음 설정할 때 로그인에 쓸 아이디도 함께 정함
    const needsLoginId = !hasPassword && !loginId

    const [withdrawOpen, setWithdrawOpen] = useState(false)
    const [withdrawPassword, setWithdrawPassword] = useState('')
    const [withdrawError, setWithdrawError] = useState('')
    const [withdrawing, setWithdrawing] = useState(false)

    const handleUpdate = async (event) => {
        event.preventDefault()
        setMessage({ type: '', text: '' })

        if (password && password !== passwordConfirm) {
            setMessage({ type: 'error', text: '새 비밀번호가 서로 일치하지 않습니다.' })
            return
        }
        if (password && hasPassword && !currentPassword) {
            setMessage({ type: 'error', text: '현재 비밀번호를 입력해 주세요.' })
            return
        }
        const passwordError = password ? validatePassword(password) : ''
        if (passwordError) {
            setMessage({ type: 'error', text: passwordError })
            return
        }
        const loginIdError = password && needsLoginId ? validateLoginId(newLoginId) : ''
        if (loginIdError) {
            setMessage({ type: 'error', text: loginIdError })
            document.getElementById('profile-login-id')?.focus()
            return
        }

        setSaving(true)
        try {
            const response = await api.put('/api/users/me', {
                bio: bio.trim(),
                currentPassword: password && hasPassword ? currentPassword : undefined,
                password: password || undefined,
                loginId: password && needsLoginId ? newLoginId : undefined,
            })
            const nextBio = response.data.bio || ''
            setBio(nextBio)
            onSaved(nextBio)
            setCurrentPassword('')
            setPassword('')
            setPasswordConfirm('')
            setNewLoginId('')

            // 비밀번호를 바꾸거나 처음 설정하면 서버가 이 기기를 포함한 모든 로그인 유지를 끊으므로 다시 로그인.
            // 로그인 화면 이동은 보호 라우트가 맡고, 사유만 넘김
            if (password) {
                logout(hasPassword ? 'passwordChanged' : 'passwordSet')
                return
            }
            toast('프로필을 저장했습니다')
        } catch (error) {
            logError('프로필 수정에 실패했습니다.', error)
            setMessage({ type: 'error', text: error.response?.data?.message || '프로필을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.' })
        } finally {
            setSaving(false)
        }
    }

    const closeWithdraw = () => {
        setWithdrawOpen(false)
        setWithdrawPassword('')
        setWithdrawError('')
    }

    const handleWithdraw = async (event) => {
        event.preventDefault()
        if (hasPassword && !withdrawPassword) {
            setWithdrawError('현재 비밀번호를 입력해 주세요.')
            return
        }

        setWithdrawing(true)
        setWithdrawError('')
        try {
            await api.post('/api/users/me/withdrawal', hasPassword ? { currentPassword: withdrawPassword } : {})
            logout()
            navigate('/', { replace: true })
        } catch (error) {
            logError('회원 탈퇴에 실패했습니다.', error)
            setWithdrawError(error.response?.data?.message || '회원 탈퇴를 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.')
            setWithdrawing(false)
        }
    }

    return (
        <div className="space-y-6">
            <AccountNameSettings
                username={username}
                loginId={loginId}
                usernameChangeableAt={usernameChangeableAt}
                onChanged={onUsernameChanged}
            />

            <form onSubmit={handleUpdate} className="rounded-lg bg-mb-surface p-5">
                <h2 className="text-xl font-semibold">기본 정보</h2>

                <label htmlFor="profile-bio" className="mt-4 block text-title font-semibold">소개</label>
                <textarea
                    id="profile-bio"
                    value={bio}
                    onChange={(event) => setBio(event.target.value)}
                    maxLength={200}
                    className={`mt-2 h-28 resize-none ${FIELD_CLASS} py-2 leading-relaxed`}
                    placeholder="나를 표현하는 소개를 입력하세요."
                />
                <p className="mt-1 text-right text-sm text-mb-text-2">{bio.length}/200</p>

                <fieldset className="mt-4">
                    <legend className="text-title font-semibold">{hasPassword ? '비밀번호 변경' : '비밀번호 설정'}</legend>
                    <p className="mt-1 text-sm text-mb-text-2">
                        {hasPassword
                            ? '바꿀 때만 입력하세요. 바꾸면 모든 기기에서 로그아웃돼요.'
                            : needsLoginId
                                ? '로그인에 쓸 아이디와 비밀번호를 정하면 소셜 계정 없이도 로그인할 수 있어요. 설정하면 모든 기기에서 로그아웃돼요.'
                                : '설정하면 아이디와 비밀번호로도 로그인할 수 있어요. 설정하면 모든 기기에서 로그아웃돼요.'}
                    </p>
                    {needsLoginId && (
                        <>
                            <label htmlFor="profile-login-id" className="mt-3 block text-sm text-mb-text-2">아이디</label>
                            <input
                                id="profile-login-id"
                                type="text"
                                value={newLoginId}
                                onChange={(event) => setNewLoginId(normalizeLoginId(event.target.value))}
                                className={FIELD}
                                autoComplete="username"
                                autoCapitalize="none"
                                spellCheck={false}
                                aria-describedby="profile-login-id-hint"
                            />
                            <p id="profile-login-id-hint" className="mt-1 text-sm text-mb-text-2">
                                다른 사람에게 보이지 않고 나중에 바꿀 수 없어요. {LOGIN_ID_HINT}
                            </p>
                        </>
                    )}
                    {hasPassword && (
                        <>
                            <label htmlFor="profile-current-password" className="mt-3 block text-sm text-mb-text-2">현재 비밀번호</label>
                            <input
                                id="profile-current-password"
                                type="password"
                                value={currentPassword}
                                onChange={(event) => setCurrentPassword(event.target.value)}
                                className={FIELD}
                                autoComplete="current-password"
                            />
                        </>
                    )}
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <div>
                            <label htmlFor="profile-new-password" className="block text-sm text-mb-text-2">새 비밀번호</label>
                            <input
                                id="profile-new-password"
                                type="password"
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                className={FIELD}
                                autoComplete="new-password"
                                aria-describedby="profile-new-password-hint"
                            />
                            <p id="profile-new-password-hint" className="mt-1 text-sm text-mb-text-2">{PASSWORD_HINT}</p>
                        </div>
                        <div>
                            <label htmlFor="profile-confirm-password" className="block text-sm text-mb-text-2">새 비밀번호 확인</label>
                            <input
                                id="profile-confirm-password"
                                type="password"
                                value={passwordConfirm}
                                onChange={(event) => setPasswordConfirm(event.target.value)}
                                className={FIELD}
                                autoComplete="new-password"
                            />
                        </div>
                    </div>
                </fieldset>

                {message.type === 'error' && <ErrorNotice className="mt-3">{message.text}</ErrorNotice>}

                <div className="mt-4 flex justify-end">
                    <Button type="submit" loading={saving}>{saving ? '저장 중' : '변경 저장'}</Button>
                </div>
            </form>

            <IdentitySettings linked={linkedProviders} hasPassword={hasPassword} onChanged={onAccountChanged} />

            <EmailSettings email={email} verified={emailVerified} onChanged={onEmailChanged} />

            <Card className="p-5">
                <h2 className="text-xl font-semibold">로그인 유지</h2>
                <p className="mt-2 text-sm leading-relaxed text-mb-text-2">
                    이 기기는 로그인한 채로 최대 30일 유지됩니다. 공용 기기에서 로그인했거나 기기를 잃어버렸다면
                    모든 기기에서 로그아웃해 로그인 유지를 끊을 수 있어요.
                </p>
                <Button variant="secondary" className="mt-4" onClick={() => setLogoutAllOpen(true)}>모든 기기에서 로그아웃</Button>
            </Card>

            <Card className="p-5">
                <h2 className="text-xl font-semibold text-mb-danger">회원 탈퇴</h2>
                <p className="mt-2 text-sm leading-relaxed text-mb-text-2">
                    탈퇴하면 좋아요와 들은 기록, 나중에 듣기가 삭제되고 같은 계정으로 다시 로그인할 수 없습니다.
                    작성한 리뷰, 게시글, 댓글은 &apos;탈퇴한 사용자&apos;로 표시되어 남습니다.
                </p>

                {withdrawOpen ? (
                    <form onSubmit={handleWithdraw} className="mt-4">
                        {hasPassword ? (
                            <>
                                <label htmlFor="withdraw-password" className="block text-title font-semibold">현재 비밀번호</label>
                                <input
                                    id="withdraw-password"
                                    type="password"
                                    autoFocus
                                    value={withdrawPassword}
                                    onChange={(event) => setWithdrawPassword(event.target.value)}
                                    className={FIELD}
                                    autoComplete="current-password"
                                />
                            </>
                        ) : (
                            <p className="text-title font-semibold">비밀번호 없이 소셜 계정으로 가입한 계정이에요. 탈퇴하면 되돌릴 수 없어요.</p>
                        )}
                        <ErrorNotice className="mt-3">{withdrawError}</ErrorNotice>
                        <div className="mt-4 flex justify-end gap-2">
                            <Button variant="secondary" onClick={closeWithdraw} disabled={withdrawing}>취소</Button>
                            <Button type="submit" variant="danger" loading={withdrawing}>
                                {withdrawing ? '처리 중' : '회원 탈퇴'}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <Button variant="danger" className="mt-4" onClick={() => setWithdrawOpen(true)}>회원 탈퇴</Button>
                )}
            </Card>

            {logoutAllOpen && (
                <LogoutEverywhereDialog
                    onCancel={() => setLogoutAllOpen(false)}
                    onConfirm={logoutEverywhere}
                />
            )}
        </div>
    )
}
