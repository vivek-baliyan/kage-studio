# Procedural product shot: ceramic cup on a saucer. Everything built in code.
# Render: Blender --background --python scene.py -- <outdir> [frame_start frame_end] [samples] [res]
import bpy, bmesh, math, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else '/tmp/claude/frames'
F0 = int(argv[1]) if len(argv) > 1 else 1
F1 = int(argv[2]) if len(argv) > 2 else 240
SAMPLES = int(argv[3]) if len(argv) > 3 else 64
RES = int(argv[4]) if len(argv) > 4 else 1080
FPS, SECS = 30, 8

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------------------------------------------------------------- helpers
def lathe(name, prof, segs=192):
    """prof: list of (r, z), a closed outline from the axis round back to the axis."""
    bm = bmesh.new()
    rings = []
    for r, z in prof:
        ring = []
        for i in range(segs):
            a = 2 * math.pi * i / segs
            ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        A, B = rings[k], rings[k + 1]
        for i in range(segs):
            j = (i + 1) % segs
            try: bm.faces.new((A[i], A[j], B[j], B[i]))
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    # drop faces collapsed to nothing at the axis
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    for p in me.polygons: p.use_smooth = True
    return ob

def smooth_by_angle(ob, deg=40):
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))
    ob.select_set(False)

def arc(cx, cz, r, a0, a1, n):
    return [(cx + math.cos(a0 + (a1 - a0) * i / n) * r, cz + math.sin(a0 + (a1 - a0) * i / n) * r) for i in range(n + 1)]

def mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']

def hexc(h, a=1.0):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (a,)

# ---------------------------------------------------------------- materials
porc, n, l, b = mat('Porcelain')
b.inputs['Base Color'].default_value = hexc('#ede7dd')
b.inputs['Roughness'].default_value = 0.28
b.inputs['Coat Weight'].default_value = 1.0
b.inputs['Coat Roughness'].default_value = 0.025
b.inputs['Coat IOR'].default_value = 1.52
b.inputs['Subsurface Weight'].default_value = 0.0
b.inputs['Subsurface Radius'].default_value = (0.02, 0.016, 0.012)
b.inputs['Subsurface Scale'].default_value = 0.05

gold, n, l, b = mat('Gold')
b.inputs['Base Color'].default_value = hexc('#e4b768')
b.inputs['Metallic'].default_value = 1.0
b.inputs['Roughness'].default_value = 0.2

bisque, n, l, b = mat('Bisque')
b.inputs['Base Color'].default_value = hexc('#c9bba6')
b.inputs['Roughness'].default_value = 0.8

coffee, n, l, b = mat('Coffee')
b.inputs['Roughness'].default_value = 0.1
b.inputs['Specular IOR Level'].default_value = 0.25
tc = n.new('ShaderNodeTexCoord')
# radial distance (object space) distorted by noise -> crema ramp
noise = n.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 9; noise.inputs['Detail'].default_value = 6
noise.inputs['Distortion'].default_value = 0.6
l.new(tc.outputs['Object'], noise.inputs['Vector'])
mix = n.new('ShaderNodeVectorMath'); mix.operation = 'MULTIPLY_ADD'
mix.inputs[1].default_value = (0.035, 0.035, 0)
l.new(noise.outputs['Color'], mix.inputs[0]); l.new(tc.outputs['Object'], mix.inputs[2])
sep = n.new('ShaderNodeSeparateXYZ'); l.new(mix.outputs[0], sep.inputs[0])
ln = n.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'
comb = n.new('ShaderNodeCombineXYZ'); l.new(sep.outputs[0], comb.inputs[0]); l.new(sep.outputs[1], comb.inputs[1])
l.new(comb.outputs[0], ln.inputs[0])
div = n.new('ShaderNodeMath'); div.operation = 'DIVIDE'; div.inputs[1].default_value = 0.40
l.new(ln.outputs['Value'], div.inputs[0])
ramp = n.new('ShaderNodeValToRGB'); cr = ramp.color_ramp
cr.elements[0].position = 0.0; cr.elements[0].color = hexc('#2e1609')
cr.elements[1].position = 1.0; cr.elements[1].color = hexc('#2a150a')
for pos, col in ((0.5, '#5a3216'), (0.82, '#8c5428'), (0.93, '#a8703a'), (0.985, '#4a250f')):
    e = cr.elements.new(pos); e.color = hexc(col)
l.new(div.outputs[0], ramp.inputs[0])
# fine bubbles / tiger striping
vor = n.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 140
l.new(tc.outputs['Object'], vor.inputs['Vector'])
mixc = n.new('ShaderNodeMix'); mixc.data_type = 'RGBA'; mixc.blend_type = 'OVERLAY'
mixc.inputs['Factor'].default_value = 0.25
l.new(ramp.outputs['Color'], mixc.inputs[6]); l.new(vor.outputs['Distance'], mixc.inputs[7])
l.new(mixc.outputs[2], b.inputs['Base Color'])

floor_m, n, l, b = mat('Floor')
b.inputs['Base Color'].default_value = hexc('#3a322c')
b.inputs['Roughness'].default_value = 0.55
b.inputs['Specular IOR Level'].default_value = 0.35
# faint large-scale tonal variation so the surface reads as a real material
fn = n.new('ShaderNodeTexNoise'); fn.inputs['Scale'].default_value = 3; fn.inputs['Detail'].default_value = 8
fr = n.new('ShaderNodeValToRGB'); fr.color_ramp.elements[0].color = hexc('#1f1a16'); fr.color_ramp.elements[1].color = hexc('#2a231e')
l.new(fn.outputs['Fac'], fr.inputs[0]); l.new(fr.outputs['Color'], b.inputs['Base Color'])

# ---------------------------------------------------------------- cup
CUP_H, WALL = 0.64, 0.02
def r_out(s): return 0.285 + 0.17 * (1 - (1 - s) ** 2.2)
def r_in(s): return r_out(s) - WALL * (0.8 + 0.4 * (1 - s))

prof = []
inner_bottom = 0.075
for i in range(0, 9): t = i / 8; prof.append((0.24 * t, inner_bottom + 0.004 * t * t))
N = 60
for i in range(N + 1):
    s = 0.13 + 0.87 * i / N
    prof.append((r_in(s), s * CUP_H))
rt = r_out(1)
prof += arc(rt - WALL / 2 - 0.001, CUP_H, WALL / 2 + 0.002, math.pi, 0, 16)[1:]
for i in range(N, -1, -1):
    s = 0.07 + 0.93 * i / N
    prof.append((r_out(s), s * CUP_H))
prof += [(0.272, 0.022), (0.264, 0.006), (0.252, 0.0), (0.216, 0.0), (0.206, 0.007), (0.2, 0.024), (0.0, 0.028)]
cup = lathe('Cup', prof)
cup.data.materials.append(porc)
smooth_by_angle(cup, 50)

# gold line on the rim
bpy.ops.mesh.primitive_torus_add(major_radius=rt - WALL / 2 - 0.001, minor_radius=WALL / 2 + 0.0035,
                                 major_segments=256, minor_segments=20, location=(0, 0, CUP_H + 0.001))
rim = bpy.context.active_object; rim.name = 'CupRim'; rim.scale.z = 0.5
rim.data.materials.append(gold); bpy.ops.object.shade_smooth()

# coffee
COFFEE_Z = 0.535
bpy.ops.mesh.primitive_circle_add(vertices=256, radius=r_in(COFFEE_Z / CUP_H) + 0.003, fill_type='NGON', location=(0, 0, COFFEE_Z))
cof = bpy.context.active_object; cof.name = 'Coffee'; cof.data.materials.append(coffee)
# meniscus: the liquid hugs the wall slightly
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.poke(); bpy.ops.object.mode_set(mode='OBJECT')

# handle: curve with per-point radius taper and an oval bevel profile
xr = lambda z: r_out(z / CUP_H)
pts = [(xr(0.53) - 0.035, 0.535), (xr(0.55) + 0.06, 0.565), (xr(0.52) + 0.15, 0.535), (xr(0.42) + 0.20, 0.42),
       (xr(0.30) + 0.175, 0.285), (xr(0.22) + 0.085, 0.205), (xr(0.19) - 0.035, 0.19)]
radii = [1.25, 1.0, 0.82, 0.8, 0.82, 1.0, 1.25]
cd = bpy.data.curves.new('HandleCurve', 'CURVE'); cd.dimensions = '3D'
sp = cd.splines.new('NURBS'); sp.points.add(len(pts) - 1)
for p, (x, z), r in zip(sp.points, pts, radii): p.co = (x, 0, z, 1); p.radius = r
sp.use_endpoint_u = True; sp.order_u = 4; sp.resolution_u = 48
bev = bpy.data.curves.new('HandleBevel', 'CURVE'); bev.dimensions = '2D'
bs = bev.splines.new('NURBS'); K = 24; bs.points.add(K - 1)
for i, p in enumerate(bs.points):
    a = 2 * math.pi * i / K; p.co = (math.cos(a) * 0.03, math.sin(a) * 0.019, 0, 1)
bs.use_cyclic_u = True; bs.resolution_u = 4
bevo = bpy.data.objects.new('HandleBevel', bev); sc.collection.objects.link(bevo); bevo.hide_render = True
cd.bevel_mode = 'OBJECT'; cd.bevel_object = bevo; cd.use_fill_caps = True
handle = bpy.data.objects.new('Handle', cd); sc.collection.objects.link(handle)
handle.data.materials.append(porc)
bpy.context.view_layer.objects.active = handle; handle.select_set(True)
bpy.ops.object.convert(target='MESH'); bpy.ops.object.shade_smooth()

# ---------------------------------------------------------------- saucer
ST = 0.036
sp_ = [(0.0, ST), (0.3, ST)]
for i in range(1, 11): t = i / 10; sp_.append((0.3 + 0.1 * t, ST + 0.012 * (1 - math.cos(t * math.pi))))
for i in range(1, 29): t = i / 28; sp_.append((0.4 + 0.5 * t, ST + 0.024 + 0.075 * t ** 1.8))
rim_z, rim_r = ST + 0.099, 0.9
sp_ += arc(rim_r, rim_z - 0.009, 0.0105, math.pi * 0.55, -math.pi * 0.5, 16)[1:]
for i in range(1, 21): t = i / 20; sp_.append((rim_r - 0.48 * t, rim_z - 0.0195 - 0.06 * t ** 0.7))
sp_ += [(0.405, 0.02), (0.4, 0.005), (0.39, 0.0), (0.36, 0.0), (0.352, 0.008), (0.34, 0.018), (0.0, 0.02)]
saucer = lathe('Saucer', sp_, 256)
saucer.data.materials.append(porc)
smooth_by_angle(saucer, 50)
bpy.ops.mesh.primitive_torus_add(major_radius=rim_r - 0.0015, minor_radius=0.0085, major_segments=320, minor_segments=16,
                                 location=(0, 0, rim_z - 0.008))
sr = bpy.context.active_object; sr.scale.z = 0.5; sr.data.materials.append(gold); bpy.ops.object.shade_smooth()

# group the cup parts, sit them in the saucer well, turn the handle
cup_root = bpy.data.objects.new('CupRoot', None); sc.collection.objects.link(cup_root)
for o in (cup, rim, cof, handle): o.parent = cup_root
cup_root.location.z = ST - 0.001
cup_root.rotation_euler.z = math.radians(28)

# ---------------------------------------------------------------- floor
bpy.ops.mesh.primitive_circle_add(vertices=128, radius=30, fill_type='NGON')
fl = bpy.context.active_object; fl.name = 'Floor'; fl.data.materials.append(floor_m)
# curved backdrop wall behind the set (covers the arc the camera looks across), with a cove into the floor
wall_prof = [(6.0 + 1.2 * (1 - math.sin(a)), 1.2 * (1 - math.cos(a))) for a in [i / 12 * math.pi / 2 for i in range(13)]]
wall_prof = [(7.2 - 1.2 * math.sin(a), 1.2 - 1.2 * math.cos(a)) for a in [i / 12 * math.pi / 2 for i in range(13)]]
wall_prof += [(6.0, 1.2 + 0.5 * i) for i in range(1, 12)]
bm = bmesh.new(); A0, A1, SEG = math.radians(-40), math.radians(220), 96
rows = [[bm.verts.new((r * math.cos(A0 + (A1 - A0) * k / SEG), r * math.sin(A0 + (A1 - A0) * k / SEG), z)) for k in range(SEG + 1)] for r, z in wall_prof]
for a_, b_ in zip(rows, rows[1:]):
    for k in range(SEG): bm.faces.new((a_[k], a_[k + 1], b_[k + 1], b_[k]))
me = bpy.data.meshes.new('Wall'); bm.to_mesh(me); bm.free()
for p_ in me.polygons: p_.use_smooth = True
wall = bpy.data.objects.new('Wall', me); sc.collection.objects.link(wall); wall.data.materials.append(floor_m)

# ---------------------------------------------------------------- world + lights
w = bpy.data.worlds.new('World'); sc.world = w; w.use_nodes = True
wn, wl = w.node_tree.nodes, w.node_tree.links
bg = wn['Background']; bg.inputs['Color'].default_value = hexc('#17130f'); bg.inputs['Strength'].default_value = 0.25

def area(name, loc, size, energy, color, shape='RECTANGLE', size_y=None, target=(0, 0, 0.3), spread=180):
    ld = bpy.data.lights.new(name, 'AREA'); ld.energy = energy; ld.color = hexc(color)[:3]
    ld.shape = shape; ld.size = size
    if size_y: ld.size_y = size_y
    ld.spread = math.radians(spread)
    ob = bpy.data.objects.new(name, ld); sc.collection.objects.link(ob); ob.location = loc
    d = Vector(target) - Vector(loc); ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return ob

area('Key', (-2.6, -1.3, 2.3), 1.5, 280, '#ffe6cc', size_y=1.6)                    # big warm softbox, upper left
area('Rim', (2.1, 2.6, 1.4), 0.3, 480, '#d6e4ff', size_y=2.4)                   # cool strip behind, right
area('Top', (0, 0, 4.0), 1.4, 35, '#fff4e8', shape='DISK', target=(0, 0, 0))     # overhead fill
area('Kick', (-2.4, 2.2, 1.0), 0.3, 200, '#ffd2a8', size_y=1.8)                  # warm edge on the far side
area('Fill', (2.8, -2.2, 0.9), 1.4, 18, '#ffe2c4')                                 # low soft fill
# warm pool on the floor behind the product (gives the backdrop depth)
spd = bpy.data.lights.new('Pool', 'SPOT'); spd.energy = 900; spd.color = hexc('#ffc890')[:3]
spd.spot_size = math.radians(120); spd.spot_blend = 1.0; spd.shadow_soft_size = 0.8
spo = bpy.data.objects.new('Pool', spd); sc.collection.objects.link(spo); spo.location = (0, -0.6, 5.5)
spo.rotation_euler = (Vector((0, 2.2, 0.4)) - Vector(spo.location)).to_track_quat('-Z', 'Y').to_euler()

# ---------------------------------------------------------------- camera move
cam_d = bpy.data.cameras.new('Cam'); cam_d.lens = 58; cam_d.sensor_width = 36
cam_d.dof.use_dof = True; cam_d.dof.aperture_fstop = 3.2
cam = bpy.data.objects.new('Cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
tgt = bpy.data.objects.new('Target', None); sc.collection.objects.link(tgt)
cam_d.dof.focus_object = tgt
tc_ = cam.constraints.new('TRACK_TO'); tc_.target = tgt; tc_.track_axis = 'TRACK_NEGATIVE_Z'; tc_.up_axis = 'UP_Y'

def ease(t): return 4 * t ** 3 if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2
def lerp(a, b, t): return a + (b - a) * t
N_FR = FPS * SECS
for f in range(1, N_FR + 1):
    p = (f - 1) / (N_FR - 1); e = ease(p)
    az = lerp(-0.95, 0.75, e) - math.pi / 2       # ~100 degree arc, camera starts front-left
    rad = lerp(3.9, 3.25, e); h = lerp(1.75, 1.05, e)
    cam.location = (math.cos(az) * rad, math.sin(az) * rad, h)
    tgt.location = (0, 0, lerp(0.26, 0.3, e))
    cam.keyframe_insert('location', frame=f); tgt.keyframe_insert('location', frame=f)

# ---------------------------------------------------------------- render settings
sc.frame_start, sc.frame_end = 1, N_FR
sc.render.fps = FPS
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.cycles.samples = SAMPLES; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.02
sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'
sc.cycles.max_bounces = 6; sc.cycles.glossy_bounces = 3; sc.cycles.transmission_bounces = 2
sc.cycles.diffuse_bounces = 2; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
sc.cycles.blur_glossy = 0.5
sc.render.resolution_x = sc.render.resolution_y = RES
sc.render.film_transparent = False
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
sc.view_settings.exposure = -0.15
sc.render.image_settings.file_format = 'PNG'
sc.render.use_persistent_data = True

import time
for f in range(F0, F1 + 1):
    sc.frame_set(f)
    sc.render.filepath = f'{OUT}/{f:04d}.png'
    t = time.time()
    bpy.ops.render.render(write_still=True)
    with open(f'{OUT}/log.txt', 'a') as fh: fh.write(f'frame {f} {time.time() - t:.1f}s\n')
