// Handles global keyboard shortcuts for playback.
export class KeyboardService {
  constructor(playerService, showHud = () => {}) {
    this.playerService = playerService;
    this.showHud = showHud;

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
        case ' ': {
          e.preventDefault();
          const willPlay = playerService.video.paused;
          playerService.playPause();
          this.showHud(willPlay ? 'Play' : 'Pause');
          break;
        }
        case 'ArrowLeft':
          playerService.rewind();
          this.showHud('Seek', '-10s');
          break;
        case 'ArrowRight':
          playerService.forward();
          this.showHud('Seek', '+10s');
          break;
        case 'ArrowUp': {
          e.preventDefault();
          const nextVolume = Math.min(1, playerService.getVolume() + 0.1);
          playerService.setVolume(nextVolume);
          this.showHud('Volume', `${Math.round(nextVolume * 100)}%`);
          break;
        }
        case 'ArrowDown': {
          e.preventDefault();
          const nextVolume = Math.max(0, playerService.getVolume() - 0.1);
          playerService.setVolume(nextVolume);
          this.showHud('Volume', `${Math.round(nextVolume * 100)}%`);
          break;
        }
        case 'n':
        case 'N':
          playerService.next();
          this.showHud('Next');
          break;
        case 'p':
        case 'P':
          playerService.prev();
          this.showHud('Previous');
          break;
        case 'm':
        case 'M': {
          const willMute = !playerService.getIsMuted();
          playerService.toggleMute();
          this.showHud(willMute ? 'Muted' : 'Sound on');
          break;
        }
        case 'f':
        case 'F': {
          const willEnterFullscreen = !document.fullscreenElement;
          this.toggleFullscreen();
          this.showHud(willEnterFullscreen ? 'Fullscreen' : 'Exit fullscreen');
          break;
        }
        case 's':
        case 'S':
          playerService.stop();
          this.showHud('Stop');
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
