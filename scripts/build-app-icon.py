"""Draws the app icon (a shield with a keyhole) and writes every image the app needs.

Run from the project root:  python3 scripts/build-app-icon.py
Needs Pillow. The shapes are defined on a 120 x 120 grid and scaled per image.
"""

from PIL import Image, ImageChops, ImageDraw

OUT = "assets/images/"
GRADIENT_START = (11, 92, 138)  # Brand.gradientStart #0B5C8A
GRADIENT_END = (10, 124, 150)  # Brand.gradientEnd   #0A7C96
OVERSAMPLE = 4

SHIELD_CENTER = (60.0, 60.5)
SHIELD_HEIGHT = 77.0


def cubic(p0, p1, p2, p3, steps=40):
    points = []
    for i in range(1, steps + 1):
        t = i / steps
        u = 1 - t
        points.append(
            (
                u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
                u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1],
            )
        )
    return points


def shield_outline():
    points = [(60, 22), (91, 34), (91, 60)]
    points += cubic((91, 60), (91, 79), (78, 92), (60, 99))
    points += cubic((60, 99), (42, 92), (29, 79), (29, 60))
    points += [(29, 34)]
    return points


KEYHOLE_CIRCLE = (60, 54, 9)
KEYHOLE_STEM = [(55.5, 58), (64.5, 58), (68, 79), (52, 79)]


def mark_mask(size, mark_height):
    """The shield as a mask (255 = shield, 0 = outside and keyhole), centred in a square."""
    big = size * OVERSAMPLE
    scale = mark_height * OVERSAMPLE / SHIELD_HEIGHT

    def place(point):
        return (
            big / 2 + (point[0] - SHIELD_CENTER[0]) * scale,
            big / 2 + (point[1] - SHIELD_CENTER[1]) * scale,
        )

    mask = Image.new("L", (big, big), 0)
    draw = ImageDraw.Draw(mask)
    draw.polygon([place(p) for p in shield_outline()], fill=255)
    cx, cy, radius = KEYHOLE_CIRCLE
    left, top = place((cx - radius, cy - radius))
    right, bottom = place((cx + radius, cy + radius))
    draw.ellipse((left, top, right, bottom), fill=0)
    draw.polygon([place(p) for p in KEYHOLE_STEM], fill=0)
    return mask.resize((size, size), Image.LANCZOS)


def gradient(size):
    """Diagonal brand gradient, top-left to bottom-right."""
    ramp = Image.linear_gradient("L").resize((size * 2, size * 2)).rotate(45, expand=False)
    ramp = ramp.crop((size // 2, size // 2, size // 2 + size, size // 2 + size))
    start = Image.new("RGB", (size, size), GRADIENT_START)
    end = Image.new("RGB", (size, size), GRADIENT_END)
    return Image.composite(end, start, ramp)


def white_mark(size, mark_height):
    image = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    image.putalpha(mark_mask(size, mark_height))
    return image


def full_icon(size, mark_height):
    image = gradient(size).convert("RGBA")
    image.paste((255, 255, 255, 255), (0, 0), mark_mask(size, mark_height))
    return image


def main():
    # Android adaptive icon: launchers crop to the middle two thirds, so the mark stays inside it.
    white_mark(512, 232).save(OUT + "android-icon-foreground.png")
    gradient(512).convert("RGBA").save(OUT + "android-icon-background.png")
    white_mark(432, 196).save(OUT + "android-icon-monochrome.png")
    # Square icon for everything else.
    full_icon(1024, 580).save(OUT + "icon.png")
    full_icon(48, 30).save(OUT + "favicon.png")
    # Splash screen and the badge inside the app: the white mark alone.
    white_mark(288, 270).save(OUT + "splash-icon.png")
    white_mark(192, 180).save(OUT + "brand-mark.png")


if __name__ == "__main__":
    main()
