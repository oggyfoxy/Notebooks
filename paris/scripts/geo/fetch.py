"""Public Paris survey layers clipped by intersection, plus the OSM regional file."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
import time
import requests

PARIS = "https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/"
OSM = "https://download.geofabrik.de/europe/france/ile-de-france-latest.osm.pbf"
WEST,SOUTH,EAST,NORTH=2.258,48.845,2.3035,48.867
BOX = f"geom'POLYGON(({WEST} {SOUTH},{EAST} {SOUTH},{EAST} {NORTH},{WEST} {NORTH},{WEST} {SOUTH}))'"
LAYERS = {
    'voie': 'geom,n_sq_vo,l_longmin,c_voie_vp,c_domoff',
    'adresse_paris': 'geom,n_sq_vo,l_nvoie,c_ar,b_offstdf',
    'volumesbatisparis': 'geom,c_nat_b,h_et_max,b_rdc,n_sq_pf,nb_pl,l_plan_h',
    'les-arbres': 'geo_point_2d,libellefrancais,hauteurenm,circonferenceencm,domanialite,adresse',
    'eclairage-public': 'geo_point_2d,lib_ouvrag,lib_domain,support_hauteur,voie_entiere,cod_ouvrag',
    'stationnement-sur-voie-publique-emprises': 'geo_shape,regpri,typsta,plarel,placal,lar,lon',
    'plan-de-voirie-points-de-nivellement-etiquettes': 'geo_shape,altitude_en_metre',
    'plan-de-voirie-emplacements-plaques-adresses': 'geo_shape,num_sans_crochet,numpolice,fantoire',
    **{'plan-de-voirie-'+s: 'geo_shape,lib_classe' for s in (
        'chaussees','passages-pietons','trottoirs-emprises','terre-pleins','emprises-espaces-verts',
        'ilots-directionnels','aires-mixtes-vehicules-et-pietons','portes-cocheres',
        'pistes-cyclables-et-couloirs-de-bus','acces-pietons-metro-et-parkings','voies-en-escalier',
        'separateurs-franchisssement-stationnement','voies-deau'
    )},
}
def get(url, params, dest):
    if dest.exists():
        return
    for attempt in range(4):
        try:
            with requests.get(url, params=params,stream=True,timeout=130,headers={'User-Agent':'PetitParis-3D/1.0'}) as r:
                r.raise_for_status()
                tmp=dest.with_suffix(dest.suffix+'.tmp')
                with tmp.open('wb') as f:
                    for part in r.iter_content(128*1024): f.write(part)
                if dest.suffix=='.geojson':
                    print(dest.name,len(json.loads(tmp.read_bytes())['features']),flush=True)
                tmp.replace(dest)
                return
        except Exception as e:
            if attempt==3: raise
            print('Retrying',dest.name,str(e)[:118],flush=True)
            time.sleep(2**attempt)

def ign(folder):
    # Paging the WFS keeps the export below the service feature limit.
    url = 'https://data.geopf.fr/wfs/ows'
    offset = 0
    while True:
        params={'service':'WFS','version':'2.0.0','request':'GetFeature','typeNames':'BDTOPO_V3:batiment',
            'outputFormat':'application/json','srsName':'EPSG:4326','bbox':f'{WEST},{SOUTH},{EAST},{NORTH},EPSG:4326',
            'count':2500,'startIndex':offset,'sortBy':'cleabs'}
        dest=folder/f'ign-{offset:05d}.geojson'
        get(url,params,dest)
        page=json.loads(dest.read_bytes())
        n=len(page['features'])
        offset+=n
        if n==0 or offset>=int(page['numberMatched']):break

def download(folder,skip_osm=False):
    folder.mkdir(exist_ok=True,parents=True)
    def layer(key):
        select=LAYERS[key]
        uri=PARIS+key
        field=select.split(',')[0]
        get(uri+'/exports/geojson', {'select':select,'where':f'intersects({field},{BOX})'}, folder/(key+'.geojson'))
        get(uri,{},folder/(key+'.metadata.json'))
    with ThreadPoolExecutor(3) as pool:
        jobs=[pool.submit(layer,key) for key in LAYERS]
        jobs.append(pool.submit(ign,folder))
        if not skip_osm:jobs.append(pool.submit(get,OSM,{},folder/'idf.osm.pbf'))
        for job in jobs:job.result()
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('folder',type=Path)
    p.add_argument('--skip-osm',action='store_true')
    a=p.parse_args()
    download(a.folder,a.skip_osm)
