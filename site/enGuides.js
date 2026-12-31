// 영어 가이드. 한국어 글의 번역이 아니라 한국어를 잘 읽지 못하는 사람을 위해 따로 쓴 글이다.
// ko는 같은 주제의 한국어 글이다. 전화번호와 운영 시간을 고칠 때는 sources도 함께 확인한다.
const ko = (text) => `<span lang="ko">${text}</span>`;
const rows = (list) => list.map((cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('\n');
const table = (head, list) =>
  `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>\n${rows(list)}\n</tbody></table>`;

export const enGuides = [
  {
    slug: 'korean-school-notice',
    ko: '/guide/school-notice/',
    title: 'How to read a Korean school notice',
    description: 'The Korean words that tell you what to sign, pay and bring, a worked example, and short messages you can send to the teacher.',
    topic: 'School',
    body: `
<p class="lead">A Korean school notice is called ${ko('가정통신문')} (gajeong tongsinmun). You do not need to understand every line. Look for four things: what to return, what to pay, what to bring and when to be there.</p>
<h2>Find these dates first</h2>
<p>One notice often has several dates. The date in the title is usually the event, and the deadline for the form comes earlier.</p>
${table(['Look for', 'Meaning', 'What to do'], [
  [ko('제출 / 회신 … 까지'), 'Submit / reply by …', 'Sign the form and put it in the school bag'],
  [ko('납부 / 스쿨뱅킹 / 출금일'), 'Payment / school banking / withdrawal date', 'Have the money in your account the day before'],
  [ko('준비물 / 개인 지참'), 'Things to bring', 'Buy them at least two days before'],
  [ko('일시 / 집합 시간 / 장소'), 'Date and time / meeting time / place', 'Check if it differs from a normal school day'],
])}
<p>${ko('까지')} (kkaji) means “by” or “until”. After a date it usually marks a deadline. ${ko('스쿨뱅킹')} means the school takes the money from the bank account you registered with it.</p>
<h2>Words that appear again and again</h2>
${table(['Korean', 'English'], [
  [ko('신청서'), 'Application form'],
  [ko('동의서'), 'Consent form'],
  [ko('참가 / 불참'), 'Taking part / not taking part'],
  [ko('희망 / 미희망'), 'Want / do not want'],
  [ko('학부모 (보호자) 서명'), 'Parent (guardian) signature'],
  [ko('학년 / 반 / 번호'), 'Grade / class / student number'],
  [ko('담임 선생님'), 'Homeroom teacher'],
  [ko('현장체험학습'), 'School field trip'],
  [ko('교외체험학습'), 'Approved absence for a family trip or activity. You usually apply before the trip'],
  [ko('방과후학교 / 돌봄교실'), 'After-school classes / after-school care'],
  [ko('단축수업'), 'Shortened school day'],
  [ko('재량휴업일'), 'Day off chosen by the school'],
  [ko('학부모 상담 / 공개수업'), 'Parent-teacher meeting / open class'],
  [ko('급식 / 알레르기'), 'School lunch / allergy'],
])}
<h2>Example</h2>
<p>We made up this notice as an example.</p>
<blockquote lang="ko">1월 20일(수) 과학캠프를 실시합니다. 신청서는 1월 8일(금)까지 제출하고, 참가비 45,000원은 1월 12일(화)까지 스쿨뱅킹으로 납부해 주세요. 준비물: 실내화, 필기도구, 물통</blockquote>
<p>The title may only say “science camp, January 20”, but there are four things to do:</p>
<ol><li>By Friday, January 8: hand in the application form</li><li>By Monday, January 11: have ₩45,000 in your account</li><li>By Monday, January 18: get indoor shoes, pencils and a water bottle ready</li><li>Wednesday, January 20: go to science camp</li></ol>
<h2>Filling in the reply slip</h2>
<p>The part to cut off and return is usually at the bottom, below a dotted line. Write the grade, class, number and your child’s name (${ko('학생 이름')}), mark your choice, and sign next to ${ko('서명')} or ${ko('(인)')}. A signature is normally fine where the form shows ${ko('(인)')}, which is the place for a name stamp.</p>
<p>Check what happens if you do not reply. Some notices count no answer as “not taking part”.</p>
<h2>Messages you can send to the teacher</h2>
<p>Copy the Korean and change the parts in brackets.</p>
${table(['Korean', 'Meaning'], [
  [ko('선생님, 안녕하세요. [이름] 보호자입니다. 이 안내문에서 제가 제출해야 할 것이 있나요?'), 'Hello, I am [name]’s guardian. Is there anything I need to hand in for this notice?'],
  [ko('준비물이 무엇인지 사진으로 보내 주실 수 있나요?'), 'Could you send me a photo of what to bring?'],
  [ko('참가비는 어떻게 납부하면 되나요?'), 'How should I pay the fee?'],
  [ko('[이름]은 이번 행사에 참가하지 않겠습니다.'), '[Name] will not take part in this event.'],
  [ko('제가 한국어가 서툽니다. 쉬운 말로 알려 주시면 감사하겠습니다.'), 'My Korean is limited. I would be grateful if you could explain in simple words.'],
])}
<h2>If you need a person to help</h2>
<p>The Danuri Helpline (${ko('다누리콜센터')}, <strong>1577-1366</strong>) helps immigrant and multicultural families in 13 languages, 24 hours a day, and can join a call to interpret. Ask your school as well. Some schools and education offices offer translated notices or interpretation.</p>
<p>You can also <a href="/app?lang=en">upload the notice to Family Notice</a> to get the tasks and dates in English. Cover names first, and check the dates against the original.</p>`,
    sources: [['Danuri Helpline 1577-1366 (Korean government press release, Korean)', 'https://www.korea.kr/briefing/pressReleaseView.do?newsId=156194065']],
  },
  {
    slug: 'korean-bills',
    ko: '/guide/bill-reading/',
    title: 'How to read a Korean bill and pay it on time',
    description: 'Find the amount, due date and payment account on a Korean utility, apartment or tax bill, with the Korean words you will see.',
    topic: 'Money',
    body: `
<p class="lead">A Korean bill (${ko('고지서')}, gojiseo) can have dozens of numbers. To pay it you need only four: who it is for, how much, by when and where to send the money.</p>
<h2>The four things to find</h2>
<ol>
<li><strong>Your name and address.</strong> After you move in, bills for the previous resident may still arrive. Check the name and the building and unit number (${ko('동·호수')}).</li>
<li><strong>The amount to pay now:</strong> ${ko('납부하실 금액')} or ${ko('납기 내 금액')}.</li>
<li><strong>The due date:</strong> ${ko('납부기한')}, ${ko('납기일')} or a date followed by ${ko('까지')} (“by”). Do not confuse it with ${ko('작성일')} or ${ko('발행일')}, the date the bill was issued.</li>
<li><strong>How to pay:</strong> look for ${ko('가상계좌')} (an account number for this bill) or ${ko('자동이체')} (automatic payment). If it says ${ko('자동이체')}, you usually only need enough money in the account.</li>
</ol>
<h2>Amounts that look alike</h2>
${table(['Korean', 'Meaning'], [
  [ko('당월 부과액'), 'New charges this month'],
  [ko('미납액'), 'Unpaid amount from before'],
  [ko('납기 내 금액'), 'Total if you pay by the due date'],
  [ko('납기 후 금액'), 'Total after the due date, with a late charge'],
  [ko('연체료 / 가산금'), 'Late charge'],
  [ko('할인 / 감면'), 'Discount / reduction'],
])}
<p>If there is an ${ko('미납액')} but you remember paying, check your bank history before you pay twice.</p>
<h2>Which bill is this?</h2>
${table(['Korean', 'What it is'], [
  [ko('관리비'), 'Monthly apartment or building fee. It may already include water, heating or electricity'],
  [ko('전기요금 / 도시가스 / 수도요금'), 'Electricity / gas / water'],
  [ko('건강보험료'), 'National health insurance'],
  [ko('주민세'), 'Resident tax, usually in August'],
  [ko('자동차세'), 'Car tax, usually in June and December'],
  [ko('재산세'), 'Property tax for owners, usually in July and September'],
  [ko('과태료 / 범칙금'), 'Fines, for example for parking or traffic'],
])}
<p>If you receive a payment reminder (${ko('독촉장')}), do not ignore it. Contact the office named on the bill. Immigration checks for unpaid tax and health insurance when you extend your stay. If you have not paid, the extension can be limited, in principle to six months or less. Once you pay, you can extend as normal. For your own case, call the Immigration Contact Center at <strong>1345</strong>.</p>
<h2>Ways to pay</h2>
<ul>
<li><strong>Transfer to the ${ko('가상계좌')}.</strong> Send the exact amount from your banking app. Before you confirm, check that the name of the receiver matches the company or office on the bill.</li>
<li><strong>Scan the QR code or barcode</strong> with a banking or payment app, if the paper bill has one.</li>
<li><strong>At a bank</strong> or its machines. Bring the paper bill.</li>
<li><strong>Set up ${ko('자동이체')}</strong> for bills that come every month. Ask your bank or the company.</li>
</ul>
<p>Do not pay through a link in a text message. Open the official app or website yourself. See <a href="/en/guide/korean-scam-texts/">how to spot a fake Korean text</a>.</p>
<h2>Pay three days early</h2>
<p>Set your own deadline three days before the real one. Transfer limits, bank maintenance at night and holidays can all stop a payment, and you will still have time to try again.</p>
<h2>When you move out</h2>
<p>Ask the building office (${ko('관리사무소')}) and the gas, water and electricity companies for a final settlement, called ${ko('이사 정산')}. Keep the receipts until you get your deposit back.</p>
<h2>Useful sentences</h2>
${table(['Korean', 'Meaning'], [
  [ko('이 고지서는 어떻게 납부하나요?'), 'How do I pay this bill?'],
  [ko('이미 납부했는데 확인해 주실 수 있나요?'), 'I have already paid. Could you check?'],
  [ko('이번 달 요금이 왜 많이 나왔나요?'), 'Why is this month’s bill so high?'],
  [ko('자동이체를 신청하고 싶습니다.'), 'I would like to set up automatic payment.'],
  [ko('이사 가는데 요금을 정산해 주세요.'), 'I am moving out. Please settle my bill.'],
])}
<p>1345 answers questions about life in Korea from 09:00 to 22:00 on weekdays in about 20 languages. After 18:00 it is Korean, English and Chinese only.</p>
<p>To keep track of due dates, you can <a href="/app?lang=en">upload a bill to Family Notice</a>. Cover account and customer numbers first, and compare the amount with the original.</p>`,
    sources: [
      ['Immigration Contact Center 1345 (Ministry of Justice)', 'https://www.moj.go.kr/immigration_eng/1862/subview.do'],
      ['Check for unpaid tax and health insurance before visa extension (Korea Immigration Service, Korean)', 'https://immigration.go.kr/immigration/1522/subview.do'],
    ],
  },
  {
    slug: 'korean-scam-texts',
    ko: '/guide/smishing/',
    title: 'Is this Korean text message a scam?',
    description: 'Common fake texts in Korea explained in English, how to check a message safely, and what to do and who to call if you tapped the link.',
    topic: 'Safety',
    body: `
<p class="lead">Fake texts in Korea copy delivery companies, banks, health checkups and government offices. The safe rule is simple: <strong>do not use the link or phone number in the message.</strong> A real notice can also be found in the official app or website.</p>
<h2>Common fake messages</h2>
${table(['Korean text', 'What it says', 'Why it is suspicious'], [
  [ko('주소 불일치로 배송 불가, 수정하기'), 'Cannot deliver, wrong address. Correct it here', 'Many people are waiting for a parcel at any time'],
  [ko('오늘까지 미납 시 압류'), 'Property will be seized if you do not pay today', 'It leaves you no time to think'],
  [ko('건강검진 결과 확인'), 'See your health checkup result', 'It comes with an unknown link'],
  [ko('엄마, 폰 고장 났어'), 'Mom, my phone is broken', 'Someone is pretending to be your child on a new number'],
  [ko('해외 결제 승인 완료, 본인 아닐 시 문의'), 'Overseas payment approved. Call if this was not you', 'The number belongs to the scammer, not your bank'],
  [ko('청첩장 / 부고'), 'Wedding invitation / death notice', 'The link may install a harmful app'],
])}
<p>Good spelling and your correct name do not prove that a message is real. Scammers may use leaked data.</p>
<h2>How to check safely</h2>
<ol><li>Read who the message says it is from.</li><li>Leave the link and the phone number alone.</li><li>Open the app you normally use, or type the official address yourself.</li><li>If you find nothing there, call the main number shown on the official website.</li></ol>
<h2>Calls from the “police” or “immigration”</h2>
<p>Police, prosecutors, banks and immigration officers do not ask you to move money to a “safe account”, to buy gift cards, or to install an app sent by link. If someone does, hang up. If they threaten your visa, call <strong>1345</strong> yourself and ask.</p>
<h2>If you already tapped the link</h2>
<ol><li>Turn on <strong>airplane mode</strong> and make sure Wi-Fi is off too.</li><li>If money is gone or you gave bank details, use another phone to call the police at <strong>112</strong> and ask your bank to stop payments. In Korean: ${ko('지급정지 해 주세요')} (jigeup jeongji hae juseyo).</li><li>Scan the phone with a security app and look for apps you did not install.</li><li>Ask your mobile carrier to check and block small phone payments. In Korean: ${ko('소액결제 차단해 주세요')} (soaek gyeolje chadan hae juseyo).</li><li>Change your important passwords on a different, safe device.</li><li>Tell friends and family not to open links sent from your number.</li></ol>
<p>If you only opened the page and did not install anything or type anything in, you can still ask 118 for advice.</p>
<h2>Who to call</h2>
${table(['Number', 'For', 'Languages'], [
  ['112', 'Police. Call at once if you lost money', 'English and Chinese interpreters, 24 hours. Say “English, please”'],
  ['118', 'Korea Internet &amp; Security Agency (KISA). Advice on fake texts and harmful apps', 'Korean. Ask 1345 or 1577-1366 to help interpret'],
  ['1345', 'Immigration Contact Center. Questions about visas and life in Korea', 'About 20 languages, weekdays 09:00–22:00. After 18:00 Korean, English and Chinese only'],
  ['1577-1366', 'Danuri Helpline for immigrant and multicultural families', '13 languages, 24 hours'],
])}
<p>Save this page or write the numbers down now. It is hard to search when your phone is offline.</p>
<p>Family Notice can translate and sort the content of a message, but it <strong>cannot tell you if the message is real.</strong> Check first, then add it to your calendar.</p>`,
    sources: [
      ['Interpretation service for 112 police hotline expanded to 24/7 (Korea.net)', 'https://www.korea.net/NewsFocus/policies/view?articleId=248494'],
      ['Immigration Contact Center 1345 (Ministry of Justice)', 'https://www.moj.go.kr/immigration_eng/1862/subview.do'],
      ['Danuri Helpline 1577-1366 (Korean government press release, Korean)', 'https://www.korea.kr/briefing/pressReleaseView.do?newsId=156194065'],
      ['What to do after smishing (Easy to Find Practical Law, Korean)', 'https://www.easylaw.go.kr/CSA/template/hwp/csm/1592/2-2-2-4/parsed/content.view.html'],
    ],
  },
];
