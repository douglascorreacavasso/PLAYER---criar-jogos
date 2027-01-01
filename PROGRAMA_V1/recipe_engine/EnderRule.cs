public static class EnderRule {
 public static int Vida(int nativeBase)=>checked(nativeBase*5);
 public static float Damage()=>0f;
 public static bool FirstValidHit(bool consumed,bool isHero,bool alive,bool overseer,float actual)
  =>!consumed&&isHero&&alive&&!overseer&&actual>0&&!float.IsNaN(actual)&&!float.IsInfinity(actual);
}
