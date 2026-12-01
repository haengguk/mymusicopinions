// 서버(@UsernameFormat, @PasswordFormat)와 같은 규칙. 가입·비밀번호 변경 때만 검사
export const USERNAME_HINT = '2~20자, 한글·영문·숫자·밑줄(_)만 쓸 수 있어요.'
export const PASSWORD_HINT = '8~72자로 입력해 주세요.'

const USERNAME_PATTERN = /^[가-힣A-Za-z0-9_]{2,20}$/
const PASSWORD_MIN = 8
const PASSWORD_MAX = 72
// bcrypt가 앞 72바이트만 읽으므로 서버도 바이트 길이를 제한
const PASSWORD_MAX_BYTES = 72

// 통과하면 빈 문자열, 아니면 안내 문구
export const validateUsername = (value) => {
    if (!value) return '아이디를 입력해 주세요.'
    return USERNAME_PATTERN.test(value) ? '' : `아이디는 ${USERNAME_HINT}`
}

export const validatePassword = (value) => {
    if (!value) return '비밀번호를 입력해 주세요.'
    const length = Array.from(value).length
    if (length < PASSWORD_MIN || length > PASSWORD_MAX) {
        return `비밀번호는 ${PASSWORD_HINT}`
    }
    if (new TextEncoder().encode(value).length > PASSWORD_MAX_BYTES) {
        return '비밀번호가 너무 깁니다. 영문·숫자는 72자, 한글은 24자까지 쓸 수 있어요.'
    }
    return ''
}
