"""PLAYER: adaptador local Blender (execução externa, sem instalação automática).
Uso: blender --background --python blender_malhas.py -- player-malha.json saida
"""
import json
import math
import sys
from pathlib import Path
import bpy

def main():
    args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
    if len(args) != 2:
        raise SystemExit("Informe JSON e diretório de saída")
    src, out = Path(args[0]), Path(args[1])
    data = json.loads(src.read_text(encoding="utf-8"))
    v, f = data["mesh"]["v"], data["mesh"]["f"]
    if not 3 <= len(v) <= 60000 or not 1 <= len(f) <= 120000:
        raise ValueError("Limite de geometria")
    if any(len(p)!=3 or any(not isinstance(x,(int,float)) or not math.isfinite(x) for x in p) for p in v):
        raise ValueError("Vértice inválido")
    if any(len(t)!=3 or len(set(t))!=3 or any(type(i)!=int or i<0 or i>=len(v) for i in t) for t in f):
        raise ValueError("Face inválida")
    out.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = bpy.data.meshes.new("PLAYER_Malha")
    mesh.from_pydata(v, [], f)
    if mesh.validate(verbose=True):
        raise ValueError("Blender detectou geometria a corrigir")
    mesh.update()
    obj = bpy.data.objects.new("PLAYER_Malha", mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project()
    bpy.ops.object.mode_set(mode="OBJECT")
    mat = bpy.data.materials.new("PLAYER_PBR")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (.35,.32,.28,1)
    bsdf.inputs["Roughness"].default_value = .65
    obj.data.materials.append(mat)
    bpy.ops.wm.save_as_mainfile(filepath=str((out/"player.blend").resolve()))
    bpy.ops.export_scene.gltf(filepath=str((out/"player.glb").resolve()), export_format="GLB")
    lods = []
    for label, ratio in (("LOD1",.5),("LOD2",.25)):
        if len(f)<16: break
        mod = obj.modifiers.new(label,"DECIMATE")
        mod.ratio = ratio
        deps = bpy.context.evaluated_depsgraph_get()
        evaluated = obj.evaluated_get(deps)
        count = len(evaluated.data.polygons)
        bpy.ops.export_scene.gltf(filepath=str((out/(label+".glb")).resolve()), export_format="GLB", export_apply=True)
        lods.append({"nome":label,"ratio_alvo":ratio,"faces":count})
        obj.modifiers.remove(mod)
    (out/"relatorio.json").write_text(json.dumps({"vertices":len(v),"faces":len(f),"lods":lods,"blender":bpy.app.version_string},indent=2),encoding="utf-8")
if __name__ == "__main__":
    main()
