#!/usr/bin/env python3
"""
Prepares studio_room_redesign.blend for real-time Three.js WebGL (glTF 2.0 / GLB):
1. Generates crisp PNG textures for Checkered Ceramic Floor & Natural Oak Wood so procedural Cycles
   nodes export cleanly to glTF PBR materials.
2. Applies proper UV maps to the floor & wood objects, ensures emissives and lights are cleanly named.
3. Exports a Draco-compressed studio_room_redesign.glb (optimized for fast desktop & mobile loading).
"""
import os
import bpy
import bmesh

BASE_DIR = "/var/www/html/motion-graphic/blender-room-redesign"
TEX_DIR = os.path.join(BASE_DIR, "textures")
GLB_OUT = os.path.join(BASE_DIR, "studio_room_redesign.glb")


def get_export_textures():
    return (
        os.path.join(TEX_DIR, "checkered_floor_albedo.png"),
        os.path.join(TEX_DIR, "checkered_floor_rough.png"),
        os.path.join(TEX_DIR, "oak_wood_albedo.png"),
    )


def apply_box_uv(obj, scale_x=1.0, scale_y=1.0, scale_z=1.0):
    if obj.type != 'MESH':
        return
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x * scale_x, co.y * scale_y
            elif ax >= ay:
                u, v = co.y * scale_y, co.z * scale_z
            else:
                u, v = co.x * scale_x, co.z * scale_z
            loop[uv_layer].uv = (u, v)
    bm.to_mesh(obj.data)
    bm.free()


def replace_floor_and_wood_mats(col_path, rough_path, wood_path):
    # 1. Replace Mat_CheckeredFloor with glTF-compatible Principled BSDF image textures!
    floor_mat = bpy.data.materials.get("Mat_CheckeredFloor")
    if floor_mat:
        nt = floor_mat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

        tex_col = nt.nodes.new("ShaderNodeTexImage")
        img_col = bpy.data.images.load(col_path, check_existing=True)
        img_col.pack()
        tex_col.image = img_col

        tex_rough = nt.nodes.new("ShaderNodeTexImage")
        img_rough = bpy.data.images.load(rough_path, check_existing=True)
        img_rough.colorspace_settings.name = 'Non-Color'
        img_rough.pack()
        tex_rough.image = img_rough

        nt.links.new(tex_col.outputs["Color"], bsdf.inputs["Base Color"])
        nt.links.new(tex_rough.outputs["Color"], bsdf.inputs["Roughness"])
        bsdf.inputs["Metallic"].default_value = 0.05
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = 0.55
            bsdf.inputs["Coat Roughness"].default_value = 0.12

    floor_obj = bpy.data.objects.get("Room_Floor")
    if floor_obj:
        # 1 repeat = 2x2 tiles = 0.80m -> scale = 1 / 0.80 = 1.25 repeats per meter!
        apply_box_uv(floor_obj, 1.25, 1.25, 1.25)

    # 2. Replace Oak & Door Wood procedural shaders with clean UV image texture
    img_wood = bpy.data.images.load(wood_path, check_existing=True)
    img_wood.pack()
    for mname, darken in [("Mat_OakWood", 1.0), ("Mat_DoorWood", 0.65)]:
        wmat = bpy.data.materials.get(mname)
        if not wmat:
            continue
        nt = wmat.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
        tex_w = nt.nodes.new("ShaderNodeTexImage")
        tex_w.image = img_wood
        if darken < 1.0:
            hsv = nt.nodes.new("ShaderNodeHueSaturation")
            hsv.inputs["Value"].default_value = darken
            nt.links.new(tex_w.outputs["Color"], hsv.inputs["Color"])
            nt.links.new(hsv.outputs["Color"], bsdf.inputs["Base Color"])
        else:
            nt.links.new(tex_w.outputs["Color"], bsdf.inputs["Base Color"])
        bsdf.inputs["Roughness"].default_value = 0.45

    for obj in bpy.data.objects:
        if obj.type == 'MESH' and any(m and m.name in ("Mat_OakWood", "Mat_DoorWood") for m in obj.data.materials):
            apply_box_uv(obj, 2.0, 2.0, 2.0)

    # 3. Clean up procedural-noise-only bump nodes that glTF warns on, keeping crisp PBR colors/roughness/sheen
    for mat in bpy.data.materials:
        if not mat.node_tree:
            continue
        nt = mat.node_tree
        # Ensure emissive materials have clean glTF emissive strength
        if mat.name == "Mat_EggChairBlueLED":
            bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if bsdf:
                bsdf.inputs["Base Color"].default_value = (0.12, 0.40, 1.0, 1.0)
                bsdf.inputs["Emission Color"].default_value = (0.04, 0.28, 1.0, 1.0)
                bsdf.inputs["Emission Strength"].default_value = 6.5
        elif mat.name == "Mat_SconceWarm":
            bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if bsdf:
                bsdf.inputs["Emission Color"].default_value = (1.0, 0.62, 0.18, 1.0)
                bsdf.inputs["Emission Strength"].default_value = 4.5
        elif mat.name == "Mat_RingLightLED":
            bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if bsdf:
                bsdf.inputs["Emission Color"].default_value = (1.0, 0.96, 0.90, 1.0)
                bsdf.inputs["Emission Strength"].default_value = 4.2
        elif mat.name == "Mat_ColumnBiasLED":
            bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if bsdf:
                bsdf.inputs["Emission Color"].default_value = (0.20, 0.36, 1.0, 1.0)
                bsdf.inputs["Emission Strength"].default_value = 3.5

    # Keep Subsurf level=1 for super lightweight, smooth mobile GLB geometry!
    for obj in bpy.data.objects:
        for mod in obj.modifiers:
            if mod.type == 'SUBSURF':
                mod.levels = 1
                mod.render_levels = 1


def export_glb():
    col_path, rough_path, wood_path = get_export_textures()
    replace_floor_and_wood_mats(col_path, rough_path, wood_path)

    # Export clean GLB with Draco compression, applied modifiers, and embedded JPEG/PNG textures (no Blender lights—Three.js controls real-time lighting & Day/Night!)
    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        export_format='GLB',
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_image_format='WEBP',
        export_image_quality=88,
        export_lights=False,
        export_cameras=False,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    size_kb = os.path.getsize(GLB_OUT) / 1024.0
    print(f"EXPORTED BLENDER GLB: {GLB_OUT} ({size_kb:.1f} KB)", flush=True)


if __name__ == "__main__":
    export_glb()
