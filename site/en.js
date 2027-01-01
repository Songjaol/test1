// 영어 페이지. 개인정보처리방침과 이용약관은 site/pages.js의 한국어 문서와 내용이 같아야 한다.
import { site } from './config.js';
import { enGuides } from './enGuides.js';

const mail = `<a href="mailto:${site.email}">${site.email}</a>`;
const ext = (url, text) => `<a href="${url}" rel="noopener">${text}</a>`;
const APP = '/app?lang=en';
const CHECKED = '2027-01-01'; // 영어 가이드의 번호와 링크를 확인한 날

const guideList = (list) =>
  `<ul class="guide-list">${list
    .map((g) => `<li><a href="/en/guide/${g.slug}/"><span>${g.topic}</span><strong>${g.title}</strong><p>${g.description}</p></a></li>`)
    .join('')}</ul>`;

const article = (g) => ({
  path: `/en/guide/${g.slug}/`,
  ko: g.ko,
  title: g.title,
  description: g.description,
  ads: true,
  body: `<main class="article"><nav class="crumb" aria-label="Breadcrumb"><a href="/en/">Home</a> › <a href="/en/guide/">Guides</a></nav>
<h1>${g.title}</h1><p class="byline">${site.operator} · Checked <time datetime="${CHECKED}">${CHECKED}</time></p>
${g.body}
<h2>Sources</h2><ul>${g.sources.map(([text, url]) => `<li>${ext(url, text)}</li>`).join('')}</ul>
<aside><h2>Read next</h2>${guideList(enGuides.filter((other) => other !== g))}</aside></main>`,
});

const guideIndex = {
  path: '/en/guide/',
  ko: '/guide/',
  title: 'Guides to Korean paperwork',
  description: 'Plain English guides to Korean school notices, bills and scam texts, with the Korean words and sentences you need.',
  ads: true,
  body: `<main class="wrap page"><h1>Guides to Korean paperwork</h1><p class="lead">How to read the papers and messages you get in Korea, with the Korean words to look for and sentences you can use.</p>${guideList(enGuides)}</main>`,
};

const home = {
  path: '/en/',
  ko: '/',
  title: 'Understand Korean school notices and bills in English',
  description: 'Upload a Korean school notice, bill or text message and get the tasks, due dates, things to bring and amounts in English. A free shared calendar for families living in Korea.',
  body: `<main>
<section class="hero"><div class="wrap split"><div>
<h1>Got a Korean notice? See what you need to do, in English</h1>
<p>Upload a school notice, bill or text message in Korean. Family Notice finds the tasks, due dates, things to bring and amounts, and puts them in your calendar in English.</p>
<a class="button" href="${APP}">Try it now</a><p class="small">You can try the examples without signing up. Files you upload are sent to OpenAI to be read.</p></div>
<div class="demo"><div class="paper" lang="ko"><b>과학캠프 안내 (예시)</b><p><mark class="todo">신청서를 제출</mark>해 주세요.</p><p>기한: <mark class="due">1월 8일(금)</mark>까지</p><p>참가비: <mark class="amount">45,000원</mark></p><p>준비물: <mark class="supplies">실내화, 물통</mark></p></div>
<dl><div><dt class="todo">Task</dt><dd>Hand in the application form (신청서)</dd></div><div><dt class="due">Due date</dt><dd>Fri, Jan 8</dd></div><div><dt class="amount">Amount</dt><dd>₩45,000</dd></div><div><dt class="supplies">Bring</dt><dd>Indoor shoes (실내화), water bottle (물통)</dd></div></dl></div>
</div></section>
<section class="wrap"><h2>How it works</h2><ol class="steps">
<li><strong>Upload the document</strong><p>Choose a photo, a screenshot or a PDF up to 5 MB. It is best to cover names and account numbers first.</p></li>
<li><strong>Check it against the original</strong><p>Each result is shown with the Korean sentence it came from. Always compare dates and amounts with the original.</p></li>
<li><strong>Add it to your calendar</strong><p>Choose who takes care of it and who can see it. Korean names stay in brackets so you can show them at a shop or school.</p></li></ol></section>
<section class="wrap"><h2>What you can use it for</h2><ul>
<li><strong>School and daycare notices</strong> (가정통신문): consent forms, fees and things to bring</li>
<li><strong>Bills</strong> (고지서): the amount to pay and the due date for utilities, apartment fees and taxes</li>
<li><strong>Text messages</strong> (문자): hospital, delivery and repair appointments</li></ul></section>
<section class="wrap"><h2>Guides to Korean paperwork</h2>${guideList(enGuides)}</section>
<section class="wrap faq"><h2>Questions</h2>
<div><h3>Can I trust the result?</h3><p>Not without checking. Reading and translation are automatic and can be wrong. For payments, medical appointments and official matters, check the original or ask the sender.</p></div>
<div><h3>Is it free?</h3><p>Yes. Each person can have up to 20 documents read per day. On busy days this may stop earlier. There is no limit on tasks you type in yourself.</p></div>
<div><h3>Can I share it with my family?</h3><p>Yes. Create an invite link on the Members screen. You choose who can see each task.</p></div>
<div><h3>Will tasks also appear in Korean for my Korean family?</h3><p>Not yet. A task is saved in the language of the person who uploaded the document. Each person can choose Korean or English for the screens.</p></div>
<div><h3>Do you keep my files?</h3><p>We do not store uploaded photos or PDFs. They are sent to OpenAI to be read, and OpenAI may keep them for up to 30 days. See the <a href="/en/privacy/">Privacy Policy</a>.</p></div>
<div><h3>Is this an official service?</h3><p>No. Family Notice (가족 알림장) is not connected to any school, government office or company that sends you documents.</p></div></section>
<section class="wrap" id="contact"><h2>Contact</h2><p>Email ${mail}. English is fine. Please do not send original bills or notices. If a screenshot is needed, cover all personal information first.</p></section></main>`,
};

const privacy = {
  path: '/en/privacy/',
  ko: '/privacy/',
  title: 'Privacy Policy',
  description: 'How Family Notice handles uploaded files, calendar entries, visit statistics and cookies, and what rights you have.',
  body: `<main class="article"><h1>Privacy Policy</h1><p class="byline">Effective: ${site.policyUpdated}</p>
<p class="lead">Family Notice (가족 알림장) stores the email address you sign up with and the entries you put in your calendar. We do not store uploaded photos or PDFs, but we send them to OpenAI to be read. Outside Korea, cookies for statistics, page recording and advertising are used only if you agree.</p>
<h2>1. Who is responsible</h2><p>${site.operator}, an individual operator in the Republic of Korea, is responsible for your personal data (the “controller”).<br>Contact: ${mail}</p>
<h2>2. What we process, why and for how long</h2><table><thead><tr><th>Data</th><th>Purpose and legal basis</th><th>Kept for</th></tr></thead><tbody>
<tr><td>Uploaded photos and PDFs, file names</td><td>Finding tasks, dates, things to bring and amounts. Providing the service you ask for (contract)</td><td>Not stored by us. For OpenAI, see below</td></tr>
<tr><td>Email address, hashed password</td><td>Sign-up, login, password reset (contract)</td><td>Until you delete your account</td></tr>
<tr><td>If you use social login: the provider’s ID for you, your name or nickname, and your email and profile picture address if provided</td><td>Login and filling in your name (contract)</td><td>Until you delete your account</td></tr>
<tr><td>Calendar names, member names, tasks, dates, things to bring, amounts</td><td>Showing your lists and calendar and sharing them with people you invite (contract)</td><td>Until you delete them, or until the last person with an account leaves the calendar</td></tr>
<tr><td>Number of documents read per day</td><td>Daily limit (legitimate interest in controlling cost and abuse)</td><td>Deleted in turn after about 7 days, or with your account</td></tr>
<tr><td>If you turn on reminders: your device’s push address and encryption keys, and the date of the last reminder</td><td>Sending due date reminders (consent)</td><td>Until you turn reminders off, log out or delete your account. Addresses found to be no longer in use are deleted</td></tr>
<tr><td>IP address, browser information and other connection data</td><td>Delivering and protecting the site, and finding your country for the cookie choice (legitimate interest in running the site safely and lawfully)</td><td>Under the policy of our host, Cloudflare. We do not store your country</td></tr>
<tr><td>IP address and technical details of your browser and connection (email login, sign-up and password reset screens)</td><td>Blocking automated login attempts and sign-ups (legitimate interest in keeping accounts safe)</td><td>Under Cloudflare Turnstile’s policy</td></tr>
<tr><td>Pages visited, clicks and scrolling, device and browser information, approximate location, cookie IDs</td><td>Visit statistics (consent outside Korea)</td><td>Under our Google Analytics retention settings</td></tr>
<tr><td>Mouse movement, clicks, scrolling and page replays on pages other than the calendar (/app), device and browser information, cookie IDs</td><td>Finding parts of the site that are hard to use (consent outside Korea)</td><td>Under Microsoft Clarity’s retention rules</td></tr>
<tr><td>Address of the page you open, browser type, loading speed and country (no cookies or IDs)</td><td>Counting visits and checking speed (legitimate interest in keeping the site fast and working)</td><td>Under Cloudflare Web Analytics’ retention rules</td></tr>
<tr><td>Email address and content of messages you send us</td><td>Answering you (legitimate interest in replying to requests)</td><td>Deleted once the matter is closed and they are no longer needed</td></tr></tbody></table>
<p>You do not have to give us any data to read the site or try the examples. To have an account you need to provide an email address or use a social login. We do not make decisions about you by automated means that have legal or similarly significant effects.</p>
<h2>3. Who receives data, and where</h2><p>The operator is in Korea and the companies below are in, or may process data in, other countries, including the United States. The level of data protection there can differ from that in your country. Data is sent over encrypted connections when you use the feature described.</p>
<h3>OpenAI (United States)</h3><p>When you upload a file, it is sent to OpenAI right away. We ask OpenAI not to store the response. OpenAI may still keep inputs and results for up to 30 days by default to prevent abuse, and longer if the law or safety requires it. If you do not want this, do not upload files and use only the examples or type tasks in yourself. ${ext('https://openai.com/policies/privacy-policy/', 'OpenAI privacy policy')}</p>
<h3>Supabase (database in ${site.databaseRegionEn})</h3><p>Provides login and the database that holds accounts and calendars. ${ext('https://supabase.com/privacy', 'Supabase privacy policy')}</p>
<h3>Resend (United States)</h3><p>Sends sign-up confirmation and password reset emails. It receives your email address and the content of the email and keeps these records for 30 days. It does not receive tasks or uploaded files. ${ext('https://resend.com/legal/privacy-policy', 'Resend privacy policy')}</p>
<h3>Push services</h3><p>If you turn on reminders, task names, the number of tasks and calendar names are encrypted and delivered through your browser maker’s push service (Google, Apple, Mozilla or Microsoft). These companies cannot read the encrypted content. Reminders may show on your lock screen.</p>
<h3>Social login</h3><p>If you choose Kakao, Naver or Google login, you log in on that company’s page and we receive only what you agree to share. We never receive your password.</p>
<h3>Cloudflare</h3><p>Hosts the site and passes on requests to read documents. We also use Cloudflare Web Analytics on all pages, including the calendar (/app), to count visits and check speed. It does not use cookies, so it works regardless of your cookie choice. It does not receive your tasks, uploaded files or invite codes. You can object by email or block static.cloudflareinsights.com in your browser. ${ext('https://www.cloudflare.com/privacypolicy/', 'Cloudflare privacy policy')}</p><p>On the email login, sign-up and password reset screens, Cloudflare Turnstile checks that you are not an automated program. Your IP address, browser information and similar details are sent to Cloudflare, which also uses them to improve its bot detection. Supabase, our login provider, verifies the result. ${ext('https://www.cloudflare.com/turnstile-privacy-policy/', 'Turnstile privacy notice')}</p>
<h3>Google and Microsoft (statistics, page recording, ads)</h3><p>See “Cookies” below.</p>
<h3>Members of the same calendar</h3><p>They can see the calendar name, member names and the tasks shared with them. They cannot see your email address or your other calendars.</p>
<h2 id="cookies">4. Cookies</h2>
<p><strong>Outside Korea</strong>, or if we cannot tell where you are, Google Analytics, Microsoft Clarity and Google AdSense load only after you press “Accept”. <strong>In Korea</strong> they load when you open a page, and you can turn them off at any time. If your browser sends a Global Privacy Control signal, we treat it as “Decline” unless you accept yourself.</p>
<p><button type="button" class="link" data-cookie-settings>Change your cookie choice</button></p>
<ul><li><strong>Google Analytics</strong> makes visit statistics on all pages, including the calendar (/app). ${ext('https://policies.google.com/privacy', 'Google privacy policy')}</li>
<li><strong>Microsoft Clarity</strong> records how pages are used as replays and heatmaps. Microsoft may use this data for its own services, including advertising. It is never loaded on the calendar (/app), where family entries and documents are shown. ${ext('https://privacy.microsoft.com/privacystatement', 'Microsoft privacy statement')}</li>
<li><strong>Google AdSense</strong> may show ads on some article pages. Google and other vendors use cookies to show ads based on your visits to this and other sites. You can turn off personalised ads in ${ext('https://adssettings.google.com', 'Google Ads Settings')} and read ${ext('https://policies.google.com/technologies/partner-sites', 'how Google uses this data')}. We do not load ads in the European Economic Area, the United Kingdom or Switzerland, or on the calendar (/app).</li>
<li><strong>Needed for the site to work:</strong> your browser’s storage keeps your login, a received invite, your language, the last calendar you opened and your cookie choice. This does not need consent and is not used for advertising.</li></ul>
<p>Fonts are served from our own site, so no data goes to a font provider.</p>
<h2>5. Your rights</h2><p>Wherever you live, you can ask us to:</p>
<ul><li>tell you what data we hold about you and give you a copy</li><li>correct or delete it</li><li>restrict or stop processing, or object to it</li><li>give you your data in a commonly used file format</li></ul>
<p>You can withdraw consent at any time: use the cookie button above, or turn reminders off on the Members screen. This does not affect processing that already took place. You can edit, delete and export (.ics) your tasks in the calendar and delete your account yourself. For anything else, email ${mail}. We may need to check that the account is yours. We reply within one month, it is free, and we will not treat you worse for using your rights.</p>
<p>You can also complain to a data protection authority. In Korea, this is the Personal Information Infringement Report Center (dial 118). In the European Economic Area, the United Kingdom or Switzerland, you can contact the authority where you live.</p>
<p><strong>California and other US states:</strong> we do not sell personal data for money. Advertising and page recording cookies may count as “sharing” under some state laws. They load only if you accept, and we follow Global Privacy Control.</p>
<h2>6. Children</h2><p>The service is for parents and other adults. You must be at least 14 to sign up. If the law where you live sets a higher age for agreeing to this yourself (up to 16 in parts of Europe), that age applies. When you add a child as a member, use a nickname instead of a real name, and cover names and schools before uploading documents. If you think a child has signed up, tell us and we will delete the account.</p>
<h2 id="withdrawal">7. Deleting your account</h2><p>Log in to the <a href="${APP}">calendar</a>, open “Members”, choose “Delete account” under “My account” and confirm. It takes effect right away and cannot be undone.</p>
<ul><li><strong>Deleted right away:</strong> your email, password and social login connection, your usage record and reminder devices, all tasks and member names in calendars where only you have an account, and tasks in shared calendars that no remaining member can see.</li>
<li><strong>Stays:</strong> tasks you shared with others and your name in their member list, so that they can keep using the calendar. They can edit or delete these.</li>
<li>Backups or logs held by our database provider disappear when its retention period ends. Email records at Resend disappear 30 days after sending. Files already sent to OpenAI follow OpenAI’s retention rules above.</li>
<li>If you used social login, also remove the connection in your Kakao, Naver or Google account settings.</li>
<li>If you cannot log in, email us and we will delete the account after checking that it is yours.</li></ul>
<h2>8. Security</h2><p>Connections are encrypted, passwords are stored only as hashes, and the database itself limits each member to the tasks shared with them. No system is completely secure. If a breach puts you at risk, we will inform you and the authorities as the law requires.</p>
<h2>9. Changes and language</h2><p>We post changes on this page with a new effective date. This policy is also available in <a href="/privacy/" lang="ko">한국어</a>. If the two differ, the Korean version applies, unless the law where you live gives you stronger protection.</p></main>`,
};

const terms = {
  path: '/en/terms/',
  ko: '/terms/',
  title: 'Terms of Service',
  description: 'The conditions for using Family Notice, your responsibility to check results, and what is not allowed.',
  body: `<main class="article"><h1>Terms of Service</h1><p class="byline">Effective: ${site.policyUpdated}</p>
<h2>The service</h2><p>Family Notice (가족 알림장) is a free calendar that finds tasks and dates in documents you upload, together with articles about everyday paperwork. If you log in, you can save your calendar and share it with people you invite. It is run by ${site.operator}, an individual in the Republic of Korea, and is designed for people living in Korea.</p>
<h2>Check the results</h2><p>Automatic reading and translation can be wrong or incomplete. For important matters such as payments, submissions and medical appointments, check the original document and the organisation that sent it. Results are not official translations. Articles are general information and do not replace legal, tax or medical advice.</p>
<h2>Documents you may upload</h2><p>Upload only documents you have the right to use. If they contain other people’s personal information, cover it or get their consent.</p>
<h2>Accounts and sharing</h2><p>You must be at least 14 to sign up, or older if the law where you live requires it. Keep your password and invite links safe. Anyone who uses an invite link can see tasks shared with them in that calendar. You can delete your account at any time on the Members screen. The <a href="/en/privacy/#withdrawal">Privacy Policy</a> explains what is deleted.</p>
<h2>What is not allowed</h2><ul><li>Calling the document reader repeatedly by automated means, or using several accounts to get around the daily limit</li><li>Disrupting the service or bypassing its security</li><li>Uploading files that are illegal or violate other people’s rights</li></ul>
<h2>Changes to the service</h2><p>Because the service is free, we may change or stop features for cost or technical reasons. We announce important changes on the site.</p>
<h2>Applicable law</h2><p>These terms are governed by the law of the Republic of Korea. This does not take away rights that the consumer law where you live gives you and that cannot be waived.</p>
<h2>Language</h2><p>These terms are also available in <a href="/terms/" lang="ko">한국어</a>. If the two differ, the Korean version applies, unless the law where you live gives you stronger protection.</p>
<h2>Contact</h2><p>${mail}</p></main>`,
};

export const enPages = [home, guideIndex, ...enGuides.map(article), privacy, terms].map((page) => ({ ...page, lang: 'en' }));
