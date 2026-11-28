#!/usr/bin/env python3
"""
Photorealistic Blender 5.2 LTS (Cycles OptiX GPU) Studio Room Redesign — v2 Cinematic Lighting & Shaders
Recreates the user's exact room with physically accurate linear PBR albedos, dramatic Warm Gold x Electric Blue
studio lighting, smooth sculpted cushions & ergonomic chair, vivid blue LED around عش العصفور (egg chair),
centered desk on the protruding column, and optimal Top-of-Monitor phone filming mount.
"""
import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Euler

BASE_DIR = "/var/www/html/motion-graphic/blender-room-redesign"
TEX_DIR = os.path.join(BASE_DIR, "textures")
STILL_DIR = os.path.join(BASE_DIR, "stills")
BLEND_PATH = os.path.join(BASE_DIR, "studio_room_redesign.blend")
os.makedirs(STILL_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def configure_cycles_optix(scene, res_x=1920, res_y=1080, samples=64):
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.refresh_devices()
    for dev in prefs.devices:
        dev.use = (dev.type == 'OPTIX')

    scene.cycles.device = 'GPU'
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = 'OPTIX'
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 6
    scene.cycles.transparent_max_bounces = 8
    scene.cycles.sample_clamp_direct = 10.0
    scene.cycles.sample_clamp_indirect = 4.0

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'

    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Punchy'
    scene.view_settings.exposure = -0.35

    world = bpy.data.worlds.new("StudioNightWorld")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.004, 0.006, 0.018, 1.0)
        bg.inputs["Strength"].default_value = 0.12


def setup_compositor(scene):
    ng = bpy.data.node_groups.new("StudioCompositor", "CompositorNodeTree")
    scene.compositing_node_group = ng
    ng.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")

    rl = ng.nodes.new("CompositorNodeRLayers")
    glare = ng.nodes.new("CompositorNodeGlare")
    try:
        glare.inputs["Type"].default_value = "Fog Glow"
    except Exception:
        glare.inputs["Type"].default_value = "Bloom"
    glare.inputs["Quality"].default_value = "High"
    glare.inputs["Threshold"].default_value = 1.25
    glare.inputs["Strength"].default_value = 0.34
    glare.inputs["Size"].default_value = 0.68

    out = ng.nodes.new("NodeGroupOutput")
    ng.links.new(rl.outputs["Image"], glare.inputs["Image"])
    ng.links.new(glare.outputs["Image"], out.inputs["Image"])


# =============================================================================
# MATERIAL HELPERS (PHYSICALLY ACCURATE LINEAR PBR VALUES FOR AGX CYCLES!)
# =============================================================================
def set_bsdf(bsdf, **kwargs):
    for k, v in kwargs.items():
        if k in bsdf.inputs:
            bsdf.inputs[k].default_value = v


def make_pbr_mat(name, color, roughness=0.5, metallic=0.0, coat=0.0, coat_rough=0.15,
                 sheen=0.0, bump_scale=0.0, bump_strength=0.0, transmission=0.0, ior=1.45):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    set_bsdf(
        bsdf,
        **{
            "Base Color": (*color, 1.0),
            "Roughness": roughness,
            "Metallic": metallic,
            "Coat Weight": coat,
            "Coat Roughness": coat_rough,
            "Sheen Weight": sheen,
            "Transmission Weight": transmission,
            "IOR": ior,
        },
    )
    if bump_scale > 0 and bump_strength > 0:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = bump_scale
        noise.inputs["Detail"].default_value = 6.0
        noise.inputs["Roughness"].default_value = 0.62
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.008
        nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_emissive_mat(name, color, strength=10.0, base_color=None):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    bc = base_color if base_color else color
    set_bsdf(
        bsdf,
        **{
            "Base Color": (*bc, 1.0),
            "Roughness": 0.16,
            "Emission Color": (*color, 1.0),
            "Emission Strength": strength,
        },
    )
    return mat


def make_image_mat(name, filename, roughness=0.45, emission_strength=0.0, bump_strength=0.0, darken=1.0):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]

    img_node = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(os.path.join(TEX_DIR, filename), check_existing=True)
    img.pack()
    img_node.image = img

    color_out = img_node.outputs["Color"]
    if darken != 1.0:
        hsv = nt.nodes.new("ShaderNodeHueSaturation")
        hsv.inputs["Value"].default_value = darken
        hsv.inputs["Saturation"].default_value = 1.08
        nt.links.new(color_out, hsv.inputs["Color"])
        color_out = hsv.outputs["Color"]

    nt.links.new(color_out, bsdf.inputs["Base Color"])
    set_bsdf(bsdf, Roughness=roughness)

    if emission_strength > 0:
        nt.links.new(img_node.outputs["Color"], bsdf.inputs["Emission Color"])
        set_bsdf(bsdf, **{"Emission Strength": emission_strength})

    if bump_strength > 0:
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.012
        nt.links.new(img_node.outputs["Color"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_checkered_floor_mat():
    """Photorealistic glossy black & warm ivory ceramic floor tiles with recessed grout."""
    mat = bpy.data.materials.new("Mat_CheckeredFloor")
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]

    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (2.5, 2.5, 1.0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])

    chk = nt.nodes.new("ShaderNodeTexChecker")
    chk.inputs["Scale"].default_value = 1.0
    chk.inputs["Color1"].default_value = (0.008, 0.010, 0.014, 1.0)  # Deep jet-black ceramic
    chk.inputs["Color2"].default_value = (0.52, 0.49, 0.45, 1.0)     # Realistic warm ivory tile
    nt.links.new(mp.outputs["Vector"], chk.inputs["Vector"])

    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.offset = 0.0
    brick.inputs["Scale"].default_value = 0.5
    brick.inputs["Mortar Size"].default_value = 0.011
    brick.inputs["Mortar Smooth"].default_value = 0.25
    brick.inputs["Brick Width"].default_value = 0.5
    brick.inputs["Row Height"].default_value = 0.5
    brick.inputs["Color1"].default_value = (1.0, 1.0, 1.0, 1.0)
    brick.inputs["Color2"].default_value = (1.0, 1.0, 1.0, 1.0)
    brick.inputs["Mortar"].default_value = (0.0, 0.0, 0.0, 1.0)
    nt.links.new(mp.outputs["Vector"], brick.inputs["Vector"])

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = 'RGBA'
    mix_col.inputs["A"].default_value = (0.08, 0.08, 0.09, 1.0)
    nt.links.new(brick.outputs["Color"], mix_col.inputs["Factor"])
    nt.links.new(chk.outputs["Color"], mix_col.inputs["B"])
    nt.links.new(mix_col.outputs["Result"], bsdf.inputs["Base Color"])

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 9.0
    noise.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    map_r = nt.nodes.new("ShaderNodeMapRange")
    map_r.inputs["To Min"].default_value = 0.08
    map_r.inputs["To Max"].default_value = 0.18
    nt.links.new(noise.outputs["Fac"], map_r.inputs["Value"])

    mix_r = nt.nodes.new("ShaderNodeMix")
    mix_r.data_type = 'FLOAT'
    mix_r.inputs["A"].default_value = 0.85
    nt.links.new(brick.outputs["Color"], mix_r.inputs["Factor"])
    nt.links.new(map_r.outputs["Result"], mix_r.inputs["B"])
    nt.links.new(mix_r.outputs["Result"], bsdf.inputs["Roughness"])

    set_bsdf(bsdf, **{"Coat Weight": 0.78, "Coat Roughness": 0.06, "Specular IOR Level": 0.7})

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.25
    bump.inputs["Distance"].default_value = 0.004
    nt.links.new(brick.outputs["Color"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def make_wood_mat(name="Mat_OakWood", col1=(0.36, 0.21, 0.10), col2=(0.20, 0.11, 0.05), rough=0.40):
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.5, 1.5, 14.0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])

    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'X'
    wave.inputs["Scale"].default_value = 4.8
    wave.inputs["Distortion"].default_value = 6.5
    wave.inputs["Detail"].default_value = 5.0
    nt.links.new(mp.outputs["Vector"], wave.inputs["Vector"])

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = 'RGBA'
    mix.inputs["A"].default_value = (*col1, 1.0)
    mix.inputs["B"].default_value = (*col2, 1.0)
    nt.links.new(wave.outputs["Fac"], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    set_bsdf(bsdf, Roughness=rough, **{"Coat Weight": 0.15, "Coat Roughness": 0.22})

    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.09
    bump.inputs["Distance"].default_value = 0.003
    nt.links.new(wave.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


# =============================================================================
# GEOMETRY HELPERS (CLEAN SUBSURF CUSHIONS, BEVELED FORMS, CURVES)
# =============================================================================
def link_obj(obj):
    if obj.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(obj)
    return obj


def set_smooth(obj):
    if obj.type == 'MESH':
        for p in obj.data.polygons:
            p.use_smooth = True


def add_box(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.0, segs=3, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel > 0:
        max_b = min(size) * 0.28
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, max_b), segments=segs, affect='EDGES', clamp_overlap=True)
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
    return link_obj(obj)


def add_soft_cushion(name, size, loc, rot=(0, 0, 0), mat=None, puff=0.06, uv_map=False, parent=None):
    """Organic subdivided cushion/pillow with soft rounded edges and zero bevel-pinch artifacts!"""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    # Subdivide edges cleanly so Subsurf holds crisp rectangular silhouette with plump pillows
    bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=3, use_grid_fill=True)
    sx, sy, sz = size
    for v in bm.verts:
        nx, ny, nz = v.co.x * 2.0, v.co.y * 2.0, v.co.z * 2.0
        # Gentle pillow puff in the center of each face
        puff_f = 1.0 + puff * (1.0 - nx * nx * 0.55) * (1.0 - ny * ny * 0.55) * (1.0 - nz * nz * 0.55)
        v.co.x *= sx * puff_f
        v.co.y *= sy * puff_f
        v.co.z *= sz * puff_f

    if uv_map:
        uv_layer = bm.loops.layers.uv.verify()
        for f in bm.faces:
            n = f.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for loop in f.loops:
                co = loop.vert.co
                if az >= ax and az >= ay:
                    u, v = (co.x / sx) + 0.5, (co.y / sy) + 0.5
                elif ax >= ay:
                    u, v = (co.y / sy) + 0.5, (co.z / sz) + 0.5
                else:
                    u, v = (co.x / sx) + 0.5, (co.z / sz) + 0.5
                loop[uv_layer].uv = (u, v)

    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    sub = obj.modifiers.new("Subsurf", 'SUBSURF')
    sub.levels = 2
    sub.render_levels = 2
    if parent:
        obj.parent = parent
    return link_obj(obj)


def add_cyl(name, r1, r2, depth, loc, rot=(0, 0, 0), segs=32, mat=None, parent=None):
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
    return link_obj(obj)


def add_sphere(name, radius, loc, scale=(1, 1, 1), mat=None, segs=32, rings=20, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.scale = scale
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    if parent:
        obj.parent = parent
    return link_obj(obj)


def add_curve_tube(name, points, radius=0.015, cyclic=False, res=24, bevel_res=6, mat=None, parent=None):
    curve_data = bpy.data.curves.new(name=name, type='CURVE')
    curve_data.dimensions = '3D'
    curve_data.resolution_u = res
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = bevel_res
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new('POLY' if len(points) > 12 else 'NURBS')
    spline.points.add(len(points) - 1)
    for i, pt in enumerate(points):
        spline.points[i].co = (pt[0], pt[1], pt[2], 1.0)
    spline.use_cyclic_u = cyclic
    if spline.type == 'NURBS':
        spline.use_endpoint_u = not cyclic

    obj = bpy.data.objects.new(name, curve_data)
    if mat:
        obj.data.materials.append(mat)
    if parent:
        obj.parent = parent
    return link_obj(obj)


def add_uv_plane(name, width, height, loc, rot=(0, 0, 0), mat=None, parent=None):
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
    return link_obj(obj)


def add_box_uv(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.0, parent=None):
    obj = add_box(name, size, loc, rot, mat=mat, bevel=bevel, segs=3, parent=parent)
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    uv_layer = bm.loops.layers.uv.verify()
    sx, sy, sz = size
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = (co.x / sx) + 0.5, (co.y / sy) + 0.5
            elif ax >= ay:
                u, v = (co.y / sy) + 0.5, (co.z / sz) + 0.5
            else:
                u, v = (co.x / sx) + 0.5, (co.z / sz) + 0.5
            loop[uv_layer].uv = (u, v)
    bm.to_mesh(obj.data)
    bm.free()
    return obj


# =============================================================================
# BUILD THE ENTIRE PHOTOREALISTIC REDESIGNED STUDIO ROOM
# =============================================================================
def build_scene():
    clear_scene()
    scene = bpy.context.scene
    configure_cycles_optix(scene, res_x=1920, res_y=1080, samples=72)
    setup_compositor(scene)

    # --- Physically Calibrated Linear Albedo PBR Materials ---
    mats = {
        "wall": make_pbr_mat("Mat_WallPlaster", (0.48, 0.45, 0.43), roughness=0.86, bump_scale=170.0, bump_strength=0.05),
        "column": make_pbr_mat("Mat_ColumnPlaster", (0.51, 0.48, 0.46), roughness=0.82, bump_scale=170.0, bump_strength=0.045),
        "ceiling": make_pbr_mat("Mat_Ceiling", (0.58, 0.57, 0.56), roughness=0.92),
        "trim": make_pbr_mat("Mat_TrimWhite", (0.64, 0.63, 0.61), roughness=0.38, coat=0.14),
        "skirting": make_pbr_mat("Mat_SkirtingBeige", (0.36, 0.29, 0.24), roughness=0.26, coat=0.35),
        "skirting_dark": make_pbr_mat("Mat_SkirtingDark", (0.09, 0.06, 0.045), roughness=0.32, coat=0.25),
        "floor": make_checkered_floor_mat(),
        "rug": make_image_mat("Mat_AreaRug", "area_rug.png", roughness=0.96, bump_strength=0.22, darken=0.68),
        "desk_white": make_pbr_mat("Mat_DeskWhite", (0.68, 0.68, 0.66), roughness=0.28, coat=0.22),
        "oak": make_wood_mat("Mat_OakWood", (0.36, 0.21, 0.11), (0.20, 0.11, 0.05), rough=0.40),
        "door_wood": make_wood_mat("Mat_DoorWood", (0.24, 0.14, 0.08), (0.14, 0.08, 0.04), rough=0.46),
        "dark_metal": make_pbr_mat("Mat_DarkMetal", (0.035, 0.038, 0.048), roughness=0.30, metallic=0.88),
        "matte_black": make_pbr_mat("Mat_MatteBlack", (0.020, 0.022, 0.028), roughness=0.60, metallic=0.12),
        "chair_mesh": make_pbr_mat("Mat_ChairMesh", (0.024, 0.026, 0.032), roughness=0.78, sheen=0.25, bump_scale=420.0, bump_strength=0.16),
        "rattan_black": make_pbr_mat("Mat_BlackRattan", (0.018, 0.020, 0.028), roughness=0.34, metallic=0.14, coat=0.25, bump_scale=110.0, bump_strength=0.14),
        "chrome": make_pbr_mat("Mat_Chrome", (0.88, 0.90, 0.94), roughness=0.07, metallic=0.98),
        "silver_alum": make_pbr_mat("Mat_SilverAlum", (0.58, 0.61, 0.66), roughness=0.22, metallic=0.92),
        "space_black": make_pbr_mat("Mat_SpaceBlack", (0.035, 0.040, 0.052), roughness=0.24, metallic=0.90),
        "gold": make_pbr_mat("Mat_GoldBrass", (0.80, 0.56, 0.18), roughness=0.20, metallic=0.95),
        # True warm taupe-beige velvet sofa (matches Photos 1-3!)
        "sofa": make_pbr_mat("Mat_SofaVelvet", (0.26, 0.21, 0.175), roughness=0.88, sheen=0.80, bump_scale=240.0, bump_strength=0.10),
        "sofa_btn": make_pbr_mat("Mat_SofaBtn", (0.18, 0.14, 0.12), roughness=0.90, sheen=0.5),
        "throw_grey": make_pbr_mat("Mat_ThrowGrey", (0.20, 0.21, 0.25), roughness=0.92, sheen=0.70, bump_scale=200.0, bump_strength=0.14),
        # Soft charcoal-grey plush cushions inside عش العصفور so they catch vivid blue LED highlights!
        "egg_cushion": make_pbr_mat("Mat_EggCushion", (0.26, 0.27, 0.31), roughness=0.90, sheen=0.72, bump_scale=180.0, bump_strength=0.10),
        "pillow_geo": make_image_mat("Mat_PillowGeo", "pillow_geometric.png", roughness=0.88, bump_strength=0.10, darken=0.72),
        # Rich shimmering silver-taupe satin curtains (catches blue RGB wash dramatically like Photos 1-3!)
        "curtain": make_pbr_mat("Mat_CurtainSatin", (0.22, 0.21, 0.27), roughness=0.42, metallic=0.18, sheen=0.90, bump_scale=260.0, bump_strength=0.05),
        "glass": make_pbr_mat("Mat_ClearGlass", (0.92, 0.96, 1.0), roughness=0.04, transmission=0.92, ior=1.50),
        "dark_glass": make_pbr_mat("Mat_SmokedGlass", (0.03, 0.035, 0.048), roughness=0.06, metallic=0.12, coat=0.88),
        "tea": make_pbr_mat("Mat_TeaLiquid", (0.10, 0.03, 0.006), roughness=0.05, coat=0.85),
        "desk_mat": make_image_mat("Mat_DeskMatTopo", "desk_mat_topo.png", roughness=0.86, bump_strength=0.06, darken=0.88),
        "monitor_scr": make_image_mat("Mat_MonitorScreen", "monitor_screen.png", roughness=0.12, emission_strength=1.35),
        "mac_scr": make_image_mat("Mat_MacScreen", "macbook_screen.png", roughness=0.12, emission_strength=1.25),
        "lap_left_scr": make_image_mat("Mat_LaptopLeftScreen", "laptop_left_screen.png", roughness=0.14, emission_strength=1.05),
        "phone_scr": make_image_mat("Mat_PhoneRecScreen", "phone_rec_screen.png", roughness=0.10, emission_strength=1.45),
        "notebook": make_pbr_mat("Mat_Notebook", (0.68, 0.60, 0.36), roughness=0.82),
        "white_leaf": make_pbr_mat("Mat_WhiteLeaf", (0.72, 0.75, 0.84), roughness=0.42, sheen=0.50, coat=0.12),
        # Calibrated Emissives (stay richly saturated under AgX without clipping white!)
        "sconce_glow": make_emissive_mat("Mat_SconceWarm", (1.0, 0.48, 0.08), strength=14.0, base_color=(1.0, 0.72, 0.32)),
        "ring_glow": make_emissive_mat("Mat_RingLightLED", (1.0, 0.94, 0.85), strength=12.0, base_color=(1.0, 0.98, 0.95)),
        # *** VIVID ELECTRIC BLUE LED AROUND عش العصفور (DEEP ROYAL BLUE CORE!) ***
        "egg_blue_led": make_emissive_mat("Mat_EggChairBlueLED", (0.012, 0.14, 1.0), strength=14.5, base_color=(0.08, 0.32, 1.0)),
        "bias_led": make_emissive_mat("Mat_ColumnBiasLED", (0.12, 0.24, 1.0), strength=6.5, base_color=(0.25, 0.42, 1.0)),
        "night_orb": make_emissive_mat("Mat_NightOrb", (0.52, 0.42, 1.0), strength=2.2, base_color=(0.75, 0.72, 0.88)),
    }

    # =========================================================================
    # 1. ROOM ARCHITECTURE (W=4.10m X, D=4.60m Y, H=2.95m Z)
    # =========================================================================
    W, H = 4.10, 2.95
    Y_BACK, Y_FRONT = 2.25, -2.35
    D = Y_BACK - Y_FRONT
    Y_MID = (Y_BACK + Y_FRONT) / 2.0

    add_box("Room_Floor", (W + 0.2, D + 0.2, 0.08), (0, Y_MID, -0.04), mat=mats["floor"])
    add_box("Wall_Left", (0.16, D + 0.2, H), (-W / 2 - 0.08, Y_MID, H / 2), mat=mats["wall"])
    add_box("Wall_Right", (0.16, D + 0.2, H), (W / 2 + 0.08, Y_MID, H / 2), mat=mats["wall"])
    add_box("Wall_Front", (W + 0.2, 0.16, H), (0, Y_FRONT - 0.08, H / 2), mat=mats["wall"])
    add_box("Ceiling", (W + 0.2, D + 0.2, 0.14), (0, Y_MID, H + 0.07), mat=mats["ceiling"])

    # Back Window Wall + Recessed Curtain Soffit
    add_box("Wall_Back_Left", (0.38, 0.16, H), (-W / 2 + 0.19, Y_BACK + 0.08, H / 2), mat=mats["wall"])
    add_box("Wall_Back_Right", (0.94, 0.16, H), (W / 2 - 0.47, Y_BACK + 0.08, H / 2), mat=mats["wall"])
    add_box("Wall_Back_Header", (W, 0.22, 0.40), (0, Y_BACK - 0.03, H - 0.20), mat=mats["wall"])
    add_box("Window_NightGlass", (3.0, 0.04, H - 0.36), (-0.28, Y_BACK + 0.16, (H - 0.36) / 2), mat=mats["dark_glass"])

    # Protruding Structural Column Behind Monitor (Left Wall)
    COL_W, COL_LEN, COL_Y = 0.24, 1.20, -0.25
    add_box("Column_Main", (COL_W, COL_LEN, H), (-W / 2 + COL_W / 2, COL_Y, H / 2), mat=mats["column"], bevel=0.005)
    for dy in (-COL_LEN / 2 + 0.015, COL_LEN / 2 - 0.015):
        add_box(f"Column_Trim_{dy:.2f}", (0.014, 0.018, H - 0.18), (-W / 2 + COL_W + 0.006, COL_Y + dy, H / 2 + 0.03), mat=mats["trim"], bevel=0.003)

    # Ceramic Skirting / Baseboard
    def add_skirt(name, sx, sy, lx, ly):
        add_box(name, (sx, sy, 0.10), (lx, ly, 0.05), mat=mats["skirting"], bevel=0.002)
        add_box(name + "_Top", (sx + 0.003, sy + 0.003, 0.014), (lx, ly, 0.106), mat=mats["skirting_dark"])

    add_skirt("Skirt_Left", 0.018, D, -W / 2 + 0.009, Y_MID)
    add_skirt("Skirt_Right", 0.018, D, W / 2 - 0.009, Y_MID)
    add_skirt("Skirt_Front", W, 0.018, 0, Y_FRONT + 0.009)
    add_skirt("Skirt_BackR", 0.94, 0.018, W / 2 - 0.47, Y_BACK - 0.009)
    add_skirt("Skirt_ColFront", 0.018, COL_LEN + 0.02, -W / 2 + COL_W + 0.009, COL_Y)
    add_skirt("Skirt_ColSide1", COL_W + 0.02, 0.018, -W / 2 + COL_W / 2, COL_Y - COL_LEN / 2 - 0.009)
    add_skirt("Skirt_ColSide2", COL_W + 0.02, 0.018, -W / 2 + COL_W / 2, COL_Y + COL_LEN / 2 + 0.009)

    # Multi-Stepped Ceiling Crown Molding
    def add_cornice(name, sx, sy, lx, ly):
        add_box(name + "_A", (sx, sy, 0.085), (lx, ly, H - 0.0425), mat=mats["trim"], bevel=0.004)
        add_box(name + "_B", (sx * 0.65, sy * 0.65, 0.035), (lx, ly, H - 0.098), mat=mats["trim"], bevel=0.003)

    add_cornice("Cornice_L", 0.09, D, -W / 2 + 0.045, Y_MID)
    add_cornice("Cornice_R", 0.09, D, W / 2 - 0.045, Y_MID)
    add_cornice("Cornice_B", W, 0.09, 0, Y_BACK - 0.045)
    add_cornice("Cornice_F", W, 0.09, 0, Y_FRONT + 0.045)

    # Interior Door & Wall Outlet Strip
    add_box("Door_Frame", (0.98, 0.07, 2.16), (-0.65, Y_FRONT + 0.03, 1.08), mat=mats["door_wood"], bevel=0.006)
    add_box("Door_Leaf", (0.88, 0.045, 2.10), (-0.65, Y_FRONT + 0.04, 1.05), mat=mats["oak"], bevel=0.005)
    add_box("Door_Handle", (0.12, 0.05, 0.022), (-0.32, Y_FRONT + 0.08, 1.02), mat=mats["chrome"], bevel=0.004)

    add_box("Wall_Outlet", (0.024, 0.075, 0.22), (-W / 2 + 0.012, -0.96, 0.96), mat=mats["trim"], bevel=0.004)
    for i in range(4):
        add_box(f"Wall_Sock_{i}", (0.014, 0.045, 0.032), (-W / 2 + 0.026, -0.96, 0.89 + i * 0.046), mat=mats["matte_black"], bevel=0.002)

    # Area Rug (clean UV top plane + soft woven border!)
    add_box_uv("Area_Rug", (1.80, 2.38, 0.014), (0.10, -0.14, 0.007), mat=mats["rug"], bevel=0.004)

    # =========================================================================
    # 2. HEAVY PLEATED SHIMMERING CURTAINS (Back Window Wall)
    # =========================================================================
    add_cyl("Curtain_Rod", 0.016, 0.016, 3.12, (-0.28, Y_BACK - 0.14, 2.52), rot=(0, math.pi / 2, 0), mat=mats["dark_metal"])

    def build_curtain_panel(name, width, center_x):
        nx, nz = 76, 24
        mesh = bpy.data.meshes.new(name)
        verts, faces = [], []
        h_curt = 2.52
        for iz in range(nz + 1):
            vz = iz / nz
            z = vz * h_curt
            for ix in range(nx + 1):
                ux = ix / nx
                x = center_x - width / 2 + ux * width
                fold = math.sin(ux * math.pi * 13.0) * (0.062 + (1.0 - vz) * 0.035)
                sway = math.sin(vz * math.pi) * 0.024
                y = Y_BACK - 0.16 + fold + sway
                verts.append((x, y, z))
        for iz in range(nz):
            for ix in range(nx):
                a = iz * (nx + 1) + ix
                faces.append((a, a + 1, a + (nx + 1) + 1, a + (nx + 1)))
        mesh.from_pydata(verts, [], faces)
        obj = bpy.data.objects.new(name, mesh)
        obj.data.materials.append(mats["curtain"])
        set_smooth(obj)
        sol = obj.modifiers.new("Solidify", 'SOLIDIFY')
        sol.thickness = 0.008
        link_obj(obj)
        for g in range(8):
            gx = center_x - width / 2 + 0.09 + (g / 7.0) * (width - 0.18)
            add_cyl(f"{name}_Grom_{g}", 0.026, 0.026, 0.012, (gx, Y_BACK - 0.14, 2.51), rot=(math.pi / 2, 0, 0), segs=18, mat=mats["chrome"])

    build_curtain_panel("Curtain_Left", 1.50, -1.03)
    build_curtain_panel("Curtain_Right", 1.50, 0.48)

    # =========================================================================
    # 3. RIGHT WALL: TWO WARM GOLDEN CIRCULAR SCONCES + STYLED TUFTED SOFA
    # =========================================================================
    for idx, sy in enumerate((0.42, -1.16)):
        add_cyl(f"Sconce_Base_{idx}", 0.125, 0.125, 0.042, (W / 2 - 0.022, sy, 1.88), rot=(0, math.pi / 2, 0), segs=36, mat=mats["dark_metal"])
        add_cyl(f"Sconce_Glow_{idx}", 0.106, 0.106, 0.026, (W / 2 - 0.036, sy, 1.88), rot=(0, math.pi / 2, 0), segs=36, mat=mats["sconce_glow"])

    # Styled Beige Tufted Sectional Sofa (Organic Subsurf Cushions!)
    sofa_root = bpy.data.objects.new("Sofa_Root", None)
    sofa_root.location = (1.56, -0.66, 0.0)
    link_obj(sofa_root)

    add_box("Sofa_OakBase", (0.90, 2.86, 0.08), (0, 0, 0.12), mat=mats["oak"], bevel=0.008, parent=sofa_root)
    for lx in (-0.38, 0.38):
        for ly in (-1.36, 0.0, 1.36):
            add_cyl(f"Sofa_Leg_{lx:.1f}_{ly:.1f}", 0.014, 0.024, 0.10, (lx, ly, 0.05), mat=mats["dark_metal"], parent=sofa_root)

    for i in range(3):
        cy = -0.90 + i * 0.90
        add_soft_cushion(f"Sofa_Seat_{i}", (0.84, 0.88, 0.22), (-0.02, cy, 0.27), mat=mats["sofa"], puff=0.05, parent=sofa_root)
    add_soft_cushion("Sofa_BackFrame", (0.16, 2.86, 0.54), (0.37, 0, 0.43), mat=mats["sofa"], puff=0.02, parent=sofa_root)
    add_soft_cushion("Sofa_ArmWindow", (0.90, 0.17, 0.44), (0, 1.37, 0.39), mat=mats["sofa"], puff=0.04, parent=sofa_root)
    add_soft_cushion("Sofa_ArmFront", (0.90, 0.17, 0.44), (0, -1.37, 0.39), mat=mats["sofa"], puff=0.04, parent=sofa_root)

    for i in range(4):
        cy = -0.96 + i * 0.64
        add_soft_cushion(f"Sofa_BackCush_{i}", (0.19, 0.61, 0.42), (0.21, cy, 0.58), rot=(0, -0.14, 0), mat=mats["sofa"], puff=0.09, parent=sofa_root)
        for dy in (-0.14, 0.14):
            add_sphere(f"Sofa_Btn_{i}_{dy:.1f}", 0.015, (0.115, cy + dy, 0.58), scale=(0.45, 1, 1), mat=mats["sofa_btn"], parent=sofa_root)

    # Plump Subsurf Geometric Throw Pillows (exact cube pattern!)
    add_soft_cushion("Pillow_Geo_1", (0.13, 0.38, 0.38), (0.04, 0.84, 0.56), rot=(0.12, -0.24, -0.34), mat=mats["pillow_geo"], puff=0.14, uv_map=True, parent=sofa_root)
    add_soft_cushion("Pillow_Geo_2", (0.13, 0.38, 0.38), (0.04, -0.78, 0.56), rot=(-0.10, -0.22, 0.30), mat=mats["pillow_geo"], puff=0.14, uv_map=True, parent=sofa_root)

    # Neatly Folded Grey Throw Blanket over window armrest
    add_soft_cushion("Sofa_FoldedBlanket", (0.48, 0.24, 0.068), (-0.02, 1.37, 0.64), mat=mats["throw_grey"], puff=0.08, parent=sofa_root)
    add_soft_cushion("Sofa_BlanketDrop", (0.46, 0.055, 0.30), (-0.02, 1.47, 0.48), mat=mats["throw_grey"], puff=0.06, parent=sofa_root)

    # Black Leather Backpack neatly parked at front end
    add_soft_cushion("Backpack_Body", (0.18, 0.30, 0.42), (-0.16, -1.62, 0.21), rot=(0, 0.06, 0.22), mat=mats["matte_black"], puff=0.08, parent=sofa_root)
    add_soft_cushion("Backpack_Pocket", (0.05, 0.23, 0.23), (-0.25, -1.60, 0.15), rot=(0, 0.06, 0.22), mat=mats["dark_metal"], puff=0.08, parent=sofa_root)

    # =========================================================================
    # 4. HANGING EGG CHAIR (عش العصفور) WITH VIVID ELECTRIC BLUE LED STRIP!
    # =========================================================================
    egg_root = bpy.data.objects.new("EggChair_Root", None)
    egg_root.location = (1.02, 1.32, 0.0)
    egg_root.rotation_euler = (0, 0, math.radians(-46))  # opening angled cleanly toward desk & phone cam!
    link_obj(egg_root)

    base_pts = [(math.cos(a) * 0.47, math.sin(a) * 0.47, 0.022) for a in [i * math.tau / 48 for i in range(48)]]
    add_curve_tube("Egg_BaseRing", base_pts, radius=0.022, cyclic=True, mat=mats["dark_metal"], parent=egg_root)

    pole_pts = [
        (0.0, 0.45, 0.025),
        (0.0, 0.56, 0.62),
        (0.0, 0.48, 1.44),
        (0.0, 0.16, 1.88),
        (0.0, -0.04, 1.86),
    ]
    add_curve_tube("Egg_CStandPole", pole_pts, radius=0.024, cyclic=False, res=32, mat=mats["dark_metal"], parent=egg_root)
    add_cyl("Egg_Chain", 0.008, 0.008, 0.24, (0.0, -0.04, 1.74), mat=mats["chrome"], parent=egg_root)

    basket_root = bpy.data.objects.new("Egg_Basket", None)
    basket_root.location = (0.0, -0.04, 1.00)
    basket_root.parent = egg_root
    link_obj(basket_root)

    rim_pts = []
    for i in range(48):
        t = (i / 48.0) * math.tau
        rim_pts.append((math.sin(t) * (0.45 - 0.11 * math.cos(t)), -0.15 * math.cos(t * 0.5), math.cos(t) * 0.62))
    add_curve_tube("Egg_OuterRim", rim_pts, radius=0.017, cyclic=True, res=32, mat=mats["rattan_black"], parent=basket_root)

    # *** VIVID ELECTRIC BLUE LED STRIP WRAPPED ALL AROUND عش العصفور! ***
    led_pts = []
    for i in range(-19, 20):
        t = (i / 22.0) * math.pi * 0.90
        led_pts.append((math.sin(t) * (0.466 - 0.11 * math.cos(t)), -0.15 * math.cos(t * 0.5) - 0.015, math.cos(t) * 0.636))
    add_curve_tube("Egg_BlueLED_Strip", led_pts, radius=0.011, cyclic=False, res=36, bevel_res=8, mat=mats["egg_blue_led"], parent=basket_root)

    # Woven Black Rattan Basket Ribs & Hoops
    for idx, i in enumerate(range(-6, 7)):
        ang = i * 0.21
        pts = [(math.sin(th) * math.sin(ang) * 0.45, math.sin(th) * math.cos(ang) * 0.42, math.cos(th) * 0.60)
               for th in [(j / 16.0) * math.pi for j in range(17)]]
        add_curve_tube(f"Egg_Rib_{idx}", pts, radius=0.0075, cyclic=False, res=16, bevel_res=4, mat=mats["rattan_black"], parent=basket_root)

    for hi, hz in enumerate((-0.42, -0.28, -0.14, 0.0, 0.14, 0.28, 0.42)):
        rad = math.sqrt(max(0.05, 1.0 - (hz / 0.61) ** 2)) * 0.44
        hpts = [(math.sin(a) * rad, math.cos(a) * rad * 0.94, hz)
                for a in [-0.62 * math.pi + (s / 18.0) * (1.24 * math.pi) for s in range(19)]]
        add_curve_tube(f"Egg_Hoop_{hi}", hpts, radius=0.006, cyclic=False, res=16, bevel_res=4, mat=mats["rattan_black"], parent=basket_root)

    # Soft Plush Grey Cushions + Geometric Accent Pillow inside عش العصفور
    add_sphere("Egg_SeatCushion", 0.35, (0.0, 0.04, -0.34), scale=(1.05, 0.94, 0.50), mat=mats["egg_cushion"], parent=basket_root)
    add_sphere("Egg_BackCushion", 0.29, (0.0, 0.24, -0.05), scale=(1.02, 0.44, 1.08), mat=mats["egg_cushion"], parent=basket_root)
    add_soft_cushion("Egg_AccentPillow", (0.28, 0.11, 0.28), (-0.08, 0.11, -0.13), rot=(0.2, 0.14, -0.32), mat=mats["pillow_geo"], puff=0.14, uv_map=True, parent=basket_root)

    # =========================================================================
    # 5. WHITE-LEAVED DECORATIVE ARTIFICIAL TREE + CORNER BLUE RGB BAR
    # =========================================================================
    tree_root = bpy.data.objects.new("WhiteTree_Root", None)
    tree_root.location = (1.68, 1.78, 0.0)  # Positioned cleanly visible beside عش العصفور & sofa!
    link_obj(tree_root)

    add_cyl("Tree_Pot", 0.11, 0.155, 0.28, (0, 0, 0.14), mat=mats["matte_black"], parent=tree_root)
    add_cyl("Tree_Soil", 0.145, 0.145, 0.02, (0, 0, 0.265), mat=mats["rattan_black"], parent=tree_root)

    rng = random.Random(77)
    stems = [
        [(0, 0, 0.25), (-0.04, 0.02, 0.98), (0.02, -0.03, 1.74)],
        [(0, 0, 0.25), (-0.14, -0.10, 0.90), (-0.25, -0.18, 1.54)],
        [(0, 0, 0.25), (0.11, -0.10, 0.86), (0.20, -0.18, 1.56)],
        [(0, 0, 0.25), (-0.12, 0.10, 0.76), (-0.22, 0.15, 1.32)],
        [(0, 0, 0.25), (0.11, 0.08, 0.80), (0.18, 0.14, 1.38)],
    ]
    leaf_bm = bmesh.new()
    for si, pts in enumerate(stems):
        add_curve_tube(f"Tree_Stem_{si}", pts, radius=0.011, res=14, mat=mats["door_wood"], parent=tree_root)
        p0, p1, p2 = [Vector(p) for p in pts]
        for _ in range(84):
            t = 0.26 + rng.random() * 0.74
            pos = ((1 - t) ** 2) * p0 + 2 * (1 - t) * t * p1 + (t ** 2) * p2
            pos += Vector(((rng.random() - 0.5) * 0.34, (rng.random() - 0.5) * 0.34, (rng.random() - 0.5) * 0.28))
            rot_m = Euler((rng.uniform(-1.1, 1.1), rng.uniform(-1.1, 1.1), rng.uniform(0, math.tau))).to_matrix().to_4x4()
            sc = 0.85 + rng.random() * 0.62
            l_verts = [
                Vector((0.0, 0.0, 0.0)),
                Vector((-0.032 * sc, 0.046 * sc, 0.008 * sc)),
                Vector((0.0, 0.105 * sc, -0.004 * sc)),
                Vector((0.032 * sc, 0.046 * sc, 0.008 * sc)),
            ]
            leaf_bm.faces.new([leaf_bm.verts.new(pos + (rot_m @ v)) for v in l_verts])

    leaf_mesh = bpy.data.meshes.new("Tree_WhiteLeaves")
    leaf_bm.to_mesh(leaf_mesh)
    leaf_bm.free()
    leaf_obj = bpy.data.objects.new("Tree_WhiteLeaves", leaf_mesh)
    leaf_obj.data.materials.append(mats["white_leaf"])
    set_smooth(leaf_obj)
    leaf_obj.parent = tree_root
    link_obj(leaf_obj)

    add_cyl("RGB_Bar_Base", 0.09, 0.09, 0.024, (1.86, 2.08, 0.012), mat=mats["dark_metal"])
    add_cyl("RGB_Bar_Tube", 0.014, 0.014, 1.38, (1.86, 2.08, 0.70), mat=mats["egg_blue_led"])

    # =========================================================================
    # 6. REDESIGNED DESK CENTERED ON PROTRUDING COLUMN + DUAL LAPTOPS + PHONE MOUNT!
    # =========================================================================
    desk_root = bpy.data.objects.new("Desk_Root", None)
    desk_root.location = (-1.48, COL_Y, 0.0)
    link_obj(desk_root)

    add_box("Desk_Top", (0.62, 1.24, 0.028), (0, 0, 0.726), mat=mats["desk_white"], bevel=0.008, segs=3, parent=desk_root)
    for lx, ly, rx, ry in [(-0.23, -0.52, -0.09, -0.08), (0.23, -0.52, -0.09, 0.08),
                           (-0.23, 0.52, 0.09, -0.08), (0.23, 0.52, 0.09, 0.08)]:
        add_cyl(f"Desk_Leg_{lx:.2f}_{ly:.2f}", 0.015, 0.023, 0.735, (lx, ly, 0.362), rot=(rx, ry, 0), mat=mats["oak"], parent=desk_root)

    add_box("Desk_BiasLED", (0.012, 1.04, 0.016), (-0.305, 0, 0.742), mat=mats["bias_led"], parent=desk_root)
    add_box("Desk_CableTray", (0.12, 0.84, 0.06), (-0.21, 0, 0.66), mat=mats["dark_metal"], bevel=0.004, parent=desk_root)
    add_box_uv("Desk_Mat", (0.38, 0.86, 0.004), (0.07, 0.02, 0.742), mat=mats["desk_mat"], bevel=0.001, parent=desk_root)

    add_box("Footrest_Board", (0.27, 0.42, 0.024), (-0.04, -0.05, 0.14), rot=(0, 0.22, 0), mat=mats["oak"], bevel=0.004, parent=desk_root)
    for dy in (-0.19, 0.19):
        add_box(f"Footrest_Side_{dy:.2f}", (0.28, 0.025, 0.22), (-0.04, -0.05 + dy, 0.11), mat=mats["oak"], bevel=0.003, parent=desk_root)
    add_cyl("Trash_Bin", 0.085, 0.112, 0.26, (-0.06, 0.49, 0.13), mat=mats["matte_black"], parent=desk_root)

    # 27" External Monitor on VESA Arm
    add_box("Mon_ArmClamp", (0.07, 0.08, 0.09), (-0.28, 0.24, 0.745), mat=mats["dark_metal"], bevel=0.004, parent=desk_root)
    add_cyl("Mon_ArmPole", 0.018, 0.018, 0.45, (-0.26, 0.24, 0.96), mat=mats["dark_metal"], parent=desk_root)
    add_box("Mon_ArmLink", (0.042, 0.28, 0.042), (-0.22, 0.12, 1.16), mat=mats["dark_metal"], bevel=0.006, parent=desk_root)
    add_box("Mon_Bezel", (0.022, 0.625, 0.365), (-0.18, 0.0, 1.17), mat=mats["matte_black"], bevel=0.004, parent=desk_root)
    add_uv_plane("Mon_Screen", 0.60, 0.34, (-0.168, 0.0, 1.17), rot=(math.pi / 2, 0, math.pi / 2), mat=mats["monitor_scr"], parent=desk_root)

    # *** BEST PHONE FILMING MOUNT: CENTERED DIRECTLY ABOVE THE 27" MONITOR ***
    add_cyl("Phone_ClampPole", 0.010, 0.010, 0.72, (-0.24, -0.02, 1.09), mat=mats["dark_metal"], parent=desk_root)
    add_cyl("Phone_Boom", 0.008, 0.008, 0.14, (-0.17, -0.02, 1.44), rot=(0, math.pi / 2, 0), mat=mats["dark_metal"], parent=desk_root)
    add_cyl("Phone_GoldCollar", 0.015, 0.015, 0.024, (-0.13, -0.02, 1.44), rot=(0, math.pi / 2, 0), mat=mats["gold"], parent=desk_root)
    phone_root = bpy.data.objects.new("Phone_FilmingMount", None)
    phone_root.location = (-0.10, -0.02, 1.44)
    phone_root.rotation_euler = (0, math.radians(6.0), 0)
    phone_root.parent = desk_root
    link_obj(phone_root)
    add_box("Phone_Chassis", (0.010, 0.158, 0.078), (0, 0, 0), mat=mats["space_black"], bevel=0.0025, parent=phone_root)
    add_uv_plane("Phone_RecDisplay", 0.148, 0.070, (0.0056, 0, 0), rot=(math.pi / 2, 0, math.pi / 2), mat=mats["phone_scr"], parent=phone_root)
    add_box("Phone_CamIsland", (0.004, 0.032, 0.032), (-0.006, 0.052, 0.018), mat=mats["matte_black"], bevel=0.001, parent=phone_root)

    # Dual Laptops (Centered Dark MacBook + Left Silver Laptop on Angled Aluminum Stand!)
    def add_laptop(name, body_mat, screen_mat, loc, rot_z=0.0, tilt_y=0.0, width_y=0.31, depth_x=0.22):
        lp = bpy.data.objects.new(name, None)
        lp.location = loc
        lp.rotation_euler = (0, tilt_y, rot_z)
        lp.parent = desk_root
        link_obj(lp)
        add_box(name + "_Base", (depth_x, width_y, 0.013), (0, 0, 0.0065), mat=body_mat, bevel=0.0025, parent=lp)
        add_box(name + "_Keyboard", (depth_x * 0.48, width_y * 0.86, 0.003), (-0.015, 0, 0.0135), mat=mats["matte_black"], parent=lp)
        add_box(name + "_Trackpad", (depth_x * 0.28, width_y * 0.34, 0.002), (0.062, 0, 0.0135), mat=mats["dark_metal"], parent=lp)
        lid = bpy.data.objects.new(name + "_Lid", None)
        lid.location = (-depth_x / 2 + 0.008, 0, 0.012)
        lid.rotation_euler = (0, math.radians(-18), 0)
        lid.parent = lp
        link_obj(lid)
        add_box(name + "_LidBack", (0.007, width_y, depth_x * 0.96), (0, 0, depth_x * 0.48), mat=body_mat, bevel=0.0018, parent=lid)
        add_uv_plane(name + "_Display", width_y * 0.94, depth_x * 0.88, (0.0042, 0, depth_x * 0.48), rot=(math.pi / 2, 0, math.pi / 2), mat=screen_mat, parent=lid)
        return lp

    add_laptop("MacBook_Main", mats["space_black"], mats["mac_scr"], (0.06, 0.0, 0.744), width_y=0.31, depth_x=0.22)

    stand_root = bpy.data.objects.new("LaptopStand_Root", None)
    stand_root.location = (-0.02, -0.41, 0.742)
    stand_root.rotation_euler = (0, 0, math.radians(24))
    stand_root.parent = desk_root
    link_obj(stand_root)
    add_box("Stand_Base", (0.21, 0.23, 0.007), (0, 0, 0.0035), mat=mats["silver_alum"], bevel=0.002, parent=stand_root)
    add_box("Stand_Pillar", (0.018, 0.16, 0.095), (-0.02, 0, 0.048), rot=(0, -0.24, 0), mat=mats["silver_alum"], bevel=0.003, parent=stand_root)
    add_box("Stand_Plate", (0.22, 0.25, 0.007), (0, 0, 0.092), rot=(0, 0.20, 0), mat=mats["silver_alum"], bevel=0.002, parent=stand_root)
    add_laptop("Laptop_Secondary", mats["silver_alum"], mats["lap_left_scr"], (-0.02, -0.41, 0.840), rot_z=math.radians(24), tilt_y=0.20, width_y=0.34, depth_x=0.24)

    # Back-Right Articulated Boom Mic (Gold & Black Condenser!)
    mic_base = Vector((-0.24, 0.56, 0.745))
    add_box("Mic_Clamp", (0.055, 0.055, 0.085), mic_base, mat=mats["dark_metal"], bevel=0.004, parent=desk_root)
    add_curve_tube("Mic_BoomTube", [mic_base, (-0.18, 0.48, 1.06), (0.02, 0.30, 0.96), (0.22, 0.22, 0.92)], radius=0.009, res=12, mat=mats["dark_metal"], parent=desk_root)
    add_cyl("Mic_Body", 0.020, 0.022, 0.10, (0.23, 0.22, 0.90), rot=(0, 0.22, 0), mat=mats["matte_black"], parent=desk_root)
    add_cyl("Mic_GoldGrille", 0.022, 0.023, 0.065, (0.245, 0.22, 0.975), rot=(0, 0.22, 0), mat=mats["gold"], parent=desk_root)

    # Small Desk Props
    add_sphere("Desk_Mouse", 0.032, (0.11, 0.26, 0.758), scale=(1.45, 0.92, 0.65), mat=mats["matte_black"], parent=desk_root)
    add_cyl("Desk_Speaker", 0.036, 0.034, 0.085, (-0.15, -0.20, 0.785), mat=mats["matte_black"], parent=desk_root)
    add_box("Desk_Gamepad", (0.075, 0.135, 0.026), (-0.15, -0.05, 0.758), rot=(0, 0, -0.15), mat=mats["matte_black"], bevel=0.007, parent=desk_root)
    add_box("Desk_Notebook", (0.11, 0.145, 0.015), (0.16, -0.22, 0.751), rot=(0, 0, -0.10), mat=mats["notebook"], bevel=0.003, parent=desk_root)
    add_box("Desk_AirPods", (0.044, 0.056, 0.022), (0.18, -0.32, 0.754), mat=mats["trim"], bevel=0.006, parent=desk_root)
    add_sphere("Desk_NightOrb", 0.036, (-0.14, 0.20, 0.778), mat=mats["night_orb"], parent=desk_root)
    add_cyl("Tea_Glass", 0.031, 0.035, 0.084, (0.06, 0.44, 0.785), mat=mats["glass"], parent=desk_root)
    add_cyl("Tea_Liquid", 0.028, 0.030, 0.048, (0.06, 0.44, 0.768), mat=mats["tea"], parent=desk_root)

    # =========================================================================
    # 7. FRONT-LEFT ALCOVE: SIDE TABLE (COFFEE & CABLE BOX) + 45° SQUARE RING LIGHT!
    # =========================================================================
    st_root = bpy.data.objects.new("SideTable_Alcove", None)
    st_root.location = (-1.82, -1.25, 0.0)
    link_obj(st_root)
    add_box("ST_TopGlass", (0.42, 0.56, 0.018), (0, 0, 0.56), mat=mats["dark_glass"], bevel=0.004, parent=st_root)
    add_box("ST_LowerShelf", (0.38, 0.52, 0.016), (0, 0, 0.18), mat=mats["matte_black"], bevel=0.003, parent=st_root)
    for lx in (-0.18, 0.18):
        for ly in (-0.25, 0.25):
            add_cyl(f"ST_Leg_{lx:.1f}_{ly:.1f}", 0.011, 0.011, 0.56, (lx, ly, 0.28), mat=mats["dark_metal"], parent=st_root)

    add_box("CableBox_Body", (0.14, 0.28, 0.12), (-0.09, 0.11, 0.63), mat=mats["matte_black"], bevel=0.008, parent=st_root)
    add_box("CableBox_OakLid", (0.146, 0.286, 0.012), (-0.09, 0.11, 0.695), mat=mats["oak"], bevel=0.003, parent=st_root)
    # Clean tucked cable trunk routed straight behind column corner into back of cable box!
    add_curve_tube("Clean_CableSleeve", [(-1.74, -0.78, 0.65), (-1.86, -0.89, 0.65), (-1.94, -1.04, 0.65), (-2.02, -0.96, 0.89)],
                   radius=0.007, res=16, mat=mats["dark_metal"])

    add_cyl("Kettle_Base", 0.080, 0.075, 0.03, (0.04, -0.14, 0.585), mat=mats["matte_black"], parent=st_root)
    add_cyl("Kettle_Glass", 0.074, 0.068, 0.18, (0.04, -0.14, 0.69), mat=mats["glass"], parent=st_root)
    add_cyl("Kettle_Lid", 0.070, 0.070, 0.026, (0.04, -0.14, 0.79), mat=mats["matte_black"], parent=st_root)
    add_cyl("Coffee_Mug", 0.034, 0.037, 0.090, (0.10, 0.04, 0.615), mat=mats["trim"], parent=st_root)

    # Square LED Ring Light on Floor Tripod (45° Rembrandt Studio Key Light!)
    ring_root = bpy.data.objects.new("RingLight_Root", None)
    ring_root.location = (-1.34, -1.32, 0.0)
    ring_root.rotation_euler = (0, 0, math.radians(60))
    link_obj(ring_root)

    for i in range(3):
        a = i * math.tau / 3.0
        add_cyl(f"Tripod_Leg_{i}", 0.008, 0.010, 0.58, (math.cos(a) * 0.16, math.sin(a) * 0.16, 0.22),
                rot=(math.sin(a) * 0.55, -math.cos(a) * 0.55, 0), mat=mats["dark_metal"], parent=ring_root)
    add_cyl("Tripod_Pole", 0.014, 0.011, 1.48, (0, 0, 0.84), mat=mats["dark_metal"], parent=ring_root)

    ring_head = bpy.data.objects.new("RingLight_Head", None)
    ring_head.location = (0, 0, 1.66)
    ring_head.rotation_euler = (0, math.radians(15), 0)
    ring_head.parent = ring_root
    link_obj(ring_head)

    rw, rh, th = 0.36, 0.31, 0.038
    for tag, x_off, mat_use, w_bar in [("Back", -0.010, mats["dark_metal"], 0.022), ("Glow", 0.008, mats["ring_glow"], 0.014)]:
        add_box(f"Ring_{tag}_T", (w_bar, rw, th), (x_off, 0, rh / 2), mat=mat_use, bevel=0.004, parent=ring_head)
        add_box(f"Ring_{tag}_B", (w_bar, rw, th), (x_off, 0, -rh / 2), mat=mat_use, bevel=0.004, parent=ring_head)
        add_box(f"Ring_{tag}_L", (w_bar, th, rh), (x_off, -rw / 2 + th / 2, 0), mat=mat_use, bevel=0.004, parent=ring_head)
        add_box(f"Ring_{tag}_R", (w_bar, th, rh), (x_off, rw / 2 - th / 2, 0), mat=mat_use, bevel=0.004, parent=ring_head)
    add_box("Ring_CenterBar", (0.014, rw - 0.06, 0.022), (0, 0, 0), mat=mats["dark_metal"], bevel=0.003, parent=ring_head)

    # Standing Pedestal Fan parked cleanly forward
    fan_root = bpy.data.objects.new("StandingFan_Root", None)
    fan_root.location = (-1.78, -1.98, 0.0)
    fan_root.rotation_euler = (0, 0, math.radians(38))
    link_obj(fan_root)
    add_curve_tube("Fan_Base", [(math.cos(a) * 0.22, math.sin(a) * 0.22, 0.018) for a in [i * math.tau / 28 for i in range(28)]], radius=0.016, cyclic=True, mat=mats["dark_metal"], parent=fan_root)
    add_cyl("Fan_Pole", 0.016, 0.014, 1.18, (0, 0, 0.60), mat=mats["dark_metal"], parent=fan_root)
    add_curve_tube("Fan_Cage", [(0.0, math.cos(a) * 0.23, 1.24 + math.sin(a) * 0.23) for a in [i * math.tau / 32 for i in range(32)]], radius=0.009, cyclic=True, mat=mats["dark_metal"], parent=fan_root)
    add_cyl("Fan_Hub", 0.045, 0.045, 0.065, (0, 0, 1.24), rot=(0, math.pi / 2, 0), mat=mats["dark_metal"], parent=fan_root)

    # =========================================================================
    # 8. ERGONOMIC BLACK MESH OFFICE CHAIR (CLEAN SMOOTH SUBSURF PROFILE!)
    # =========================================================================
    chair_root = bpy.data.objects.new("OfficeChair_Root", None)
    chair_root.location = (-0.74, -0.25, 0.0)
    chair_root.rotation_euler = (0, 0, math.radians(-10))
    link_obj(chair_root)

    for i in range(5):
        a = i * math.tau / 5.0
        add_box(f"Chair_Star_{i}", (0.30, 0.028, 0.022), (math.cos(a) * 0.15, math.sin(a) * 0.15, 0.065), rot=(0, 0, a), mat=mats["chrome"], bevel=0.004, parent=chair_root)
        add_cyl(f"Chair_Wheel_{i}", 0.025, 0.025, 0.026, (math.cos(a) * 0.29, math.sin(a) * 0.29, 0.025), rot=(math.pi / 2, 0, a), mat=mats["matte_black"], parent=chair_root)
    add_cyl("Chair_GasLift", 0.030, 0.025, 0.38, (0, 0, 0.25), mat=mats["chrome"], parent=chair_root)
    add_soft_cushion("Chair_Seat", (0.48, 0.48, 0.078), (0, 0, 0.46), mat=mats["chair_mesh"], puff=0.08, parent=chair_root)
    # Sleek curved ergonomic backrest + lumbar frame + smooth curved headrest!
    add_soft_cushion("Chair_Back", (0.038, 0.44, 0.54), (0.22, 0, 0.76), rot=(0, 0.14, 0), mat=mats["chair_mesh"], puff=0.06, parent=chair_root)
    add_box("Chair_HeadPost", (0.024, 0.052, 0.14), (0.28, 0, 1.06), mat=mats["dark_metal"], bevel=0.004, parent=chair_root)
    add_soft_cushion("Chair_Headrest", (0.065, 0.28, 0.13), (0.25, 0, 1.15), mat=mats["chair_mesh"], puff=0.10, parent=chair_root)
    for ay in (-0.26, 0.26):
        add_box(f"Chair_ArmPost_{ay:.2f}", (0.03, 0.03, 0.21), (0.02, ay, 0.57), mat=mats["dark_metal"], bevel=0.004, parent=chair_root)
        add_soft_cushion(f"Chair_ArmPad_{ay:.2f}", (0.27, 0.078, 0.030), (-0.02, ay, 0.68), mat=mats["matte_black"], puff=0.06, parent=chair_root)

    # =========================================================================
    # 9. MOODY CINEMATIC STUDIO LIGHTING (WARM GOLD × VIVID ELECTRIC BLUE!)
    # =========================================================================
    def add_light(name, ltype, loc, color, energy, size=0.25, rot=(0, 0, 0), size_y=None, spread_deg=None):
        ldata = bpy.data.lights.new(name=name, type=ltype)
        ldata.color = color
        ldata.energy = energy
        if ltype == 'AREA':
            ldata.shape = 'RECTANGLE' if size_y else 'SQUARE'
            ldata.size = size
            if size_y:
                ldata.size_y = size_y
            if spread_deg is not None:
                ldata.spread = math.radians(spread_deg)
        elif ltype == 'POINT':
            ldata.shadow_soft_size = size
        lobj = bpy.data.objects.new(name, ldata)
        lobj.location = loc
        lobj.rotation_euler = rot
        return link_obj(lobj)

    def aim_at(obj, target_pt):
        direction = Vector(target_pt) - obj.location
        obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()

    # 1. Square Ring Key Light (Narrowed 78-deg spread so it sculpts Desk & Creator without washing out background!)
    key_light = add_light("Light_RingKey", 'AREA', (-1.28, -1.24, 1.66), (1.0, 0.93, 0.84), energy=28.0, size=0.38, spread_deg=78)
    aim_at(key_light, (-0.82, -0.25, 1.05))

    # 2. Two Warm Golden Circular Wall Sconces (Rich 2400K amber halos grazing the sofa wall!)
    for i, sy in enumerate((0.42, -1.16)):
        add_light(f"Light_Sconce_{i}", 'POINT', (1.92, sy, 1.88), (1.0, 0.48, 0.10), energy=22.0, size=0.10)

    # 3. VIVID ELECTRIC BLUE LED AROUND عش العصفور + WHITE TREE + SHIMMERING CURTAINS!
    add_light("Light_EggBlueCore", 'POINT', (0.98, 1.24, 1.18), (0.02, 0.16, 1.0), energy=40.0, size=0.22)
    add_light("Light_CornerBlueRGB", 'POINT', (1.66, 1.84, 1.05), (0.04, 0.10, 1.0), energy=38.0, size=0.24)
    # Full-height feathered royal-blue curtain wash (zero sharp horizontal edge!)
    curt_wash = add_light("Light_CurtainWash", 'AREA', (-0.30, 1.35, 1.38), (0.04, 0.14, 1.0), energy=26.0, size=2.4, size_y=1.8)
    aim_at(curt_wash, (-0.30, 2.20, 1.35))

    # 4. Subtle Column Bias Backlight Behind Monitor (Cool Violet-Blue Architectural Accent!)
    bias_l = add_light("Light_ColumnBias", 'AREA', (-1.75, -0.25, 1.05), (0.16, 0.28, 1.0), energy=9.5, size=0.95, size_y=0.14, spread_deg=110)
    aim_at(bias_l, (-1.85, -0.25, 1.15))

    # 5. Ultra-Subtle Ambient Floor/Ceiling Fill (keeps dark shadows readable without flattening mood!)
    add_light("Light_CeilingSoftFill", 'AREA', (0.0, -0.1, 2.86), (0.72, 0.78, 1.0), energy=4.5, size=2.6, size_y=2.6)

    # =========================================================================
    # 10. CAMERAS & VERIFICATION STILLS
    # =========================================================================
    def add_camera(name, loc, target, lens=24.0, fstop=None, focus_dist=None):
        cdata = bpy.data.cameras.new(name)
        cdata.lens = lens
        cdata.clip_start = 0.05
        if fstop and focus_dist:
            cdata.dof.use_dof = True
            cdata.dof.aperture_fstop = fstop
            cdata.dof.focus_distance = focus_dist
        cobj = bpy.data.objects.new(name, cdata)
        cobj.location = loc
        aim_at(cobj, target)
        return link_obj(cobj)

    cam_hero = add_camera("Cam_Hero_Overview", (0.76, -2.08, 1.68), (-0.18, 0.35, 0.94), lens=22.0)
    cam_desk = add_camera("Cam_Desk_Phone", (0.02, -1.56, 1.40), (-1.50, -0.26, 1.06), lens=30.0, fstop=2.8, focus_dist=1.85)
    # Exact Phone Filming POV from directly above the 27" monitor!
    cam_phone = add_camera("Cam_Phone_POV", (-1.52, -0.27, 1.44), (1.35, 0.22, 1.04), lens=24.0, fstop=2.2, focus_dist=1.45)

    scene.camera = cam_hero
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print("Saved v2 photorealistic scene to:", BLEND_PATH)

    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.cycles.samples = 48
    for cname, cam in [("01_hero_overview.png", cam_hero), ("02_desk_phone_mount.png", cam_desk), ("03_phone_filming_pov.png", cam_phone)]:
        scene.camera = cam
        scene.render.filepath = os.path.join(STILL_DIR, cname)
        bpy.ops.render.render(write_still=True)
        print("Rendered v2 still:", scene.render.filepath)


if __name__ == "__main__":
    build_scene()
