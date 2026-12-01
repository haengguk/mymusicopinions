import LegalLayout, { LegalSection } from '../components/legal/LegalLayout'
import { OPERATOR, operatorValue } from '../legal/operator'
import useDocumentTitle from '../hooks/useDocumentTitle'
import { SITE_FULL_NAME } from '../brand'

export default function PrivacyPage() {
    useDocumentTitle('개인정보처리방침')

    return (
        <LegalLayout title="개인정보처리방침" effectiveDate={operatorValue(OPERATOR.effectiveDate, '시행일')}>
            <LegalSection title="1. 처리하는 개인정보">
                <p>{SITE_FULL_NAME}(이하 &lsquo;서비스&rsquo;)는 회원가입과 서비스 제공에 필요한 최소한의 정보만 처리합니다.</p>
                <ul className="list-disc pl-5">
                    <li>회원가입 시: 아이디, 비밀번호(암호화하여 저장하며 운영자도 원문을 알 수 없습니다)</li>
                    <li>이용 중 직접 입력하는 정보: 소개글, 선호 장르, 작성한 리뷰·게시글·댓글, 좋아요·즐겨찾기, 신고 내용</li>
                    <li>로그인 유지를 위한 인증 정보: 접속 중에 쓰는 인증 토큰은 브라우저 메모리에만 두고, 로그인 유지용 쿠키(HttpOnly)는 최대 30일간 저장되며 로그아웃하거나 만료되면 지워집니다. 서버에는 이 쿠키 값의 해시만 보관합니다.</li>
                </ul>
            </LegalSection>

            <LegalSection title="2. 이용 목적">
                <p>회원 식별과 로그인, 리뷰·커뮤니티 기능 제공, 부정 이용과 권리 침해 신고 처리, 서비스 개선을 위해 사용합니다.</p>
            </LegalSection>

            <LegalSection title="3. 보유 기간과 탈퇴 시 처리">
                <p>회원 정보는 탈퇴할 때까지 보유합니다. 탈퇴하면 다음과 같이 처리합니다.</p>
                <ul className="list-disc pl-5">
                    <li>좋아요와 즐겨찾기는 삭제합니다.</li>
                    <li>비밀번호는 복구할 수 없는 값으로 바뀌고 계정은 &lsquo;탈퇴한 사용자&rsquo;로 표시됩니다.</li>
                    <li>이미 작성한 리뷰·게시글·댓글은 곡 평점 통계의 정합성을 위해 남으며 작성자는 &lsquo;탈퇴한 사용자&rsquo;로 보입니다.</li>
                </ul>
                <p>{operatorValue(OPERATOR.retentionAfterWithdrawal, '탈퇴 후 법령에 따라 보존하는 항목과 기간')}</p>
            </LegalSection>

            <LegalSection title="4. 제3자 제공과 처리 위탁">
                <p>이용자의 개인정보를 이용자 동의 없이 제3자에게 제공하지 않습니다.</p>
                <p>{operatorValue(OPERATOR.hostingNote, '서비스 운영을 위탁하는 업체(호스팅 등)와 국외 이전 여부')}</p>
            </LegalSection>

            <LegalSection title="5. 이용자의 권리">
                <p>이용자는 언제든지 내 정보를 확인·수정하고 회원 탈퇴를 요청할 수 있습니다. 프로필 설정 화면에서 직접 처리할 수 있습니다.</p>
            </LegalSection>

            <LegalSection title="6. 외부 서비스에서 가져오는 정보">
                <p>곡 정보, 앨범 이미지, 미리듣기는 Apple(iTunes)에서, 일부 아티스트 사진은 Wikimedia Commons에서 제공받습니다. 이 과정에서 이용자의 개인정보는 전달되지 않습니다.</p>
            </LegalSection>

            <LegalSection title="7. 개인정보 보호책임자와 문의">
                <p>운영자: {operatorValue(OPERATOR.name, '운영자(사업자)명')}</p>
                <p>개인정보 보호책임자: {operatorValue(OPERATOR.privacyOfficer, '개인정보 보호책임자')}</p>
                <p>문의 이메일: {operatorValue(OPERATOR.contactEmail, '문의 이메일')}</p>
            </LegalSection>
        </LegalLayout>
    )
}
