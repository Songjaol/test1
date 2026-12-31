import { lang, setLang } from '../i18n';
import { inviteLink, readInvite } from '../invite';

function LanguageSwitch() {
  const next = lang === 'ko' ? 'en' : 'ko';

  function change() {
    // 초대를 받은 사람이 언어를 바꿔도 초대 화면으로 돌아오게 한다.
    const { code } = readInvite();
    if (code) window.history.replaceState(null, '', inviteLink(code));
    setLang(next);
  }

  // 지금 화면의 언어를 못 읽는 사람이 찾는 버튼이라 바꿀 언어로 적는다.
  return <button type="button" className="text" lang={next} onClick={change}>{next === 'en' ? 'English' : '한국어'}</button>;
}

export default LanguageSwitch;
