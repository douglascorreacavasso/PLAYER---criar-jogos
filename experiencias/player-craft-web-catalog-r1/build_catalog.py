import json,pathlib
p=pathlib.Path(__file__).parent
first=json.loads((p/'pesquisador-craft-gallery-proof.json').read_text(encoding='utf8-sig'.replace('utf8','utf-8')))
covers=json.loads((p/'pesquisador-craft-cover-metadata.json').read_text(encoding='utf-8-sig'))
by={r['requested']:r for r in first['results']};cv={r['page']:r for r in covers['items']}
def row(name,author,url,category,mechanic,kind='browser-game',priority='new'):
 a=by.get(url) or cv.get(url) or {};m=cv.get(url) or {}
 return dict(title=name,author=author,official_page=url,category=category,mechanic=mechanic,kind=kind,priority=priority,pesquisador_http=a.get('status'),pesquisador_html_sha256=a.get('sha256'),official_cover_metadata=(m.get('official_page_preview_metadata') or [None])[0],cover_label='OG social cover; not verified screenshot or downloaded image',runtime_executed=False,downloaded=False,local_copy_authorized=False)
original=[
 ('Tie Dye','CrazyLabs','com.crazylabs.tie.dye.art','Tingir roupa e acessórios após dobrar ou torcer.',None),
 ('Sneaker Art','TapNation','com.majorfrank.sneakerart','Pintar tênis por zonas, escolher cadarços, embalar.','https://www.crazygames.com/game/sneaker-art-rvf'),
 ('Phone Case DIY','CrazyLabs','com.newnormalgames.phonecasediy','Pintar e decorar capas e acessórios.',None),
 ('Woodturning','Voodoo','com.BallGames.Woodturning','Desbastar, polir e pintar peça em torno.',None),
 ("Let's Create! Pottery 2",'Infinite Dreams','pl.idreams.pottery2','Modelar no torno, ornamentar, decorar e atender pedidos.',None),
 ('Sculpt People','CrazyLabs','com.sdpgames.sculptpeople','Esculpir cabeças/pets em argila a partir de referências.',None),
 ('Soap Cutting','CrazyLabs','com.crazylabs.soap.cutting','Cortar camadas de sabão e revelar objetos.',None)
]
orig=[]
for name,author,pkg,mechanic,web in original:
 url='https://play.google.com/store/apps/details?id='+pkg
 a=row(name,author,url,'original da lista',mechanic,'android-store-listing','original')
 a.update(package=pkg,apk_direct_verified=False,official_browser=(row(name,author,web,'original da lista',mechanic,'browser-game','original-existing') if web else None),download_status='no public direct authorized APK verified; no install')
 if name=='Woodturning':a['official_html5_partnership']='https://voodoo.io/partnerships (licensing/partner route, not public playable download)'
 orig.append(a)
new=[
 ('Gownmaker','CrazyGames listing; studio not displayed','https://www.crazygames.com/game/gownmaker','costura de vestidos','Medir, riscar moldes, cortar, alfinetar, costurar, ornamentar e avaliar.'),
 ('Trinket Charms','zandar20','https://zandar20.itch.io/trinket-charms','joalheria de metal e pedras','Desenhar e curvar metal, lapidar/encaixar pedras, aplicar acabamento e combinar peças.'),
 ('Sheepweaver','literalists et al.','https://literalists.itch.io/sheepweaver','tecelagem','Mudar o tear e entrelaçar fios em ordem para cumprir padrões.'),
 ('Sweatermaker','cutegamesclub','https://cutegamesclub.itch.io/sweatermaker','tricô','Construir suéter manipulando pontos e experimentar estruturas.'),
 ('3D Print Simulator','salmoniks','https://salmoniks.itch.io/3d-print-simulator','fabricação aditiva','Depositar tubos em camadas e ajustar dimensões/cor em 3D.'),
 ('Overcycled','Pothencial, dwe','https://pothencial.itch.io/overcycled','reciclagem produtiva','Triar resíduos, recuperar materiais e fabricar novos itens.'),
 ('Stained Glass Studio','tinrenf','https://tinrenf.itch.io/stained-glass-studio','vitrais','Montar painéis em segmentos coloridos, gerir pedidos e materiais.'),
 ('Vetro Vivo','odash','https://odash.itch.io/vetro-vivo','vidro soprado','Recolher vidro, acrescentar ornamentação, insuflar/modelar e resfriar. Telemetria declarada pelo autor; não executado.'),
 ('Toy Repair Shop','Clap Clap Games','https://poki.com/en/g/toy-repair-shop','restauro','Limpar, religar componentes de brinquedos, retocar acabamentos.'),
 ('Kerzenzieher','Penguin Psychiatry','https://penguin-psychiatry.itch.io/kerzenzieher','velas artesanais','Preparar cera pigmentada e mergulhar pavios para formar camadas.'),
 ('The Origami Messenger','Madix.io','https://madixio.itch.io/the-origami-messenger','dobra de papel','Arrastar para dobrar papel em passos e produzir peças para clientes.'),
 ('Diva Bracelet Studio','Happylander Ltd','https://poki.com/en/g/diva-bracelet-studio','miçangas/resina','Enfiar contas, montar charms, verter resina e trançar pulseiras.'),
 ('Pottery Master','Rike Games','https://www.crazygames.com/game/pottery-master','cerâmica alternativa','Modelar altura/largura por toque, refinar superfície e pintar segundo silhueta.'),
]
extra=[
 ('The Gilded Needle','PlayoGames','https://playogames.itch.io/the-gilded-needle','costura/joalheria híbrida','Traçar moldes, costura manual guiada e peças de joalheria.'),
 ('Stitch Atelier','k_games_jp','https://k-games-jp.itch.io/stitch-atelier','costura guiada','Projetos pequenos com controle de linha e costura.'),
 ('PotCraft','soniseli','https://soniseli.itch.io/potcraft','cerâmica alternativa','Modelar por gesto, queimar em forno e pintar.'),
 ('Pottery Studio','myriadofcolour','https://myriadofcolour.itch.io/pottery-studio','cerâmica protótipo','Planejar perfil, torno, ferramentas, esmalte e queima.'),
 ('PRINTLOVE','PRINTLOVE','https://printlove.itch.io/printlove','impressão 3D gestão','Escolher filamento, imprimir, acabamento e encomendas.'),
 ('Scraps Please','4lrick et al.','https://4lrick.itch.io/scraps-please','triagem','Reconhecer material, medir e classificar restos.'),
 ('Tallow Dip','Hedrosgames','https://hedrosgames.itch.io/tallow-dip','velas alternativa','Mergulhar pavio e resfriar camadas de cera.'),
 ("Whittler's Bench",'satisfyinggame.com / autor LHB153','https://satisfyinggame.com/wood-carving-game','madeira alternativa','Torno com velocidades, aparas e acabamento.'),
 ('Origami Simulator','Amanda Ghassaei','https://origamisimulator.org/','simulador técnico','Dobras simultâneas e deformação de folha; ferramenta, não jogo.'),
 ('Phone CASE DIY','WeLoPlay','https://poki.com/en/g/phone-case-diy','alternativa distinta da CrazyLabs','Decoração, cor, limpeza e acessórios.'),
 ('Woodturning Simulator','The Good Guys','https://poki.com/en/g/woodturning-simulator','alternativa distinta da Voodoo','Simulação de torneamento; mecânicas detalhadas ainda não testadas.'),
]
d={'schema':'player.craft-web-catalog/1','originals':orig,'new_browser_selection':[row(*x) for x in new],'extra_similar_or_specialized':[row(*x,kind='browser-simulator' if x[0]=='Origami Simulator' else 'browser-game',priority='extra') for x in extra],'receipts_summary':{'first_pages':len(first['results']),'first_http200':sum(x.get('status')==200 for x in first['results']),'cover_pages':len(covers['items']),'cover_http200':sum(x.get('status')==200 for x in covers['items']),'cover_metadata_present':sum(bool(x.get('official_page_preview_metadata')) for x in covers['items']),'apk_downloads':0,'game_installations':0,'web_game_code_downloads':0,'assets_downloaded':0},'rights':'External web URLs only. No code/assets unpacked or redistributed. No protected audio accessed. Play in browser does not license copying. Do not claim the websites were launched or verified interactively.'}
(p/'catalog.json').write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf8')
print(len(orig),len(new),len(extra),d['receipts_summary'])
