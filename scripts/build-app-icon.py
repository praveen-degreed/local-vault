"""Draws the logo (four tiles, one with a keyhole) and writes every image made from it.

Run from the project root:  python3 scripts/build-app-icon.py
Needs Pillow. The shapes are measured on a 62 x 62 grid and scaled per image.
src/components/keyhole-art.tsx draws the same logo on the Calm theme's welcome screen.
"""

from PIL import Image, ImageDraw

APP = "assets/images/"
WEBSITE = "docs/img/"
OVERSAMPLE = 4

INK = "#14151A"
WHITE = "#FFFFFF"
GRID = 62
TILE = 29
CORNER = 8.5
# Left and top of each tile, and its colour. The last one holds the keyhole.
TILES = [(0, 0, "#FF8A3D"), (33, 0, "#5FD3A6"), (0, 33, "#FF9EC4"), (33, 33, "#FFD23F")]
KEYHOLE_CIRCLE = (47.5, 41.8, 6.2)
KEYHOLE_STEM = [(44.8, 44), (50.2, 44), (53.2, 58.2), (41.8, 58.2)]


def logo(size, mark_size, one_colour=None):
    """The four tiles centred in a see-through square. In one colour, the keyhole is a hole."""
    big = size * OVERSAMPLE
    scale = mark_size * OVERSAMPLE / GRID
    start = (big - GRID * scale) / 2

    def place(*values):
        return tuple(start + value * scale for value in values)

    image = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    for left, top, colour in TILES:
        box = place(left, top, left + TILE, top + TILE)
        draw.rounded_rectangle(box, CORNER * scale, fill=one_colour or colour)
    keyhole = (0, 0, 0, 0) if one_colour else INK
    x, y, radius = KEYHOLE_CIRCLE
    draw.ellipse(place(x - radius, y - radius, x + radius, y + radius), fill=keyhole)
    draw.polygon([place(*point) for point in KEYHOLE_STEM], fill=keyhole)
    return image.resize((size, size), Image.LANCZOS)


def full_icon(size, mark_size):
    image = Image.new("RGBA", (size, size), WHITE)
    image.alpha_composite(logo(size, mark_size))
    return image.convert("RGB")


def rounded_icon(size, mark_size):
    """For pages, where nothing else rounds the corners."""
    big = size * OVERSAMPLE
    mask = Image.new("L", (big, big), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, big - 1, big - 1), big * 0.24, fill=255)
    image = full_icon(size, mark_size).convert("RGBA")
    image.putalpha(mask.resize((size, size), Image.LANCZOS))
    return image


def main():
    # Android adaptive icon: launchers crop to the middle two thirds, so the logo stays inside it.
    logo(512, 218).save(APP + "android-icon-foreground.png")
    Image.new("RGB", (512, 512), WHITE).save(APP + "android-icon-background.png")
    logo(432, 184, WHITE).save(APP + "android-icon-monochrome.png")
    # Square icon for everything else.
    full_icon(1024, 635).save(APP + "icon.png")
    rounded_icon(48, 34).save(APP + "favicon.png")
    # Splash screen: the logo alone on white, and on its white square in dark mode, where it would get lost.
    logo(576, 460).save(APP + "splash-icon.png")
    rounded_icon(576, 357).save(APP + "splash-icon-dark.png")
    rounded_icon(192, 119).save(WEBSITE + "icon.png")
    rounded_icon(192, 119).save(WEBSITE + "icon.webp", lossless=True)


if __name__ == "__main__":
    main()
