# the garden post's cover on the blog page: the card's own sunflower, without the words
#   blender -b --factory-startup -P scripts/cards/studio/studio.py -- cover <out.png> 1 220, then to webp, 1600 wide
import garden

def build(L, scale, samples):
    garden.build(L, scale, samples, cover=True)
