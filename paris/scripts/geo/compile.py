"""Compile a compact, georeferenced extract for the Passy level.

Coordinates are local RGF93 / CC49 in centimetres, +x east, +z south.
The reversible coordinate fit is used only for external map links.
"""
from pathlib import Path
import sys
import math
import json
import zlib
import re
from collections import Counter
import unicodedata
import numpy as np
from pyproj import Transformer
import shapely as S
from shapely.geometry import shape, Point, LineString, box, Polygon
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from scipy.interpolate import RegularGridInterpolator
from fetch import LAYERS, OSM
from rail import network

SRC=Path(sys.argv[1])
OUT=Path(__file__).resolve().parents[2]/'public/data'
OUT.mkdir(exist_ok=True,parents=True)
FWD=Transformer.from_crs(4326,3949,always_xy=True).transform
BACK=Transformer.from_crs(3949,4326,always_xy=True).transform
X0,Y0=1646800,8184000
STEP=6
WEST,NORTH,EAST,SOUTH=-1080,-1296,1944,864
AREA=box(WEST,NORTH,EAST,SOUTH)
# Visual geometry extends past the playable area to give the skyline depth.
CLIP=AREA.buffer(40,join_style='mitre')
CORE=["Rue de l'Assomption","Avenue Mozart","Rue de Passy","Chaussée de la Muette"]
def local(x,y):
    a,b=FWD(x,y)
    return a-X0,Y0-b
def shapes(file):
    rows=json.loads(file.read_bytes())['features']
    rows=[r for r in rows if r.get('geometry')]
    geoms=S.transform(S.force_2d([shape(r['geometry']) for r in rows]),local,interleaved=False)
    return [(g,r['properties']) for g,r in zip(geoms,rows) if g.intersects(CLIP)]
def layer(n):
    k=n if n in LAYERS else 'plan-de-voirie-'+n
    return shapes(SRC/(k+'.geojson'))
def clean(g,tolerance=.05):
    if not g.is_valid:g=S.make_valid(g)
    if not CLIP.contains(g):g=g.intersection(CLIP)
    if tolerance:g=g.simplify(tolerance)
    return S.set_precision(g,.01)
def flat(coords):
    return np.rint(np.asarray(coords)[:,:2].ravel()*100).astype(int).tolist()
def rings(g):
    return [flat(g.exterior.coords[:-1])]+[flat(p.coords[:-1]) for p in g.interiors]
def point(p):return [round(p.x*100),round(p.y*100)]
def lines(g):
    return [flat(l.coords) for l in S.get_parts(g) if l.geom_type=='LineString' and l.length>.1]
def polygons(geom,minimum=.1):
    for p in S.get_parts(geom):
        if p.geom_type=='Polygon' and p.area>minimum:
            yield S.orient_polygons(p,exterior_cw=True)
        elif p.geom_type=='MultiPolygon':yield from polygons(p,minimum)
def label(name):return str(name or '').replace("'",'’').strip()
def title(name):
    s=unicodedata.normalize("NFD",name.lower())
    return re.sub(r'[^a-z0-9]','',s)
def number(v,otherwise=0):
    try:return float(v)
    except (ValueError,TypeError):return otherwise
def fit():
    x,z=np.meshgrid(np.linspace(-1.1,2,15),np.linspace(-1.3,.9,15))
    x,z=x.ravel(),z.ravel()
    ll=np.column_stack(BACK(X0+x*1000,Y0-z*1000))
    basis=np.column_stack([np.ones(len(x)),x,z,x*z,x*x,z*z])
    coef=np.linalg.lstsq(basis,ll,rcond=None)[0]
    assert np.abs(ll-basis@coef).max()<2.e-8
    return np.round(coef,12).tolist()

db={'schema':2,'projection':'EPSG:3949','origin':[X0,Y0],'fit':fit(),'extent':[WEST,NORTH,EAST,SOUTH],
    'bounds':[-965,-1210,1824,751],'step':STEP,'offset':30}
counts=Counter()

def geography():
    global streetTree,streets,primary,addresses
    rows=layer('voie')
    rows.sort(key=lambda i:CORE.index(i[1]['l_longmin']) if i[1]['l_longmin'] in CORE else 100)
    streets=[]
    db['axes']=[]
    streetIds={}
    addressIds={}
    for path,t in rows:
        k=t['l_longmin']
        ident=str(t['c_voie_vp'])
        ps=lines(clean(path,0 if k in CORE else .04))
        if not ps:continue
        addressIds[t["n_sq_vo"]]=len(streets)
        streetIds[ident]=len(streets)
        streets.append(path)
        db['axes'].append([label(k),ps,t['c_domoff']=='P'])
        if k in CORE:counts[k+' (cm)']=round(path.length*100)
    streetTree=S.STRtree(streets)
    primary=S.union_all(streets[:4])
    print('Axes',len(streets),counts,flush=True)
    # A physical sign can bear a range of numbers, and some addresses
    # have no sign. Use the official address point for the search index.
    db['addresses']=[]
    allowed=box(*db['bounds'])
    for p,r in layer('adresse_paris'):
        i=addressIds.get(r['n_sq_vo'])
        if i is None or not allowed.contains(p) or r['b_offstdf']!='O':continue
        n=label(r['l_nvoie'])
        if not n:continue
        if n[-1] in 'btq':
            n=n[:-1]+' '+{'b':'bis','t':'ter','q':'quater'}[n[-1]]
        db['addresses'].append([*point(p),i,n])
    records=layer('emplacements-plaques-adresses')
    addresses=[]
    db['numbers']=[]
    for p,r in records:
        n=str(r['num_sans_crochet'] or '').strip('[] ')
        if not n or n=='None':continue
        k=streetIds.get(str(r['fantoire']).zfill(4))
        if k is None:
            k=int(streetTree.nearest(p))
            if title(db['axes'][k][0]) not in title(r['numpolice'] or ''):continue
        db['numbers'].append([*point(p),k,n])
        addresses.append(p)

def elevation():
    """Robust local elevation fit. Remove isolated readings from other decks."""
    global elev
    raw=np.array([(p.x,p.y,h) for p,r in layer('points-de-nivellement-etiquettes')
                  if 25<(h:=number(r['altitude_en_metre']))<80])
    pts=raw[:,:2]
    near=cKDTree(pts)
    _,ix=near.query(pts,12)
    med=np.median(raw[ix,2],axis=1)
    good=np.abs(raw[:,2]-med)<2.3
    x=np.arange(WEST,EAST+1,STEP)
    z=np.arange(NORTH,SOUTH+1,STEP)
    grid=np.stack(np.meshgrid(x,z),axis=-1)
    dist,ix=cKDTree(pts[good]).query(grid,k=15)
    weight=(dist**2+3.4**2)**-1.11
    samples=raw[good][ix,2]
    height=gaussian_filter(np.sum(weight*samples,axis=-1)/np.sum(weight,axis=-1),.778)
    counts['survey_points']=int(good.sum())
    db['heights']=np.rint((height-db['offset'])*100).astype(np.int32).ravel().tolist()
    elev=RegularGridInterpolator((x,z),height.T,method='linear',bounds_error=False,fill_value=None)
    print('Survey',counts['survey_points'],height.min(),height.max(),flush=True)

def municipal():
    global facadesNearby,streetSurface,water
    channel=[]
    paths=[]
    db['ground']={}
    # One common surface triangulation in the engine avoids a floating
    # crossing or a bicycle lane cutting through a sloping pavement.
    for key,k,tol in [
        ('voies-deau','river',.092),('emprises-espaces-verts','park',.107),
        ('chaussees','road',.037),('trottoirs-emprises','walk',.034),
        ('terre-pleins','isle',.042),('ilots-directionnels','isle',.037),
        ('aires-mixtes-vehicules-et-pietons','mixed',.047),
        ('pistes-cyclables-et-couloirs-de-bus','cycle',.056),
        ('voies-en-escalier','steps',.042),('passages-pietons','zebra',.021),
        ('acces-pietons-metro-et-parkings','metro',.038),
        ('separateurs-franchisssement-stationnement','separator',.048),
        ('portes-cocheres','gate',.087),
        ('stationnement-sur-voie-publique-emprises','parking',.078)
    ]:
        dest=db['ground'].setdefault(k,[])
        for g,r in layer(key):
            if k=='cycle' and 'bus' in str(r['lib_classe']).lower():continue
            for poly in polygons(clean(g,tol)):
                if k=='river':channel.append(poly)
                if k in ('walk','mixed','road','steps','park'):paths.append(poly)
                if k=='parking':
                    mode=r['regpri'] or ''
                    group=1 if mode=='2 ROUES' else 2 if mode=='LIVRAISON' else 3 if mode=='GIG/GIC' else 0
                    align={'Longitudinal':0,'Bataille':1,'Epi':2}.get(r['typsta'],0)
                    dest.append([rings(poly),int(r['plarel'] or 1),group,align])
                else:dest.append(rings(poly))
        counts[k]=len(dest)
    water=S.union_all(channel)
    # Only cells touched by a riverbank need non-rectangular land.
    db['coast']={}
    for x in range(WEST-72,EAST+72,72):
        for z in range(NORTH-72,SOUTH+72,72):
            cell=box(x,z,x+72,z+72)
            if water.intersects(cell):
                db['coast'][f'{x},{z}']=[rings(p) for p in polygons(cell.difference(water))]
    streetSurface=S.STRtree(paths)
    db['trees']=[]
    for p,r in layer('les-arbres'):
        h=int(number(r['hauteurenm']))
        c=int(number(r['circonferenceencm']))
        name=title(str(r['libellefrancais'] or ''))
        kind=2 if any(q in name for q in ('prun','cerisier','pommier','magnolia')) else 3 if name.startswith(('cedre','pin','cypr','sapin','ifcommun')) else int(name in ['platane','erable','tilleul'])
        db['trees'].append([*point(p),h,c,kind])
    seen=set()
    db['lamps']=[]
    for p,r in layer('eclairage-public'):
        kind=r['lib_ouvrag']
        if kind!='Candélabre':continue
        key=(round(p.x*2),round(p.y*2))
        if key in seen:continue
        seen.add(key)
        db['lamps'].append([*point(p),round(number(r['support_hauteur'],6)*10)])
    print('Ground',sum(map(len,db['ground'].values())),flush=True)

def osm():
    global shopPoints
    raw=json.loads((SRC/'osm.json').read_bytes())
    db['osmDate']=raw.get('date')
    db['streets']=[]
    db['paths']=[]
    db['station']=[]
    tracks=[]
    stops={}
    db['props']=[]
    db['fences']=[]
    db['metro']=[]
    db['greens']=[]
    db['ponds']=[]
    db['gardenBeds']=[]
    db['waterJets']=[]
    db['shops']=[]
    shopPoints=[]
    segments=[]
    ids=set()
    for ident,coords,t in raw['items']:
        way=isinstance(coords[0],list)
        if way:
            if len(coords)<2:continue
            l=LineString(np.column_stack(local(*np.array(coords).T)))
            if not CLIP.intersects(l):continue
            center=l.centroid
        else:center=Point(*local(*coords))
        if not CLIP.contains(center) and not way:continue
        xy=point(center)
        h=t.get('highway')
        amen=t.get('amenity')
        rail=t.get('railway')
        name=label(t.get('name'))
        if rail=='station' and name:
            db['station'].append([*xy,name])
            stops[name]=center
        if rail=='subway' and way: tracks.append((l,name))
        if rail in ('subway_entrance','train_station_entrance'):
            db['metro'].append([*xy,name,str(t.get('ref','')),int(rail!='subway_entrance')])
        if not way:
            prop=None
            if h=='traffic_signals':prop='signal'
            elif h=='bus_stop':prop='bus'
            elif amen=='bench':prop='bench'
            elif amen=='waste_basket':prop='bin'
            elif amen=='post_box':prop='post'
            elif amen=='bicycle_rental':prop='bike'
            elif amen=='fountain' and Point(1100,-817).distance(center)<100:db['waterJets'].append(xy)
            elif amen in ('fountain','drinking_water'):prop='fountain'
            if prop:db['props'].append([*xy,prop,name if prop=='bus' else ''])
        shop=t.get('shop')
        if not shop and amen in ('cafe','bar','fast_food','restaurant','bakery','ice_cream','pharmacy','bank','cinema','post_office','theatre','pub','library','marketplace'):shop=amen
        if not shop and t.get('tourism') in ('hotel','museum'):shop=t['tourism']
        if name and shop and shop not in ('vacant','no') and CLIP.contains(center):
            key=(name,round(center.x/4),round(center.y/4))
            if key not in ids:
                ids.add(key)
                db['shops'].append([*xy,name[:64],shop])
                shopPoints.append(center)
        if not way:continue
        if h and not t.get('tunnel') and t.get('access') not in ('private','no'):
            if h in ('residential','service','tertiary','secondary','primary','unclassified','living_street','trunk','trunk_link','primary_link','pedestrian','secondary_link','tertiary_link'):
                ls=lines(clean(l,.048))
                if not ls:continue
                oneway={'yes':1,'-1':-1}.get(t.get('oneway'),0)
                db['streets'].append([name,ls,oneway,int(number(t.get('lanes'),0)),int('bridge' in t),h])
                segments.append(l)
            elif h in ('path','footway','steps','cycleway') and (t.get('footway') not in ('crossing','sidewalk') or 'bridge' in t):
                if l.length>.7:
                    for ll in lines(clean(l,.099)):
                        db['paths'].append([ll,{'cycleway':1,'steps':2}.get(h,0),int('bridge' in t)])
        if t.get('barrier') in ('fence','hedge','wall','retaining_wall') and not t.get('building'):
            for ll in lines(clean(l,.166)):
                db['fences'].append([ll,{'fence':0,'hedge':1,'wall':2,'retaining_wall':3}[t['barrier']]])
        if l.is_ring and t.get('natural')=='water' and t.get('water') not in ('river','canal'):
            for poly in polygons(clean(Polygon(l),.138),13):
                if poly.area>17000 or water.intersection(poly).area>poly.area*.26:continue
                db['ponds'].append([ident,rings(poly),t.get('water')=='pond'])
        if l.is_ring and (t.get('natural') in ('wood','grassland','shrubbery','scrub') or t.get('landuse') in ('grass','forest','flowerbed') or t.get('leisure') in ('park','garden','pitch')):
            for p in polygons(clean(Polygon(l),.16),6):
                if t.get('landuse')=='flowerbed' or t.get('natural') in ('shrubbery','scrub'):
                    db['gardenBeds'].append([len(db['greens']),int(t.get('landuse')=='flowerbed')])
                db['greens'].append(rings(p))
    db['rail']=network(tracks,stops)
    print('OSM',db['osmDate'],len(db['streets']),len(shopPoints),'shops',flush=True)

def buildings():
    ign=[row for f in sorted(SRC.glob('ign-*.geojson')) for row in shapes(f)]
    ignTree=S.STRtree([p for p,t in ign])
    blocks=[]
    for p,r in layer('volumesbatisparis'):
        if r['b_rdc']==0 and (r['nb_pl'] or 0)<=0:continue
        for g in polygons(clean(p,.086),3.7):
            if g.area/g.length<.314:continue
            blocks.append((g,r))
    index=S.STRtree([p for p,r in blocks])
    db['buildings']=[]
    raw=[]
    for j,(g,r) in enumerate(blocks):
        pt=g.representative_point()
        match=ignTree.query(pt,predicate='within')
        data=ign[match[0]][1] if len(match) else {}
        if not data and g.area>23:
            d=ignTree.nearest(pt)
            if ign[d][0].distance(pt)<2:data=ign[d][1]
        levels=int(number(r['h_et_max'],number(r['nb_pl'],3)-1))+1
        if levels<=0:levels=max(1,int(number(data.get('nombre_d_etages'),2)))
        levelHeight=3.10 if levels<10 else 2.98
        height=levels*levelHeight+.681
        survey=number(data.get('hauteur'))
        if survey>2.65 and abs(survey-height)<max(3.2,height*.24) and survey>levels*2.35:
            height=survey
            counts['matched_heights']+=1
        if height>134:height=134
        wall=str(data.get('materiaux_des_murs') or '00')
        top=str(data.get('materiaux_de_la_toiture') or '00')
        # Preserve a common tint for parts of the same parcel, even when
        # the city splits a row into several different volumes.
        parcel=int(number(r['n_sq_pf'],0))
        seed=(parcel if parcel else j)%997
        coords=np.array(g.exterior.coords)
        eaves=float(np.median(elev(coords)))+height-db['offset']
        special=1 if data.get('nature') in ('Eglise','Chapelle') else 0
        if special and 7<survey<42:eaves=float(elev([[pt.x,pt.y]])[0])+survey-db['offset']
        row=[rings(g),round(eaves*100),levels,int(wall[0]) if wall[0].isnumeric() else 0,
            int(top[0]) if top[0].isnumeric() else 0,seed,[],special]
        db['buildings'].append(row)
        for i,(a,b) in enumerate(zip(coords[:-1],coords[1:])):
            dx,dz=b-a
            length=math.hypot(dx,dz)
            if length<1.53:continue
            mid=(a+b)*.5
            out=np.array((-dz/length,dx/length))
            raw.append((j,i,mid,out,LineString([a,b])))
    # Only dress walls facing a street or a yard. Avoid generating windows
    # inside party walls or projecting labels into a courtyard behind them.
    mids=np.array([p[2] for p in raw])
    normals=np.array([p[3] for p in raw])
    probes=S.points(mids+normals*.45)
    hit=index.query(probes,predicate='within')[0]
    dist=streetSurface.query_nearest(S.points(mids+normals*2),all_matches=False,return_distance=True)[1]
    viable=np.ones(len(mids),dtype=bool)
    viable[hit]=False
    facades=[]
    for i,(j,edge,mid,out,line) in enumerate(raw):
        if not viable[i] or dist[i]>17:continue
        if dist[i]>3.5:
            front=Point(mid+out*6)
            if len(index.query(front,predicate='within')):continue
        info=[edge]
        db['buildings'][j][6].append(info)
        facades.append((line,info,out))
    print('Buildings',len(blocks),'eligible façades',len(facades),flush=True)
    facTree=S.STRtree([r[0] for r in facades])
    # Each feature is projected once, along its nearest plausible wall.
    def place(pts,distance,isShop):
        for i,pt in enumerate(pts):
            candidates=facTree.query(pt,predicate='dwithin',distance=distance)
            best=None
            for k in candidates:
                ln,info,normal=facades[k]
                if ln.length<(2.13 if isShop else 1.53):continue
                t=ln.project(pt)
                p=ln.interpolate(t)
                delta=pt.x-p.x,pt.y-p.y
                d=math.hypot(*delta)
                cost=d+(2.6 if t<.24 or ln.length-t<.24 else 0)
                if delta[0]*normal[0]+delta[1]*normal[1]<-.1:cost+=.93
                cost+=max(0,4-ln.length)*.372
                if best is None or cost<best[0]:best=(cost,info,t)
            if best:
                _,info,t=best
                info.extend((i+1 if isShop else -1-i,round(t*100)))
                counts['shops_linked' if isShop else 'numbers_linked']+=1
    place(addresses,9.3,False)
    place(shopPoints,16.75,True)

def export():
    for k,data in db.items():
        if isinstance(data,list) and len(data)>30 and k!='heights':counts[k]=len(data)
    db['counts']=dict(counts)
    sources={'license':'ODbL-1.0','licenseURL':'https://opendatacommons.org/licenses/odbl/1-0/',
             'format':'zlib-compressed JSON, centimetres relative to [1646800,8184000], X east, Z south',
             'area':'Paris 16, 15, 7 / Passy, Bir-Hakeim, Tour Eiffel','projection':'RGF93 / CC49 (EPSG:3949)',
             'osm':{'attribution':'© OpenStreetMap contributors','date':db['osmDate'],'download':OSM,
                    'license':'https://www.openstreetmap.org/copyright'},
             'ign':{'attribution':'IGN, BD TOPO®','date':json.loads((SRC/'ign-00000.geojson').read_bytes())['timeStamp'],
                    'url':'https://www.data.gouv.fr/datasets/bd-topo-r','license':'Licence Ouverte 2.0'},
             'paris':{'attribution':'Ville de Paris','datasets':[]}}
    for k in LAYERS:
        metadata=json.loads((SRC/(k+'.metadata.json')).read_bytes())['metas']['default']
        sources['paris']['datasets'].append({'name':metadata['title'],'date':metadata['modified'],'license':metadata['license'],
            'url':f'https://opendata.paris.fr/explore/dataset/{k}/information/'})
    raw=json.dumps(db,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
    print('Statistics',counts,flush=True)
    dest=OUT/'passy.bin'
    dest.write_bytes(zlib.compress(raw,9))
    (OUT/'sources.json').write_text(json.dumps(sources,indent=2,ensure_ascii=False)+'\n')
    print('Data',len(raw),'bytes, compressed',dest.stat().st_size,flush=True)

if __name__=='__main__':
    geography()
    elevation()
    municipal()
    osm()
    buildings()
    export()
