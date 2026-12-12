# -*- coding: utf-8 -*-
# GoodRoads4All (GR4ALL). Made by Morn Tithsinara. (c) 2026 All rights reserved. Not to be used without permission.
# One-time helper: records the fixed Khmer voice phrases of the trip planner (Microsoft neural voice km-KH-SreymomNeural, via edge-tts).
# Numbers are written as Khmer words so the voice reads them correctly.
# Usage: PYTHONPATH=<edge-tts folder> python build_trip_voice.py <out folder>
import asyncio, os, sys
import edge_tts
OUT = sys.argv[1]; VOICE = 'km-KH-SreymomNeural'
KIND = {'accident': 'តំបន់ងាយកើតគ្រោះថ្នាក់', 'build': 'ការសាងសង់ផ្លូវ', 'pothole': 'ផ្លូវគ្រលុក', 'flood': 'ទឹកលិចផ្លូវ', 'traffic': 'ចរាចរណ៍ស្ទះ'}
NEAR = {'accident': 'សូមបន្ថយល្បឿន កំពុងចូលតំបន់ងាយកើតគ្រោះថ្នាក់', 'build': 'សូមបន្ថយល្បឿន កំពុងសាងសង់ផ្លូវ', 'pothole': 'សូមបន្ថយល្បឿន ផ្លូវគ្រលុកនៅពីមុខ',
        'flood': 'សូមបើកយឺតៗ ទឹកលិចផ្លូវនៅពីមុខ', 'traffic': 'សូមបន្ថយល្បឿន ចរាចរណ៍យឺតនៅពីមុខ'}
P = {}
for k, v in KIND.items():
    P['far_' + k] = 'ពីមុខប្រាំបីរយម៉ែត្រ មាន' + v
    P['near_' + k] = NEAR[k]
P['far_traffic'] = 'ពីមុខប្រាំបីរយម៉ែត្រ មានចរាចរណ៍កកកុញ'  # the voice service refuses 'ស្ទះ' after 'មាន'
P['pass'] = 'ឆ្លងកាត់ហើយ អាចបន្តល្បឿនធម្មតា'
P['arr_a'] = 'បានមកដល់ រង្វង់មូលកាណុង កាំភ្លើង ហើយ'
P['arr_b'] = 'បានមកដល់ សណ្ឋាគារសុខា ហើយ'
ROUTES = [('បួនចុចមួយ', 'បី'), ('បួនចុចប្រាំ', 'ពីរ'), ('បួនចុចប្រាំបួន', 'មួយ')]  # km, number of alerts (same order as js/trip.js)
for i, (km, n) in enumerate(ROUTES):
    for d, to in (('f', 'សណ្ឋាគារសុខា'), ('r', 'រង្វង់មូលកាណុង កាំភ្លើង')):
        P['start_%d_%s' % (i, d)] = 'ចាប់ផ្ដើមធ្វើដំណើរទៅ %s ចម្ងាយ %s គីឡូម៉ែត្រ មានការជូនដំណឹង %s ចំណុចលើផ្លូវ' % (to, km, n)
async def main():
    os.makedirs(OUT, exist_ok=True)
    for k, t in P.items():
        f = os.path.join(OUT, k + '.mp3')
        if os.path.exists(f) and os.path.getsize(f) > 1000: continue  # already recorded
        for attempt in range(12):  # the service sometimes returns nothing; retry
            try:
                v = [t, t + '។', t + ' ', t.replace(' ហើយ', '')][attempt % 4]  # the service sometimes refuses one exact text; try tiny variants
                await edge_tts.Communicate(v, VOICE).save(f)
                if os.path.getsize(f) > 1000: break
            except edge_tts.exceptions.NoAudioReceived:
                await asyncio.sleep(2 + attempt)
        else:
            print('FAILED', k, t, flush=True)
        await asyncio.sleep(1.2)
    print(len(P), 'clips', sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) // 1024, 'KB')
asyncio.get_event_loop().run_until_complete(main())
