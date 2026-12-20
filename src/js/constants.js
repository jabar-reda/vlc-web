// File extension patterns used to classify media items.
export const EXT_PATTERNS = {
  video: /\.(mp4|webm|ogg|ogv|mov|mkv|avi|m4v|3gp)$/i,
  audio: /\.(mp3|wav|flac|aac|m4a|oga|opus|wma|weba)$/i,
  image: /\.(jpg|jpeg|png|gif|webp|bmp|svg|avif|ico|tiff?)$/i,
  text: /\.(txt|md|markdown|log|csv|json|xml|html?|css|js|ts|py|sh|ya?ml|ini|conf|toml|srt|vtt)$/i,
  subtitle: /\.(srt|vtt)$/i,
  playlist: /\.(m3u8?|pls)$/i,
};

// Human-readable labels for each item type.
export const TYPE_LABELS = {
  video: 'Video',
  audio: 'Audio',
  image: 'Image',
  text: 'Text',
  subtitle: 'Subtitle',
  playlist: 'Playlist',
};

// Playback loop modes cycled by the loop button.
export const LOOP_MODES = ['off', 'one', 'all'];

// Accessible labels for each loop mode.
export const LOOP_LABELS = {
  off: 'Loop off',
  one: 'Loop one',
  all: 'Loop all',
};

// Breakpoint used to auto-collapse the playlist rail on small screens.
export const RAIL_MEDIA_QUERY = '(max-width: 46rem)';

// localStorage keys.
export const STORAGE_VOLUME_KEY = 'vlcweb.volume';
export const STORAGE_POSITIONS_KEY = 'vlcweb.positions';
export const STORAGE_SPEED_KEY = 'vlcweb.speed';

// Playback speed options and default.
export const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
export const DEFAULT_PLAYBACK_SPEED = 1;

// Maximum number of saved resume positions.
export const MAX_SAVED_POSITIONS = 50;

// Resume thresholds (seconds).
export const RESUME_MIN_SECONDS = 3;
export const RESUME_END_MARGIN = 5;

// Built-in demo items seeded into the playlist on startup (loaded only on click).
// Files live in assets/; remote:true marks them as fixed project assets
// so playlist clearing never treats their URLs as revocable blob URLs.
export const DEFAULT_ITEMS = [
  {
    name: 'Default demo animation',
    type: 'video',
    url: './assets/default-demo.mp4',
    remote: true,
    isDefault: true,
  },
  {
    name: 'Default demo image',
    type: 'image',
    url: './assets/default-image.svg',
    remote: true,
    isDefault: true,
  },
  {
    name: 'Default demo text',
    type: 'text',
    url: './assets/default-text.txt',
    remote: true,
    isDefault: true,
  },
];
