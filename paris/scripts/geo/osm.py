"""Reduce Geofabrik OSM data to public streets, transit, parks and shopfronts."""
import json
from pathlib import Path
import sys
import osmium as osm
from fetch import WEST,EAST,NORTH,SOUTH

CATEGORIES=('highway','amenity','public_transport','shop','leisure','tourism','railway',
            'landuse','natural','historic','water','waterway','place','barrier','man_made')
KEEP=(*CATEGORIES,'footway','sidewalk','name','building','ref','oneway','lanes','direction',
      'traffic_signals:direction','tunnel','bridge','surface','bicycle','access','layer','entrance','colour','artwork_type')
def clipped(folder):
    src=folder/'idf.osm.pbf'
    rows=[]
    def inside(p):return WEST<p.lon<EAST and SOUTH<p.lat<NORTH
    processor=(osm.FileProcessor(src,osm.osm.NODE|osm.osm.WAY)
        .with_locations('sparse_mem_array')
        .with_filter(osm.filter.KeyFilter(*CATEGORIES)))
    stamp=processor.header.get('osmosis_replication_timestamp')
    for o in processor:
        if o.is_node():
            p=o.location
            if not inside(p):continue
            coords=[p.lon,p.lat]
        else:
            if len(o.nodes)<2:continue
            if o.tags.get('railway')=='subway':
                if not any(n.location.valid() and inside(n) for n in o.nodes):continue
            elif not (inside(o.nodes[0]) or inside(o.nodes[-1]) or (len(o.nodes)>10 and inside(o.nodes[len(o.nodes)//2]))):continue
            coords=[[n.lon,n.lat] for n in o.nodes if n.location.valid()]
        tags={k:v for k,v in o.tags if k in KEEP}
        rows.append([o.id,coords,tags])
    print('OSM',stamp,len(rows))
    (folder/'osm.json').write_text(json.dumps({'date':stamp,'items':rows},ensure_ascii=False))
if __name__=='__main__':clipped(Path(sys.argv[1]))
