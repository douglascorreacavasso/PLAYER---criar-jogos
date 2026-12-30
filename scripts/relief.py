from pathlib import Path
import base64,json
from PIL import Image
web=Path(__file__).resolve().parents[1]/'PROGRAMA_V1/web'
maps=[base64.b64encode(Image.open(web/f'materials/m{i}.webp').convert('L').resize((128,128)).tobytes()).decode() for i in range(10)]
(web/'data/relief.js').write_text('window.RELIEF='+json.dumps(maps)+';\n',encoding='utf8')
