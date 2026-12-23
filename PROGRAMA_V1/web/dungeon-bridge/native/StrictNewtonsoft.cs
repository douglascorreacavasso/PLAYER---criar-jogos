using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
namespace RipPlayerBridge {
 public static class StrictNewtonsoft {
  public static IDictionary<string,object> Decode(byte[] bytes) {
   using(var reader=new JsonTextReader(new StringReader(new UTF8Encoding(false,true).GetString(bytes)))) {
    reader.MaxDepth=32; reader.DateParseHandling=DateParseHandling.None;
    var root=JObject.Load(reader,new JsonLoadSettings{DuplicatePropertyNameHandling=DuplicatePropertyNameHandling.Error,CommentHandling=CommentHandling.Load});
    if(reader.Read())throw new FormatException("trailing JSON");
    return (IDictionary<string,object>)ConvertToken(root);
   }
  }
  static object ConvertToken(JToken t) {
   switch(t.Type) {
    case JTokenType.Object:
     var d=new Dictionary<string,object>(StringComparer.Ordinal);
     foreach(var p in ((JObject)t).Properties())d.Add(p.Name,ConvertToken(p.Value));return d;
    case JTokenType.Array:
     var a=new List<object>();foreach(var x in (JArray)t)a.Add(ConvertToken(x));return a;
    case JTokenType.Integer:return t.Value<long>();
    case JTokenType.Float:return t.Value<double>();
    case JTokenType.Boolean:return t.Value<bool>();
    case JTokenType.String:return t.Value<string>();
    case JTokenType.Null:return null;
    default:throw new FormatException("unsupported JSON token "+t.Type);
   }
  }
 }
}
