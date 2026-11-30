#!/usr/bin/env python3
"""
Builds and renders 2 photorealistic Wall Decor proposals behind the desk in Blender 5.2 Cycles (OptiX GPU):
  1) 01_decor_wood_slats_studio.png  — Vertical Acoustic Wood Slats on the protruding column + Floating Oak Shelf
     with trailing green plant & books + Backlit Studio Neon Sign + 3 Framed Gallery Posters + Black Pegboard.
  2) 02_decor_dark_panels_gallery.png — Clean Charcoal Acoustic Wall Panels on column + Dual Staggered Floating Shelves
     with warm under-shelf LED + Neon Sign + Large Gallery Frame Trio + Trailing Plants.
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
OUT_DIR = os.path.join(BASE_DIR, "wall_decor")
os.makedirs(OUT_DIR, exist_ok=True)


def set_smooth(obj):
    if obj.type == 'MESH':
        for p in obj.data.polygons:
            p.use_smooth = True


def link_obj(obj, col):
    if obj.name not in col.objects:
        col.objects.link(obj)
    return obj


def add_box(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.0, col=None):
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
    return link_obj(obj, col)


def add_cyl(name, r1, r2, depth, loc, rot=(0, 0, 0), mat=None, segs=24, col=None):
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
    return link_obj(obj, col)


def add_uv_plane(name, width, height, loc, rot=(0, 0, 0), mat=None, col=None):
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
    return link_obj(obj, col)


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


def make_img_mat(name, filename, rough=0.35, emission_strength=0.0):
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


def add_framed_poster(name, x_wall, y, z, w, h, frame_mat, art_mat, col):
    """Framed wall art facing +X mounted cleanly on wall at x_wall."""
    depth = 0.022
    t = 0.018
    cx = x_wall + depth / 2.0
    add_box(f"{name}_T", (depth, w, t), (cx, y, z + h / 2 - t / 2), mat=frame_mat, bevel=0.002, col=col)
    add_box(f"{name}_B", (depth, w, t), (cx, y, z - h / 2 + t / 2), mat=frame_mat, bevel=0.002, col=col)
    add_box(f"{name}_L", (depth, t, h - 2 * t), (cx, y - w / 2 + t / 2, z), mat=frame_mat, bevel=0.002, col=col)
    add_box(f"{name}_R", (depth, t, h - 2 * t), (cx, y + w / 2 - t / 2, z), mat=frame_mat, bevel=0.002, col=col)
    add_uv_plane(f"{name}_Art", w - 2 * t, h - 2 * t, (x_wall + 0.009, y, z), rot=(math.pi / 2, 0, math.pi / 2), mat=art_mat, col=col)


def add_potted_trailing_plant(name, loc, pot_mat, leaf_mat, col, seed=11):
    """Realistic ceramic pot + lush trailing green pothos leaves cascading over shelf edge."""
    add_cyl(f"{name}_Pot", 0.055, 0.068, 0.115, (loc[0], loc[1], loc[2] + 0.058), mat=pot_mat, col=col)
    rng = random.Random(seed)
    bm = bmesh.new()
    # Upright crown leaves
    for i in range(26):
        ang = rng.uniform(0, math.tau)
        rad = rng.uniform(0.01, 0.085)
        pz = loc[2] + 0.12 + rng.uniform(0.0, 0.085)
        pos = Vector((loc[0] + math.cos(ang) * rad, loc[1] + math.sin(ang) * rad, pz))
        rot_m = Euler((rng.uniform(-0.8, 0.8), rng.uniform(-0.8, 0.8), ang)).to_matrix().to_4x4()
        sc = rng.uniform(0.7, 1.15)
        verts = [
            Vector((0, 0, 0)),
            Vector((-0.020 * sc, 0.028 * sc, 0.006 * sc)),
            Vector((0, 0.062 * sc, -0.005 * sc)),
            Vector((0.020 * sc, 0.028 * sc, 0.006 * sc)),
        ]
        bm.faces.new([bm.verts.new(pos + (rot_m @ v)) for v in verts])
    # 3 cascading trailing vines draping over front (+X) edge of shelf
    for v_idx in range(3):
        vy = loc[1] + (v_idx - 1) * 0.045
        for step in range(8):
            t = step / 7.0
            px = loc[0] + 0.05 + t * 0.085
            py = vy + math.sin(t * 4.0 + v_idx) * 0.025
            pz = loc[2] + 0.11 - (t ** 1.4) * 0.24
            pos = Vector((px, py, pz))
            rot_m = Euler((rng.uniform(0.3, 1.1), rng.uniform(-0.4, 0.4), rng.uniform(-0.6, 0.6))).to_matrix().to_4x4()
            sc = rng.uniform(0.7, 1.05)
            verts = [
                Vector((0, 0, 0)),
                Vector((-0.018 * sc, 0.025 * sc, 0.005 * sc)),
                Vector((0, 0.055 * sc, -0.004 * sc)),
                Vector((0.018 * sc, 0.025 * sc, 0.005 * sc)),
            ]
            bm.faces.new([bm.verts.new(pos + (rot_m @ v)) for v in verts])

    mesh = bpy.data.meshes.new(f"{name}_Leaves")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(f"{name}_Leaves", mesh)
    obj.data.materials.append(leaf_mat)
    set_smooth(obj)
    return link_obj(obj, col)


def add_shelf_books_and_props(prefix, x_wall, y_center, z_shelf, shelf_len, wood_mat, led_mat, accent_mats, col):
    """Floating oak shelf with recessed warm LED under-glow, books, camera prop & plant."""
    depth = 0.20
    thick = 0.032
    sx = x_wall + depth / 2.0
    add_box(f"{prefix}_Shelf", (depth, shelf_len, thick), (sx, y_center, z_shelf), mat=wood_mat, bevel=0.004, col=col)
    # Warm LED diffuser bar tucked under shelf
    add_box(f"{prefix}_UnderLED", (0.012, shelf_len - 0.06, 0.008), (x_wall + 0.025, y_center, z_shelf - thick / 2 - 0.003), mat=led_mat, col=col)
    # Warm downward area light simulating under-shelf LED strip
    ldata = bpy.data.lights.new(f"{prefix}_ShelfLight", type='AREA')
    ldata.shape = 'RECTANGLE'
    ldata.size = shelf_len - 0.10
    ldata.size_y = 0.03
    ldata.color = (1.0, 0.68, 0.28)
    ldata.energy = 10.0
    lobj = bpy.data.objects.new(f"{prefix}_ShelfLight", ldata)
    lobj.location = (x_wall + 0.05, y_center, z_shelf - 0.026)
    lobj.rotation_euler = (0, 0, math.pi / 2)
    link_obj(lobj, col)

    # Stacked horizontal + upright minimalist books on left of shelf
    bx = x_wall + 0.10
    by = y_center - shelf_len * 0.28
    bz = z_shelf + thick / 2.0
    add_box(f"{prefix}_BookH1", (0.14, 0.19, 0.024), (bx, by, bz + 0.012), mat=accent_mats["book1"], bevel=0.002, col=col)
    add_box(f"{prefix}_BookH2", (0.13, 0.17, 0.022), (bx, by, bz + 0.035), mat=accent_mats["book2"], bevel=0.002, col=col)
    # Miniature retro camera / lens prop on top of stacked books
    add_box(f"{prefix}_CamBody", (0.045, 0.085, 0.055), (bx, by, bz + 0.074), mat=accent_mats["black"], bevel=0.004, col=col)
    add_cyl(f"{prefix}_CamLens", 0.020, 0.020, 0.032, (bx + 0.028, by, bz + 0.072), rot=(0, math.pi / 2, 0), mat=accent_mats["gold"], col=col)

    # Trailing green plant on right end of shelf
    add_potted_trailing_plant(
        f"{prefix}_Plant",
        (x_wall + 0.11, y_center + shelf_len * 0.30, bz),
        accent_mats["pot"],
        accent_mats["leaf"],
        col,
        seed=23,
    )

    # Small framed mini quote / icon leaning in middle of shelf
    add_box(f"{prefix}_MiniFrame", (0.016, 0.14, 0.18), (x_wall + 0.07, y_center + 0.02, bz + 0.088), rot=(0, -0.14, 0), mat=accent_mats["black"], bevel=0.002, col=col)
    add_uv_plane(f"{prefix}_MiniArt", 0.115, 0.155, (x_wall + 0.079, y_center + 0.02, bz + 0.088), rot=(math.pi / 2, -0.14, math.pi / 2), mat=accent_mats["mini_art"], col=col)


def add_pegboard(name, x_wall, y_center, z_center, w, h, board_mat, hook_mat, col):
    """Matte black IKEA Skådis-style Pegboard with headphone hook & mini shelves."""
    add_box(f"{name}_Board", (0.014, w, h), (x_wall + 0.014, y_center, z_center), mat=board_mat, bevel=0.004, col=col)
    # Decorative slotted pill details across board
    for row in range(4):
        for c in range(5):
            py = y_center - w * 0.36 + c * (w * 0.18)
            pz = z_center - h * 0.32 + row * (h * 0.21)
            add_box(f"{name}_Slot_{row}_{c}", (0.004, 0.006, 0.022), (x_wall + 0.021, py, pz), mat=hook_mat, col=col)
    # Mini pegboard tray + over-ear studio headphones hanging neatly!
    add_box(f"{name}_MiniTray", (0.075, 0.18, 0.012), (x_wall + 0.056, y_center - 0.10, z_center - 0.12), mat=hook_mat, bevel=0.002, col=col)
    # Headphone band & earcups
    hp_y = y_center + 0.11
    hp_z = z_center + 0.06
    add_cyl(f"{name}_HpHook", 0.008, 0.008, 0.045, (x_wall + 0.042, hp_y, hp_z + 0.05), rot=(0, math.pi / 2, 0), mat=hook_mat, col=col)
    add_cyl(f"{name}_CupL", 0.042, 0.042, 0.028, (x_wall + 0.048, hp_y - 0.055, hp_z - 0.04), rot=(math.pi / 2, 0, 0), mat=board_mat, col=col)
    add_cyl(f"{name}_CupR", 0.042, 0.042, 0.028, (x_wall + 0.048, hp_y + 0.055, hp_z - 0.04), rot=(math.pi / 2, 0, 0), mat=board_mat, col=col)
    add_box(f"{name}_Band", (0.016, 0.11, 0.014), (x_wall + 0.048, hp_y, hp_z + 0.04), mat=board_mat, bevel=0.004, col=col)


def build_and_render():
    bpy.ops.wm.open_mainfile(filepath=BLEND_PATH)
    scene = bpy.context.scene

    # Set up Cycles OptiX GPU @ 1600x900, 64 samples
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.refresh_devices()
    for dev in prefs.devices:
        dev.use = (dev.type == 'OPTIX')
    scene.cycles.device = 'GPU'
    scene.cycles.samples = 64
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = 'OPTIX'
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 900

    # Slightly brighten room fill so wall wood & art colors are super clear and readable!
    ceiling_fill = bpy.data.objects.get("Light_CeilingSoftFill")
    if ceiling_fill and ceiling_fill.data:
        ceiling_fill.data.energy = 11.0
    key_light = bpy.data.objects.get("Light_RingKey")
    if key_light and key_light.data:
        key_light.data.energy = 32.0

    # Shared Decor Materials
    oak_mat = bpy.data.materials.get("Mat_OakWood") or make_mat("Mat_DecorOak", (0.34, 0.20, 0.10), rough=0.45)
    felt_mat = make_mat("Mat_AcousticFelt", (0.032, 0.035, 0.042), rough=0.92)
    charcoal_panel = make_mat("Mat_CharcoalPanel", (0.065, 0.070, 0.082), rough=0.72)
    frame_black = make_mat("Mat_FrameBlack", (0.025, 0.028, 0.035), rough=0.36, metallic=0.35)
    peg_dark = make_mat("Mat_PegDark", (0.030, 0.032, 0.038), rough=0.48, metallic=0.20)
    peg_metal = make_mat("Mat_PegMetal", (0.55, 0.58, 0.62), rough=0.30, metallic=0.88)
    warm_led = make_mat("Mat_ShelfWarmLED", (1.0, 0.68, 0.24), rough=0.2, emission=(1.0, 0.64, 0.20), em_strength=10.0)
    neon_mat = make_img_mat("Mat_NeonStudioSign", "neon_sign.png", rough=0.14, emission_strength=3.6)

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

    # Column bounds: X face = -1.81, Y center = -0.25, Y span = -0.85 .. +0.35 (width 1.20m)
    # Recessed right wall: X face = -2.05, Y span = +0.35 .. +2.05
    COL_X = -1.81
    WALL_X = -2.05
    COL_Y = -0.25

    # Camera framed cleanly on the Desk + Column + Right Wall Decor!
    def aim_at(obj, tgt):
        obj.rotation_euler = (Vector(tgt) - obj.location).to_track_quat('-Z', 'Y').to_euler()

    cam_data = bpy.data.cameras.new("Cam_WallDecor_Showcase")
    cam_data.lens = 24.0
    cam_data.clip_start = 0.05
    cam_obj = bpy.data.objects.new("Cam_WallDecor_Showcase", cam_data)
    cam_obj.location = (0.48, -1.72, 1.56)
    aim_at(cam_obj, (-1.68, 0.18, 1.38))
    bpy.context.scene.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    # =========================================================================
    # OPTION 1: ACOUSTIC WOOD SLATS + FLOATING OAK SHELF + NEON + 3 FRAMES + PEGBOARD
    # =========================================================================
    col1 = bpy.data.collections.new("Decor_Option1_WoodSlats")
    scene.collection.children.link(col1)

    # 1A. Acoustic Black Felt Backing + 22 Vertical Oak Wood Slats on Protruding Column!
    slat_z_bot, slat_z_top = 0.12, 2.84
    slat_h = slat_z_top - slat_z_bot
    slat_zc = (slat_z_bot + slat_z_top) / 2.0
    add_box("Opt1_AcousticFelt", (0.004, 1.15, slat_h), (COL_X + 0.002, COL_Y, slat_zc), mat=felt_mat, col=col1)

    n_slats = 22
    slat_span = 1.11
    for i in range(n_slats):
        sy = COL_Y - slat_span / 2.0 + (i / (n_slats - 1)) * slat_span
        add_box(f"Opt1_WoodSlat_{i}", (0.014, 0.030, slat_h), (COL_X + 0.011, sy, slat_zc), mat=oak_mat, bevel=0.002, col=col1)

    # 1B. Floating Oak Shelf above Monitor & Phone Mount (Z = 1.66m)
    add_shelf_books_and_props("Opt1", COL_X + 0.018, COL_Y, 1.66, 0.96, oak_mat, warm_led, accent_mats, col1)

    # 1C. Backlit Studio Neon Sign centered above Shelf (Z = 2.18m)
    add_box("Opt1_NeonBacking", (0.012, 0.66, 0.21), (COL_X + 0.025, COL_Y, 2.18), mat=frame_black, bevel=0.004, col=col1)
    add_uv_plane("Opt1_NeonFace", 0.64, 0.195, (COL_X + 0.032, COL_Y, 2.18), rot=(math.pi / 2, 0, math.pi / 2), mat=neon_mat, col=col1)
    # Soft diffuse point glow from neon sign onto wood slats (zero hard square hotspot!)
    s_light = bpy.data.lights.new("Opt1_NeonBounce", type='POINT')
    s_light.shadow_soft_size = 0.25
    s_light.color = (0.35, 0.68, 1.0)
    s_light.energy = 6.5
    s_lobj = bpy.data.objects.new("Opt1_NeonBounce", s_light)
    s_lobj.location = (COL_X + 0.14, COL_Y, 2.18)
    link_obj(s_lobj, col1)

    # 1D. Black Pegboard on Recessed Right Wall next to Desk (Y = +0.62, Z = 1.18m)
    add_pegboard("Opt1_Peg", WALL_X, 0.62, 1.18, 0.44, 0.56, peg_dark, peg_metal, col1)

    # 1E. Trio of Framed Gallery Art Posters on Recessed Right Wall (Y = +0.68, +1.14, +1.60 at Z = 1.88m)
    add_framed_poster("Opt1_Frame1", WALL_X, 0.68, 1.90, 0.38, 0.48, frame_black, poster_arch, col1)
    add_framed_poster("Opt1_Frame2", WALL_X, 1.14, 1.90, 0.38, 0.48, frame_black, poster_waves, col1)
    add_framed_poster("Opt1_Frame3", WALL_X, 1.60, 1.90, 0.38, 0.48, frame_black, poster_studio, col1)

    # Soft warm gallery accent light washing the 3 frames
    gal_l = bpy.data.lights.new("Opt1_GalleryWash", type='AREA')
    gal_l.shape = 'RECTANGLE'
    gal_l.size = 1.25
    gal_l.size_y = 0.20
    gal_l.color = (1.0, 0.84, 0.62)
    gal_l.energy = 14.0
    gal_obj = bpy.data.objects.new("Opt1_GalleryWash", gal_l)
    gal_obj.location = (WALL_X + 0.36, 1.14, 2.38)
    aim_at(gal_obj, (WALL_X, 1.14, 1.75))
    link_obj(gal_obj, col1)

    # Render Option 1!
    scene.render.filepath = os.path.join(OUT_DIR, "01_decor_wood_slats_studio.png")
    bpy.ops.render.render(write_still=True)
    print("Rendered Option 1:", scene.render.filepath)

    # Hide Option 1 collection and build Option 2!
    col1.hide_render = True
    col1.hide_viewport = True

    # =========================================================================
    # OPTION 2: CHARCOAL ACOUSTIC WALL PANELS + DUAL STAGGERED SHELVES + NEON + FRAMES
    # =========================================================================
    col2 = bpy.data.collections.new("Decor_Option2_DarkPanels")
    scene.collection.children.link(col2)

    # 2A. Sleek 3-Panel Matte Charcoal Acoustic Cladding on Protruding Column (with warm vertical seam glow)
    for pi, py_off in enumerate((-0.38, 0.0, 0.38)):
        add_box(f"Opt2_CharcoalPanel_{pi}", (0.012, 0.35, 2.68), (COL_X + 0.006, COL_Y + py_off, 1.46), mat=charcoal_panel, bevel=0.003, col=col2)
    # Vertical warm-gold recessed LED line framing left & right edges of column
    for side_y in (-0.57, 0.57):
        add_box(f"Opt2_SideWarmLED_{side_y:.2f}", (0.008, 0.010, 2.58), (COL_X + 0.010, COL_Y + side_y, 1.46), mat=warm_led, col=col2)

    # 2B. Neon Studio Sign directly above Monitor/Phone (Z = 1.72m)
    add_box("Opt2_NeonBacking", (0.012, 0.72, 0.23), (COL_X + 0.018, COL_Y, 1.72), mat=frame_black, bevel=0.004, col=col2)
    add_uv_plane("Opt2_NeonFace", 0.70, 0.215, (COL_X + 0.025, COL_Y, 1.72), rot=(math.pi / 2, 0, math.pi / 2), mat=neon_mat, col=col2)

    # 2C. Upper Floating Oak Shelf above Neon Sign on Column (Z = 2.12m)
    add_shelf_books_and_props("Opt2_ColShelf", COL_X + 0.012, COL_Y, 2.12, 0.96, oak_mat, warm_led, accent_mats, col2)

    # 2D. Large Bold Gallery Trio + Lower Oak Display Shelf on Recessed Right Wall!
    add_framed_poster("Opt2_BigFrame1", WALL_X, 0.66, 1.98, 0.44, 0.56, frame_black, poster_studio, col2)
    add_framed_poster("Opt2_BigFrame2", WALL_X, 1.18, 1.98, 0.44, 0.56, frame_black, poster_arch, col2)
    add_framed_poster("Opt2_BigFrame3", WALL_X, 1.70, 1.98, 0.44, 0.56, frame_black, poster_waves, col2)

    # Lower Floating Oak Shelf right beneath the 3 large frames (Z = 1.44m)
    add_shelf_books_and_props("Opt2_RightShelf", WALL_X, 1.18, 1.44, 1.16, oak_mat, warm_led, accent_mats, col2)

    # Warm linear wall-washer over the right gallery wall
    gal2 = bpy.data.lights.new("Opt2_GalleryWash", type='AREA')
    gal2.shape = 'RECTANGLE'
    gal2.size = 1.45
    gal2.size_y = 0.22
    gal2.color = (1.0, 0.84, 0.62)
    gal2.energy = 16.0
    gal2_obj = bpy.data.objects.new("Opt2_GalleryWash", gal2)
    gal2_obj.location = (WALL_X + 0.36, 1.18, 2.48)
    aim_at(gal2_obj, (WALL_X, 1.18, 1.78))
    link_obj(gal2_obj, col2)

    # Render Option 2!
    scene.render.filepath = os.path.join(OUT_DIR, "02_decor_dark_panels_gallery.png")
    bpy.ops.render.render(write_still=True)
    print("Rendered Option 2:", scene.render.filepath)


if __name__ == "__main__":
    build_and_render()
