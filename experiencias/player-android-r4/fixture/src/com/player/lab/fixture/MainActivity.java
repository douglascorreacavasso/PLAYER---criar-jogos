package com.player.lab.fixture;
public class MainActivity extends android.app.Activity {
 @Override public void onCreate(android.os.Bundle state) {
  super.onCreate(state);
  android.widget.TextView view = new android.widget.TextView(this);
  view.setText("PLAYER native fixture");
  view.setTextSize(24);
  setContentView(view);
 }
}
