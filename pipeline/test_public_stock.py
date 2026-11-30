import copy,json,tempfile,unittest,sys
from pathlib import Path
from unittest.mock import patch
from public_stock import public_stock,validate_public_stock

class PublicStockTests(unittest.TestCase):
    def source(self):
        return {'date':'2026-11-10','sellable_total':843,'source_sellable_total':999,'models':{'Example':{'cat':'E클래스','colors':{'흰색|검정':843},'year_groups':{'2026':{'colors':{'흰색|검정':843}}},'pdd_buckets':{'2026-12':843},'pdd_total':843,'secret':'not public'}},'vin':'not public','availability_overrides':[]}
    def test_allowlist_and_preserve_features(self):
        source=self.source();old=copy.deepcopy(source);p=public_stock(source)
        self.assertEqual(source,old)
        validate_public_stock(p)
        self.assertNotIn('843',json.dumps(p));self.assertNotIn('999',json.dumps(p));self.assertNotIn('not public',json.dumps(p))
        self.assertEqual(p['models']['Example']['colors'],{'흰색|검정':{'available':True}})
        self.assertEqual(p['models']['Example']['pdd_months'],['2026-12'])
        self.assertIn('2026',p['models']['Example']['year_groups'])
    def test_reject_unknown_fields(self):
        p=public_stock(self.source());p['models']['Example']['count']=9
        with self.assertRaises(ValueError):validate_public_stock(p)
    def test_idempotent(self):
        p=public_stock(self.source());self.assertEqual(public_stock(p),p)
    def test_zero_hidden(self):
        s=self.source();s['models']['Example']['colors']['red|black']=0
        self.assertNotIn('red|black',public_stock(s)['models']['Example']['colors'])
    def test_private_fields_inside_override_removed(self):
        s=self.source();s['availability_overrides']=[{'id':'test','status':'unavailable','count':29}]
        self.assertEqual(public_stock(s)['availability_overrides'],[{'id':'test','status':'unavailable'}])
    def test_bad_date(self):
        s=self.source();s['date']='bad'
        with self.assertRaises(ValueError):public_stock(s)
    def test_private_report_rejected_before_work(self):
        import update_nationwide as u
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaisesRegex(ValueError,'QA report'):
                u.run(tmp,Path(tmp)/'private',u.ROOT/'qa.json')
    def test_no_silent_reset_when_ledger_not_migrated(self):
        import update_nationwide as u
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)/'public';(root/'pipeline').mkdir(parents=True)
            (root/'pipeline/nationwide_daily.json').write_text('{}',encoding='utf-8')
            with patch.object(u,'ROOT',root):
                with self.assertRaisesRegex(ValueError,'Migrate'):
                    u.run(tmp,Path(tmp)/'private',Path(tmp)/'qa.json')
if __name__=='__main__':unittest.main()

class SplitPipelineIntegration(unittest.TestCase):
    def test_update_writes_counts_only_to_private(self):
        import update_nationwide as u
        from test_nationwide import row
        with tempfile.TemporaryDirectory() as tmp:
            base=Path(tmp);root=base/'public';root.mkdir();private=base/'private';private.mkdir()
            (private/'legacy').mkdir();(private/'web').mkdir()
            for name in ['contracts_daily.json','contracts_state.json.gz']:(private/'legacy'/name).write_bytes(b'legacy-preserved')
            (private/'web/contracts_web_legacy_20261022.json').write_text('{}')
            sources=base/'sources';sources.mkdir();file=sources/'전국재고_1111.xlsx';file.write_bytes(b'synthetic')
            rows={'a':row(),'b':row()}
            meta={'sha256':u.digest(file),'saleable':2}
            (root/'pipeline').mkdir();(root/'pipeline/customer_stock_overrides.json').write_text('{"rules":[]}')
            with patch.object(u,'ROOT',root),patch.object(u,'load_source',return_value=('2026-11-11',rows,meta)),patch.object(u,'render_snapshot'):
                with patch('builtins.print'):
                    u.run(sources,private,private/'qa.json')
            public=json.loads((root/'latest_stock.json').read_text(encoding='utf-8'));validate_public_stock(public)
            self.assertNotIn('sellable_total',public)
            self.assertEqual(json.loads((private/'web/contracts_web.json').read_text(encoding='utf-8'))['sellable_now'],2)
            self.assertTrue((private/'nationwide_daily.json').exists())
            self.assertFalse((root/'contracts_web.json').exists())
            self.assertFalse((root/'pipeline/nationwide_daily.json').exists())
