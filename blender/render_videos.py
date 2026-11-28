#!/usr/bin/env python3
"""
Render 2 Photorealistic Cinematic Cycles OptiX Videos from studio_room_redesign.blend
Usage:
  blender -b /var/www/html/motion-graphic/blender-room-redesign/studio_room_redesign.blend \
    --python /var/www/html/motion-graphic/blender-room-redesign/render_videos.py -- 1
  (pass 1 for Video 1, 2 for Video 2)
"""
import math
import os
import subprocess
import sys
import time
import bpy
from mathutils import Vector

BASE_DIR = "/var/www/html/motion-graphic/blender-room-redesign"
FRAMES_BASE = os.path.join(BASE_DIR, "frames")
VIDEOS_DIR = os.path.join(BASE_DIR, "videos")
os.makedirs(VIDEOS_DIR, exist_ok=True)


def smoothstep(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def smootherstep(t):
    t = max(0.0, min(1.0, t))
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0)


def catmull_rom(pts, u):
    """Smooth C1 Catmull-Rom spline evaluation across a list of Vector points for u in [0, 1]."""
    n = len(pts) - 1
    if u <= 0.0:
        return pts[0].copy()
    if u >= 1.0:
        return pts[-1].copy()
    scaled = u * n
    i = min(int(scaled), n - 1)
    t = scaled - i

    p0 = pts[max(0, i - 1)]
    p1 = pts[i]
    p2 = pts[min(n, i + 1)]
    p3 = pts[min(n, i + 2)]

    t2 = t * t
    t3 = t2 * t
    return 0.5 * (
        (2.0 * p1)
        + (-p0 + p2) * t
        + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
        + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
    )


def aim_camera(cam_obj, target_vec):
    direction = target_vec - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def configure_fast_cinematic_cycles(scene, res_x=1280, res_y=720, samples=32):
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.refresh_devices()
    for dev in prefs.devices:
        dev.use = (dev.type == 'OPTIX')

    scene.cycles.device = 'GPU'
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.032
    scene.cycles.use_denoising = True
    scene.cycles.denoiser = 'OPTIX'
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.cycles.transmission_bounces = 5
    scene.cycles.transparent_max_bounces = 6
    scene.cycles.sample_clamp_direct = 10.0
    scene.cycles.sample_clamp_indirect = 4.0
    scene.cycles.use_animated_seed = True

    scene.render.use_persistent_data = True
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.fps = 24
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.image_settings.compression = 15


def encode_mp4(frames_dir, out_mp4, fps=24):
    cmd = [
        "ffmpeg", "-y",
        "-framerate", str(fps),
        "-i", os.path.join(frames_dir, "frame_%04d.png"),
        "-c:v", "libx264",
        "-profile:v", "high",
        "-crf", "16",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        out_mp4,
    ]
    subprocess.run(cmd, check=True)
    print(f"ENCODED MP4: {out_mp4}", flush=True)


def render_video_1(scene):
    """
    Video 1 (7.0s @ 24fps = 168 frames):
    Sweeping Cinematic Room Redesign Tour:
    Starts wide on warm sconces + styled sofa + glowing blue-LED عش العصفور & white tree,
    glides across the glossy checkered tiles & blue-washed pleated curtains,
    and arcs smoothly onto the redesigned desk centered on the protruding column + Top-of-Monitor Phone!
    """
    frames_dir = os.path.join(FRAMES_BASE, "video1")
    os.makedirs(frames_dir, exist_ok=True)
    out_mp4 = os.path.join(VIDEOS_DIR, "01_Cinematic_Room_Redesign_Tour.mp4")

    cdata = bpy.data.cameras.new("Cam_Cine_Tour")
    cdata.lens = 23.0
    cdata.clip_start = 0.05
    cdata.dof.use_dof = True
    cdata.dof.aperture_fstop = 3.2
    cam = bpy.data.objects.new("Cam_Cine_Tour", cdata)
    scene.collection.objects.link(cam)
    scene.camera = cam

    pos_pts = [
        Vector((0.10, -2.05, 1.56)),   # Start: front-center showcasing warm sconces + sofa + blue egg chair!
        Vector((0.88, -1.92, 1.66)),   # Wide right-side hero overview showing full redesigned layout!
        Vector((0.68, -1.18, 1.54)),   # Gliding smoothly into the room past sofa & marbled rug
        Vector((0.18, -1.58, 1.44)),   # Arcing cleanly toward the desk & protruding column
        Vector((-0.12, -1.48, 1.38)),  # Final push onto dual laptops, 27" monitor & Top-of-Monitor Phone!
    ]
    tgt_pts = [
        Vector((0.92, 0.72, 1.06)),    # Looking at glowing blue عش العصفور + white tree + warm sconces
        Vector((0.10, 0.55, 0.98)),    # Taking in the full curtain + egg chair + desk balance
        Vector((-0.55, 0.12, 0.98)),   # Rotating smoothly onto desk & chair
        Vector((-1.38, -0.24, 1.04)),  # Focusing on the centered desk on protruding column
        Vector((-1.54, -0.26, 1.14)),  # Settling crisp on monitor + Top-of-Monitor Phone mount!
    ]

    total = 168
    t0 = time.time()
    for f in range(1, total + 1):
        u = smootherstep((f - 1) / (total - 1))
        cam.location = catmull_rom(pos_pts, u)
        tgt = catmull_rom(tgt_pts, u)
        aim_camera(cam, tgt)
        cdata.lens = 22.0 + u * 7.5  # subtle cinema zoom 22mm -> 29.5mm as it lands on the desk!
        cdata.dof.focus_distance = (tgt - cam.location).length

        scene.frame_set(f)
        scene.render.filepath = os.path.join(frames_dir, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        if f % 24 == 0 or f == 1 or f == total:
            dt = time.time() - t0
            print(f"[Video 1] Frame {f}/{total} ({dt:.1f}s elapsed, {dt/f:.2f}s/frame)", flush=True)

    encode_mp4(frames_dir, out_mp4, fps=24)


def render_video_2(scene):
    """
    Video 2 (7.0s @ 24fps = 168 frames):
    Act 1 (Frames 1-88): Sleek MKBHD-Style Desk Setup Macro Slider — sweeps past left alcove coffee/cable box,
      angled aluminum laptop stand, centered MacBook, 27" monitor, gold mic, rising heroically onto the
      Top-of-Monitor Smartphone Filming Mount!
    Act 2 (Frames 89-168): Clean Cinematic Cut into the EXACT Phone Filming POV Shot — slow 24mm f/2.0
      cinema push-in revealing the exact YouTube/Reels background: ergonomic chair, vivid blue LED around
      عش العصفور + white tree + shimmering curtains + styled beige sofa & both warm golden wall sconces!
    """
    frames_dir = os.path.join(FRAMES_BASE, "video2")
    os.makedirs(frames_dir, exist_ok=True)
    out_mp4 = os.path.join(VIDEOS_DIR, "02_Phone_Filming_POV_and_Desk_Showcase.mp4")

    cdata = bpy.data.cameras.new("Cam_Desk_Phone_Cine")
    cdata.clip_start = 0.05
    cdata.dof.use_dof = True
    cam = bpy.data.objects.new("Cam_Desk_Phone_Cine", cdata)
    scene.collection.objects.link(cam)
    scene.camera = cam

    act1_pos = [
        Vector((-0.68, -1.42, 1.12)),  # Start low-left: sees alcove cable box, ring light, angled silver laptop
        Vector((-0.82, -0.72, 1.18)),  # Gliding right along desk edge past left laptop stand & MacBook
        Vector((-0.84, 0.16, 1.28)),   # Sweeping across gold condenser mic & 27" monitor (clear of chair!)
        Vector((-0.96, -0.22, 1.46)),  # Hero push onto the Top-of-Monitor Smartphone Filming Mount!
    ]
    act1_tgt = [
        Vector((-1.54, -0.78, 0.90)),  # Left laptop stand & hidden alcove
        Vector((-1.54, -0.28, 1.04)),  # Monitor & centered MacBook on protruding column
        Vector((-1.52, -0.18, 1.16)),  # Monitor & boom mic
        Vector((-1.58, -0.27, 1.42)),  # Exact focus on the Phone Mount above the monitor!
    ]

    act1_frames = 88
    total = 168
    t0 = time.time()
    for f in range(1, total + 1):
        if f <= act1_frames:
            u = smootherstep((f - 1) / (act1_frames - 1))
            cam.location = catmull_rom(act1_pos, u)
            tgt = catmull_rom(act1_tgt, u)
            aim_camera(cam, tgt)
            cdata.lens = 29.0 + u * 9.0  # 29mm -> 38mm sleek hero push onto the phone!
            cdata.dof.aperture_fstop = 2.6
            cdata.dof.focus_distance = (tgt - cam.location).length
        else:
            # Act 2: Exact Phone Filming POV from directly above the 27" monitor!
            u2 = smootherstep((f - act1_frames - 1) / (total - act1_frames - 1))
            start_p = Vector((-1.50, -0.27, 1.44))
            end_p = Vector((-1.26, -0.18, 1.42))  # gentle dreamy cinema dolly-in!
            start_t = Vector((1.35, 0.28, 1.05))
            end_t = Vector((1.42, 0.12, 1.04))
            cam.location = start_p.lerp(end_p, u2)
            tgt = start_t.lerp(end_t, u2)
            aim_camera(cam, tgt)
            cdata.lens = 24.0 + u2 * 2.5
            cdata.dof.aperture_fstop = 2.2
            cdata.dof.focus_distance = 1.55

        scene.frame_set(f)
        scene.render.filepath = os.path.join(frames_dir, f"frame_{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        if f % 24 == 0 or f == 1 or f == act1_frames + 1 or f == total:
            dt = time.time() - t0
            print(f"[Video 2] Frame {f}/{total} ({dt:.1f}s elapsed, {dt/f:.2f}s/frame)", flush=True)

    encode_mp4(frames_dir, out_mp4, fps=24)


def main():
    argv = sys.argv
    which = argv[argv.index("--") + 1] if "--" in argv else "1"
    scene = bpy.context.scene
    configure_fast_cinematic_cycles(scene, res_x=1280, res_y=720, samples=32)

    if which == "1":
        render_video_1(scene)
    elif which == "2":
        render_video_2(scene)
    else:
        render_video_1(scene)
        render_video_2(scene)


if __name__ == "__main__":
    main()
