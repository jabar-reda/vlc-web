"""Generate assets/default-demo.mp4 from the demo animation frames.

Development-only script (not used at runtime). Requires Pillow and ffmpeg:

    python scripts/generate-demo-video.py

The drawing mirrors drawDemoFrame in the former src/js/demo-video.js:
black background, expanding ring, fading title, bouncing orange ball,
and a progress bar along the bottom.
"""

import math
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

WIDTH = 640
HEIGHT = 360
FPS = 30
DURATION_MS = 5000
FRAME_COUNT = round(FPS * DURATION_MS / 1000)
ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "assets" / "default-demo.mp4"


def find_ffmpeg():
    found = shutil.which("ffmpeg")
    if found:
        return found
    # Fall back to the ffmpeg binary shipped with the imageio-ffmpeg package.
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        pass
    # Fall back to the WinGet Gyan.FFmpeg install location.
    winget_dir = Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft" / "WinGet" / "Packages"
    for candidate in winget_dir.glob("Gyan.FFmpeg*/**/ffmpeg.exe"):
        return str(candidate)
    return None


def draw_frame(progress):
    t = min(1.0, max(0.0, progress))
    image = Image.new("RGB", (WIDTH, HEIGHT), (0, 0, 0))
    draw = ImageDraw.Draw(image)
    center_x = WIDTH / 2
    center_y = HEIGHT / 2

    # Expanding ring behind the ball (grey approximates faded white on black).
    ring_r = HEIGHT * (0.1 + 0.3 * t)
    draw.ellipse(
        [center_x - ring_r, center_y - ring_r, center_x + ring_r, center_y + ring_r],
        outline=(89, 89, 89),
        width=3,
    )

    # Title fading in near the start of the clip.
    alpha = int(255 * min(1.0, t * 4))
    overlay = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    overlay_draw = ImageDraw.Draw(overlay)
    font = ImageFont.load_default(size=50)
    overlay_draw.text(
        (center_x, HEIGHT * 0.4),
        "VLC WEB",
        font=font,
        fill=(255, 255, 255, alpha),
        anchor="mm",
    )
    image = Image.alpha_composite(image.convert("RGBA"), overlay).convert("RGB")
    draw = ImageDraw.Draw(image)

    # Ball travelling left to right with a bounce.
    ball_x = WIDTH * (0.15 + 0.7 * t)
    bounce = abs(math.sin(t * math.pi * 3))
    ball_y = center_y + HEIGHT * 0.18 - bounce * HEIGHT * 0.22
    ball_r = HEIGHT * 0.07
    draw.ellipse(
        [ball_x - ball_r, ball_y - ball_r, ball_x + ball_r, ball_y + ball_r],
        fill=(255, 121, 0),
    )

    # Progress bar along the bottom edge.
    bar_height = 7
    bar_y = HEIGHT - bar_height * 2.5
    draw.rectangle([WIDTH * 0.1, bar_y, WIDTH * 0.9, bar_y + bar_height], fill=(51, 51, 51))
    draw.rectangle(
        [WIDTH * 0.1, bar_y, WIDTH * 0.1 + WIDTH * 0.8 * t, bar_y + bar_height],
        fill=(255, 121, 0),
    )
    return image


def main():
    ffmpeg = find_ffmpeg()
    if not ffmpeg:
        print("ffmpeg not found. Install it first (e.g. winget install Gyan.FFmpeg).", file=sys.stderr)
        return 1

    with tempfile.TemporaryDirectory() as tmp:
        for index in range(FRAME_COUNT):
            frame = draw_frame(index / FRAME_COUNT)
            frame.save(Path(tmp) / f"frame{index:03d}.png")
        command = [
            ffmpeg,
            "-y",
            "-framerate", str(FPS),
            "-i", os.path.join(tmp, "frame%03d.png"),
            "-c:v", "libx264",
            "-pix_fmt", "yuv420p",
            "-crf", "28",
            "-preset", "medium",
            "-movflags", "+faststart",
            str(OUTPUT),
        ]
        subprocess.run(command, check=True)

    size_kb = OUTPUT.stat().st_size // 1024
    print(f"Wrote {OUTPUT} ({size_kb} KB, {FRAME_COUNT} frames)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
