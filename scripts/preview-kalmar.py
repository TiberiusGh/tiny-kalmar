import json, sys
from PIL import Image, ImageDraw

world = json.load(open('src/kalmar/kalmar-world.json'))
scale = 1.0
origin_x, origin_y = -640, 700
width, height = int(1400 * scale), int(1100 * scale)

def to_pixel(point):
    return ((point[0] - origin_x) * scale, (origin_y - point[1]) * scale)

def fill_polygons(draw, polygons, color):
    for polygon in polygons:
        draw.polygon([to_pixel(p) for p in polygon[0]], fill=color)
        for hole in polygon[1:]:
            draw.polygon([to_pixel(p) for p in hole], fill=HOLE_COLOR)

image = Image.new('RGB', (width, height), (150, 200, 230))
draw = ImageDraw.Draw(image)
HOLE_COLOR = (150, 200, 230)
fill_polygons(draw, world['shallowWater']['outer'], (120, 195, 195))
fill_polygons(draw, world['shallowWater']['inner'], (150, 215, 205))
for polygon in world['land']:
    draw.polygon([to_pixel(p) for p in polygon[0]], fill=(235, 225, 200), outline=(60, 60, 60))
    for hole in polygon[1:]:
        draw.polygon([to_pixel(p) for p in hole], fill=(150, 200, 230))
HOLE_COLOR = (235, 225, 200)
fill_polygons(draw, world['parkEdges'], (120, 170, 100))
for park in world['parks']:
    draw.polygon([to_pixel(p) for p in park['polygon'][0]], fill=(170, 210, 140))
fill_polygons(draw, world['gravel'], (250, 245, 220))
fill_polygons(draw, world['kerbs'], (250, 248, 238))
fill_polygons(draw, world['streets'], (185, 172, 150))
for square in world['squares']:
    draw.polygon([to_pixel(p) for p in square['polygon'][0]], fill=(220, 200, 156))
for road in world['roads']:
    if road['bridge']:
        draw.line([to_pixel(p) for p in road['points']], fill=(255, 0, 255), width=max(2, int(road['widthMetres'] * scale * 0.6)))
for building in world['buildings']:
    color = (120, 40, 160) if building.get('landmark') else (200, 120, 100)
    draw.polygon([to_pixel(p) for p in building['polygon'][0]], fill=color, outline=(80, 40, 30))
for wall in world['walls']:
    draw.line([to_pixel(p) for p in wall], fill=(40, 40, 40), width=4)
for place in world['places']:
    draw.text(to_pixel(place['position']), place['name'][:22], fill=(0, 0, 0))
spawn_x, spawn_y = to_pixel(world['spawn'])
draw.ellipse([spawn_x - 8, spawn_y - 8, spawn_x + 8, spawn_y + 8], outline=(255, 0, 0), width=3)
image.save(sys.argv[1] if len(sys.argv) > 1 else 'docs/kalmar-map-preview.png')
