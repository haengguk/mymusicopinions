import { useEffect, useState } from 'react'
import api from '../api/axios'
import { logError } from '../utils/logError'
import { songKey } from '../utils/songIdentity'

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
    reviewCount: song.reviewCount ?? 0,
    raw: song,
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
        raw: track,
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
        raw: album,
    }
}

// 같은 곡이면 리뷰가 많은 쪽을 처음 나온 자리에 남김. 제목을 알 수 없는 곡은 묶지 않음
function dedupeSongs(songs) {
    const byKey = new Map()
    const result = []
    for (const song of songs) {
        const key = songKey(song.title, song.artist)
        if (key === null) {
            result.push(song)
            continue
        }
        const index = byKey.get(key)
        if (index === undefined) {
            byKey.set(key, result.length)
            result.push(song)
        } else if ((song.reviewCount ?? 0) > (result[index].reviewCount ?? 0)) {
            result[index] = song
        }
    }
    return result
}

// 리뷰가 쌓인 내부 DB 곡을 앞에 둠. iTunes 곡은 같은 ID이거나 제목·아티스트가 같은 내부 곡이 있으면 제외
function merge(query, internal, itunes, albums) {
    const own = dedupeSongs(internal.map(fromInternal))
    const knownIds = new Set(own.map((song) => song.itunesId).filter(Boolean))
    const knownKeys = new Set(own.map((song) => songKey(song.title, song.artist)).filter(Boolean))
    const fresh = itunes.map(fromItunes).filter((song) =>
        !knownIds.has(song.itunesId) && !knownKeys.has(songKey(song.title, song.artist)))
    const merged = [...own, ...fresh]
    const artists = [...new Set(merged.slice(0, MAX_SONGS).map((song) => song.artist).filter(Boolean))].slice(0, MAX_ARTISTS)
    return {
        query,
        albums: albums.filter((album) => album.collectionId).map(fromAlbum),
        songs: merged,
        artists,
        error: false,
    }
}

// rawQuery를 250ms 늦춰 요청한다. stale은 화면의 결과가 현재 입력보다 이전 것이라는 뜻이다.
// 더 보기 때 다시 요청하지 않도록 캐시에는 받은 결과를 모두 두고 개수 제한은 돌려줄 때 적용
export function useSearchResults(rawQuery, { albumLimit = MAX_ALBUMS, songLimit = MAX_SONGS } = {}) {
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
        // 검색 창마다 자체 로딩 표시가 있어 화면 로딩 표시(background)에서 제외
        const controller = new AbortController()
        const { signal } = controller
        const internal = api.get('/api/songs/search', { params: { title: query, size: INTERNAL_SIZE }, signal, background: true })
            .then((response) => response.data.content ?? [])
        const itunes = query.length >= ITUNES_MIN_LENGTH
            ? api.get('/api/music/search', { params: { term: query, type: 'song' }, signal, background: true })
                .then((response) => (Array.isArray(response.data) ? response.data : []))
            : Promise.resolve([])

        const albums = query.length >= ITUNES_MIN_LENGTH
            ? api.get('/api/music/search', { params: { term: query, type: 'album' }, signal, background: true })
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
    return {
        ...data,
        albums: data.albums.slice(0, albumLimit),
        songs: data.songs.slice(0, songLimit),
        moreAlbums: data.albums.length > albumLimit,
        moreSongs: data.songs.length > songLimit,
        stale: Boolean(trimmed) && data.query !== trimmed,
    }
}
