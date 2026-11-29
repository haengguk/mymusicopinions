import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import AuthCard from '../components/auth/AuthCard'
import { Button, ErrorNotice } from '../components/ui'

const FIELD = 'mt-2 h-11 w-full rounded-lg border border-mb-input-border bg-mb-surface px-3 text-[15px] text-mb-text placeholder:text-mb-text-2'

export default function SignupPage() {
    const [formData, setFormData] = useState({ username: '', password: '' })
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        setError('')

        try {
            await api.post('/api/auth/signup', formData)
            setSuccess(true)
        } catch (err) {
            console.error(err)
            setError(err.response?.data?.message || '회원가입하지 못했습니다. 잠시 후 다시 시도해 주세요.')
        } finally {
            setLoading(false)
        }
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
            <form onSubmit={handleSubmit} className="mt-5">
                <label htmlFor="signup-username" className="block text-[15px] font-semibold">아이디</label>
                <input
                    id="signup-username"
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    className={FIELD}
                    autoComplete="username"
                    required
                />

                <label htmlFor="signup-password" className="mt-4 block text-[15px] font-semibold">비밀번호</label>
                <input
                    id="signup-password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className={FIELD}
                    autoComplete="new-password"
                    required
                />

                <ErrorNotice className="mt-3">{error}</ErrorNotice>

                <Button type="submit" loading={loading} className="mt-5 w-full">
                    {loading ? '가입 중' : '회원가입'}
                </Button>
            </form>
        </AuthCard>
    )
}
