import { LOOP_MODES, RESUME_END_MARGIN, RESUME_MIN_SECONDS } from './constants.js';
import { classify, typeLabel } from './utils.js';
import {
  isSupportedSource,
  srtToVtt,
  entryName,
  buildEntry,
  readM3U,
  readPLS,
} from './playlist.js';
import {
  itemKey,
  readSavedPositions,
  savePosition,
  removeSavedPosition,
} from './storage.js';

const noop = () => {};

// الخدمة المركزية للمشغل: تدير قائمة التشغيل، العنصر الحالي، وحالة التشغيل.
export class PlayerService {
  constructor(elements, uiState, callbacks = {}) {
    // حالة قائمة التشغيل والتشغيل.
    this.items = [];
    this.currentIndex = -1;
    this.isPlaying = false;
    this.isShuffled = false;
    this.loopMode = 'off';
    this.uiState = uiState;

    // حالة الترجمة الحالية (إن وُجدت).
    this.subtitleUrl = null;
    this.subtitleTrack = null;

    // callbacks للواجهة (تُمرَّر من main.js لتجنب الاعتماد الدائري على ui.js).
    this.callbacks = {
      onPlaylistChange: callbacks.onPlaylistChange || noop,
      onStatus: callbacks.onStatus || noop,
      onHideStatus: callbacks.onHideStatus || noop,
      onDurationSync: callbacks.onDurationSync || noop,
      onTransportSync: callbacks.onTransportSync || noop,
    };

    // مراجع عناصر الوسائط/الواجهة التي تحتاجها الخدمة.
    this.video = elements.video;
    this.imageView = elements.imageView;
    this.textView = elements.textView;
    this.audioView = elements.audioView;
    this.audioTitle = elements.audioTitle;
    this.dropzone = elements.dropzone;
    this.placeholder = elements.placeholder;
    this.nowPlaying = elements.nowPlaying;
    this.seekbar = elements.seekbar;
    this.currentTimeEl = elements.currentTime;
    this.totalTimeEl = elements.totalTime;

    this.setupEventListeners();
  }

  // ربط أحداث عنصر الفيديو/الصورة بتحديث الحالة الداخلية.
  setupEventListeners() {
    this.video.addEventListener('play', () => this.isPlaying = true);
    this.video.addEventListener('pause', () => this.isPlaying = false);
    this.video.addEventListener('ended', () => this.handleEnded());
    this.video.addEventListener('error', () => this.handleError());
    this.imageView.addEventListener('error', () => this.handleImageError());
  }

  // تحميل عنصر من قائمة التشغيل حسب الفهرس.
  loadItem(index) {
    this.uiState.isSeeking = false;
    if (index < 0 || index >= this.items.length) return;
    this.saveCurrentPosition();

    const item = this.items[index];
    this.currentIndex = index;

    this.clearSubtitle();
    this.callbacks.onHideStatus();
    this.hideAllMedia();

    // اختيار مسار العرض حسب نوع الملف.
    if (item.type === 'video' || item.type === 'audio') {
      if (item.type === 'audio') {
        this.audioTitle.textContent = item.name;
        this.audioView.style.display = 'flex';
      } else {
        this.video.style.display = 'block';
      }
      this.video.src = item.url;
      this.video.load();
      this.video.play().catch(() => {});
    } else if (item.type === 'image') {
      this.imageView.style.display = 'block';
      this.imageView.src = item.url;
      this.video.removeAttribute('src');
      this.video.load();
      this.resetSeekUI();
    } else {
      // ملف نصي/غير وسائط: نعرضه في عارض النص.
      this.textView.style.display = 'block';
      this.video.removeAttribute('src');
      this.video.load();
      this.resetSeekUI();
      this.loadTextFile(item);
    }

    // تحديث عنوان "يعمل الآن".
    this.nowPlaying.textContent = '';
    const typeSpan = document.createElement('span');
    typeSpan.className = 't';
    typeSpan.textContent = typeLabel(item.type);
    this.nowPlaying.appendChild(typeSpan);
    this.nowPlaying.appendChild(document.createTextNode(` \u2013 ${item.name}`));
    this.callbacks.onPlaylistChange();
  }

  // إذا كان "فيديو" بلا أبعاد مرئية، نعامله كصوت (واجهة الغلاف الصوتي).
  showAudioIfNoPicture() {
    if (this.video.videoWidth > 0) return;
    const item = this.items[this.currentIndex];
    if (!item || item.type !== 'video') return;
    this.video.style.display = 'none';
    this.audioTitle.textContent = item.name;
    this.audioView.style.display = 'flex';
  }

  // إخفاء كل عارضات الوسائط وإيقاف الفيديو.
  hideAllMedia() {
    this.video.pause();
    this.video.style.display = 'none';
    this.imageView.style.display = 'none';
    this.textView.style.display = 'none';
    this.audioView.style.display = 'none';
    this.placeholder.style.display = 'none';
  }

  // إعادة ضبط واجهة شريط التقدم عند عدم وجود مدة زمنية.
  resetSeekUI() {
    this.seekbar.value = '0';
    this.seekbar.style.setProperty('--progress', '0%');
    this.currentTimeEl.textContent = '00:00';
    this.totalTimeEl.textContent = '--:--';
  }

  // تشغيل/إيقاف مؤقت للعنصر الحالي (فيديو/صوت فقط).
  playPause() {
    const item = this.items[this.currentIndex];
    if (!item || (item.type !== 'video' && item.type !== 'audio')) return;
    if (this.video.paused) {
      this.video.play().catch(() => {});
    } else {
      this.video.pause();
    }
  }

  // إيقاف التشغيل وإرجاع المؤشر للبداية.
  stop() {
    this.video.pause();
    this.video.currentTime = 0;
    this.isPlaying = false;
  }

  // تفريغ مصدر الفيديو الحالي وتنظيف الترجمة.
  unload() {
    this.stop();
    this.clearSubtitle();
    this.video.removeAttribute('src');
    this.video.load();
  }

  // إرفاق ملف ترجمة (SRT يتم تحويله إلى VTT).
  async attachSubtitle(file) {
    this.clearSubtitle();

    const name = file.name.toLowerCase();
    const isVtt = name.endsWith('.vtt');
    if (!isVtt && !name.endsWith('.srt')) {
      this.callbacks.onStatus({
        title: 'Subtitle format not supported',
        detail: 'Only .vtt and .srt subtitle files can be attached.',
      });
      return;
    }

    try {
      const blob = isVtt ? file : new Blob([srtToVtt(await file.text())], { type: 'text/vtt' });
      this.subtitleUrl = URL.createObjectURL(blob);

      const track = document.createElement('track');
      track.kind = 'subtitles';
      track.label = file.name;
      track.srclang = 'und';
      track.default = true;
      track.src = this.subtitleUrl;
      this.video.appendChild(track);
      this.subtitleTrack = track;
      track.track.mode = 'showing';
    } catch (e) {
      this.callbacks.onStatus({
        title: 'Could not read the subtitle file',
        detail: `${file.name} could not be loaded.`,
      });
    }
  }

  // إزالة الترجمة الحالية وتحرير الـ Object URL.
  clearSubtitle() {
    if (this.subtitleTrack) {
      this.subtitleTrack.remove();
      this.subtitleTrack = null;
    }
    if (this.subtitleUrl) {
      URL.revokeObjectURL(this.subtitleUrl);
      this.subtitleUrl = null;
    }
  }

  // حفظ موضع التشغيل الحالي للعنصر (إن كان مناسبًا للحفظ).
  saveCurrentPosition() {
    const item = this.items[this.currentIndex];
    if (!item || (item.type !== 'video' && item.type !== 'audio')) return;
    const time = this.video.currentTime;
    if (!isFinite(time) || time < 1) return;
    const duration = this.video.duration;
    if (isFinite(duration) && duration - time < RESUME_END_MARGIN) return;
    savePosition(item, Math.floor(time));
  }

  // استرجاع موضع التشغيل المحفوظ بعد تحميل بيانات الوسائط.
  restorePosition() {
    const item = this.items[this.currentIndex];
    if (!item || (item.type !== 'video' && item.type !== 'audio')) return;
    const saved = readSavedPositions()[itemKey(item)];
    if (!isFinite(saved) || saved < RESUME_MIN_SECONDS) return;
    const duration = this.video.duration;
    if (!isFinite(duration) || saved > duration - RESUME_END_MARGIN) return;
    this.video.currentTime = saved;
  }

  // اختيار فهرس عشوائي مختلف عن الحالي (إن أمكن).
  randomIndex() {
    if (this.items.length === 1) return this.currentIndex;
    let idx;
    do { idx = Math.floor(Math.random() * this.items.length); }
    while (idx === this.currentIndex);
    return idx;
  }

  // الانتقال إلى العنصر التالي.
  next() {
    if (!this.items.length) return;
    let idx;
    if (this.isShuffled) {
      idx = this.randomIndex();
    } else {
      idx = (this.currentIndex + 1) % this.items.length;
    }
    this.loadItem(idx);
  }

  // الانتقال إلى العنصر السابق.
  prev() {
    if (!this.items.length) return;
    let idx;
    if (this.isShuffled) {
      idx = this.randomIndex();
    } else {
      idx = (this.currentIndex - 1 + this.items.length) % this.items.length;
    }
    this.loadItem(idx);
  }

  // ترجيع 10 ثوانٍ.
  rewind() {
    this.video.currentTime = Math.max(0, this.video.currentTime - 10);
  }

  // تقديم 10 ثوانٍ.
  forward() {
    this.video.currentTime = Math.min(this.video.duration || Infinity, this.video.currentTime + 10);
  }

  // تبديل وضع الخلط.
  toggleShuffle() {
    this.isShuffled = !this.isShuffled;
  }

  // تدوير وضع التكرار (off -> one -> all).
  cycleLoop() {
    const nextMode = LOOP_MODES[(LOOP_MODES.indexOf(this.loopMode) + 1) % LOOP_MODES.length];
    this.loopMode = nextMode;
  }

  // كتم/إلغاء كتم الصوت.
  toggleMute() {
    this.video.muted = !this.video.muted;
  }

  // ضبط مستوى الصوت (0..1) وإلغاء الكتم عند التغيير اليدوي.
  setVolume(volume) {
    this.video.volume = Math.max(0, Math.min(1, volume));
    this.video.muted = false;
  }

  // إرجاع مستوى الصوت الفعلي للواجهة (0 عند الكتم).
  getVolume() {
    return this.video.muted ? 0 : this.video.volume;
  }

  // هل الصوت مكتوم فعليًا أو صفري؟
  getIsMuted() {
    return this.video.muted || this.video.volume === 0;
  }

  // إضافة ملفات محلية/قوائم تشغيل/ترجمات من FileList.
  async addFiles(files) {
    const entries = [];
    const subtitleFiles = [];
    let skipped = 0;

    for (const file of Array.from(files)) {
      const type = classify(file.name);

      // ملاحظة: السلوك الحالي محفوظ كما كان (يفحص 'sub' وليس 'subtitle').
      if (type === 'sub') {
        subtitleFiles.push(file);
        continue;
      }

      if (type === 'playlist') {
        try {
          const text = await file.text();
          const parsed = file.name.toLowerCase().endsWith('.pls') ? readPLS(text) : readM3U(text);
          entries.push(...parsed.entries);
          skipped += parsed.skipped;
        } catch (e) {
          this.callbacks.onStatus({
            title: 'Could not read the playlist',
            detail: `${file.name} could not be parsed.`,
          });
        }
        continue;
      }

      entries.push({
        name: file.name,
        type,
        url: URL.createObjectURL(file),
        file
      });
    }

    const start = this.items.length;
    this.items = [...this.items, ...entries];
    if (this.currentIndex === -1 && entries.length) {
      this.loadItem(start);
    } else if (entries.length) {
      this.callbacks.onPlaylistChange();
    }

    if (skipped > 0) {
      this.callbacks.onStatus({
        tone: 'notice',
        title: 'Some entries were skipped',
        detail: `${skipped} entries were skipped because only http and https links can be played.`,
      });
    }

    // إرفاق ملف ترجمة واحد إن وُجد وكان العنصر الحالي فيديو.
    if (subtitleFiles.length) {
      const current = this.items[this.currentIndex];
      if (current && current.type === 'video') {
        await this.attachSubtitle(subtitleFiles[0]);
      } else {
        this.callbacks.onStatus({
          title: 'Open a video first',
          detail: 'A subtitle file attaches to the video that is playing.',
        });
      }
    }
  }

  // إضافة رابط http/https إلى قائمة التشغيل وتشغيله.
  addUrl(url) {
    const trimmed = (url || '').trim();
    if (!isSupportedSource(trimmed)) {
      this.callbacks.onStatus({
        title: 'Link not supported',
        detail: 'Only http and https links can be opened.',
      });
      return false;
    }
    const fileName = entryName(trimmed);
    const item = { name: fileName, type: classify(fileName), remote: true, url: trimmed };
    this.items.push(item);
    this.loadItem(this.items.length - 1);
    return true;
  }

  // مسح قائمة التشغيل وتحرير Object URLs المحلية.
  clearPlaylist() {
    this.items.forEach(item => {
      if (item.url && !item.remote) URL.revokeObjectURL(item.url);
    });
    this.items = [];
    this.currentIndex = -1;
    this.nowPlaying.textContent = 'No file loaded';
    this.unload();
    this.hideAllMedia();
    this.callbacks.onHideStatus();
    this.placeholder.style.display = 'flex';
    this.callbacks.onPlaylistChange();
  }

  // تحميل محتوى ملف نصي وعرضه.
  async loadTextFile(item) {
    try {
      const res = await fetch(item.url);
      this.textView.textContent = await res.text();
    } catch (e) {
      this.textView.textContent = `Could not read file: ${item.name}`;
    }
  }

  // عند انتهاء الوسائط: احترام وضع التكرار ثم الانتقال/الإيقاف.
  handleEnded() {
    const item = this.items[this.currentIndex];
    if (item) removeSavedPosition(item);

    if (this.loopMode === 'one') {
      this.video.currentTime = 0;
      this.video.play().catch(() => {});
      return;
    }

    const isLast = this.currentIndex === this.items.length - 1;
    if (this.loopMode === 'off' && !this.isShuffled && isLast) {
      this.video.pause();
      this.video.currentTime = 0;
      return;
    }

    this.next();
  }

  // معالجة خطأ تشغيل الفيديو/الصوت.
  handleError() {
    const item = this.items[this.currentIndex];
    if (!item || (item.type !== 'video' && item.type !== 'audio')) return;
    const hasNext = this.items.length > 1;
    this.callbacks.onStatus({
      title: 'This file cannot be played',
      detail: `${item.name} uses a format this browser cannot decode.`,
      actionLabel: hasNext ? 'Play next item' : '',
      onAction: hasNext ? () => this.next() : null,
    });
  }

  // معالجة خطأ تحميل الصورة.
  handleImageError() {
    if (!this.imageView.getAttribute('src')) return;
    this.callbacks.onStatus({
      title: 'This image cannot be shown',
      detail: 'The file may be corrupted or use a format the browser cannot display.',
    });
  }
}
