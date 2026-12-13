"""Generate metric centre lines from the two OSM tracks and station nodes."""
import numpy as np
from shapely.geometry import LineString
from shapely.ops import linemerge

SERVICES={
    6:['Trocadéro','Passy','Bir-Hakeim','Dupleix','La Motte-Picquet - Grenelle'],
    9:['Michel-Ange - Auteuil','Jasmin','Ranelagh','La Muette','Rue de la Pompe','Trocadéro','Iéna']
}

def network(ways,stations):
    result={}
    for n,names in SERVICES.items():
        stops=[stations[name] for name in names]
        merged=linemerge([path for path,name in ways if name==f'Métro {n}'])
        parts=list(merged.geoms) if merged.geom_type!='LineString' else [merged]
        paths=sorted(parts,key=lambda p:sum(p.distance(stop) for stop in stops))
        path=paths[0]
        if path.project(stops[0])>path.project(stops[-1]):path=path.reverse()
        if n==6:
            # Line 6 is mapped as separate ways for each direction.
            # Sample their midline using the closest point on the other way.
            other=paths[1]
            stations_along=np.arange(path.project(stops[0])-132,path.project(stops[-1])+210,4)
            mid=[]
            for d in stations_along:
                a=path.interpolate(d)
                b=other.interpolate(other.project(a))
                assert a.distance(b)<10
                mid.append(((a.x+b.x)*.5,(a.y+b.y)*.5))
            path=LineString(mid).simplify(.035)
        assert max(path.distance(stop) for stop in stops)<20
        start=path.project(stops[0])-112
        end=path.project(stops[-1])+135
        samples=np.array([path.interpolate(d).coords[0] for d in np.arange(start,end,4.)])
        final=LineString(samples)
        stop_data=[[name.replace(' - ',' – '),round(final.project(p)*100)] for name,p in zip(names,stops)]
        assert all(b[1]>a[1]+15000 for a,b in zip(stop_data,stop_data[1:]))
        result[n]={'points':np.rint(samples.ravel()*100).astype(int).tolist(),'stops':stop_data}
        print('Métro',n,stop_data,flush=True)
    return result
