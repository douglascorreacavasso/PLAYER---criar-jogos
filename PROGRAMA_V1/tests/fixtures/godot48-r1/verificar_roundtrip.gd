extends SceneTree

func _initialize() -> void:
	call_deferred("_check")

func _check() -> void:
	var doc := GLTFDocument.new()
	var state := GLTFState.new()
	var err := doc.append_from_file("res://diorama-godot48.glb", state)
	if err != OK:
		quit(err)
		return
	var scene := doc.generate_scene(state)
	root.add_child(scene)
	var amber := scene.find_child("Cubo_Ambar", true, false) as Node3D
	var blue := scene.find_child("Bloco_Azul", true, false) as Node3D
	var player := scene.find_child("AnimationPlayer", true, false) as AnimationPlayer
	assert(amber and blue and player)
	var has_animation := player.has_animation("Elevar_suporte")
	assert(has_animation)
	player.play("Elevar_suporte")
	player.seek(0.0, true)
	var a0 := amber.global_position
	assert(a0.distance_to(Vector3(3.125,3,-5)) < 0.00001)
	player.seek(0.5,true)
	var a1 := amber.global_position
	assert(a1.distance_to(Vector3(3.125,3.6,-5)) < 0.00001)
	player.seek(1.0,true)
	var a2 := amber.global_position
	assert(a2.distance_to(a0) < 0.00001)
	assert(blue.global_position.distance_to(Vector3(3.5,1.25,-1)) < 0.00001)
	var samples:Array = []
	for a in [a0,a1,a2]:
		samples.append([a.x,a.y,a.z])
	print(JSON.stringify({"godot_roundtrip":true,"animation":"Elevar_suporte",
		"times_seconds":[0.0,0.5,1.0],"cube_centers_m":samples,"blue_unchanged":true}))
	quit(0)
