// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// Node 환경으로 도는 시험(tests/notify.test.js)에는 화면이 없다.
if (typeof window !== 'undefined') {
  // jsdom의 브라우저 언어는 영어다. 시험은 따로 정하지 않으면 한국어 화면을 본다.
  localStorage.setItem('family-notice-lang', 'ko');

  // jsdom에는 scrollTo가 구현되어 있지 않다.
  window.scrollTo = () => {};

  // jsdom에는 dialog를 여닫는 기능도 없다.
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
  };
}
