import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import ArtistHero from './ArtistHero'

const FANART_THUMB = 'https://assets.fanart.tv/fanart/music/m/artistthumb/a.jpg'
const FANART_BACKGROUND = 'https://assets.fanart.tv/fanart/music/m/artistbackground/b.jpg'
const fanartPhoto = { source: 'FANART', url: FANART_THUMB }
const commonsBanner = {
    source: 'WIKIMEDIA', fileName: 'Live stage.jpg', focusY: 20, author: '이무대', license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0',
}

const bannerImage = (container) => container.querySelector('header > div:first-child img')

describe('ArtistHero', () => {
    it('배경이 있으면 위쪽 띠에 초점 위치를 지켜 그리고 원형 사진을 띠 경계에 걸침', () => {
        const { container } = render(
            <ArtistHero artistName="Frank Ocean" photo={fanartPhoto} banner={commonsBanner} actions={null} />)

        const banner = bannerImage(container)
        expect(banner).toHaveAttribute('alt', '')
        expect(banner.getAttribute('srcset')).toContain('width=1920 1920w')
        expect(banner.style.objectPosition).toBe('50% 20%')
        expect(screen.getByAltText('Frank Ocean 사진')).toHaveAttribute('src', FANART_THUMB)
        expect(screen.getByAltText('Frank Ocean 사진').parentElement.className).toContain('-mt-12')
    })

    it('출처가 섞이면 프로필과 배경 크레딧을 줄로 나눠 표기', () => {
        render(<ArtistHero artistName="Frank Ocean" photo={fanartPhoto} banner={commonsBanner} actions={null} />)

        expect(screen.getByText(/프로필:/)).toHaveTextContent('프로필: fanart.tv')
        expect(screen.getByText(/배경:/)).toHaveTextContent('배경: 이무대 · CC BY 2.0 · Wikimedia Commons')
        expect(screen.getByRole('link', { name: 'CC BY 2.0' }))
            .toHaveAttribute('href', 'https://creativecommons.org/licenses/by/2.0')
    })

    it('모두 Fanart.tv면 크레딧은 한 줄', () => {
        render(<ArtistHero artistName="Frank Ocean" photo={fanartPhoto}
            banner={{ source: 'FANART', url: FANART_BACKGROUND, focusY: 30 }} actions={null} />)

        expect(screen.getByText(/이미지:/)).toHaveTextContent('이미지: fanart.tv')
        expect(screen.getByRole('link', { name: 'fanart.tv' })).toHaveAttribute('href', 'https://fanart.tv')
    })

    it('배경을 불러오지 못하면 빈 띠 없이 기존 머리말로 돌아가고 배경 크레딧도 뺌', () => {
        const { container } = render(
            <ArtistHero artistName="Frank Ocean" photo={fanartPhoto} banner={commonsBanner} actions={null} />)

        fireEvent.error(bannerImage(container))

        expect(container.querySelector('img[srcset]')).toBeNull()
        expect(screen.getByAltText('Frank Ocean 사진').parentElement.className).not.toContain('-mt-12')
        expect(screen.queryByText(/배경:/)).toBeNull()
        expect(screen.getByText(/이미지:/)).toHaveTextContent('이미지: fanart.tv')
    })

    it('불러오는 동안은 배경 띠를 그리지 않고 사진이 실패하면 앨범 커버로 대신', () => {
        const { container, rerender } = render(
            <ArtistHero artistName="Frank Ocean" loading photo={fanartPhoto} banner={commonsBanner} actions={null} />)
        expect(container.querySelector('img[srcset]')).toBeNull()

        rerender(<ArtistHero artistName="Frank Ocean" photo={fanartPhoto} coverUrl="https://example.test/cover.jpg"
            actions={null} />)
        fireEvent.error(screen.getByAltText('Frank Ocean 사진'))

        expect(screen.queryByAltText('Frank Ocean 사진')).toBeNull()
        expect(container.querySelector('img[src="https://example.test/cover.jpg"]')).not.toBeNull()
        expect(screen.queryByText(/이미지:/)).toBeNull()
    })
})
