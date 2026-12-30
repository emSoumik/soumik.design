# blender -b --factory-startup -P scripts/cards/studio/studio.py -- <card> <out.png> [scale] [samples]
import sys, os, importlib, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
args = sys.argv[sys.argv.index('--') + 1:]
name, out = args[0], args[1]
scale = float(args[2]) if len(args) > 2 else 1.0
samples = int(args[3]) if len(args) > 3 else 96
t = time.time()
importlib.import_module(name).build(lib, scale, samples)
lib.render(os.path.abspath(out))
print('CARD', name, round(time.time() - t, 1), 's')
