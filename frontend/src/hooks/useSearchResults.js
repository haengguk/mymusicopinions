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
const EMPTY = { query: '', albums: [], songs: [], artists: [], people: [], lists: [], error: false, peopleError: false, listsError: false }

// 같은 검색어는 세션 동안 다시 요청하지 않는다. 일부라도 실패한 결과는 저장하지 않아 다시 입력하면 재요청.
// 회원·리스트를 함께 찾은 결과는 음악만 찾은 결과와 따로 저장
const cache = new Map()
const cacheKey = (query, people, lists) => `${people}:${lists}:${query}`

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
function merge(query, internal, itunes, albums, people, lists) {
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
        people,
        lists,
        error: false,
    }
}

// rawQuery를 250ms 늦춰 요청한다. stale은 화면의 결과가 현재 입력보다 이전 것이라는 뜻이다.
// 더 보기 때 다시 요청하지 않도록 캐시에는 받은 결과를 모두 두고 개수 제한은 돌려줄 때 적용.
// people·lists는 받아 올 회원·리스트 수. 검색 팔레트처럼 함께 찾는 곳에서만 0보다 크게 줌. 한쪽 검색이 실패하면 그 묶음만 비움
export function useSearchResults(rawQuery, { albumLimit = MAX_ALBUMS, songLimit = MAX_SONGS, people = 0, lists = 0 } = {}) {
    const trimmed = rawQuery.trim()
    const [debounced, setDebounced] = useState('')
    const [fetched, setFetched] = useState(EMPTY)

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(trimmed), DEBOUNCE_MS)
        return () => clearTimeout(timer)
    }, [trimmed])

    // 이미 받은 검색어는 기다리지 않고 바로 쓴다.
    const query = trimmed && cache.has(cacheKey(trimmed, people, lists)) ? trimmed : debounced
    const key = cacheKey(query, people, lists)

    useEffect(() => {
        if (!query || cache.has(key)) return undefined
        // 검색 창마다 자체 로딩 표시가 있어 화면 로딩 표시(background)에서 제외
        const controller = new AbortController()
        const { signal } = controller
        const internal = api.get('/api/songs/search', { params: { title: query, size: INTERNAL_SIZE }, signal, background: true })
            .then((response) => response.data.content ?? [])
        // 보내지 않은 요청은 null. 오류 판정은 실제로 보낸 요청만 셈
        const itunes = query.length >= ITUNES_MIN_LENGTH
            ? api.get('/api/music/search', { params: { term: query, type: 'song' }, signal, background: true })
                .then((response) => (Array.isArray(response.data) ? response.data : []))
            : null

        const albums = query.length >= ITUNES_MIN_LENGTH
            ? api.get('/api/music/search', { params: { term: query, type: 'album' }, signal, background: true })
                .then((response) => (Array.isArray(response.data) ? response.data : []))
            : null

        // 한글 이름은 한 글자로도 뜻이 있어 1자부터 찾음
        const members = people > 0
            ? api.get('/api/users/search', { params: { q: query, size: people }, signal, background: true })
                .then((response) => (Array.isArray(response.data) ? response.data : []))
            : null
        const musicLists = lists > 0
            ? api.get('/api/lists/search', { params: { q: query, size: lists }, signal, background: true })
                .then((response) => (Array.isArray(response.data) ? response.data : []))
            : null
        const requests = [internal, itunes, albums, members, musicLists]

        Promise.allSettled(requests.map((request) => request ?? Promise.resolve([]))).then((results) => {
            if (signal.aborted) return
            const failedAt = (index) => requests[index] !== null && results[index].status === 'rejected'
            const failed = results.filter((_, index) => failedAt(index))
            failed.forEach((result) => logError(`Palette search failed: ${query}`, result.reason))
            if (failed.length === requests.filter(Boolean).length) {
                setFetched({ ...EMPTY, query, error: true })
                return
            }
            const value = (index) => (results[index].status === 'fulfilled' ? results[index].value : [])
            const result = {
                ...merge(query, value(0), value(1), value(2), value(3), value(4)),
                peopleError: failedAt(3),
                listsError: failedAt(4),
            }
            if (failed.length === 0) cache.set(key, result)
            setFetched(result)
        })

        return () => controller.abort()
    }, [query, key, people, lists])

    const data = cache.get(key) ?? fetched
    return {
        ...data,
        albums: data.albums.slice(0, albumLimit),
        songs: data.songs.slice(0, songLimit),
        moreAlbums: data.albums.length > albumLimit,
        moreSongs: data.songs.length > songLimit,
        stale: Boolean(trimmed) && data.query !== trimmed,
    }
}
