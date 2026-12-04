"""Makes the labelled test fixtures (ground truth in fixtures/labels.json):
  receipt.png - 1200x900 dark desk, white page in perspective with dark text lines.
  page.y4m    - fake camera clip (needs ffmpeg): 640x480, white box x160..479, y90..389 on #303030."""
import json, subprocess
from pathlib import Path
from PIL import Image, ImageDraw
here = Path(__file__).parent
corners = [(330, 140), (930, 190), (990, 790), (240, 740)]   # TL, TR, BR, BL
img = Image.new("RGB", (1200, 900), (55, 48, 44))
d = ImageDraw.Draw(img)
d.polygon(corners, fill=(238, 236, 230))
for k in range(12):
    t = 0.15 + k * 0.06
    lerp = lambda a, b, u: (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
    l, r = lerp(corners[0], corners[3], t), lerp(corners[1], corners[2], t)
    d.line([lerp(l, r, 0.12), lerp(l, r, 0.8)], fill=(30, 30, 30), width=4)
img.save(here / "receipt.png")
labels = {"receipt.png": {"corners": corners, "size": [1200, 900]},
          "page.y4m": {"corners": [(160, 90), (479, 90), (479, 389), (160, 389)], "size": [640, 480]}}
(here / "labels.json").write_text(json.dumps(labels, indent=1))
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "lavfi", "-i", "color=c=0x303030:s=640x480:d=0.3:r=10",
                "-vf", "drawbox=x=160:y=90:w=320:h=300:color=white@1:t=fill", "-pix_fmt", "yuv420p", str(here / "page.y4m")], check=True)
print("wrote receipt.png, page.y4m, labels.json")
