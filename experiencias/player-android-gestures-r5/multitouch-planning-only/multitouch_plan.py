"""Planning-only two-pointer emulator TouchEvent adapter, no network or native injection."""
import math
class Guard(ValueError):pass
def make_plan(width,height,frame_id,age_ms,points,duration_ms,confirmed,orientation='natural-portrait',step_ms=40):
    if type(width) is not int or type(height) is not int or not 1<=width<=2160 or not 1<=height<=3840 or width>=height:raise Guard('natural portrait viewport required')
    if not isinstance(frame_id,str) or not frame_id or type(age_ms) is not int or not 0<=age_ms<=20000 or confirmed is not True or orientation!='natural-portrait':raise Guard('fresh confirmed natural portrait frame required')
    if type(duration_ms) is not int or not 100<=duration_ms<=2000 or type(step_ms) is not int or not 20<=step_ms<=100:raise Guard('bounded duration and sample')
    if type(points) is not list or len(points)!=2:raise Guard('exactly 2 fingers')
    for path in points:
        if type(path) is not list or len(path)!=2:raise Guard('start/end pair required')
        for xy in path:
            if type(xy) is not list or len(xy)!=2 or any(type(v) is not int for v in xy) or not(0<=xy[0]<width and 0<=xy[1]<height):raise Guard('coordinate outside frame')
    timeline=[]
    ts=sorted(set(list(range(0,duration_ms,step_ms))+[duration_ms]))
    for t in ts:
        contacts=[]
        for i,(a,b) in enumerate(points):
            x,y=[round(a[j]+(b[j]-a[j])*t/duration_ms) for j in range(2)]
            contacts.append({'identifier':i,'x':x,'y':y,'pressure':512})
        if math.hypot(contacts[0]['x']-contacts[1]['x'],contacts[0]['y']-contacts[1]['y'])<8:raise Guard('contact overlap')
        timeline.append({'t_ms':t,'display':0,'touches':contacts})
    timeline.append({'t_ms':duration_ms+step_ms,'display':0,'touches':[{**x,'pressure':0} for x in timeline[-1]['touches']]})
    return {'schema':'player.multitouch.plan/1','state':'planned-not-injected','native_transport':False,'display':0,'frame_id':frame_id,'timeline':timeline,'note':'Explicit release both contacts; authenticated owned AVD RPC and guest multi-pointer evidence are required before execution.'}
