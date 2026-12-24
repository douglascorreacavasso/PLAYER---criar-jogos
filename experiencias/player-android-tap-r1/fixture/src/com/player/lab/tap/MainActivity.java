package com.player.lab.tap;
public class MainActivity extends android.app.Activity {
 @Override public void onCreate(android.os.Bundle state) {
  super.onCreate(state);
  final android.widget.Button button = new android.widget.Button(this);
  button.setText("PLAYER TAP READY");
  button.setAllCaps(false);
  button.setTextSize(26);
  button.setOnClickListener(new android.view.View.OnClickListener(){
   @Override public void onClick(android.view.View view){
    button.setText("PLAYER TAP VERIFIED");
    button.setBackgroundColor(android.graphics.Color.rgb(22,96,72));
    button.setTextColor(android.graphics.Color.WHITE);
   }
  });
  setContentView(button);
 }
}
