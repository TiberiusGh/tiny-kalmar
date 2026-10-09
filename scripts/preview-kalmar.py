import json, sys
from PIL import Image, ImageDraw

world = json.load(open('src/kalmar/kalmar-world.json'))
output_path = next((argument for argument in sys.argv[1:] if not argument.startswith('--')), 'docs/kalmar-map-preview.png')
show_grid = '--grid' in sys.argv
margin = 260
harbour_points = world['harbour'][0]
min_x = min(p[0] for p in harbour_points) - margin
max_x = max(p[0] for p in harbour_points) + margin
min_y = min(p[1] for p in harbour_points) - margin
max_y = max(p[1] for p in harbour_points) + margin
scale = 0.6
origin_x, origin_y = min_x, max_y
width, height = int((max_x - min_x) * scale), int((max_y - min_y) * scale)

COUNTRYSIDE_COLOR = (150, 205, 120)
WATER_COLOR = (150, 200, 230)
LAND_COLOR = (235, 225, 200)

def to_pixel(point):
    return ((point[0] - origin_x) * scale, (origin_y - point[1]) * scale)

def fill_polygons(draw, polygons, color):
    mask = Image.new('L', image.size, 0)
    mask_draw = ImageDraw.Draw(mask)
    for polygon in polygons:
        mask_draw.polygon([to_pixel(p) for p in polygon[0]], fill=255)
        for hole in polygon[1:]:
            mask_draw.polygon([to_pixel(p) for p in hole], fill=0)
    image.paste(color, mask=mask)

image = Image.new('RGB', (width, height), COUNTRYSIDE_COLOR)
draw = ImageDraw.Draw(image)
fill_polygons(draw, world['water'], WATER_COLOR)
fill_polygons(draw, world['shallowWater']['outer'], (120, 195, 195))
fill_polygons(draw, world['shallowWater']['inner'], (150, 215, 205))
fill_polygons(draw, world['shallowWater']['foam'], (235, 250, 245))
for polygon in world['land']:
    draw.polygon([to_pixel(p) for p in polygon[0]], fill=LAND_COLOR, outline=(60, 60, 60))
    for hole in polygon[1:]:
        draw.polygon([to_pixel(p) for p in hole], fill=WATER_COLOR)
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
draw.line([to_pixel(p) for p in harbour_points], fill=(30, 60, 160), width=2)
for place in world['places']:
    draw.text(to_pixel(place['position']), place['name'][:22], fill=(0, 0, 0))
if show_grid:
    for grid_x in range(int(min_x // 100) * 100, int(max_x) + 1, 100):
        draw.line([to_pixel((grid_x, min_y)), to_pixel((grid_x, max_y))], fill=(0, 0, 0), width=1)
        draw.text(to_pixel((grid_x + 2, max_y - 4)), str(grid_x), fill=(0, 0, 0))
    for grid_y in range(int(min_y // 100) * 100, int(max_y) + 1, 100):
        draw.line([to_pixel((min_x, grid_y)), to_pixel((max_x, grid_y))], fill=(0, 0, 0), width=1)
        draw.text(to_pixel((min_x + 2, grid_y + 2)), str(grid_y), fill=(0, 0, 0))
spawn_x, spawn_y = to_pixel(world['spawn'])
draw.ellipse([spawn_x - 8, spawn_y - 8, spawn_x + 8, spawn_y + 8], outline=(255, 0, 0), width=3)
image.save(output_path)
