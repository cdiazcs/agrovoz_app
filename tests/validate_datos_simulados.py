"""Valida datos_simulados/ con la biblioteca estándar; sale con 1 si algo falla."""
import json
import re
import sys
from datetime import datetime
from pathlib import Path

DIR = Path(__file__).resolve().parents[1] / 'datos_simulados'
NOTA = 'Datos ficticios para demostración'
# Mismos valores que Crop en backend/schemas/rooms.py y PCROPS en personalization.js.
CROPS = {'papa', 'maiz', 'tomate', 'cafe', 'trigo', 'otro'}
EMOTIONS = {'tranquilo', 'normal', 'preocupado', 'frustrado'}
# Límite de palabra al inicio para no marcar subcadenas como "html"; "ml" y "kg" también al final.
BANNED = re.compile(r'\b(?:dosis|ml\b|litro|kg\b|aplicar|fungicida|insecticida|herbicida|plaguicida)')
EMAIL = re.compile(r'[\w.+-]+@[\w-]+\.[\w.-]+')
PHONE = re.compile(r'(?:\+?\d[\d\s-]{6,}\d)')
UUID = re.compile(r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')

failures = 0


def check(label, ok, detail=''):
    global failures
    print(f"{'OK   ' if ok else 'FALLA'} {label}{'' if ok else ' -> ' + detail}")
    if not ok:
        failures += 1


def is_date(value):
    try:
        datetime.fromisoformat(value.replace('Z', '+00:00'))
        return True
    except (AttributeError, ValueError):
        return False


def strings(node):
    if isinstance(node, str):
        yield node
    elif isinstance(node, dict):
        for value in node.values():
            yield from strings(value)
    elif isinstance(node, list):
        for value in node:
            yield from strings(value)


def load(name, required=True):
    path = DIR / name
    if not path.exists():
        check(f'{name} existe', not required, 'no encontrado')
        return None
    try:
        data = json.loads(path.read_text(encoding='utf-8'))
    except json.JSONDecodeError as error:
        check(f'{name} es JSON válido', False, str(error))
        return None
    check(f'{name} existe y es JSON válido', True)
    check(f'{name} tiene "_nota"', data.get('_nota') == NOTA, repr(data.get('_nota')))
    return data


participants = load('participantes.json')
rooms = load('salas.json')
alerts = load('alertas.json')
profiles = load('perfiles_demo.json', required=False)

if participants is None or rooms is None or alerts is None:
    print(f'\n{failures} comprobaciones fallidas.')
    sys.exit(1)

people = participants.get('participantes', [])
room_list = rooms.get('salas', [])
alert_list = alerts.get('alertas', [])

# Cantidades pedidas.
check('6 a 8 participantes', 6 <= len(people) <= 8, str(len(people)))
check('2 a 3 salas', 2 <= len(room_list) <= 3, str(len(room_list)))
check('5 a 8 alertas', 5 <= len(alert_list) <= 8, str(len(alert_list)))

# Participantes: ParticipantOut.
ids = [p.get('id') for p in people]
check('IDs de participantes únicos', len(ids) == len(set(ids)))
check('IDs de participantes con formato UUID', all(isinstance(i, str) and UUID.match(i) for i in ids))
check('display_name entre 1 y 50 caracteres', all(isinstance(p.get('display_name'), str) and 1 <= len(p['display_name'].strip()) <= 50 for p in people))
check('created_at de participantes es fecha ISO', all(is_date(p.get('created_at')) for p in people))
names = {p['id']: p['display_name'] for p in people}

# Salas: tabla rooms + memberships.
room_ids = [r.get('id') for r in room_list]
check('IDs de salas únicos', len(room_ids) == len(set(room_ids)))
check('IDs de salas con formato UUID', all(isinstance(i, str) and UUID.match(i) for i in room_ids))
check('name de sala entre 1 y 80 caracteres', all(isinstance(r.get('name'), str) and 1 <= len(r['name'].strip()) <= 80 for r in room_list))
check('crop de sala en la lista cerrada o null', all(r.get('crop') is None or r.get('crop') in CROPS for r in room_list))
check('created_by referencia un participante', all(r.get('created_by') in names for r in room_list))
members = {}
for r in room_list:
    ms = r.get('memberships', [])
    pids = [m.get('participant_id') for m in ms]
    members[r.get('id')] = set(pids)
    check(f"sala {r.get('name')}: miembros existen", all(p in names for p in pids))
    check(f"sala {r.get('name')}: miembros sin repetir", len(pids) == len(set(pids)))
    owners = [m['participant_id'] for m in ms if m.get('role') == 'owner']
    check(f"sala {r.get('name')}: un único owner y es created_by", owners == [r.get('created_by')], str(owners))
    check(f"sala {r.get('name')}: roles owner/member", all(m.get('role') in ('owner', 'member') for m in ms))
    check(f"sala {r.get('name')}: member_count coincide", r.get('member_count') == len(ms))

# Alertas: AlertOut.
alert_ids = [a.get('id') for a in alert_list]
check('IDs de alertas únicos', len(alert_ids) == len(set(alert_ids)))
check('IDs de alertas con formato UUID', all(isinstance(i, str) and UUID.match(i) for i in alert_ids))
check('room_id de alertas referencia una sala', all(a.get('room_id') in members for a in alert_list))
check('autor de cada alerta es miembro de la sala', all(a.get('author', {}).get('id') in members.get(a.get('room_id'), set()) for a in alert_list))
check('display_name del autor coincide con el participante', all(names.get(a.get('author', {}).get('id')) == a['author'].get('display_name') for a in alert_list))
check('crop de alertas en la lista cerrada', all(a.get('crop') in CROPS for a in alert_list), str([a.get('crop') for a in alert_list]))
check('text de alertas entre 12 y 500 caracteres', all(isinstance(a.get('text'), str) and 12 <= len(a['text'].strip()) <= 500 for a in alert_list))
check('created_at de alertas es fecha ISO', all(is_date(a.get('created_at')) for a in alert_list))
for room_id in members:
    seqs = [a.get('sequence') for a in alert_list if a.get('room_id') == room_id]
    check(f'sequence consecutivo desde "1" en sala {room_id[-4:]}', seqs == [str(n) for n in range(1, len(seqs) + 1)], str(seqs))

# Perfiles: objeto personalization de personalization.js.
if profiles is not None:
    for entry in profiles.get('perfiles', []):
        label = f"perfil {entry.get('perfil_demo')}"
        p = entry.get('personalization', {})
        count = lambda n: isinstance(n, int) and not isinstance(n, bool) and n >= 0
        check(f'{label}: version 1', p.get('version') == 1)
        check(f'{label}: modalities text/voice', set(p.get('modalities', {})) == {'text', 'voice'} and all(count(n) for n in p['modalities'].values()))
        check(f'{label}: crops en la lista cerrada', all(k in CROPS and count(n) for k, n in p.get('crops', {}).items()))
        check(f'{label}: bands manana/tarde/noche', set(p.get('bands', {})) == {'manana', 'tarde', 'noche'} and all(count(n) for n in p['bands'].values()))
        check(f'{label}: contadores edits/microphoneErrors/retries', all(count(p.get(k)) for k in ('edits', 'microphoneErrors', 'retries')))
        check(f'{label}: sessions válidas', all(isinstance(s.get('id'), str) and count(s.get('count')) for s in p.get('sessions', [])))
        check(f'{label}: feedback positive/negative', all(isinstance(f.get('id'), str) and f.get('value') in ('positive', 'negative') for f in p.get('feedback', [])))
        emotion = p.get('emotion')
        check(f'{label}: emotion null o de la lista', emotion is None or (emotion.get('value') in EMOTIONS and is_date(emotion.get('date'))))
        seen = p.get('seen', [])
        check(f'{label}: feedback referencia respuestas vistas', all(f['id'] in seen for f in p.get('feedback', [])))
        for e in p.get('events', []):
            ok = is_date(e.get('date')) and e.get('id') in seen and (
                (e.get('kind') == 'query' and e.get('crop') in CROPS and e.get('mode') in ('text', 'voice')) or
                (e.get('kind') == 'feedback' and e.get('value') in ('positive', 'negative')))
            check(f"{label}: evento {e.get('kind')} {e.get('id')}", ok)

# Contenido de todos los archivos.
everything = [participants, rooms, alerts] + ([profiles] if profiles else [])
originals = [s for data in everything for s in strings(data)]
texts = [s.lower() for s in originals]
hits = sorted({m.group(0) for t in texts for m in BANNED.finditer(t)})
check('sin palabras de dosis ni productos químicos', not hits, str(hits))
check('sin correos electrónicos', not any(EMAIL.search(t) for t in texts))
# Las fechas ISO y los UUID tienen dígitos seguidos y no son teléfonos.
phone_hits = [t for t in originals if PHONE.search(t) and not is_date(t) and not UUID.match(t)]
check('sin números de teléfono', not phone_hits, str(phone_hits))

print(f"\n{'Todas las comprobaciones pasaron.' if not failures else f'{failures} comprobaciones fallidas.'}")
sys.exit(1 if failures else 0)
