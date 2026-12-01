import LegalLayout, { LegalSection } from '../components/legal/LegalLayout'
import { OPERATOR, operatorValue } from '../legal/operator'
import useDocumentTitle from '../hooks/useDocumentTitle'
import { SITE_FULL_NAME } from '../brand'

export default function TermsPage() {
    useDocumentTitle('이용약관')

    return (
        <LegalLayout title="이용약관" effectiveDate={operatorValue(OPERATOR.effectiveDate, '시행일')}>
            <LegalSection title="1. 서비스">
                <p>{SITE_FULL_NAME}(이하 &lsquo;서비스&rsquo;)는 음악에 대한 평점과 리뷰, 커뮤니티 글을 나누는 서비스입니다. 운영자는 {operatorValue(OPERATOR.name, '운영자(사업자)명')}입니다.</p>
            </LegalSection>

            <LegalSection title="2. 회원가입과 계정">
                <ul className="list-disc pl-5">
                    <li>만 14세 이상만 가입할 수 있습니다.</li>
                    <li>가입할 때 아이디, 비밀번호와 메일을 받을 수 있는 이메일 주소를 입력하며, 이용약관과 개인정보 수집·이용에 동의해야 합니다. 개인정보 처리는 개인정보처리방침을 따릅니다.</li>
                    <li>이메일을 인증하면 비밀번호를 잊었을 때 아이디와 재설정 링크를 받을 수 있습니다. 인증하지 않은 이메일로는 찾기 메일이 가지 않으며, 같은 이메일은 먼저 인증한 계정 하나에만 쓸 수 있습니다.</li>
                    <li>구글·네이버 계정으로 가입하거나 로그인할 수 있으며, 이때 해당 서비스의 이용 조건도 함께 적용됩니다.</li>
                    <li>아이디와 비밀번호의 관리 책임은 이용자에게 있습니다. 다른 사람이 내 계정을 쓴 것을 알게 되면 비밀번호를 바꾸고 모든 기기에서 로그아웃해 주세요.</li>
                </ul>
            </LegalSection>

            <LegalSection title="3. 콘텐츠의 권리">
                <p>이용자가 작성한 리뷰·게시글·댓글의 저작권은 작성자에게 있습니다. 작성자는 서비스가 이 콘텐츠를 서비스 안에서 표시·보관·운영하는 데 필요한 범위에서 이용하도록 허락합니다.</p>
                <p>곡 정보, 앨범 이미지, 미리듣기는 Apple(iTunes)이, 일부 아티스트 사진은 각 사진의 작성자가 권리를 가지며 서비스는 정해진 이용 조건에 따라 표시합니다.</p>
            </LegalSection>

            <LegalSection title="4. 금지 행위">
                <ul className="list-disc pl-5">
                    <li>가사 전문, 음원, 타인이 만든 사진 등 권리자의 허락 없는 저작물 게시</li>
                    <li>타인의 개인정보 노출, 명예훼손, 욕설·혐오·괴롭힘</li>
                    <li>광고·도배, 다른 이용자를 속이는 행위</li>
                    <li>타인의 이메일 주소로 가입하거나 인증·재설정 메일을 반복해서 요청하는 행위</li>
                    <li>서비스를 비정상적으로 호출하거나 운영을 방해하는 행위</li>
                </ul>
            </LegalSection>

            <LegalSection title="5. 신고와 삭제">
                <p>콘텐츠 옆의 신고 버튼으로 신고할 수 있습니다. 신고된 콘텐츠가 위 금지 행위에 해당하면 운영자는 해당 콘텐츠를 숨기거나 삭제할 수 있고, 반복되면 이용을 제한할 수 있습니다.</p>
                <p>작성자는 자신의 콘텐츠를 언제든지 수정하거나 삭제할 수 있습니다.</p>
            </LegalSection>

            <LegalSection title="6. 권리 침해 신고">
                <p>
                    저작권 등 권리를 침해한다고 판단되는 콘텐츠는 {operatorValue(OPERATOR.rightsContactEmail, '권리 침해 신고 연락처')}로
                    알려 주세요. 권리자임을 알 수 있는 정보와 침해된 콘텐츠의 주소를 함께 적어 주시면 확인 후 필요한 조치를 합니다.
                </p>
            </LegalSection>

            <LegalSection title="7. 서비스 변경과 책임">
                <p>운영자는 서비스를 변경하거나 중단할 수 있으며 중요한 변경은 서비스 안에 미리 알립니다. 이용자가 작성한 콘텐츠의 내용에 대한 책임은 작성자에게 있습니다.</p>
            </LegalSection>

            <LegalSection title="8. 문의">
                <p>문의 이메일: {operatorValue(OPERATOR.contactEmail, '문의 이메일')}</p>
            </LegalSection>
        </LegalLayout>
    )
}
