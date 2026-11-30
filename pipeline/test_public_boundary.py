import json,tempfile,unittest
from pathlib import Path
from check_public_boundary import violations
class BoundaryTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name)
        (self.root/'latest_stock.json').write_text(json.dumps({'schema':'customer_availability_v2','date':'2026-11-10','models':{},'availability_overrides':[]}))
    def tearDown(self):self.tmp.cleanup()
    def test_clean_artifact_without_git(self):self.assertEqual(violations(self.root),[])
    def test_untracked_excel(self):
        (self.root/'new.xlsx').write_bytes(b'x');self.assertTrue(violations(self.root))
    def test_ignored_private_directory(self):
        (self.root/'private').mkdir();self.assertTrue(violations(self.root))
    def test_nested_untracked_count_json(self):
        (self.root/'assets').mkdir();(self.root/'assets/export.json').write_text('{"rows":[{"sellable_now":4}]}');self.assertTrue(violations(self.root))
    def test_corrupt_json_fails_closed(self):
        (self.root/'unknown.json').write_text('{');self.assertTrue(violations(self.root))
    def test_missing_stock_fails_closed(self):
        (self.root/'latest_stock.json').unlink();self.assertTrue(violations(self.root))
    def test_embedded_legacy_sales_html_is_rejected(self):
        (self.root/'BenzDream_SalesReport_202603.html').write_text('<script>const DATA={"private":123};</script>')
        self.assertTrue(violations(self.root))
    def test_package_stops_before_output_on_failure(self):
        from package_public_site import package
        (self.root/'leak.csv').write_text('sensitive')
        with tempfile.TemporaryDirectory() as target:
            out=Path(target)/'artifact'
            with self.assertRaises(ValueError):package(self.root,out)
            self.assertFalse(out.exists())
