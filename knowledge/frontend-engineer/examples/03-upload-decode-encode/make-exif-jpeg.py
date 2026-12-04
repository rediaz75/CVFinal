"""Makes sideways.jpg: pixels stored 200x100 (landscape), red on the LEFT half, with EXIF Orientation=6
("rotate 90 CW to display"), like a phone photo taken in portrait. Correct display is 100x200 with red on TOP."""
from pathlib import Path
from PIL import Image
img = Image.new("RGB", (200, 100), "blue")
img.paste((255, 0, 0), (0, 0, 100, 100))
exif = Image.Exif(); exif[0x0112] = 6
out = Path(__file__).with_name("sideways.jpg")
img.save(out, quality=95, exif=exif)
print(f"wrote {out} ({out.stat().st_size} bytes)")
