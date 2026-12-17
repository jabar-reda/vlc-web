// Handles global keyboard shortcuts for playback.
export class KeyboardService {
  constructor(playerService) {
    document.addEventListener('keydown', (e) => {
      // Ignore shortcuts while typing in editable fields.
      const target = e.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable)
          return;
      }
      // Let focused buttons handle Space/Enter natively.
      if (
        target instanceof Element &&
        target.closest('button') &&
        (e.key === ' ' || e.key === 'Enter')
      )
        return;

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

  // Toggle fullscreen for the document.
  toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }
}
