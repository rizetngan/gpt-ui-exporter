from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1] / "public" / "icons"
ROOT.mkdir(parents=True, exist_ok=True)
SIZE = 512
image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
draw = ImageDraw.Draw(image)

# Soft diagonal graphite-to-slate background.
pixels = image.load()
for y in range(SIZE):
    for x in range(SIZE):
        t = (x + y) / (2 * (SIZE - 1))
        start = (31, 35, 44)
        end = (73, 86, 108)
        color = tuple(round(start[i] * (1 - t) + end[i] * t) for i in range(3))
        pixels[x, y] = (*color, 255)

mask = Image.new("L", (SIZE, SIZE), 0)
mask_draw = ImageDraw.Draw(mask)
mask_draw.rounded_rectangle((10, 10, 502, 502), radius=126, fill=255)
image.putalpha(mask)

draw = ImageDraw.Draw(image)
# A restrained conversation frame behind the monogram.
draw.rounded_rectangle((96, 102, 416, 384), radius=72, outline=(218, 228, 240, 90), width=12)
draw.polygon([(156, 366), (124, 424), (230, 384)], fill=(218, 228, 240, 90))

font_path = r"C:\Windows\Fonts\segoeuib.ttf"
try:
    font = ImageFont.truetype(font_path, 236)
except OSError:
    font = ImageFont.load_default()
bbox = draw.textbbox((0, 0), "G", font=font)
text_w = bbox[2] - bbox[0]
text_h = bbox[3] - bbox[1]
draw.text(((SIZE - text_w) / 2 - 2, (SIZE - text_h) / 2 - bbox[1] - 8), "G", font=font, fill=(255, 255, 255, 255), stroke_width=1)
draw.ellipse((365, 84, 418, 137), fill=(122, 224, 184, 255))

for size in (16, 32, 48, 128):
    image.resize((size, size), Image.Resampling.LANCZOS).save(ROOT / f"icon-{size}.png", optimize=True)
print("Generated:", ", ".join(p.name for p in sorted(ROOT.glob("*.png"))))
