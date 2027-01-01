import requests, cv2, numpy as np, concurrent.futures
def measure(slug):
 try:
  data=requests.get(f'https://images.pexels.com/photos/{slug}/pexels-photo-{slug}.jpeg?auto=compress&cs=tinysrgb&w=840',timeout=10)
  img=cv2.imdecode(np.frombuffer(data.content,np.uint8),1)
  boxes=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml').detectMultiScale(cv2.cvtColor(img,cv2.COLOR_BGR2GRAY),1.1,5,minSize=(120,120))
  x,y,w,h=max(boxes,key=lambda b:b[2])
  roi=img[y+int(.63*h):y+int(.96*h),x+int(.2*w):x+int(.8*w)].astype(float)
  r=roi[:,:,2]-roi[:,:,1]
  mask=(r>np.median(r)+.54*(np.percentile(r,99)-np.median(r))).astype('uint8')
  c=max(cv2.findContours(cv2.morphologyEx(mask,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)[0],key=cv2.contourArea)
  a,b,l,t=cv2.boundingRect(c)
  print(slug,w,l,t,round(l/w,3),round(t/l,3),int(np.percentile(r,99)))
 except (ValueError,cv2.error,requests.RequestException): print(slug,'sem medida')
with concurrent.futures.ThreadPoolExecutor(5) as pool:
 list(pool.map(measure,'34615421 4424336 14997845 46249 415829'.split()))
