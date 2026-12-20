"""Deterministic boundary tests; live GitHub download and Windows upgrade are CI tests."""
import hashlib, io, json, pathlib, sys, tempfile, unittest
from unittest.mock import patch
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import update_service as u

CURRENT = 'v5.45.2-rc.1'
DATA = b'fixture bytes, not an executable'
SHA = hashlib.sha256(DATA).hexdigest()
def release(tag='v5.45.3-rc.1'):
    name = 'PLAYER-Setup-' + tag[1:].split('-')[0] + '-x64.exe'
    return {'tag_name':tag,'draft':False,'prerelease':'-rc.' in tag,'assets':[{'name':name,'state':'uploaded','size':len(DATA),'digest':'sha256:'+SHA,'browser_download_url':f'{u.RELEASE}/download/{tag}/{name}'}]}
class ReadFixture:
    def __init__(self,data):self.data=data;self.requests=[]
    def open(self,request,timeout):
        self.requests.append(request.full_url)
        return io.BytesIO(self.data)
class UpdateTests(unittest.TestCase):
    def test_numeric_comparison_and_channel(self):
        self.assertLess(u.version_key('v5.45.2-rc.2'),u.version_key('v5.45.2'))
        self.assertGreater(u.version_key('v5.45.10'),u.version_key('v5.45.9'))
        self.assertIsNone(u.select_update([release('v5.45.3-rc.1')],current='v5.45.2'))
        self.assertEqual(u.select_update([release('v5.45.2'),release('v5.45.2-rc.1')],current='v5.45.2-rc.1')['tag'],'v5.45.2')
    def test_latest_valid(self):
        self.assertEqual(u.select_update([release('v5.45.9-rc.1'),release('v5.45.10-rc.1')],current=CURRENT)['tag'],'v5.45.10-rc.1')
    def test_asset_origin_and_digest_required(self):
        for field,value in [('browser_download_url','https://example.com/setup.exe'),('digest',None),('size',u.MAX_INSTALLER+1),('state','new'),('size',True)]:
            row=release();row['assets'][0][field]=value
            self.assertIsNone(u.select_update([row],current=CURRENT),field)
    def test_reject_draft_and_mismatched_channel(self):
        row=release();row['draft']=True
        self.assertIsNone(u.select_update([row],current=CURRENT))
        row=release();row['prerelease']=False
        self.assertIsNone(u.select_update([row],current=CURRENT))
    def test_duplicate_assets(self):
        row=release();row['assets']*=2
        self.assertIsNone(u.select_update([row],current=CURRENT))
    def test_discovery_uses_fixed_endpoint(self):
        fixture=ReadFixture(json.dumps([release()]).encode());result=u.discover(current=CURRENT,opener=fixture)
        self.assertEqual(result['sha256'],SHA);self.assertEqual(fixture.requests,[u.API])
    def test_download_verified(self):
        candidate=u.select_update([release()],current=CURRENT);fixture=ReadFixture(DATA)
        with tempfile.TemporaryDirectory() as directory:
            p=u.download_verified(candidate,directory,fixture)
            self.assertEqual(p.read_bytes(),DATA);p.unlink();self.assertEqual(fixture.requests,[candidate['url']])
    def test_invalid_bytes_never_retained(self):
        candidate=u.select_update([release()],current=CURRENT)
        with tempfile.TemporaryDirectory() as directory:
            for data in (b'bad',b'X'*len(DATA),DATA+b'extra'):
                with self.assertRaises(u.UpdateError):u.download_verified(candidate,directory,ReadFixture(data))
                self.assertEqual(list(pathlib.Path(directory).iterdir()),[])
    def test_reject_untrusted_url_before_request(self):
        candidate=u.select_update([release()],current=CURRENT);candidate['url']='https://example.com/evil.exe';fixture=ReadFixture(DATA)
        with tempfile.TemporaryDirectory() as directory:
            with self.assertRaises(u.UpdateError):u.download_verified(candidate,directory,fixture)
            self.assertEqual(fixture.requests,[])
    def test_redirect_downgrade_rejected(self):
        import urllib.request
        req=urllib.request.Request('https://github.com/a')
        for url in ('http://github.com/a','https://evil.com/a','https://github.com:444/a','https://me:secret@github.com/a'):
            with self.assertRaises(u.UpdateError):u._SafeRedirect().redirect_request(req,None,302,'Found',{},url)
    def test_http_source_disabled_and_cross_site_rejected(self):
        import os, subprocess, urllib.request, urllib.error, time, json, socket
        import servidor
        from desktop import start_server, stop_server
        with tempfile.TemporaryDirectory() as tmp:
            # Use a disposable directory and real HTTP; no network calls from this source server.
            with patch.object(servidor, 'DADOS', tmp), patch.object(servidor, 'PROJETOS', str(pathlib.Path(tmp)/'projects')):
                http,thread,url=start_server()
                try:
                    with urllib.request.urlopen(url+'/api/player/update/status',timeout=3) as response:
                        status=json.load(response)
                    self.assertFalse(status['enabled'])
                    self.assertEqual(status['version'],u.TAG)
                    for route,headers in [('check',{}),('installer',{}),('status',{'Sec-Fetch-Site':'cross-site'})]:
                        request=urllib.request.Request(url+'/api/player/update/'+route,headers=headers)
                        with self.assertRaises(urllib.error.HTTPError) as exc:
                            urllib.request.urlopen(request,timeout=3)
                        self.assertEqual(exc.exception.code,403)
                finally:stop_server(http,thread)
    def test_offline_failure(self):
        class Offline:
            def open(self,*args,**kw):raise OSError('offline')
        with self.assertRaisesRegex(u.UpdateError,'offline'):u.discover(opener=Offline())
if __name__=='__main__':unittest.main()
