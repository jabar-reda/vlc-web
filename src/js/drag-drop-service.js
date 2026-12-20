// Handles drag-and-drop of files and URI links into the player.
export class DragDropService {
  constructor(dropzone, playerService, app) {
    this.dropzone = dropzone;
    this.playerService = playerService;
    this.app = app;
    this.dragDepth = 0; // Track nested dragenter/dragleave events.

    // Show the global drag overlay for accepted drags.
    document.addEventListener('dragenter', (e) => {
      if (!this.acceptsDrag(e)) return;
      e.preventDefault();
      this.dragDepth += 1;
      this.app.classList.add('is-dragging');
      this.updateDragCount(e);
    });

    document.addEventListener('dragover', (e) => {
      if (!this.acceptsDrag(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
      this.updateDragCount(e);
    });

    document.addEventListener('dragleave', () => {
      if (this.dragDepth === 0) return;
      this.dragDepth -= 1;
      if (this.dragDepth === 0) this.app.classList.remove('is-dragging');
    });

    // Handle files/links dropped anywhere on the page.
    document.addEventListener('drop', (e) => {
      if (!this.acceptsDrag(e)) return;
      e.preventDefault();
      this.resetDragState();
      this.handleDrop(e.dataTransfer);
    });

    // Reset drag state when the drag ends or the window loses focus.
    ['dragend', 'blur'].forEach((eventName) => {
      window.addEventListener(eventName, () => this.resetDragState());
    });

    // Keep the dropzone highlight in sync.
    dropzone.addEventListener('dragenter', (e) => {
      if (!this.acceptsDrag(e)) return;
      e.preventDefault();
      dropzone.classList.add('dragover');
    });

    dropzone.addEventListener('dragover', (e) => {
      if (!this.acceptsDrag(e)) return;
      e.preventDefault();
    });

    dropzone.addEventListener('dragleave', (e) => {
      if (dropzone.contains(e.relatedTarget)) return;
      dropzone.classList.remove('dragover');
    });

    dropzone.addEventListener('drop', () => dropzone.classList.remove('dragover'));
  }

  // Accept file drags, or URI drags when the target is not a text input.
  acceptsDrag(event) {
    const data = event.dataTransfer;
    if (!data) return false;
    const types = Array.from(data.types);
    if (types.includes('Files')) return true;
    if (!types.includes('text/uri-list')) return false;
    return !this.isTextEntry(event.target);
  }

  // True when the drag target is an editable text field.
  isTextEntry(target) {
    return (
      target instanceof Element &&
      target.closest('input, textarea, [contenteditable="true"]') !== null
    );
  }

  // Clear drag depth and visual drag classes.
  resetDragState() {
    this.dragDepth = 0;
    this.app.classList.remove('is-dragging');
    this.dropzone.classList.remove('dragover');
    delete this.dropzone.dataset.dragCount;
    delete this.dropzone.dataset.dragLabel;
  }

  getFileCount(event) {
    const data = event.dataTransfer;
    if (!data) return 0;
    const items = Array.from(data.items || []).filter((item) => item.kind === 'file');
    if (items.length) return items.length;
    if (data.files && data.files.length) return data.files.length;
    return 0;
  }

  updateDragCount(event) {
    const count = this.getFileCount(event);
    if (count > 0) {
      this.dropzone.dataset.dragCount = String(count);
      this.dropzone.dataset.dragLabel =
        count === 1 ? 'Drop 1 file to play' : `Drop ${count} files to play`;
      return;
    }

    const types = Array.from(event.dataTransfer?.types || []);
    if (types.includes('Files')) {
      delete this.dropzone.dataset.dragCount;
      this.dropzone.dataset.dragLabel = 'Drop files to play';
      return;
    }

    delete this.dropzone.dataset.dragCount;
    this.dropzone.dataset.dragLabel = 'Drop link to play';
  }

  // Prefer dropped files; fall back to the first dropped URI.
  handleDrop(dataTransfer) {
    if (!dataTransfer) return;

    const files = [];
    for (const item of Array.from(dataTransfer.items || [])) {
      if (item.kind !== 'file' || !item.getAsFile) continue;
      const file = item.getAsFile();
      if (file && !(file.size === 0 && file.type === '')) files.push(file);
    }
    if (!files.length && dataTransfer.files) {
      for (const file of Array.from(dataTransfer.files)) files.push(file);
    }
    if (files.length) {
      this.playerService.addFiles(files);
      return;
    }

    const raw = dataTransfer.getData('text/uri-list') || dataTransfer.getData('text/plain') || '';
    const first = raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line && !line.startsWith('#'));
    if (first) {
      this.playerService.addUrl(first);
    }
  }
}
