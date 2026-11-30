"""Refresh verified current inventory while preserving unverified contract history.

Explicit current-only mode approved 2026-11-30. Never synthesizes gap contracts,
changes historical state/ledger, or treats missing observations as zero sales.
"""
import argparse
import json
from datetime import date, timedelta
from pathlib import Path
import update_nationwide as u
from public_stock import public_stock, validate_public_stock


def refresh(source_file, state_dir, report_path):
    private = Path(state_dir).resolve()
    report = Path(report_path).resolve()
    if private.is_relative_to(u.ROOT) or report.is_relative_to(u.ROOT):
        raise ValueError('Private state and QA must be outside public repository')
    ledger_path = private/'nationwide_daily.json'
    history_state_path = private/'state.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    history = json.loads(history_state_path.read_text(encoding='utf-8'))
    last = max(ledger)
    if history['date'] != last:
        raise ValueError('Historical state/ledger mismatch; never initialize history')
    protected_paths = [ledger_path, history_state_path,
        private/'baseline_2026-11-04.json', private/'migration_manifest.json',
        private/'legacy/contracts_daily.json', private/'legacy/contracts_state.json.gz',
        private/'web/contracts_web_legacy_20261022.json']
    before = {str(p): u.digest(p) for p in protected_paths}
    previous_path = private/'current_inventory_state.json'
    previous = json.loads(previous_path.read_text(encoding='utf-8')) if previous_path.exists() else None
    stamp, rows, meta = u.load_source(source_file)
    if stamp <= last:
        raise ValueError('Current-only source must follow preserved contract history')
    if previous and stamp <= previous['date']:
        if meta['sha256'] == previous['source']['sha256']:
            return {'status':'no_new_source', 'date':stamp}
        raise ValueError('Changed or reversed current source requires explicit review')
    stock = u.stock_snapshot(rows, stamp)
    customer = u.customer_snapshot(rows, stamp)
    projection = public_stock(customer)
    validate_public_stock(projection)
    assert stock['sellable_total'] == meta['saleable']
    assert customer['sellable_total'] == meta['saleable']-customer['display_excluded_total']
    web = u.build_web(ledger, stock, rows)
    web['inventory_date'] = stamp
    web['history_complete_through'] = last
    web['unmeasured_period'] = {
        'start':(date.fromisoformat(last)+timedelta(days=1)).isoformat(),
        'end':stamp,
        'reason':'중복 원본·누락 구간 검증 전 계약 미집계',
    }
    web['current_inventory_only'] = True
    web['stock_comparison'] = {
        'date':previous['date'] if previous else last,
        'sellable':previous['sellable'] if previous else ledger[last]['sell'],
    }
    assert sum(r['stock'] for r in web['rows']) == meta['saleable']
    qa = {'status':'validated_current_inventory_only','latest':stamp,
        'source':meta,'sellable':meta['saleable'],
        'customer_display_total':customer['sellable_total'],
        'customer_display_excluded':customer['display_excluded_total'],
        'contract_history_through':last,'unmeasured_period':web['unmeasured_period'],
        'historical_contracts_recomputed':False,'model_year_color_coverage':True,
        'protected_hashes':before}
    u.write_json(u.ROOT/'latest_stock.json', projection)
    u.render_snapshot(u.ROOT/'latest_stock.json')
    u.write_json(private/'web/contracts_web.json', web)
    u.write_json(previous_path, {'date':stamp,'source':meta,'rows':rows,'sellable':meta['saleable']})
    updates_path = private/'current_inventory_updates.json'
    updates = json.loads(updates_path.read_text(encoding='utf-8')) if updates_path.exists() else {}
    updates[stamp] = meta
    u.write_json(updates_path, updates)
    u.write_json(report, qa)
    assert before == {str(p):u.digest(p) for p in protected_paths}
    return qa


if __name__ == '__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--source-file', required=True)
    p.add_argument('--state-dir', required=True)
    p.add_argument('--report', required=True)
    args=p.parse_args()
    print(json.dumps(refresh(args.source_file,args.state_dir,args.report),ensure_ascii=False))
