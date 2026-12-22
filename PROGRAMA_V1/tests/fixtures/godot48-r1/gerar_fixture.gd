extends SceneTree

func make_mesh(parent: Node3D, title: String, mesh: Mesh, color: Color, roughness: float, metal: float) -> MeshInstance3D:
	var instance := MeshInstance3D.new()
	instance.name = title
	var material := StandardMaterial3D.new()
	material.resource_name = title + "_Pigmento"
	material.albedo_color = color
	material.roughness = roughness
	material.metallic = metal
	mesh.surface_set_material(0, material)
	instance.mesh = mesh
	parent.add_child(instance)
	return instance

func _initialize() -> void:
	call_deferred("_make")

func _make() -> void:
	var scene := Node3D.new()
	scene.name = "Diorama"
	root.add_child(scene)
	var rig := Node3D.new()
	rig.name = "Vitrine"
	rig.position = Vector3(3, 1, -2)
	rig.rotation_degrees = Vector3(0, 90, 0)
	rig.scale = Vector3(2, 1, 0.5)
	scene.add_child(rig)

	var pivot := Node3D.new()
	pivot.name = "Suporte"
	pivot.position = Vector3(1, 2, 0)
	rig.add_child(pivot)
	var cube := BoxMesh.new()
	cube.size = Vector3(2, 1, 1)
	var amber := make_mesh(pivot, "Cubo_Ambar", cube, Color(0.92, 0.35, 0.09), 0.72, 0.05)
	amber.position = Vector3(0.5, 0, 0.25)
	var box2 := BoxMesh.new()
	box2.size = Vector3(0.8, 0.5, 1.5)
	var blue := make_mesh(rig, "Bloco_Azul", box2, Color(0.08, 0.28, 0.77), 0.31, 0.42)
	blue.position = Vector3(-0.5, 0.25, 1)
	blue.scale = Vector3(1, 1.5, 0.75)

	var anim_player := AnimationPlayer.new()
	anim_player.name = "AnimationPlayer"
	scene.add_child(anim_player)
	var anim := Animation.new()
	anim.length = 1.0
	var t := anim.add_track(Animation.TYPE_POSITION_3D)
	anim.track_set_path(t, NodePath("Vitrine/Suporte"))
	anim.position_track_insert_key(t, 0.0, Vector3(1, 2, 0))
	anim.position_track_insert_key(t, 0.5, Vector3(1, 2.6, 0))
	anim.position_track_insert_key(t, 1.0, Vector3(1, 2, 0))
	var lib := AnimationLibrary.new()
	lib.add_animation("Elevar_suporte", anim)
	anim_player.add_animation_library("", lib)

	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err := doc.append_from_scene(scene, state)
	if err == OK:
		err = doc.write_to_filesystem(state, "res://diorama-godot48.glb")
	print(JSON.stringify({"godot": Engine.get_version_info().string, "export": err,
		"cube_center_world": [amber.global_position.x, amber.global_position.y, amber.global_position.z],
		"block_center_world": [blue.global_position.x, blue.global_position.y, blue.global_position.z],
		"animation_length_s": anim.length}))
	quit(err)
