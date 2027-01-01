import requests,cv2,numpy as np,re,html,json,os,concurrent.futures
from pathlib import Path
def read(slug):
 try:
  url='https://www.pexels.com/photo/'+slug+'/'
  img='https://images.pexels.com/photos/'+slug+'/pexels-photo-'+slug+'.jpeg'
  r=requests.get(img+'?auto=compress&cs=tinysrgb&w=840',timeout=10);r.raise_for_status()
  photo=cv2.imdecode(np.frombuffer(r.content,np.uint8),1)
  gray=cv2.cvtColor(photo,cv2.COLOR_BGR2GRAY)
  boxes=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml').detectMultiScale(gray,1.1,6,minSize=(120,120))
  if not len(boxes):print(slug,'no face');return
  x,y,w,h=max(boxes,key=lambda a:a[2])
  crop=gray[y:y+h,x:x+w]
  vals=lambda a:round(float(a.mean()),2)
  cheeks=crop[int(h*.5):int(h*.68)]
  l=vals(cheeks[:,int(w*.19):int(w*.35)]);right=vals(cheeks[:,int(w*.65):int(w*.81)])
  out=dict(url=url,uso='Relação de luminosidade entre regiões das bochechas e contraste do retrato, sem guardar fotografias.',ratio=round(min(l,right)/max(l,right,1),3),contrast=round(float(np.percentile(crop,95)-np.percentile(crop,5)),2))
  print(slug,out['ratio'],out['contrast']);return out
 except Exception as e:print(slug,str(e)[:90])
slugs='415829 220453 774909 91227 2379004 1239291 614810 733872 1681010 762020'.split()
with concurrent.futures.ThreadPoolExecutor(6) as pool:d=list(filter(None,pool.map(read,slugs)))
print(json.dumps(d,ensure_ascii=False,indent=2))
