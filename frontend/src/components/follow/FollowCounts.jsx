// 팔로워·팔로잉 수 버튼. 수를 모르면 '—'를 보이고 누를 수는 있다.
export default function FollowCounts({ followerCount, followingCount, onOpen }) {
    const item = (tab, label, value) => (
        <button
            type="button"
            onClick={() => onOpen(tab)}
            className="inline-flex h-11 items-center gap-1.5 rounded text-[15px] text-mb-text-2 hover:text-mb-text"
        >
            {label} <b className="font-semibold text-mb-text">{value ?? '—'}</b>
        </button>
    )

    return (
        <p className="mt-2 flex flex-wrap gap-x-4">
            {item('followers', '팔로워', followerCount)}
            {item('following', '팔로잉', followingCount)}
        </p>
    )
}
