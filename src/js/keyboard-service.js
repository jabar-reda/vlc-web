// خدمة اختصارات لوحة المفاتيح للتحكم بالمشغل.
export class KeyboardService {
  constructor(playerService) {
    document.addEventListener('keydown', e => {
      // تجاهل الكتابة داخل حقول الإدخال.
      if (e.target.tagName === 'INPUT') return;
      // ترك مسافة/Enter لسلوك الأزرار الافتراضي عند التركيز على زر.
      if (e.target instanceof Element && e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;

      switch (e.key) {
        case ' ':
          e.preventDefault();
          playerService.playPause();
          break;
        case 'ArrowLeft':
          playerService.rewind();
          break;
        case 'ArrowRight':
          playerService.forward();
          break;
        case 'ArrowUp':
          e.preventDefault();
          playerService.setVolume(Math.min(1, playerService.getVolume() + 0.1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          playerService.setVolume(Math.max(0, playerService.getVolume() - 0.1));
          break;
        case 'n':
        case 'N':
          playerService.next();
          break;
        case 'p':
        case 'P':
          playerService.prev();
          break;
        case 'm':
        case 'M':
          playerService.toggleMute();
          break;
        case 'f':
        case 'F':
          this.toggleFullscreen();
          break;
        case 's':
        case 'S':
          playerService.stop();
          break;
      }
    });
  }

  // تبديل وضع ملء الشاشة على مستوى الصفحة.
  toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      document.documentElement.requestFullscreen();
    }
  }
}
