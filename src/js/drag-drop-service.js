// خدمة السحب والإفلات: تقبل ملفات محلية أو رابط URI وتحوّلها إلى عناصر تشغيل.
export class DragDropService {
  constructor(dropzone, playerService, app) {
    this.dropzone = dropzone;
    this.playerService = playerService;
    this.app = app;
    this.dragDepth = 0; // عداد لتعقب دخول/خروج drag عبر عناصر متداخلة

    // تمييز حالة السحب على مستوى التطبيق.
    document.addEventListener('dragenter', (e) => {
      if (!this.acceptsDrag(e)) return;
      e.preventDefault();
      this.dragDepth += 1;
      this.app.classList.add('is-dragging');
    });

    document.addEventListener('dragover', (e) => {
      if (!this.acceptsDrag(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    });

    document.addEventListener('dragleave', () => {
      if (this.dragDepth === 0) return;
      this.dragDepth -= 1;
      if (this.dragDepth === 0) this.app.classList.remove('is-dragging');
    });

    // إسقاط الملفات/الروابط على أي مكان في الصفحة.
    document.addEventListener('drop', (e) => {
      if (!this.acceptsDrag(e)) return;
      e.preventDefault();
      this.resetDragState();
      this.handleDrop(e.dataTransfer);
    });

    // تنظيف الحالة عند انتهاء السحب أو فقدان التركيز.
    ['dragend', 'blur'].forEach((eventName) => {
      window.addEventListener(eventName, () => this.resetDragState());
    });

    // تمييز منطقة الإسقاط نفسها.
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

  // تحديد ما إذا كان حدث السحب يحتوي ملفات أو رابطًا قابلاً للمعالجة.
  acceptsDrag(event) {
    const data = event.dataTransfer;
    if (!data) return false;
    const types = Array.from(data.types);
    if (types.includes('Files')) return true;
    if (!types.includes('text/uri-list')) return false;
    return !this.isTextEntry(event.target);
  }

  // عدم اعتراض السحب داخل حقول الإدخال النصية.
  isTextEntry(target) {
    return target instanceof Element && target.closest('input, textarea, [contenteditable="true"]') !== null;
  }

  // إعادة حالة السحب إلى الوضع الافتراضي.
  resetDragState() {
    this.dragDepth = 0;
    this.app.classList.remove('is-dragging');
    this.dropzone.classList.remove('dragover');
  }

  // معالجة البيانات المُسقطة: ملفات أولًا، ثم روابط نصية.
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
