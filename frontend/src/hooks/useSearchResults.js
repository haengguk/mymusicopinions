import { useEffect, useState } from 'react'
import api from '../api/axios'
import { logError } from '../utils/logError'

const DEBOUNCE_MS = 250
const ITUNES_MIN_LENGTH = 2
const MAX_SONGS = 6
const MAX_ARTISTS = 3
const INTERNAL_SIZE = 5
const MAX_ALBUMS = 5
const EMPTY = { query: '', albums: [], songs: [], artists: [], error: false }

// 같은 검색어는 세션 동안 다시 요청하지 않는다. 오류는 저장하지 않는다.
const cache = new Map()

const fromInternal = (song) => ({
    key: `s${song.id}`,
    itunesId: song.itunesTrackId ? String(song.itunesTrackId) : null,
    to: `/songs/${song.itunesTrackId || song.id}`,
    cover: song.imageUrl,
    title: song.title,
    artist: song.artist,
})

const fromItunes = (track) => {
    const itunesId = String(track.itunesTrackId || track.trackId)
    return {
        key: `t${track.trackId}`,
        itunesId,
        to: `/songs/${itunesId}`,
        state: { track },
        cover: track.artworkUrl100,
        title: track.trackName,
        artist: track.artistName,
    }
}

const fromAlbum = (album) => {
    const year = album.releaseDate ? new Date(album.releaseDate).getFullYear() : null
    return {
        key: `c${album.collectionId}`,
        itunesId: String(album.collectionId),
        to: `/albums/${album.collectionId}`,
        cover: album.artworkUrl100,
        title: album.collectionName,
        sub: [album.artistName, year].filter(Boolean).join(' · '),
    }
}

// 내부 DB 곡을 앞에 두고, 같은 iTunes ID의 곡은 하나만 남긴다.
function merge(query, internal, itunes, albums) {
    const own = internal.map(fromInternal)
    const known = new Set(own.map((song) => song.itunesId).filter(Boolean))
    const merged = [...own, ...itunes.map(fromItunes).filter((song) => !known.has(song.itunesId))]
    const artists = [...new Set(merged.map((song) => song.artist).filter(Boolean))].slice(0, MAX_ARTISTS)
    return {
        query,
        albums: albums.filter((album) => album.collectionId).map(fromAlbum).slice(0, MAX_ALBUMS),
        songs: merged.slice(0, MAX_SONGS),
        artists,
        error: false,
    }
}

// rawQuery를 250ms 늦춰 요청한다. stale은 화면의 결과가 현재 입력보다 이전 것이라는 뜻이다.
export function useSearchResults(rawQuery) {
    const trimmed = rawQuery.trim()
    const [debounced, setDebounced] = useState('')
    const [fetched, setFetched] = useState(EMPTY)

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(trimmed), DEBOUNCE_MS)
        return () => clearTimeout(timer)
    }, [trimmed])

    // 이미 받은 검색어는 기다리지 않고 바로 쓴다.
    const query = trimmed && cache.has(trimmed) ? trimmed : debounced

    useEffect(() => {
        if (!query || cache.has(query)) return undefined
        const controller = new AbortController()
        const { signal } = controller
        const internal = api.get('/api/songs/search', { params: { title: query, size: INTERNAL_SIZE }, signal })
            .then((response) => response.data.content ?? [])
        const itunes = query.length >= ITUNES_MIN_LENGTH
            ? api.get('/api/music/search', { params: { term: query, type: 'song' }, signal })
                .then((response) => (Array.isArray(response.data) ? response.data : []))
            : Promise.resolve([])

        const albums = query.length >= ITUNES_MIN_LENGTH
            ? api.get('/api/music/search', { params: { term: query, type: 'album' }, signal })
                .then((response) => (Array.isArray(response.data) ? response.data : []))
            : Promise.resolve([])

        Promise.allSettled([internal, itunes, albums]).then(([internalResult, itunesResult, albumResult]) => {
            if (signal.aborted) return
            const failed = [internalResult, itunesResult, albumResult].filter((result) => result.status === 'rejected')
            failed.forEach((result) => logError(`Palette search failed: ${query}`, result.reason))
            if (failed.length === 3) {
                setFetched({ ...EMPTY, query, error: true })
                return
            }
            const result = merge(
                query,
                internalResult.status === 'fulfilled' ? internalResult.value : [],
                itunesResult.status === 'fulfilled' ? itunesResult.value : [],
                albumResult.status === 'fulfilled' ? albumResult.value : [],
            )
            cache.set(query, result)
            setFetched(result)
        })

        return () => controller.abort()
    }, [query])

    const data = cache.get(query) ?? fetched
    return { ...data, stale: Boolean(trimmed) && data.query !== trimmed }
}
