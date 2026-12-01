import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import { Button, Card, ErrorNotice, Skeleton } from '../ui'
import { formatDate } from '../../utils/formatDate'
import { logError } from '../../utils/logError'

const LIMIT = 5

// song: 추천글 작성 화면에 미리 연결할 곡(검색 결과와 같은 필드 이름)
export default function RecommendPostsCard({ songId, song }) {
    const [state, setState] = useState({ status: 'loading', posts: [] })
    const [retryKey, setRetryKey] = useState(0)

    useEffect(() => {
        if (!songId) return undefined
        let active = true
        api.get(`/api/songs/${songId}/posts`, { params: { size: LIMIT } })
            .then((response) => {
                if (active) setState({ status: 'ready', posts: response.data })
            })
            .catch((error) => {
                logError('추천글을 불러오지 못했습니다.', error)
                if (active) setState({ status: 'error', posts: [] })
            })
        return () => {
            active = false
        }
    }, [songId, retryKey])

    // 아직 저장되지 않은 곡은 추천글이 있을 수 없다.
    const status = songId ? state.status : 'ready'
    const posts = songId ? state.posts : []

    return (
        <Card className="mt-4">
            <h2 className="font-semibold text-mb-text">이 곡을 추천한 글</h2>

            {status === 'loading' && <Skeleton height={40} count={2} className="mt-3" />}

            {status === 'error' && (
                <div className="mt-3">
                    <ErrorNotice>추천글을 불러오지 못했습니다.</ErrorNotice>
                    <Button
                        variant="ghost"
                        className="mt-1 px-2"
                        onClick={() => { setState({ status: 'loading', posts: [] }); setRetryKey((key) => key + 1) }}
                    >
                        다시 불러오기
                    </Button>
                </div>
            )}

            {status === 'ready' && posts.length > 0 && (
                <ul className="mt-2 divide-y divide-mb-border">
                    {posts.map((post) => (
                        <li key={post.id}>
                            <Link to={`/board/${post.id}`} className="block rounded py-2 hover:bg-mb-surface-2 focus-visible:outline-offset-[-2px]">
                                <span className="block truncate text-[15px] font-semibold text-mb-text">{post.title}</span>
                                <span className="block truncate text-sm text-mb-text-2">
                                    {post.username || '익명'} · {formatDate(post.createdAt)}
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}

            {status === 'ready' && posts.length === 0 && (
                <div className="mt-2">
                    <p className="text-sm text-mb-text-2">아직 추천글이 없습니다.</p>
                    <Button to="/board/write" state={{ category: 'RECOMMEND', song }} variant="secondary" className="mt-3">
                        추천글 쓰기
                    </Button>
                </div>
            )}
        </Card>
    )
}
