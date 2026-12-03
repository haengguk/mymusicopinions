import { useState } from 'react'
import api from '../../api/axios'
import { useAuth } from '../../context/authState'
import { useToast } from '../../context/toastState'
import useUsernameAvailability from '../../hooks/useUsernameAvailability'
import { USERNAME_HINT, validateUsername } from '../../utils/credentialRules'
import { formatDateTime } from '../../utils/formatDate'
import { logError } from '../../utils/logError'
import { isRateLimited, rateLimitMessage } from '../../utils/rateLimit'
import UsernameField from '../auth/UsernameField'
import { Button, Card } from '../ui'

const LABEL = 'text-sm text-mb-text-2'
const VALUE = 'mt-1 text-title font-semibold text-mb-text [overflow-wrap:anywhere]'

// 공개 사용자 이름 변경과 로그인 아이디 확인. 아이디는 v1에서 바꿀 수 없어 읽기만 함
export default function AccountNameSettings({ username, loginId, usernameChangeableAt, onChanged }) {
    const { updateUser } = useAuth()
    const toast = useToast()
    const [editing, setEditing] = useState(false)
    const [draft, setDraft] = useState('')
    const [touched, setTouched] = useState(false)
    const [error, setError] = useState('')
    const [saving, setSaving] = useState(false)
    const availability = useUsernameAvailability(draft, { skip: !editing || draft === username })

    const changeableAt = usernameChangeableAt ? new Date(usernameChangeableAt) : null
    const locked = Boolean(changeableAt && changeableAt.getTime() > Date.now())
    const loginIdShown = Boolean(loginId) && loginId.toLowerCase() === username.toLowerCase()

    const open = () => {
        setDraft(username)
        setTouched(false)
        setError('')
        setEditing(true)
    }

    const close = () => {
        setEditing(false)
        setError('')
    }

    const submit = async (event) => {
        event.preventDefault()
        setTouched(true)
        const formatError = validateUsername(draft)
            || (draft === username ? '지금 쓰고 있는 사용자 이름이에요.' : '')
            || (availability.status === 'unavailable' ? availability.message : '')
        if (formatError) {
            setError(formatError)
            document.getElementById('profile-username')?.focus()
            return
        }

        setSaving(true)
        setError('')
        try {
            const response = await api.put('/api/users/me/username', { username: draft })
            onChanged(response.data)
            updateUser({ username: response.data.username })
            setEditing(false)
            toast('사용자 이름을 바꿨어요')
        } catch (err) {
            logError('사용자 이름을 바꾸지 못했습니다.', err)
            setError(isRateLimited(err)
                ? rateLimitMessage(err, '사용자 이름 변경')
                : err.response?.data?.message || '사용자 이름을 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요.')
            document.getElementById('profile-username')?.focus()
        } finally {
            setSaving(false)
        }
    }

    return (
        <Card className="p-5">
            <h2 className="text-xl font-semibold">사용자 이름과 아이디</h2>
            <p className="mt-2 text-sm leading-relaxed text-mb-text-2">
                사용자 이름은 리뷰·댓글·프로필에 @와 함께 보이고, 아이디는 로그인할 때만 써요.
            </p>

            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                    <dt className={LABEL}>사용자 이름</dt>
                    <dd className={VALUE}>@{username}</dd>
                </div>
                <div className="min-w-0">
                    <dt className={LABEL}>아이디</dt>
                    {loginId
                        ? <dd className={VALUE}>{loginId}</dd>
                        : <dd className="mt-1 text-body text-mb-text-2">소셜 로그인 전용 계정이라 아이디가 없어요.</dd>}
                </div>
            </dl>

            {loginIdShown && (
                <p className="mt-3 text-sm leading-relaxed text-mb-text-2">
                    지금은 아이디와 사용자 이름이 같아 아이디가 다른 사람에게 보여요. 사용자 이름을 바꾸면 아이디가 드러나지 않아요.
                </p>
            )}

            {editing ? (
                <form onSubmit={submit} className="mt-4" noValidate>
                    <UsernameField
                        id="profile-username"
                        label="새 사용자 이름"
                        value={draft}
                        onChange={(value) => {
                            setDraft(value)
                            setError('')
                        }}
                        onBlur={() => setTouched(true)}
                        error={error || (touched ? validateUsername(draft) : '')}
                        availability={availability}
                        hint={`바꾸면 14일 동안 다시 바꿀 수 없어요. ${USERNAME_HINT}`}
                        autoFocus
                    />
                    <div className="mt-4 flex justify-end gap-2">
                        <Button variant="secondary" onClick={close} disabled={saving}>취소</Button>
                        <Button type="submit" loading={saving}>{saving ? '바꾸는 중' : '사용자 이름 바꾸기'}</Button>
                    </div>
                </form>
            ) : (
                <div className="mt-4">
                    <Button id="profile-username-edit" variant="secondary" onClick={open} disabled={locked}>
                        사용자 이름 변경
                    </Button>
                    {locked && (
                        <p className="mt-2 text-sm text-mb-text-2">
                            {formatDateTime(usernameChangeableAt)}부터 다시 바꿀 수 있어요. 사용자 이름은 14일에 한 번 바꿀 수 있어요.
                        </p>
                    )}
                </div>
            )}
        </Card>
    )
}
