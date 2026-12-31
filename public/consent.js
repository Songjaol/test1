// 방문 통계(Google 애널리틱스), 화면 녹화(Clarity), 광고(AdSense)는 이 파일만 불러온다.
// 한국에서 온 방문자에게는 바로 불러오고, 그 밖의 나라나 나라를 모를 때는 동의한 뒤에만 불러온다.
// 유럽 경제 지역, 영국, 스위스의 광고에는 Google이 인증한 동의 도구가 필요해서, 동의해도 광고는 넣지 않는다.
(() => {
  const { gtm, clarity, ads, ask } = document.currentScript.dataset;
  const KEY = 'cookie-consent';
  const NO_ADS = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH GG JE IM GI'.split(' ');
  const en = document.documentElement.lang === 'en';
  let loaded = false;

  function read() {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  }

  function add(src, attributes = {}) {
    const tag = document.createElement('script');
    Object.assign(tag, { async: true, src }, attributes);
    document.head.append(tag);
  }

  function load(country) {
    if (loaded) return;
    loaded = true;
    // 나라를 모르면 광고를 넣지 않는 쪽으로 정한다.
    const adsAllowed = Boolean(country) && !NO_ADS.includes(country);
    const ad = adsAllowed ? 'granted' : 'denied';
    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: ad, ad_user_data: ad, ad_personalization: ad });
    gtag('js', new Date());
    add(`https://www.googletagmanager.com/gtm.js?id=${gtm}`);
    if (clarity) {
      window.clarity = window.clarity || function queue() { (window.clarity.q = window.clarity.q || []).push(arguments); };
      window.clarity('consentv2', { ad_Storage: ad, analytics_Storage: 'granted' });
      add(`https://www.clarity.ms/tag/${clarity}`);
    }
    if (ads && adsAllowed) add(`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ads}`, { crossOrigin: 'anonymous' });
  }

  async function findCountry() {
    try {
      const response = await fetch('/cdn-cgi/trace', { signal: AbortSignal.timeout(5000) }); // Cloudflare가 알려 주는 접속 나라
      return (await response.text()).match(/^loc=([A-Z]{2})$/m)?.[1] ?? '';
    } catch {
      return '';
    }
  }

  function removeCookies() {
    const domains = ['', `; domain=${location.hostname}`, `; domain=.${location.hostname}`];
    for (const name of document.cookie.split(';').map((c) => c.split('=')[0].trim())) {
      if (/^(_ga|_gid|_gat|_gcl|_cl|__gads|__gpi|__eoi)/.test(name)) {
        for (const domain of domains) document.cookie = `${name}=; max-age=0; path=/${domain}`;
      }
    }
  }

  function choose(value, country) {
    try {
      localStorage.setItem(KEY, value);
    } catch {
      // 저장할 수 없으면 다음에 다시 묻는다.
    }
    document.getElementById('consent')?.remove();
    if (value === 'yes') {
      load(country);
      return;
    }
    removeCookies();
    if (loaded) location.reload(); // 이미 실행 중인 통계와 녹화를 멈춘다.
  }

  function show(country) {
    if (document.getElementById('consent')) return;
    const box = document.createElement('section');
    box.id = 'consent';
    box.setAttribute('aria-label', en ? 'Cookie choices' : '쿠키 선택');
    // site.css의 예전 사본을 가진 방문자에게도 제대로 보이도록 모양을 여기서 정한다.
    box.style.cssText = 'position:fixed;inset:auto 0 0;z-index:9;padding:16px 20px;border-top:2px solid #16161a;background:#fff;color:#16161a;font-size:16px;line-height:1.6';
    const inner = document.createElement('div');
    inner.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px 20px;align-items:center;max-width:1080px;margin:auto';
    const text = document.createElement('p');
    text.style.cssText = 'flex:1 1 320px;margin:0';
    text.append(
      en
        ? 'May we use cookies from Google and Microsoft for visit statistics, page recordings and, in some countries, ads? The site works the same if you decline. '
        : '방문 통계, 화면 이용 기록, 일부 나라의 광고를 위해 Google과 Microsoft의 쿠키를 써도 될까요? 거부해도 똑같이 쓸 수 있어요. '
    );
    const link = document.createElement('a');
    link.href = en ? '/en/privacy/#cookies' : '/privacy/#ads';
    link.textContent = en ? 'Learn more' : '자세히 보기';
    text.append(link);
    inner.append(text);
    // 거부도 동의만큼 쉽게 고를 수 있도록 같은 모양으로 둔다.
    for (const [value, label] of [['no', en ? 'Decline' : '거부'], ['yes', en ? 'Accept' : '동의']]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.style.cssText = 'min-width:110px;min-height:46px;border:1px solid #16161a;border-radius:8px;background:#fff;color:inherit;font:inherit;font-weight:600;cursor:pointer';
      button.addEventListener('click', () => choose(value, country));
      inner.append(button);
    }
    box.append(inner);
    document.body.append(box);
  }

  async function start() {
    const saved = read();
    // 브라우저가 보내는 추적 거부 신호(GPC)는 거부로 본다. 직접 동의한 경우만 예외다.
    if (saved === 'no' || (!saved && navigator.globalPrivacyControl)) return;
    const country = await findCountry();
    // 기다리는 사이에 직접 골랐으면 그 선택을 따른다.
    if (read() !== saved) return;
    if (saved === 'yes' || country === 'KR') load(country);
    else if (ask) show(country);
  }

  document.addEventListener('click', async (event) => {
    if (event.target.closest?.('[data-cookie-settings]')) show(await findCountry());
  });
  start();
})();
