// امتدادات الملفات المدعومة حسب نوع الوسائط/الملف.
export const EXT_PATTERNS = {
  video: /\.(mp4|webm|ogg|ogv|mov|mkv|avi|m4v|3gp)$/i,
  audio: /\.(mp3|wav|flac|aac|m4a|oga|opus|wma|weba)$/i,
  image: /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif|ico|tiff?)$/i,
  text: /\.(txt|md|markdown|log|csv|json|xml|html?|css|js|ts|py|sh|ya?ml|ini|conf|toml|srt|vtt)$/i,
  subtitle: /\.(srt|vtt)$/i,
  playlist: /\.(m3u8?|pls)$/i,
};

// التسميات المعروضة للمستخدم حسب النوع.
export const TYPE_LABELS = {
  video: 'Video',
  audio: 'Audio',
  image: 'Image',
  text: 'Text',
  subtitle: 'Subtitle',
  playlist: 'Playlist',
};

// أوضاع التكرار المتاحة بالترتيب (يُتنقَّل بينها زر Loop).
export const LOOP_MODES = ['off', 'one', 'all'];

// نصوص واجهة زر التكرار لكل وضع.
export const LOOP_LABELS = {
  off: 'Loop off',
  one: 'Loop one',
  all: 'Loop all',
};

// نقطة التوقف المستخدمة لسلوك الواجهة على الشاشات الصغيرة.
export const RAIL_MEDIA_QUERY = '(max-width: 46rem)';

// مفاتيح التخزين في localStorage.
export const STORAGE_VOLUME_KEY = 'vlcweb.volume';
export const STORAGE_POSITIONS_KEY = 'vlcweb.positions';

// حدّ أقصى لعدد مواضع التشغيل المحفوظة (لتجنب نمو التخزين بلا حد).
export const MAX_SAVED_POSITIONS = 50;

// لا نحفظ/لا نسترجع الموضع إذا كان قريبًا جدًا من البداية أو النهاية.
export const RESUME_MIN_SECONDS = 3;
export const RESUME_END_MARGIN = 5;
