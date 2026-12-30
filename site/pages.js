import { site } from './config.js';
import { guides } from './guides.js';

const operator = site.operator || `${site.name} 운영자`;
const contact = site.email ? `<a href="mailto:${site.email}">${site.email}</a>` : '문의처 준비 중';

const guideList = (list) =>
  `<ul class="guide-list">${list
    .map((g) => `<li><a href="/guide/${g.slug}/"><span>${g.topic}</span><strong>${g.title}</strong><p>${g.description}</p></a></li>`)
    .join('')}</ul>`;

const article = (g, i) => ({
  path: `/guide/${g.slug}/`,
  title: g.title,
  description: g.description,
  ads: true,
  updated: true,
  body: `<main class="article"><nav class="crumb" aria-label="현재 위치"><a href="/">처음</a> › <a href="/guide/">생활 가이드</a></nav>
<h1>${g.title}</h1><p class="byline">${operator} · <time datetime="${site.updated}">${site.updated}</time> 확인</p>
${g.body}
${g.sources ? `<h2>참고한 자료</h2><ul>${g.sources.map(([t, u]) => `<li><a href="${u}" rel="noopener">${t}</a></li>`).join('')}</ul>` : ''}
<aside><h2>이어서 읽기</h2>${guideList([1, 2].map((n) => guides[(i + n) % guides.length]))}</aside></main>`,
});

const home = {
  path: '/',
  title: '안내문과 고지서를 가족 할 일로',
  description: '가정통신문, 고지서, 문자 캡처에서 할 일, 마감일, 준비물, 금액을 찾아 정리하는 무료 가족 캘린더와 생활 문서 가이드입니다.',
  ads: true,
  body: `<main>
<section class="hero"><div class="wrap split"><div>
<h1>안내문 한 장에서 우리 가족 할 일을 찾아요</h1>
<p>가정통신문, 고지서, 문자 캡처를 올리면 할 일, 마감일, 준비물, 금액으로 나눠 달력에 보여 줍니다.</p>
<a class="button" href="/app">문서 올려 보기</a><p class="small">가입 전에도 예시로 써 볼 수 있어요. 올린 파일은 내용을 읽기 위해 OpenAI로 전송돼요.</p></div>
<div class="demo"><div class="paper"><b>과학캠프 안내 (예시)</b><p><mark class="todo">신청서를 제출</mark>해 주세요.</p><p>기한: <mark class="due">1월 8일(금)</mark>까지</p><p>참가비: <mark class="amount">45,000원</mark></p><p>준비물: <mark class="supplies">실내화, 물통</mark></p></div>
<dl><div><dt class="todo">할 일</dt><dd>신청서 제출</dd></div><div><dt class="due">마감일</dt><dd>1월 8일(금)</dd></div><div><dt class="amount">금액</dt><dd>45,000원</dd></div><div><dt class="supplies">준비물</dt><dd>실내화, 물통</dd></div></dl></div>
</div></section>
<section class="wrap"><h2>세 단계면 끝나요</h2><ol class="steps">
<li><strong>문서를 올려요</strong><p>사진, 화면 캡처, 5MB 이하 PDF를 고릅니다. 이름이나 계좌번호는 미리 가리는 것이 좋아요.</p></li>
<li><strong>원본과 비교해요</strong><p>찾은 내용 옆에 근거가 된 문구가 함께 나옵니다. 원본을 크게 열어 날짜와 금액을 확인하세요.</p></li>
<li><strong>담당자를 정해요</strong><p>한 사람을 담당자로 고르고 달력에 넣습니다. 준비물은 하나씩 체크할 수 있어요.</p></li></ol>
<p><a href="/how-to/">사용법 자세히 보기</a></p></section>
<section class="wrap"><h2>생활 문서를 덜 놓치는 방법</h2><p>가입하지 않아도 도움이 되는 글을 모았습니다.</p>${guideList(guides.slice(0, 6))}<p><a href="/guide/">가이드 모두 보기</a></p></section>
<section class="wrap faq"><h2>자주 묻는 질문</h2>
<h3>결과를 그대로 믿어도 되나요?</h3><p>아니요. 흐린 글자나 복잡한 표는 틀릴 수 있습니다. 특히 날짜와 금액은 원본과 꼭 비교하세요.</p>
<h3>일정이 계속 저장되나요?</h3><p>로그인하면 저장되고 다른 기기에서도 볼 수 있습니다. 로그인하지 않은 체험 화면의 내용은 새로고침하면 사라집니다. 올린 사진과 PDF는 저장하지 않습니다.</p>
<h3>가족의 휴대전화에서도 같이 볼 수 있나요?</h3><p>네. “멤버” 화면에서 초대 링크를 만들어 보내면 됩니다. 할 일마다 함께 볼 사람을 정할 수 있고, 고르지 않은 사람의 계정에서는 보이지 않습니다.</p>
<h3>나만 보는 일정과 가족 일정을 나눌 수 있나요?</h3><p>네. 나만의, 가족, 커플, 모임 캘린더를 따로 만들 수 있습니다. 할 일과 멤버는 캘린더마다 나뉘어 서로 섞이지 않습니다.</p>
<h3>얼마나 쓸 수 있나요?</h3><p>무료이며, 자동 추출은 한 사람이 하루 20번까지 쓸 수 있습니다. 이용이 많은 날에는 더 일찍 멈출 수 있습니다. 직접 입력하는 데는 제한이 없습니다.</p>
<h3>가짜 문자인지도 알려 주나요?</h3><p>아니요. 의심되는 문자는 <a href="/guide/smishing/">가짜 고지서 문자 구별하기</a>를 먼저 읽어 보세요.</p></section></main>`,
};

const howTo = {
  path: '/how-to/',
  title: '가족 알림장 사용법',
  description: '문서를 올리고, 추출한 내용을 확인하고, 할 일과 달력을 관리하는 방법을 화면 순서대로 설명합니다.',
  ads: true,
  updated: true,
  body: `<main class="article"><h1>가족 알림장 사용법</h1>
<p class="lead">처음이라면 <a href="/app">내 캘린더</a> 화면에서 “예시로 먼저 보기”의 가정통신문을 눌러 보세요. 가입하거나 파일을 올리지 않고도 전체 과정을 볼 수 있습니다.</p>
<h2>시작하기: 가입과 가족 초대</h2><ol><li>맨 위의 “내 캘린더 열기”를 누른 뒤 “로그인”을 누르고 “처음이에요, 가입할게요”를 고릅니다.</li><li>이메일로 가입하거나, 화면에 보이는 소셜 계정을 고릅니다. 확인 메일이 오면 링크를 누르고, 누구와 쓸 캘린더인지 골라 첫 캘린더를 만듭니다.</li><li>“멤버” 화면에서 함께 쓸 사람의 이름을 추가하고 “초대 링크 만들기”를 눌러 그 사람에게 보냅니다. 링크는 7일 안에 한 번만 쓸 수 있습니다.</li></ol><p>어린이처럼 계정이 없는 사람은 이름만 추가해 담당자로 정할 수 있습니다.</p>
<h2>캘린더 나눠 쓰기</h2><p>화면 위에서 “+ 캘린더 만들기”를 누르면 나만의, 가족, 커플, 모임 캘린더를 더 만들 수 있습니다. 캘린더 이름을 누르면 그 캘린더의 할 일과 멤버만 보입니다. 새로 올린 안내문은 지금 보고 있는 캘린더에 들어가고, 넣은 뒤에는 다른 캘린더로 옮길 수 없습니다. 나만의 캘린더에는 다른 사람을 초대할 수 없습니다.</p>
<h2>1. 문서 올리기</h2><p>“사진 또는 PDF 고르기”를 누릅니다. 컴퓨터에서는 파일을 끌어다 놓거나, 캡처한 이미지를 바로 붙여넣을 수 있습니다.</p>
<ul><li>사진: JPG, PNG, WebP</li><li>PDF: 5MB 이하, 비밀번호가 없는 파일</li><li>한 번에 문서 하나씩 올릴 수 있습니다.</li></ul>
<p>올리기 전에 <a href="/guide/hide-personal-info/">가려야 할 정보</a>를 확인하고, 사진이 흐리면 <a href="/guide/photo-tips/">잘 찍는 법</a>을 참고하세요.</p>
<h2>2. 추출한 내용 확인하기</h2><p>보통 몇 초에서 수십 초가 걸립니다. 한 문서에 날짜가 여러 개 있으면 할 일도 여러 개로 나뉩니다. 각 칸 아래의 “원문” 문구가 근거입니다. 근거 문구도 잘못 읽을 수 있으니 원본 이미지를 눌러 크게 보며 비교하세요.</p>
<table><thead><tr><th>칸</th><th>확인할 점</th></tr></thead><tbody><tr><td>할 일</td><td>누가 봐도 무엇을 해야 하는지 알 수 있나요?</td></tr><tr><td>마감일</td><td>행사일이 아니라 제출일이나 납부일이 맞나요?</td></tr><tr><td>준비물</td><td>쉼표로 나뉘어 있나요? 달력에서 하나씩 체크됩니다.</td></tr><tr><td>금액</td><td>세부 항목이 아니라 실제로 낼 총액인가요?</td></tr></tbody></table>
<h2>3. 담당자와 함께 볼 사람 정하기</h2><p>담당자는 한 명만 고릅니다. “함께 볼 사람”에서 고르지 않은 사람의 계정에는 그 할 일이 보이지 않습니다. 멤버를 추가하기 전에 넣은 할 일도 새 멤버에게는 보이지 않으니, 보여 주려면 “멤버” 화면에서 “아직 안 보이는 할 일 보여 주기”를 누르세요. 새 할 일을 넣어도 알림은 보내지 않으니, 급한 일은 따로 알려 주세요.</p>
<h2>4. 할 일과 달력 보기</h2><p>“할 일”에서는 마감이 가까운 순서로 보고, 담당자별로 골라 볼 수 있습니다. 30일 안에 낼 돈의 합계도 나옵니다. “캘린더”에서는 날짜를 눌러 그날의 할 일을 봅니다. 할 일 이름을 누르면 고치거나 지울 수 있습니다.</p>
<h2>5. 직접 추가하고, 찾고, 다른 달력으로 보내기</h2><ul><li><strong>직접 추가</strong>: 문서가 없어도 할 일을 바로 적을 수 있습니다. 캘린더에서 날짜를 고르고 “이날에 추가”를 눌러도 됩니다.</li><li><strong>검색</strong>: 할 일 이름이나 준비물로 찾습니다.</li><li><strong>다른 달력으로 내보내기</strong>: 끝내지 않은 할 일을 파일(.ics)로 받아 휴대전화 달력이나 구글 캘린더에서 엽니다. 받은 뒤에 고친 내용은 자동으로 바뀌지 않습니다.</li></ul>
<h2>6. 로그아웃과 회원 탈퇴</h2><p>화면 위의 “로그아웃”을 누르면 이 기기에서만 로그아웃됩니다. 탈퇴는 “멤버” 화면의 “내 계정”에서 “회원 탈퇴”를 누르면 됩니다. <a href="/privacy/#withdrawal">탈퇴할 때 지워지는 정보</a>를 먼저 확인하세요.</p>
<h2>문제가 생겼을 때</h2><dl class="help"><dt>자동으로 읽지 못했다고 나와요</dt><dd>“다시 시도”를 누르거나 더 밝게 다시 찍어 보세요. 직접 입력해서 넣을 수도 있습니다.</dd><dt>PDF 미리보기가 안 열려요</dt><dd>“미리보기 다시 열기”를 누르세요. 비밀번호가 걸린 파일은 화면을 캡처해 올려야 합니다.</dd><dt>넣은 일정이 사라졌어요</dt><dd>로그인하지 않은 체험 화면의 내용은 저장되지 않습니다. 로그인한 상태인지 확인하세요.</dd><dt>가족이 고친 내용이 안 보여요</dt><dd>다른 앱에 갔다가 돌아오거나 새로고침하면 최신 내용을 가져옵니다.</dd><dt>오늘 추출 횟수를 다 썼다고 나와요</dt><dd>자동 추출은 하루 20번까지입니다. 원본을 보며 직접 입력하면 계속 쓸 수 있습니다.</dd></dl></main>`,
};

const guideIndex = {
  path: '/guide/',
  title: '생활 문서 가이드',
  description: '가정통신문, 고지서, 세금, 스미싱 문자, 문서 보관까지 집에서 만나는 문서를 다루는 방법을 모았습니다.',
  ads: true,
  body: `<main class="wrap page"><h1>생활 문서 가이드</h1><p class="lead">집으로 오는 종이와 문자를 읽고, 나누고, 안전하게 처리하는 방법입니다.</p>${guideList(guides)}</main>`,
};

const about = {
  path: '/about/',
  title: '가족 알림장 소개',
  description: '가족 알림장이 해결하려는 문제, 할 수 있는 일과 아직 할 수 없는 일, 글을 쓰는 원칙을 소개합니다.',
  body: `<main class="article"><h1>가족 알림장 소개</h1><p class="lead">집안의 중요한 마감은 가방 속 종이, 우편함의 고지서, 휴대전화 문자에 흩어져 있습니다. 가족 알림장은 그 안에서 해야 할 일만 꺼내 한곳에 모으려고 만들었습니다.</p>
<h2>할 수 있는 일</h2><ul><li>사진과 PDF에서 할 일, 마감일, 시각, 준비물, 금액 찾기</li><li>근거가 된 원문과 함께 확인하고 고치기</li><li>담당자를 정해 목록과 달력으로 보기</li><li>나만의, 가족, 커플, 모임 캘린더를 나눠 쓰기</li><li>다른 사람을 초대해 여러 기기에서 함께 보기</li></ul>
<h2>아직 할 수 없는 일</h2><ul><li>마감 알림 보내기</li><li>구글 캘린더 같은 다른 달력과 자동으로 맞추기(파일로 내보내기는 가능)</li><li>요금을 대신 내거나 신청서를 제출하기</li><li>문자가 진짜인지 판별하기</li></ul>
<h2>글을 쓰는 원칙</h2><ul><li>바로 해 볼 수 있는 방법을 먼저 적습니다.</li><li>세금이나 신고처처럼 바뀔 수 있는 정보에는 참고한 자료와 확인한 날짜를 적습니다.</li><li>설명을 위해 만든 예시는 예시라고 밝힙니다.</li><li>잘못된 내용을 알려 주시면 확인하고 고칩니다.</li></ul>
<h2>운영</h2><p>운영: ${operator}<br>문의: <a href="/contact/">문의하기</a></p><p>이 사이트는 Google AdSense 광고로 운영 비용을 마련할 수 있습니다. 광고는 글의 내용에 영향을 주지 않으며, 문서를 올리는 캘린더 화면에는 광고를 넣지 않습니다.</p></main>`,
};

const contactPage = {
  path: '/contact/',
  title: '문의하기',
  description: '가족 알림장의 오류, 글 정정, 개인정보와 관련한 문의 방법을 안내합니다.',
  body: `<main class="article"><h1>문의하기</h1><p class="lead">문의: ${contact}</p>
<h2>이렇게 적어 주시면 빨리 확인할 수 있어요</h2><ul><li><strong>오류</strong>: 사용한 기기와 브라우저, 화면에 나온 문구</li><li><strong>글 정정</strong>: 글 제목, 잘못된 부분, 확인할 수 있는 자료</li><li><strong>개인정보</strong>: 요청하는 내용과 답변받을 연락처</li></ul>
<p><strong>고지서나 안내문 원본은 보내지 마세요.</strong> 오류를 설명하는 데 꼭 필요하면 개인정보를 모두 가린 화면만 보내 주세요.</p>
<p>요금, 세금, 학교 행사에 관한 문의는 문서를 보낸 기관에 해 주세요. 가족 알림장은 해당 기관과 관련이 없습니다.</p></main>`,
};

const privacy = {
  path: '/privacy/',
  title: '개인정보처리방침',
  description: '가족 알림장이 올린 파일과 입력한 내용, 방문 통계와 광고 쿠키를 어떻게 다루는지 설명합니다.',
  body: `<main class="article"><h1>개인정보처리방침</h1><p class="byline">시행일: ${site.updated}</p>
<p class="lead">가족 알림장은 가입에 필요한 이메일과 캘린더에 넣은 일정을 저장합니다. 올린 사진과 PDF는 저장하지 않지만, 내용을 읽기 위해 OpenAI로 전송합니다. 방문 통계를 내고 광고를 보여 주기 위해 Google과 Microsoft가 쿠키를 쓸 수 있습니다.</p>
<h2>1. 처리하는 정보</h2><table><thead><tr><th>정보</th><th>목적</th><th>보관</th></tr></thead><tbody>
<tr><td>올린 사진과 PDF, 파일 이름</td><td>할 일, 날짜, 준비물, 금액 추출</td><td>자체 서버에 저장하지 않음. OpenAI 보관은 아래 참고</td></tr>
<tr><td>이메일, 암호화한 비밀번호</td><td>회원가입, 로그인, 비밀번호 재설정</td><td>계정을 삭제할 때까지</td></tr>
<tr><td>소셜 로그인을 고른 경우: 해당 회사의 회원 식별값, 이름 또는 닉네임, 이메일과 프로필 사진 주소(제공되는 경우)</td><td>로그인, 내 이름 자동 입력</td><td>계정을 삭제할 때까지</td></tr>
<tr><td>캘린더 이름, 멤버 이름(호칭), 할 일, 날짜, 준비물, 금액</td><td>목록과 달력 표시, 초대한 사람과 공유</td><td>직접 지우거나, 그 캘린더에서 계정이 있는 마지막 사람이 나갈 때까지</td></tr>
<tr><td>날짜별 자동 추출 횟수</td><td>하루 한도 확인</td><td>약 7일이 지난 뒤 순서대로 삭제, 계정 삭제 시 함께 삭제</td></tr>
<tr><td>IP 주소, 브라우저 정보 등 접속 정보</td><td>사이트 제공과 보안</td><td>호스팅 회사 Cloudflare의 정책에 따름</td></tr>
<tr><td>방문한 페이지, 클릭과 스크롤 등 이용 기록, 기기와 브라우저 정보, 대략적인 지역, 쿠키 식별값</td><td>방문 통계와 사이트 개선</td><td>Google 애널리틱스의 보관 설정에 따름</td></tr>
<tr><td>캘린더 화면(/app)을 뺀 페이지에서의 마우스 움직임, 클릭, 스크롤과 화면 재생 기록, 기기와 브라우저 정보, 쿠키 식별값</td><td>읽기 불편한 부분을 찾아 사이트 개선</td><td>Microsoft Clarity의 보관 기준에 따름</td></tr>
<tr><td>문의 이메일의 주소와 내용</td><td>답변</td><td>답변을 마치고 필요가 없어지면 삭제</td></tr></tbody></table>
<h2>2. 외부 서비스와 국외 처리</h2>
<h3>OpenAI</h3><p>사용자가 파일을 올리면 그 즉시 파일이 암호화된 통신으로 미국 회사 OpenAI에 전송됩니다. 가족 알림장은 응답을 저장하지 않도록 설정해 요청합니다. OpenAI는 오남용을 막기 위해 입력과 결과를 기본적으로 최대 30일 동안 보관할 수 있으며, 법적 의무나 보호 목적이 있으면 더 오래 보관할 수 있습니다. 전송을 원하지 않으면 파일을 올리지 않고 예시만 사용하세요. <a href="https://openai.com/policies/privacy-policy/" rel="noopener">OpenAI 개인정보처리방침</a></p>
<h3>Supabase</h3><p>계정과 일정을 보관하는 데이터베이스와 로그인 기능을 제공합니다. 데이터베이스 위치는 ${site.databaseRegion}입니다. 가입, 로그인, 일정 저장 때 암호화된 통신으로 전송됩니다. <a href="https://supabase.com/privacy" rel="noopener">Supabase 개인정보처리방침</a></p>
<h3>Resend</h3><p>가입 확인과 비밀번호 재설정 메일을 보내는 미국 회사입니다. 메일을 보낼 때 이메일 주소와 메일 내용이 전달되며, Resend는 이 기록을 30일 동안 보관합니다. 할 일과 올린 파일은 전달하지 않습니다. 소셜 로그인으로 가입하면 이 메일을 보내지 않습니다. <a href="https://resend.com/legal/privacy-policy" rel="noopener">Resend 개인정보처리방침</a></p>
<h3>소셜 로그인</h3><p>카카오, 네이버, Google 로그인을 고르면 해당 회사의 화면으로 이동해 로그인하고, 동의한 정보만 전달받습니다. 비밀번호는 전달받지 않습니다. 연결은 각 회사의 계정 설정에서도 끊을 수 있습니다.</p>
<h3>Cloudflare</h3><p>사이트와 추출 요청을 전달하는 서버를 제공합니다. <a href="https://www.cloudflare.com/privacypolicy/" rel="noopener">Cloudflare 개인정보처리방침</a></p>
<h3>Google 애널리틱스</h3><p>캘린더 화면(/app)을 포함한 모든 페이지에서 Google 태그 관리자로 Google 애널리틱스를 불러와 방문 통계를 냅니다. 이때 위 표의 이용 기록이 쿠키 식별값과 함께 Google에 전송되어 미국 등 국외에서 처리될 수 있습니다.</p><p>원하지 않으면 <a href="https://tools.google.com/dlpage/gaoptout" rel="noopener">Google 애널리틱스 차단 도구</a>를 설치하거나 브라우저에서 쿠키를 막으면 됩니다. <a href="https://policies.google.com/privacy" rel="noopener">Google 개인정보처리방침</a></p>
<h3>Microsoft Clarity</h3><p>소개와 가이드 등 일반 페이지에서 방문자가 화면을 어떻게 이용하는지 녹화 형태의 재생 기록과 히트맵으로 살펴봅니다. 이 기록은 쿠키 식별값과 함께 Microsoft에 전송되어 미국 등 국외에서 처리될 수 있으며, Microsoft는 이를 광고를 포함한 자사 서비스에 이용할 수 있습니다. 가족 일정과 문서가 보이는 캘린더 화면(/app)에는 넣지 않습니다. 원하지 않으면 브라우저에서 쿠키나 clarity.ms를 막으면 됩니다. <a href="https://privacy.microsoft.com/privacystatement" rel="noopener">Microsoft 개인정보처리방침</a></p>
<h3>Google Fonts</h3><p>글꼴을 불러올 때 IP 주소와 브라우저 정보가 Google에 전달될 수 있습니다.</p>
<h3>같은 캘린더의 멤버에게 보이는 정보</h3><p>같은 캘린더의 멤버는 캘린더 이름, 멤버 이름과, 자신이 “함께 볼 사람”에 포함된 할 일을 볼 수 있습니다. 이메일 주소와 내가 쓰는 다른 캘린더는 보이지 않습니다.</p>
<h2 id="ads">3. 광고와 쿠키</h2><p>이 사이트는 Google AdSense, Google 애널리틱스, Microsoft Clarity를 사용하며, 모두 쿠키를 쓸 수 있습니다.</p>
<ul><li>Google을 포함한 제3자 공급업체는 쿠키를 사용해 사용자가 이 사이트나 다른 사이트를 방문한 기록을 바탕으로 광고를 게재할 수 있습니다.</li><li>Google의 광고 쿠키를 사용하면 Google과 파트너가 사용자의 이 사이트 및 다른 사이트 방문 기록을 바탕으로 광고를 게재할 수 있습니다.</li><li>사용자는 <a href="https://adssettings.google.com" rel="noopener">Google 광고 설정</a>에서 개인 맞춤 광고를 끌 수 있습니다. 다른 공급업체의 맞춤 광고 쿠키는 <a href="https://www.aboutads.info" rel="noopener">aboutads.info</a>에서 거부 방법을 볼 수 있습니다.</li><li>Google이 정보를 사용하는 방법은 <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">Google 파트너 사이트 안내</a>에서, 광고를 제공할 수 있는 업체는 <a href="https://support.google.com/adsense/answer/9012903" rel="noopener">Google 광고 기술 제공업체 목록</a>에서 확인할 수 있습니다.</li></ul>
<p>브라우저 설정에서 쿠키를 지우거나 막을 수 있습니다. 막아도 문서 정리 기능은 사용할 수 있습니다. 문서를 올리는 캘린더 화면(/app)에는 광고 코드를 넣지 않습니다. 이 화면은 로그인 상태와 받은 초대를 기억하려고 브라우저 저장 공간을 사용합니다.</p>
<h2>4. 어린이의 이용</h2><p>이 사이트는 보호자를 위한 서비스이며, 만 14세 미만은 가입할 수 없습니다. 어린이를 멤버로 추가할 때는 실명 대신 “첫째” 같은 호칭을 쓰는 것이 좋습니다. 어린이의 이름이나 학교 정보가 있는 문서는 보호자가 <a href="/guide/hide-personal-info/">해당 부분을 가리고</a> 올려 주세요.</p>
<h2 id="withdrawal">5. 회원 탈퇴와 정보 삭제</h2>
<p><strong>탈퇴 방법:</strong> <a href="/app">내 캘린더</a>에 로그인한 뒤 “멤버” 화면의 “내 계정”에서 “회원 탈퇴”를 누르고, 지워지는 내용을 확인한 다음 “탈퇴하기”를 누릅니다. 따로 심사하거나 기다리는 기간 없이 바로 처리되며, 되돌릴 수 없습니다.</p>
<table><thead><tr><th>정보</th><th>탈퇴하면</th></tr></thead><tbody>
<tr><td>이메일, 비밀번호, 소셜 로그인 연결 정보</td><td>바로 삭제</td></tr>
<tr><td>자동 추출 사용 기록</td><td>바로 삭제</td></tr>
<tr><td>계정이 있는 사람이 나뿐인 캘린더의 모든 할 일과 멤버 이름</td><td>바로 삭제</td></tr>
<tr><td>함께 쓰던 캘린더에서 남은 사람이 볼 수 없는 할 일</td><td>바로 삭제</td></tr>
<tr><td>다른 사람과 함께 보던 할 일, 멤버 목록의 내 호칭</td><td>남은 사람이 계속 쓰도록 유지. 남은 사람이 직접 고치거나 지울 수 있음</td></tr>
<tr><td>문의 이메일</td><td>계정과 따로 보관하므로 삭제를 원하면 요청</td></tr></tbody></table>
<ul><li>삭제한 정보는 복구할 수 없는 방법으로 지웁니다. 데이터베이스 회사의 백업이나 접속 기록이 있다면 그 회사의 보관 기간이 지난 뒤 사라집니다.</li><li>Resend에 남은 메일 발송 기록은 보낸 날부터 30일이 지나면 사라집니다.</li><li>이미 OpenAI로 보낸 파일은 탈퇴와 관계없이 위에 적은 OpenAI의 보관 기준을 따릅니다.</li><li>소셜 로그인으로 가입했다면 카카오, 네이버, Google 계정 설정의 연결된 서비스 목록에서도 연결을 끊어 주세요. 탈퇴해도 그 목록에는 남을 수 있습니다.</li><li>로그인할 수 없어 직접 탈퇴하지 못하면 아래 문의처로 요청해 주세요. 가입한 본인인지 확인한 뒤 처리합니다.</li><li>법에서 보관하도록 정한 정보가 있으면 정해진 기간 동안 따로 보관합니다. 현재 해당하는 정보는 없습니다.</li></ul>
<h2>6. 이용자의 권리와 문의</h2><p>개인정보의 열람, 정정, 삭제, 처리정지를 요청할 수 있습니다. 일정은 캘린더에서 직접 고치거나 지울 수 있고, 계정은 직접 탈퇴해 지울 수 있습니다.</p>
<p>개인정보 담당: ${operator}<br>문의: ${contact}</p><p>개인정보 침해에 관한 상담은 개인정보침해 신고센터(국번 없이 118)에서 받을 수 있습니다.</p>
<h2>7. 변경 안내</h2><p>내용이 바뀌면 이 페이지에 새 시행일과 함께 알립니다.</p></main>`,
};

const terms = {
  path: '/terms/',
  title: '이용약관',
  description: '가족 알림장의 이용 조건과 추출 결과를 확인할 책임, 하면 안 되는 행동을 안내합니다.',
  body: `<main class="article"><h1>이용약관</h1><p class="byline">시행일: ${site.updated}</p>
<h2>서비스의 내용</h2><p>가족 알림장은 사용자가 올린 문서에서 할 일과 날짜 등을 찾아 정리하는 무료 캘린더와 생활 정보 글을 제공합니다. 로그인하면 일정을 저장하고 초대한 사람과 함께 볼 수 있습니다.</p>
<h2>결과 확인</h2><p>자동 추출 결과는 틀리거나 빠질 수 있습니다. 납부, 제출, 진료 예약처럼 중요한 일은 원본 문서와 발송 기관을 통해 확인해 주세요. 가이드 글은 일반적인 정보이며 법률, 세무, 의료 자문을 대신하지 않습니다.</p>
<h2>올릴 수 있는 문서</h2><p>자신이 사용할 권한이 있는 문서만 올려 주세요. 다른 사람의 개인정보가 있다면 가리거나 동의를 받아야 합니다.</p>
<h2>계정과 캘린더 공유</h2><p>만 14세 이상만 가입할 수 있습니다. 비밀번호와 초대 링크는 다른 사람에게 노출되지 않게 관리해 주세요. 초대 링크를 받은 사람은 그 캘린더의 일정을 볼 수 있습니다. 언제든 “멤버” 화면에서 탈퇴할 수 있으며, 지워지는 정보는 <a href="/privacy/#withdrawal">개인정보처리방침</a>에 적혀 있습니다.</p>
<h2>하면 안 되는 행동</h2><ul><li>자동화된 방법으로 추출 기능을 반복 호출하거나 여러 계정으로 하루 한도를 피하는 행동</li><li>서비스를 방해하거나 보안을 우회하는 행동</li><li>불법이거나 다른 사람의 권리를 침해하는 파일을 올리는 행동</li></ul>
<h2>서비스 변경</h2><p>무료 서비스이므로 비용이나 기술 문제로 기능을 바꾸거나 멈출 수 있습니다. 중요한 변경은 사이트에서 알립니다.</p>
<h2>문의</h2><p><a href="/contact/">문의하기</a>를 이용해 주세요.</p></main>`,
};

export const notFound = {
  path: '/404.html',
  title: '페이지를 찾을 수 없어요',
  description: '주소가 바뀌었거나 없는 페이지입니다.',
  noindex: true,
  body: `<main class="article"><h1>페이지를 찾을 수 없어요</h1><p>주소가 바뀌었거나 잘못 입력됐을 수 있습니다.</p><p><a href="/">처음으로</a> · <a href="/guide/">생활 가이드</a> · <a href="/app">내 캘린더 열기</a></p></main>`,
};

export const pages = [home, howTo, guideIndex, ...guides.map(article), about, contactPage, privacy, terms];
