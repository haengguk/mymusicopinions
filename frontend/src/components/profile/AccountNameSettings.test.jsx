import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../../api/axios'
import { renderWithProviders } from '../../test/render'
import AccountNameSettings from './AccountNameSettings'

vi.mock('../../api/axios', () => ({ default: { get: vi.fn(), put: vi.fn() } }))

const me = { id: 1, username: 'wave_fan' }

describe('AccountNameSettings', () => {
    beforeEach(() => {
        api.get.mockReset()
        api.put.mockReset()
        api.get.mockResolvedValue({ data: { available: true, reason: null, message: null } })
    })

    it('아이디가 사용자 이름과 같으면 드러나 있다고 알림', () => {
        renderWithProviders(
            <AccountNameSettings username="wave_fan" loginId="wave_fan" usernameChangeableAt={null} onChanged={vi.fn()} />,
            { user: me },
        )

        expect(screen.getByText('@wave_fan')).toBeInTheDocument()
        expect(screen.getByText(/아이디가 다른 사람에게 보여요/)).toBeInTheDocument()
    })

    it('소셜 전용 계정은 아이디가 없다고 보여 줌', () => {
        renderWithProviders(
            <AccountNameSettings username="파도" loginId={null} usernameChangeableAt={null} onChanged={vi.fn()} />,
            { user: me },
        )

        expect(screen.getByText('소셜 로그인 전용 계정이라 아이디가 없어요.')).toBeInTheDocument()
        expect(screen.queryByText(/아이디가 다른 사람에게 보여요/)).not.toBeInTheDocument()
    })

    it('바꾸면 서버 값으로 화면과 상단 메뉴를 함께 갱신', async () => {
        const updated = { username: '새파도', usernameChangeableAt: '2026-12-18T10:00:00' }
        api.put.mockResolvedValue({ data: updated })
        const onChanged = vi.fn()
        const { events, auth } = renderWithProviders(
            <AccountNameSettings username="wave_fan" loginId="wave_fan" usernameChangeableAt={null} onChanged={onChanged} />,
            { user: me },
        )

        await events.click(screen.getByRole('button', { name: '사용자 이름 변경' }))
        const field = screen.getByLabelText('새 사용자 이름')
        expect(field).toHaveFocus()
        await events.clear(field)
        await events.type(field, '새파도')
        expect(await screen.findByText('사용할 수 있는 이름이에요.')).toBeInTheDocument()
        await events.click(screen.getByRole('button', { name: '사용자 이름 바꾸기' }))

        expect(api.put).toHaveBeenCalledWith('/api/users/me/username', { username: '새파도' })
        await vi.waitFor(() => expect(onChanged).toHaveBeenCalledWith(updated))
        expect(auth.updateUser).toHaveBeenCalledWith({ username: '새파도' })
    })

    it('지금 이름 그대로는 보내지 않음', async () => {
        const { events } = renderWithProviders(
            <AccountNameSettings username="wave_fan" loginId="wave_fan" usernameChangeableAt={null} onChanged={vi.fn()} />,
            { user: me },
        )

        await events.click(screen.getByRole('button', { name: '사용자 이름 변경' }))
        await events.click(screen.getByRole('button', { name: '사용자 이름 바꾸기' }))

        expect(api.put).not.toHaveBeenCalled()
        expect(screen.getByText('지금 쓰고 있는 사용자 이름이에요.')).toBeInTheDocument()
    })

    it('변경 간격이 지나기 전에는 버튼을 막고 다시 바꿀 수 있는 때를 알림', () => {
        renderWithProviders(
            <AccountNameSettings username="wave_fan" loginId="wave_fan" usernameChangeableAt="2999-01-02T03:04:00" onChanged={vi.fn()} />,
            { user: me },
        )

        expect(screen.getByRole('button', { name: '사용자 이름 변경' })).toBeDisabled()
        expect(screen.getByText(/2999\.01\.02 03:04부터 다시 바꿀 수 있어요/)).toBeInTheDocument()
    })
})
