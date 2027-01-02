function efeitos19($){let enabled=true,audio;
 function unlock(){
  if(!enabled||!window.AudioContext)return;
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
 }
 function sound(done){
  if(!enabled||!audio)return;
  const now=audio.currentTime;
  for(const hz of done?[710,1170,1810]:[330,740]){
   const osc=audio.createOscillator(),g=audio.createGain();
   osc.type='sine';osc.frequency.setValueAtTime(hz,now);
   osc.frequency.exponentialRampToValueAtTime(hz*(done?.97:.47),now+.095);
   g.gain.setValueAtTime(.045,now);g.gain.exponentialRampToValueAtTime(.0001,now+(done?.66:.17));
   osc.connect(g).connect(audio.destination);osc.start(now);osc.stop(now+.7);
  }
 }
 $('#audio').onclick=e=>{enabled=!enabled;e.target.textContent=enabled?'Som ligado':'Som desligado';e.target.setAttribute('aria-pressed',enabled);unlock();sound(false)};
 return (done)=>{unlock();sound(done)};
}
