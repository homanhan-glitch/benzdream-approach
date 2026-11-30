"""Allowlist projection: public customers receive availability, never quantities."""
from datetime import date
import re

SCHEMA = 'customer_availability_v2'
OVERRIDE_KEYS = ('id', 'model_pattern', 'year', 'status', 'confirmed_date', 'label')

def _available(value):
    if isinstance(value, dict):
        if 'available' in value:
            return value['available'] is True
        value = value.get('total', 0)
    return isinstance(value, (int, float)) and not isinstance(value, bool) and value > 0

def _colors(colors):
    return {str(k): {'available': True} for k, v in colors.items() if _available(v)}

def public_stock(source):
    stamp = source['date']
    if date.fromisoformat(stamp).isoformat() != stamp:
        raise ValueError('Invalid source date')
    models = {}
    for name, m in source['models'].items():
        colors = _colors(m.get('colors', {}))
        if not colors:
            continue
        months = sorted(k for k,v in m.get('pdd_buckets', {}).items() if _available(v) and (k == 'unknown' or re.fullmatch(r'\d{4}-(?:0[1-9]|1[0-2])', k)))
        # Already-sanitized input is supported without recreating counts.
        if source.get('schema') == SCHEMA:
            months = list(m.get('pdd_months', []))
        models[name] = {'cat': m['cat'], 'colors': colors,
            'year_groups': {y: {'colors': _colors(g['colors'])} for y,g in m.get('year_groups', {}).items() if _colors(g['colors'])},
            'pdd_months': months}
    return {'schema': SCHEMA, 'date': stamp, 'models': models,
        'availability_overrides': [{k:r[k] for k in OVERRIDE_KEYS if k in r} for r in source.get('availability_overrides', [])]}

def validate_public_stock(data):
    if data.get('schema') != SCHEMA or public_stock(data) != data:
        raise ValueError('Public inventory contains non-allowlisted fields or invalid availability')
