"""Measure geometry drift between passy.bin and the source survey."""
import json
import zlib
import numpy as np
import shapely as S
from shapely.geometry import MultiLineString
from compile import X0, Y0, CORE, OUT, BACK, layer, label

db = json.loads(zlib.decompress((OUT / 'passy.bin').read_bytes()))
original = {label(t['l_longmin']):g for g,t in layer('voie') if t['l_longmin'] in CORE}
for name,lines,_ in db['axes'][:4]:
    paths = MultiLineString([np.asarray(row).reshape(-1,2)*.01 for row in lines])
    expected = original[name]
    delta = S.hausdorff_distance(expected, paths, densify=.25)
    assert delta <= .0072, (name,delta)
    assert abs(expected.length-paths.length) < .05
    print(name, f'{expected.length:.2f} m original, {paths.length:.2f} m encoded, deviation ≤ {1000*delta:.2f} mm')

# Round-trip at every grid vertex, including the overscan around the level.
x0,z0,x1,z1=db['extent']
x,z=np.meshgrid(np.arange(x0,x1+1,db['step']),np.arange(z0,z1+1,db['step']))
x,z=x.ravel(),z.ravel()
truth=np.column_stack(BACK(X0+x,Y0-z))
u,v=x/1000,z/1000
prediction=np.column_stack([np.ones(len(u)),u,v,u*v,u*u,v*v])@np.asarray(db['fit'])
error=np.linalg.norm((prediction-truth)*[74000,111300],axis=1)
assert error.max()<.002
print(f'External link projection, max error before rounding {1000*error.max():.2f} mm')
