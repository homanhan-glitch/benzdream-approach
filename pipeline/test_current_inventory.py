import copy
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import update_current_inventory as current
import update_nationwide as u
from test_nationwide import row


class CurrentOnlyTests(unittest.TestCase):
    def test_gap_refresh_preserves_contract_history_and_private_boundary(self):
        with tempfile.TemporaryDirectory() as tmp:
            base=Path(tmp);root=base/'public';root.mkdir();private=base/'private';private.mkdir()
            (private/'legacy').mkdir();(private/'web').mkdir();(root/'pipeline').mkdir()
            (root/'pipeline/customer_stock_overrides.json').write_text('{"rules":[]}',encoding='utf-8')
            history={'2026-11-10':{'sell':4,'own_new':3,'models':{},'source':{'sha256':'old'}}}
            (private/'nationwide_daily.json').write_text(json.dumps(history),encoding='utf-8')
            (private/'state.json').write_text('{"date":"2026-11-10"}',encoding='utf-8')
            for rel in ['baseline_2026-11-04.json','migration_manifest.json','legacy/contracts_daily.json','legacy/contracts_state.json.gz','web/contracts_web_legacy_20261022.json']:
                (private/rel).write_bytes(b'preserved-history')
            expected={str(f):f.read_bytes() for f in private.rglob('*') if f.is_file()}
            rows={'a':row(),'b':row()};meta={'saleable':2,'sha256':'new','date':'2026-11-30'}
            web={'rows':[{'stock':2}],'daily':copy.deepcopy(history)}
            with patch.object(u,'ROOT',root),patch.object(u,'load_source',return_value=('2026-11-30',rows,meta)),patch.object(u,'build_web',return_value=web),patch.object(u,'render_snapshot'):
                result=current.refresh(base/'source.xlsx',private,private/'qa.json')
                again=current.refresh(base/'source.xlsx',private,private/'qa.json')
            self.assertEqual(again['status'],'no_new_source')
            self.assertFalse(result['historical_contracts_recomputed'])
            for name,raw in expected.items():self.assertEqual(Path(name).read_bytes(),raw)
            produced=json.loads((private/'web/contracts_web.json').read_text(encoding='utf-8'))
            self.assertEqual(produced['daily'],history)
            self.assertEqual(produced['inventory_date'],'2026-11-30')
            self.assertEqual(produced['unmeasured_period'],{'start':'2026-11-11','end':'2026-11-30','reason':'중복 원본·누락 구간 검증 전 계약 미집계'})
            public=json.loads((root/'latest_stock.json').read_text(encoding='utf-8'))
            self.assertNotIn('sellable_total',public)
            self.assertNotIn('daily',public)

    def test_private_report_in_public_repo_rejected(self):
        with self.assertRaisesRegex(ValueError,'outside'):
            current.refresh('unused.xlsx',u.ROOT/'private',u.ROOT/'qa.json')
