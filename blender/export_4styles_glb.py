#!/usr/bin/env python3
"""
Builds ALL 4 Room & Wall-Decor Styles inside studio_room_redesign.blend and exports a single
Draco-compressed GLB (studio_room_redesign.glb) for real-time Three.js switching & walking:
  - Style1_WoodSlats: Vertical Oak Acoustic Slats + Floating Oak Shelf + Neon Sign + 3 Frames + Pegboard
  - Style2_DarkPanels: Matte Charcoal Acoustic Panels + Vertical Warm LED Edges + Dual Shelves + Big Frames
  - Style3_CyberRGB: Matte Black Hex/Acoustic Wall + Dual Neon/RGB Light Bars + Dark Shelf + Cyber Sign
  - Style4_MinimalLight: Clean Airy Scandinavian Double Oak Shelves + Botanical Plants + Framed Art (No heavy cladding)
"""
import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Euler

BASE_DIR = "/var/www/html/motion-graphic/blender-room-redesign"
BLEND_PATH = os.path.join(BASE_DIR, "studio_room_redesign.blend")
TEX_DIR = os.path.join(BASE_DIR, "textures")
GLB_OUT = os.path.join(BASE_DIR, "studio_room_redesign.glb")


def set_smooth(obj):
    if obj.type == 'MESH':
        for p in obj.data.polygons:
            p.use_smooth = True


def link_obj(obj, col):
    if obj.name not in col.objects:
        col.objects.link(obj)
    return obj


def add_box(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.0, col=None, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, min(size) * 0.25), segments=2, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    if mat:
        obj.data.materials.append(mat)
    if bevel > 0:
        set_smooth(obj)
    if parent:
        obj.parent = parent
    return link_obj(obj, col)


def add_cyl(name, r1, r2, depth, loc, rot=(0, 0, 0), mat=None, segs=20, col=None, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    if parent:
        obj.parent = parent
    return link_obj(obj, col)


def add_uv_plane(name, width, height, loc, rot=(0, 0, 0), mat=None, col=None, parent=None):
    mesh = bpy.data.meshes.new(name)
    hw, hh = width / 2.0, height / 2.0
    mesh.from_pydata([(-hw, -hh, 0), (hw, -hh, 0), (hw, hh, 0), (-hw, hh, 0)], [], [(0, 1, 2, 3)])
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for i, uv in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv_layer.data[i].uv = uv
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return link_obj(obj, col)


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


def make_mat(name, color, rough=0.5, metallic=0.0, emission=None, em_strength=0.0):
    mat = bpy.data.materials.new(name)
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metallic
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = em_strength
    return mat


def make_img_mat(name, filename, rough=0.38, emission_strength=0.0):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    img_node = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(os.path.join(TEX_DIR, filename), check_existing=True)
    img.pack()
    img_node.image = img
    nt.links.new(img_node.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = rough
    if emission_strength > 0:
        nt.links.new(img_node.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_framed_poster(name, x_wall, y, z, w, h, frame_mat, art_mat, col, parent):
    depth = 0.020
    t = 0.017
    cx = x_wall + depth / 2.0
    add_box(f"{name}_T", (depth, w, t), (cx, y, z + h / 2 - t / 2), mat=frame_mat, bevel=0.002, col=col, parent=parent)
    add_box(f"{name}_B", (depth, w, t), (cx, y, z - h / 2 + t / 2), mat=frame_mat, bevel=0.002, col=col, parent=parent)
    add_box(f"{name}_L", (depth, t, h - 2 * t), (cx, y - w / 2 + t / 2, z), mat=frame_mat, bevel=0.002, col=col, parent=parent)
    add_box(f"{name}_R", (depth, t, h - 2 * t), (cx, y + w / 2 - t / 2, z), mat=frame_mat, bevel=0.002, col=col, parent=parent)
    add_uv_plane(f"{name}_Art", w - 2 * t, h - 2 * t, (x_wall + 0.009, y, z), rot=(math.pi / 2, 0, math.pi / 2), mat=art_mat, col=col, parent=parent)


def add_potted_trailing_plant(name, loc, pot_mat, leaf_mat, col, parent, seed=11):
    add_cyl(f"{name}_Pot", 0.052, 0.065, 0.11, (loc[0], loc[1], loc[2] + 0.055), mat=pot_mat, segs=16, col=col, parent=parent)
    rng = random.Random(seed)
    bm = bmesh.new()
    for _ in range(20):
        ang = rng.uniform(0, math.tau)
        rad = rng.uniform(0.01, 0.08)
        pz = loc[2] + 0.115 + rng.uniform(0.0, 0.075)
        pos = Vector((loc[0] + math.cos(ang) * rad, loc[1] + math.sin(ang) * rad, pz))
        rot_m = Euler((rng.uniform(-0.8, 0.8), rng.uniform(-0.8, 0.8), ang)).to_matrix().to_4x4()
        sc = rng.uniform(0.75, 1.15)
        bm.faces.new([bm.verts.new(pos + (rot_m @ v)) for v in [
            Vector((0, 0, 0)), Vector((-0.02 * sc, 0.028 * sc, 0.006 * sc)),
            Vector((0, 0.062 * sc, -0.004 * sc)), Vector((0.02 * sc, 0.028 * sc, 0.006 * sc))
        ]])
    for v_idx in range(3):
        vy = loc[1] + (v_idx - 1) * 0.042
        for step in range(6):
            t = step / 5.0
            pos = Vector((loc[0] + 0.05 + t * 0.08, vy + math.sin(t * 4.0 + v_idx) * 0.022, loc[2] + 0.105 - (t ** 1.4) * 0.22))
            rot_m = Euler((rng.uniform(0.3, 1.0), rng.uniform(-0.4, 0.4), rng.uniform(-0.6, 0.6))).to_matrix().to_4x4()
            sc = rng.uniform(0.75, 1.05)
            bm.faces.new([bm.verts.new(pos + (rot_m @ v)) for v in [
                Vector((0, 0, 0)), Vector((-0.018 * sc, 0.024 * sc, 0.005 * sc)),
                Vector((0, 0.055 * sc, -0.004 * sc)), Vector((0.018 * sc, 0.024 * sc, 0.005 * sc))
            ]])
    mesh = bpy.data.meshes.new(f"{name}_Leaves")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(f"{name}_Leaves", mesh)
    obj.data.materials.append(leaf_mat)
    set_smooth(obj)
    obj.parent = parent
    return link_obj(obj, col)


def add_shelf_with_props(prefix, x_wall, y_center, z_shelf, shelf_len, wood_mat, led_mat, accent_mats, col, parent):
    depth, thick = 0.20, 0.030
    sx = x_wall + depth / 2.0
    add_box(f"{prefix}_Shelf", (depth, shelf_len, thick), (sx, y_center, z_shelf), mat=wood_mat, bevel=0.004, col=col, parent=parent)
    if led_mat:
        add_box(f"{prefix}_UnderLED", (0.012, shelf_len - 0.06, 0.008), (x_wall + 0.024, y_center, z_shelf - thick / 2 - 0.003), mat=led_mat, col=col, parent=parent)
    bx = x_wall + 0.10
    by = y_center - shelf_len * 0.28
    bz = z_shelf + thick / 2.0
    add_box(f"{prefix}_BookH1", (0.14, 0.19, 0.024), (bx, by, bz + 0.012), mat=accent_mats["book1"], bevel=0.002, col=col, parent=parent)
    add_box(f"{prefix}_BookH2", (0.13, 0.17, 0.022), (bx, by, bz + 0.035), mat=accent_mats["book2"], bevel=0.002, col=col, parent=parent)
    add_box(f"{prefix}_CamBody", (0.045, 0.085, 0.055), (bx, by, bz + 0.074), mat=accent_mats["black"], bevel=0.004, col=col, parent=parent)
    add_cyl(f"{prefix}_CamLens", 0.020, 0.020, 0.032, (bx + 0.028, by, bz + 0.072), rot=(0, math.pi / 2, 0), mat=accent_mats["gold"], segs=16, col=col, parent=parent)
    add_potted_trailing_plant(f"{prefix}_Plant", (x_wall + 0.11, y_center + shelf_len * 0.30, bz), accent_mats["pot"], accent_mats["leaf"], col, parent, seed=19)
    add_box(f"{prefix}_MiniFrame", (0.016, 0.14, 0.18), (x_wall + 0.07, y_center + 0.02, bz + 0.088), rot=(0, -0.14, 0), mat=accent_mats["black"], bevel=0.002, col=col, parent=parent)
    add_uv_plane(f"{prefix}_MiniArt", 0.115, 0.155, (x_wall + 0.079, y_center + 0.02, bz + 0.088), rot=(math.pi / 2, -0.14, math.pi / 2), mat=accent_mats["mini_art"], col=col, parent=parent)


def add_pegboard(name, x_wall, y_center, z_center, w, h, board_mat, hook_mat, col, parent):
    add_box(f"{name}_Board", (0.014, w, h), (x_wall + 0.014, y_center, z_center), mat=board_mat, bevel=0.004, col=col, parent=parent)
    add_box(f"{name}_MiniTray", (0.075, 0.18, 0.012), (x_wall + 0.056, y_center - 0.10, z_center - 0.12), mat=hook_mat, bevel=0.002, col=col, parent=parent)
    hp_y, hp_z = y_center + 0.11, z_center + 0.06
    add_cyl(f"{name}_HpHook", 0.008, 0.008, 0.045, (x_wall + 0.042, hp_y, hp_z + 0.05), rot=(0, math.pi / 2, 0), mat=hook_mat, segs=12, col=col, parent=parent)
    add_cyl(f"{name}_CupL", 0.042, 0.042, 0.028, (x_wall + 0.048, hp_y - 0.055, hp_z - 0.04), rot=(math.pi / 2, 0, 0), mat=board_mat, segs=16, col=col, parent=parent)
    add_cyl(f"{name}_CupR", 0.042, 0.042, 0.028, (x_wall + 0.048, hp_y + 0.055, hp_z - 0.04), rot=(math.pi / 2, 0, 0), mat=board_mat, segs=16, col=col, parent=parent)
    add_box(f"{name}_Band", (0.016, 0.11, 0.014), (x_wall + 0.048, hp_y, hp_z + 0.04), mat=board_mat, bevel=0.004, col=col, parent=parent)


def prepare_base_gltf_mats():
    col_path = os.path.join(TEX_DIR, "checkered_floor_albedo.png")
    rough_path = os.path.join(TEX_DIR, "checkered_floor_rough.png")
    wood_path = os.path.join(TEX_DIR, "oak_wood_albedo.png")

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
    floor_obj = bpy.data.objects.get("Room_Floor")
    if floor_obj:
        apply_box_uv(floor_obj, 1.25, 1.25, 1.25)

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

    for mat in bpy.data.materials:
        if not mat.node_tree:
            continue
        bsdf = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not bsdf:
            continue
        if mat.name == "Mat_EggChairBlueLED":
            bsdf.inputs["Base Color"].default_value = (0.12, 0.40, 1.0, 1.0)
            bsdf.inputs["Emission Color"].default_value = (0.04, 0.28, 1.0, 1.0)
            bsdf.inputs["Emission Strength"].default_value = 6.5
        elif mat.name == "Mat_SconceWarm":
            bsdf.inputs["Emission Color"].default_value = (1.0, 0.62, 0.18, 1.0)
            bsdf.inputs["Emission Strength"].default_value = 4.5
        elif mat.name == "Mat_RingLightLED":
            bsdf.inputs["Emission Color"].default_value = (1.0, 0.96, 0.90, 1.0)
            bsdf.inputs["Emission Strength"].default_value = 4.2
        elif mat.name == "Mat_ColumnBiasLED":
            bsdf.inputs["Emission Color"].default_value = (0.20, 0.36, 1.0, 1.0)
            bsdf.inputs["Emission Strength"].default_value = 3.5

    for obj in bpy.data.objects:
        for mod in obj.modifiers:
            if mod.type == 'SUBSURF':
                mod.levels = 1
                mod.render_levels = 1


def build_all_4_styles_and_export():
    bpy.ops.wm.open_mainfile(filepath=BLEND_PATH)
    # Remove any prior Style* groups if re-exporting from the same .blend
    for sname in ("Style1_WoodSlats", "Style2_DarkPanels", "Style3_CyberRGB", "Style4_MinimalLight"):
        old = bpy.data.objects.get(sname)
        if old:
            for ch in list(old.children_recursive):
                bpy.data.objects.remove(ch, do_unlink=True)
            bpy.data.objects.remove(old, do_unlink=True)
    prepare_base_gltf_mats()
    scene = bpy.context.scene
    col = scene.collection

    oak_mat = bpy.data.materials.get("Mat_OakWood")
    felt_mat = make_mat("Mat_AcousticFelt", (0.032, 0.035, 0.042), rough=0.92)
    charcoal_panel = make_mat("Mat_CharcoalPanel", (0.065, 0.070, 0.082), rough=0.72)
    cyber_panel = make_mat("Mat_CyberPanel", (0.028, 0.032, 0.046), rough=0.45, metallic=0.25)
    frame_black = make_mat("Mat_FrameBlack", (0.025, 0.028, 0.035), rough=0.36, metallic=0.35)
    frame_oak = oak_mat
    peg_dark = make_mat("Mat_PegDark", (0.030, 0.032, 0.038), rough=0.48, metallic=0.20)
    peg_metal = make_mat("Mat_PegMetal", (0.55, 0.58, 0.62), rough=0.30, metallic=0.88)

    warm_led = make_mat("Mat_ShelfWarmLED", (1.0, 0.72, 0.28), rough=0.2, emission=(1.0, 0.64, 0.20), em_strength=5.5)
    cyan_led = make_mat("Mat_CyberCyanLED", (0.05, 0.90, 1.0), rough=0.2, emission=(0.0, 0.85, 1.0), em_strength=6.5)
    magenta_led = make_mat("Mat_CyberMagentaLED", (0.95, 0.12, 0.85), rough=0.2, emission=(0.95, 0.10, 0.85), em_strength=6.5)
    neon_mat = make_img_mat("Mat_NeonStudioSign", "neon_sign.png", rough=0.14, emission_strength=2.8)

    poster_arch = make_img_mat("Mat_PosterArch", "poster_arch.png", rough=0.42)
    poster_waves = make_img_mat("Mat_PosterWaves", "poster_waves.png", rough=0.42)
    poster_studio = make_img_mat("Mat_PosterStudio", "poster_studio.png", rough=0.42)
    leaf_mat = make_img_mat("Mat_GreenLeaf", "green_leaf.png", rough=0.48)

    accent_mats = {
        "book1": make_mat("Mat_BookCream", (0.72, 0.68, 0.60), rough=0.75),
        "book2": make_mat("Mat_BookNavy", (0.08, 0.14, 0.28), rough=0.70),
        "black": frame_black,
        "gold": bpy.data.materials.get("Mat_GoldBrass") or make_mat("Mat_GoldDec", (0.8, 0.56, 0.18), rough=0.22, metallic=0.95),
        "pot": make_mat("Mat_CeramicPot", (0.78, 0.76, 0.72), rough=0.30),
        "leaf": leaf_mat,
        "mini_art": poster_arch,
    }

    COL_X, WALL_X, COL_Y = -1.81, -2.05, -0.25

    # =========================================================================
    # STYLE 1: WARM WOOD SLATS + FLOATING SHELF + NEON + 3 FRAMES + PEGBOARD
    # =========================================================================
    s1 = bpy.data.objects.new("Style1_WoodSlats", None)
    link_obj(s1, col)

    slat_h, slat_zc = 2.72, 1.48
    add_box("S1_AcousticFelt", (0.004, 1.15, slat_h), (COL_X + 0.002, COL_Y, slat_zc), mat=felt_mat, col=col, parent=s1)
    for i in range(22):
        sy = COL_Y - 1.11 / 2.0 + (i / 21.0) * 1.11
        slat = add_box(f"S1_Slat_{i}", (0.014, 0.030, slat_h), (COL_X + 0.011, sy, slat_zc), mat=oak_mat, bevel=0.0015, col=col, parent=s1)
        apply_box_uv(slat, 2.0, 2.0, 2.0)

    add_shelf_with_props("S1", COL_X + 0.018, COL_Y, 1.66, 0.96, oak_mat, warm_led, accent_mats, col, s1)
    add_box("S1_NeonBack", (0.012, 0.66, 0.21), (COL_X + 0.025, COL_Y, 2.18), mat=frame_black, bevel=0.004, col=col, parent=s1)
    add_uv_plane("S1_NeonFace", 0.64, 0.195, (COL_X + 0.032, COL_Y, 2.18), rot=(math.pi / 2, 0, math.pi / 2), mat=neon_mat, col=col, parent=s1)
    add_pegboard("S1_Peg", WALL_X, 0.62, 1.18, 0.44, 0.56, peg_dark, peg_metal, col, s1)
    add_framed_poster("S1_F1", WALL_X, 0.68, 1.90, 0.38, 0.48, frame_black, poster_arch, col, s1)
    add_framed_poster("S1_F2", WALL_X, 1.14, 1.90, 0.38, 0.48, frame_black, poster_waves, col, s1)
    add_framed_poster("S1_F3", WALL_X, 1.60, 1.90, 0.38, 0.48, frame_black, poster_studio, col, s1)

    # =========================================================================
    # STYLE 2: DARK CHARCOAL PANELS + WARM EDGE LEDS + DUAL SHELVES + BIG FRAMES
    # =========================================================================
    s2 = bpy.data.objects.new("Style2_DarkPanels", None)
    link_obj(s2, col)

    for pi, py_off in enumerate((-0.38, 0.0, 0.38)):
        add_box(f"S2_Panel_{pi}", (0.012, 0.35, 2.68), (COL_X + 0.006, COL_Y + py_off, 1.46), mat=charcoal_panel, bevel=0.003, col=col, parent=s2)
    for side_y in (-0.57, 0.57):
        add_box(f"S2_WarmEdge_{side_y:.2f}", (0.008, 0.010, 2.58), (COL_X + 0.010, COL_Y + side_y, 1.46), mat=warm_led, col=col, parent=s2)

    add_box("S2_NeonBack", (0.012, 0.72, 0.23), (COL_X + 0.018, COL_Y, 1.72), mat=frame_black, bevel=0.004, col=col, parent=s2)
    add_uv_plane("S2_NeonFace", 0.70, 0.215, (COL_X + 0.025, COL_Y, 1.72), rot=(math.pi / 2, 0, math.pi / 2), mat=neon_mat, col=col, parent=s2)
    add_shelf_with_props("S2_Col", COL_X + 0.012, COL_Y, 2.12, 0.96, oak_mat, warm_led, accent_mats, col, s2)
    add_framed_poster("S2_F1", WALL_X, 0.66, 1.98, 0.44, 0.56, frame_black, poster_studio, col, s2)
    add_framed_poster("S2_F2", WALL_X, 1.18, 1.98, 0.44, 0.56, frame_black, poster_arch, col, s2)
    add_framed_poster("S2_F3", WALL_X, 1.70, 1.98, 0.44, 0.56, frame_black, poster_waves, col, s2)
    add_shelf_with_props("S2_Right", WALL_X, 1.18, 1.44, 1.16, oak_mat, warm_led, accent_mats, col, s2)

    # =========================================================================
    # STYLE 3: CYBER RGB STUDIO (MATTE DARK HEX + CYAN/MAGENTA LED BARS + NEON)
    # =========================================================================
    s3 = bpy.data.objects.new("Style3_CyberRGB", None)
    link_obj(s3, col)

    add_box("S3_BackPlate", (0.008, 1.16, 2.70), (COL_X + 0.004, COL_Y, 1.47), mat=cyber_panel, col=col, parent=s3)
    # Sculpted 3D Acoustic Hexagonal Tiles across upper column!
    hex_r = 0.095
    for row in range(6):
        for c in range(5):
            hy = COL_Y - 0.38 + c * 0.19 + (0.095 if row % 2 else 0.0)
            hz = 1.62 + row * 0.175
            if abs(hy - COL_Y) < 0.52 and hz < 2.68:
                add_cyl(f"S3_Hex_{row}_{c}", hex_r, hex_r, 0.012, (COL_X + 0.012, hy, hz), rot=(0, math.pi / 2, 0), mat=charcoal_panel, segs=6, col=col, parent=s3)

    # Vertical Cyan & Magenta Neon Light Bars framing the column
    add_box("S3_CyanBar", (0.012, 0.014, 2.54), (COL_X + 0.014, COL_Y - 0.56, 1.46), mat=cyan_led, col=col, parent=s3)
    add_box("S3_MagentaBar", (0.012, 0.014, 2.54), (COL_X + 0.014, COL_Y + 0.56, 1.46), mat=magenta_led, col=col, parent=s3)
    add_box("S3_NeonBack", (0.012, 0.72, 0.23), (COL_X + 0.022, COL_Y, 2.02), mat=frame_black, bevel=0.004, col=col, parent=s3)
    add_uv_plane("S3_NeonFace", 0.70, 0.215, (COL_X + 0.029, COL_Y, 2.02), rot=(math.pi / 2, 0, math.pi / 2), mat=neon_mat, col=col, parent=s3)

    # Dark Shelf + Cyber Pegboard + Large Studio Poster on Recessed Wall
    add_shelf_with_props("S3_Shelf", COL_X + 0.014, COL_Y, 1.64, 0.94, frame_black, cyan_led, accent_mats, col, s3)
    add_pegboard("S3_Peg", WALL_X, 0.74, 1.38, 0.54, 0.72, peg_dark, peg_metal, col, s3)
    add_framed_poster("S3_BigPoster", WALL_X, 1.46, 1.72, 0.56, 0.72, frame_black, poster_studio, col, s3)
    add_box("S3_WallCyanStrip", (0.010, 0.012, 1.30), (WALL_X + 0.010, 1.88, 1.56), mat=magenta_led, col=col, parent=s3)

    # =========================================================================
    # STYLE 4: SCANDINAVIAN MINIMALIST (CLEAN WALL + OAK DOUBLE SHELVES + ART)
    # =========================================================================
    s4 = bpy.data.objects.new("Style4_MinimalLight", None)
    link_obj(s4, col)

    # Clean airy double oak shelves directly on painted column (no dark cladding!)
    add_shelf_with_props("S4_ColLow", COL_X, COL_Y, 1.68, 0.96, oak_mat, warm_led, accent_mats, col, s4)
    add_box("S4_TopShelf", (0.20, 0.82, 0.028), (COL_X + 0.10, COL_Y, 2.14), mat=oak_mat, bevel=0.004, col=col, parent=s4)
    add_potted_trailing_plant("S4_TopPlant", (COL_X + 0.11, COL_Y - 0.24, 2.154), accent_mats["pot"], accent_mats["leaf"], col, s4, seed=41)
    add_framed_poster("S4_TopArt", COL_X, COL_Y + 0.14, 2.34, 0.28, 0.36, frame_oak, poster_waves, col, s4)

    # Light oak-framed art trio on right recessed wall + cozy plant stand
    add_framed_poster("S4_F1", WALL_X, 0.68, 1.86, 0.38, 0.48, frame_oak, poster_arch, col, s4)
    add_framed_poster("S4_F2", WALL_X, 1.14, 1.86, 0.38, 0.48, frame_oak, poster_waves, col, s4)
    add_framed_poster("S4_F3", WALL_X, 1.60, 1.86, 0.38, 0.48, frame_oak, poster_studio, col, s4)

    # Apply oak UVs to all newly created oak items
    for o in bpy.data.objects:
        if o.type == 'MESH' and any(m and m == oak_mat for m in o.data.materials):
            apply_box_uv(o, 2.0, 2.0, 2.0)

    # Remove Standing Fan ("وشيل المروحه") and floating static cable sleeve so Side Table moves cleanly
    for rem_name in ("StandingFan_Root", "Clean_CableSleeve"):
        rem = bpy.data.objects.get(rem_name)
        if rem:
            for child in list(rem.children_recursive):
                bpy.data.objects.remove(child, do_unlink=True)
            bpy.data.objects.remove(rem, do_unlink=True)

    # Set default GLB layout to match the user's original room arrangement:
    # - عش العصفور (EggChair_Root) right next to the Desk!
    # - الكنبة -> جنبها الشجرة (WhiteTree_Root) -> جنبها الترابيزة (SideTable_Alcove)!
    # - ستاند الرينج لايت (RingLight_Root) next to the front-left of the Desk!
    egg = bpy.data.objects.get("EggChair_Root")
    if egg:
        egg.location = (-1.40, 1.36, 0.0)
        egg.rotation_euler = (0.0, 0.0, math.radians(42))  # opening faces (+X, +Z_three) diagonally into the room!

    tree = bpy.data.objects.get("WhiteTree_Root")
    if tree:
        tree.location = (1.70, 1.24, 0.0)  # right beside Sofa_ArmWindow!

    st = bpy.data.objects.get("SideTable_Alcove")
    if st:
        st.location = (1.56, 1.90, 0.0)  # right beside the White Tree in the back-right corner!

    rl = bpy.data.objects.get("RingLight_Root")
    if rl:
        rl.location = (-1.26, -1.12, 0.0)
        rl.rotation_euler = (0.0, 0.0, math.radians(54))

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        export_format='GLB',
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_image_format='WEBP',
        export_image_quality=86,
        export_lights=False,
        export_cameras=False,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )
    print(f"EXPORTED 4-STYLE BLENDER GLB: {GLB_OUT} ({os.path.getsize(GLB_OUT)/1024:.1f} KB)")


if __name__ == "__main__":
    build_all_4_styles_and_export()
