package com.player.lab.swipe;
public class MainActivity extends android.app.Activity {
 @Override public void onCreate(android.os.Bundle state) {
  super.onCreate(state);
  final android.widget.TextView view=new android.widget.TextView(this);
  view.setText("PLAYER SWIPE READY");
  view.setGravity(android.view.Gravity.CENTER);
  view.setTextSize(24);
  view.setOnTouchListener(new android.view.View.OnTouchListener(){
   long first=0; int count=0, maxPointers=0; StringBuilder events=new StringBuilder();
   @Override public boolean onTouch(android.view.View v,android.view.MotionEvent e){
    int action=e.getActionMasked();
    if(action==android.view.MotionEvent.ACTION_DOWN){first=e.getEventTime();count=0;maxPointers=0;events.setLength(0);}
    if(first==0)return true; maxPointers=Math.max(maxPointers,e.getPointerCount());
    if(count<160){
     if(count++>0)events.append(",");
     events.append("[").append(action).append(",").append(e.getEventTime()-first).append(",").append(Math.round(e.getRawX())).append(",").append(Math.round(e.getRawY())).append(",").append(e.getPointerCount()).append("]");
    }
    if(action==android.view.MotionEvent.ACTION_UP||action==android.view.MotionEvent.ACTION_CANCEL){
     android.util.Log.i("PLAYER_SWIPE_PROOF","{"+ "\"maxPointers\":"+maxPointers+",\"events\":["+events.toString()+"]}");
     view.setText("PLAYER SWIPE OBSERVED "+count); view.setBackgroundColor(android.graphics.Color.rgb(20,80,110));view.setTextColor(android.graphics.Color.WHITE);first=0;
    }
    return true;
   }
  });
  setContentView(view);
 }
}
