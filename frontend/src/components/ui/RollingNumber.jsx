import { useState } from 'react'

// 값이 바뀔 때만 이전 숫자가 위로 빠지고 새 숫자가 아래에서 올라온다. 첫 렌더에는 움직이지 않는다.
export default function RollingNumber({ value }) {
    const [state, setState] = useState({ shown: value, previous: null, tick: 0 })
    if (state.shown !== value) {
        setState({ shown: value, previous: state.shown, tick: state.tick + 1 })
    }

    return (
        <span className="mb-roll">
            {state.previous !== null && (
                <span key={`out-${state.tick}`} className="mb-roll-out" aria-hidden="true">{state.previous}</span>
            )}
            <span key={`in-${state.tick}`} className={state.tick > 0 ? 'mb-roll-in' : ''}>{value}</span>
        </span>
    )
}
