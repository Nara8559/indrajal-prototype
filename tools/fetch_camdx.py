# -*- coding: utf-8 -*-
# GoodRoads4All (GR4ALL). Made by Morn Tithsinara with Sok Sothearith and Sok Steven. (c) 2026 All rights reserved. Not to be used without permission.
"""Saves a snapshot of the CamDX Hackathon sandbox data (MPWT) into js/camdx.js.

The token is read from the CAMDX_TOKEN environment variable and is NEVER written to any file.
Do not put the token in the website: it is public, so anyone could read it.

  Windows (PowerShell):  $env:CAMDX_TOKEN = "camdx_..."; python tools/fetch_camdx.py
  Git Bash:              CAMDX_TOKEN=camdx_... python tools/fetch_camdx.py
"""
import json, os, sys, urllib.request, datetime

BASE = 'https://sbh-api.tsc.gov.kh'
TOKEN = os.environ.get('CAMDX_TOKEN', '').strip()
if not TOKEN:
    sys.exit('Set CAMDX_TOKEN first (see the top of this file).')

def get(path):
    req = urllib.request.Request(BASE + path, headers={'Authorization': 'Bearer ' + TOKEN, 'User-Agent': 'indrajal-prototype'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)

def all_items(path):
    out, off = [], 0
    while True:
        j = get(f'{path}?limit=100&offset={off}')
        out += j['items']
        off += len(j['items'])
        if not j['items'] or off >= j['total']:
            return out

incidents = all_items('/mpwt/open-api/v1/incidents')
alerts = all_items('/mpwt/open-api/v1/public-alerts')
roads = all_items('/mpwt/open-api/v1/roads')
area_ids = sorted({x['area_id'] for x in incidents + alerts + roads if x.get('area_id')})
areas = {}
for a in area_ids:
    try:
        g = get('/mop/open-api/v1/geo-areas/' + a)
        areas[a] = {k: g.get(k) for k in ('code', 'level', 'name_kh', 'name_en')}
    except Exception as e:  # an area the token cannot read: keep the id only
        areas[a] = {'error': str(e)[:60]}

snap = {
    'source': 'CamDX Hackathon Sandbox API (synthetic data, read-only, frozen 2026-12-02; not live CamDX)',
    'fetchedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
    'incidents': incidents, 'alerts': alerts,
    'roads': [{k: r.get(k) for k in ('road_id', 'road_name', 'road_number', 'total_lanes', 'length_km', 'area_id')} for r in roads],
    'areas': areas,
}
here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, '..', 'js', 'camdx.js')
with open(out, 'w', encoding='utf-8', newline='\n') as f:
    f.write('/* GoodRoads4All (GR4ALL). Made by Morn Tithsinara. (c) 2026 All rights reserved. Not to be used without permission. */\n')
    f.write('/* Snapshot of the CamDX Hackathon sandbox (MPWT incidents, public alerts, roads). Synthetic data.\n')
    f.write('   Made by tools/fetch_camdx.py. No token is stored here. */\n')
    f.write('window.IJ = window.IJ || {};\nwindow.IJ.CAMDX = ' + json.dumps(snap, ensure_ascii=False) + ';\n')
print('incidents', len(incidents), 'alerts', len(alerts), 'roads', len(roads), 'areas', len(areas), '->', os.path.normpath(out))
