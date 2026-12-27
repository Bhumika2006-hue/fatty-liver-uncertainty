"""Draws public/og.png, the picture shown when the site is shared. Needs Pillow; uses Windows fonts."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

out = Path(__file__).resolve().parent.parent / "public" / "og.png"
image = Image.new("RGB", (1200, 630), "#fbfaf8")
draw = ImageDraw.Draw(image)
serif = lambda size: ImageFont.truetype("georgiab.ttf", size)
sans = lambda size: ImageFont.truetype("segoeui.ttf", size)

draw.rectangle((0, 0, 1200, 14), fill="#0f6e68")
draw.text((80, 110), "Knowing When", font=serif(92), fill="#1a1f24")
draw.text((80, 220), "Not to Call It", font=serif(92), fill="#1a1f24")
draw.text((80, 372), "Uncertainty-aware classification of fatty liver types 1-4", font=sans(38), fill="#52606b")
for i, (label, chosen) in enumerate([("Type 1", False), ("Type 2", True), ("Type 3", True), ("Type 4", False)]):
    x = 80 + i * 170
    draw.rounded_rectangle((x, 450, x + 150, 514), 10, fill="#0f6e68" if chosen else "#fbfaf8", outline="#0f6e68", width=3)
    draw.text((x + 75, 482), label, font=sans(30), fill="#ffffff" if chosen else "#0f6e68", anchor="mm")
draw.text((80, 560), "Research prototype. Not a medical device. Not for diagnosis.", font=sans(26), fill="#52606b")
image.save(out, optimize=True)
print(out.stat().st_size, "bytes")
