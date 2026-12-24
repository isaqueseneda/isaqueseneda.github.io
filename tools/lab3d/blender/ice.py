"""Crushed ice for the Our Ice bottle, path traced (Blender, Cycles). Chunks fall into the flask (rigid bodies), then the mouth is
rendered from 8 sides while camera and lights stay put: the browser blends the two nearest pictures while the bottle turns.
  Blender -b -P ice.py -- <out folder> [samples] [size] [views]
Units: 1 = 100 of the picture pixels used in src/objects/ourice.js; z = 0 is the rim. Writes view-0..7.png and height.png."""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
a = sys.argv[sys.argv.index("--") + 1:]; OUT = a[0]; SPP = int(a[1]) if len(a) > 1 else 160; SIZE = int(a[2]) if len(a) > 2 else 640; VIEWS = [int(v) for v in a[3].split(",")] if len(a) > 3 else range(8)
os.makedirs(OUT, exist_ok=True); random.seed(12); R = 1.94; ELEV = 42.6; FLOOR = -.74
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection
def obj(name, me, mat=None):
    o = bpy.data.objects.new(name, me); col.objects.link(o)
    if mat: me.materials.append(mat)
    return o
def mat(name): m = bpy.data.materials.new(name); m.use_nodes = True; return m, m.node_tree, m.node_tree.nodes["Principled BSDF"]
# clear wet ice, partly frosted
def ice_mat(name, rough, frost):
    m, t, p = mat(name); p.inputs["Transmission Weight"].default_value = 1; p.inputs["IOR"].default_value = 1.31; p.inputs["Base Color"].default_value = (.965, .985, 1, 1)
    n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 3.2; n.inputs["Detail"].default_value = 7; n.inputs["Roughness"].default_value = .62
    c = t.nodes.new("ShaderNodeTexCoord"); t.links.new(c.outputs["Object"], n.inputs["Vector"])
    r = t.nodes.new("ShaderNodeMapRange"); r.inputs[1].default_value = .42; r.inputs[2].default_value = .72; r.inputs[3].default_value = rough; r.inputs[4].default_value = frost; t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], p.inputs["Roughness"])
    f = t.nodes.new("ShaderNodeTexNoise"); f.inputs["Scale"].default_value = 9; f.inputs["Detail"].default_value = 4; b = t.nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value = .16; b.inputs["Distance"].default_value = .05
    t.links.new(c.outputs["Object"], f.inputs["Vector"]); t.links.new(f.outputs[0], b.inputs["Height"]); t.links.new(b.outputs[0], p.inputs["Normal"]); return m
MATS = [ice_mat("clear", .02, .12), ice_mat("wet", .03, .3), ice_mat("frosted", .12, .55)]
# white fracture sheets and tiny bubbles inside a chunk
def crack_mat():
    m, t, p = mat("crack"); p.inputs["Base Color"].default_value = (.95, .98, 1, 1); p.inputs["Roughness"].default_value = .6; n = t.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 5; n.inputs["Detail"].default_value = 9; n.inputs["Roughness"].default_value = .72
    c = t.nodes.new("ShaderNodeTexCoord"); r = t.nodes.new("ShaderNodeMapRange"); r.inputs[1].default_value = .44; r.inputs[2].default_value = .66; r.inputs[3].default_value = 0; r.inputs[4].default_value = .8; t.links.new(c.outputs["Object"], n.inputs["Vector"]); t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], p.inputs["Alpha"]); return m
CRACK = crack_mat()
def chunk(i, s):
    bm = bmesh.new(); k = (random.uniform(.75, 1.25), random.uniform(.65, 1), random.uniform(.5, .85))
    for _ in range(random.randint(9, 15)):
        v = Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized(); bm.verts.new(Vector((v.x * k[0], v.y * k[1], v.z * k[2])) * s)
    h = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[g for g in h["geom_interior"] if isinstance(g, bmesh.types.BMVert)], context="VERTS")
    bmesh.ops.dissolve_limit(bm, angle_limit=.22, verts=bm.verts, edges=bm.edges); me = bpy.data.meshes.new(f"c{i}"); bm.to_mesh(me); bm.free(); return obj(f"ice{i}", me, random.choices(MATS, (4, 4, 4))[0])
# the flask, as a thing to fall into
bm = bmesh.new(); prof = [(0, FLOOR), (1.9, FLOOR), (1.91, -.5), (R, 0), (R + .02, .1)]; seg = 72
rings = [[bm.verts.new((r * math.cos(2 * math.pi * j / seg), r * math.sin(2 * math.pi * j / seg), z)) for j in range(seg)] for r, z in prof[1:]]
bm.faces.new(rings[0]); [bm.faces.new((rings[i][j], rings[i][(j + 1) % seg], rings[i + 1][(j + 1) % seg], rings[i + 1][j])) for i in range(len(rings) - 1) for j in range(seg)]
me = bpy.data.meshes.new("flask"); bm.to_mesh(me); bm.free(); m, t, p = mat("steel"); p.inputs["Metallic"].default_value = 1; p.inputs["Base Color"].default_value = (.72, .75, .78, 1); p.inputs["Roughness"].default_value = .3; flask = obj("flask", me, m)
bpy.ops.rigidbody.world_add(); w = sc.rigidbody_world; w.collection = bpy.data.collections.new("rb"); w.substeps_per_frame = 12; w.solver_iterations = 20
def body(o, kind, shape):
    w.collection.objects.link(o); b = o.rigid_body; b.type = kind; b.collision_shape = shape; b.friction = .35; b.restitution = .05; b.use_margin = True; b.collision_margin = .004; return b
body(flask, "PASSIVE", "MESH"); ice = []; sizes = [random.uniform(.36, .56) for _ in range(74)] + [random.uniform(.2, .34) for _ in range(110)] + [random.uniform(.1, .18) for _ in range(150)]
for i, s in enumerate(sizes):
    o = chunk(i, s); q = 1.25 * math.sqrt(random.random()); an = random.random() * 6.28; z = FLOOR + .4 + i * .05 if i < 74 else 4.2 + (i - 74) * .035; o.location = (q * math.cos(an), q * math.sin(an), z); o.rotation_euler = [random.random() * 6 for _ in range(3)]; body(o, "ACTIVE", "CONVEX_HULL").mass = s ** 3; ice.append(o)
sc.frame_end = 260; w.point_cache.frame_end = 260
for f in range(1, 261): sc.frame_set(f)
dg = bpy.context.evaluated_depsgraph_get(); pose = {o.name: o.evaluated_get(dg).matrix_world.copy() for o in ice}; bpy.ops.rigidbody.world_remove()
root = bpy.data.objects.new("root", None); col.objects.link(root); kept = []
for o in ice:
    m = pose[o.name]; c = m.translation
    if math.hypot(c.x, c.y) > R or c.z < FLOOR or c.z > .6: bpy.data.objects.remove(o); continue
    o.matrix_world = m; o.parent = root; kept.append(o)
print("kept", len(kept), "top", max(o.location.z for o in kept))
for o in kept: # round, melting edges
    s = max(o.dimensions); b = o.modifiers.new("b", "BEVEL"); b.width = s * .055; b.segments = 3; b.limit_method = "ANGLE"; b.angle_limit = .3
    u = o.modifiers.new("u", "SUBSURF"); u.subdivision_type = "SIMPLE"; u.levels = u.render_levels = 2 if s > .45 else 1
    tx = bpy.data.textures.get("melt") or bpy.data.textures.new("melt", "CLOUDS"); tx.noise_scale = .32; d = o.modifiers.new("d", "DISPLACE"); d.texture = tx; d.strength = s * .07; d.texture_coords = "LOCAL"
    for f in o.data.polygons: f.use_smooth = True
    e = o.modifiers.new("n", "WEIGHTED_NORMAL"); e.keep_sharp = True
    if s > .3 and o.location.z > -.8:
        for _ in range(random.randint(2, 4)):
            bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=10, y_segments=10, size=s * .27)
            for v in bm.verts: v.co.z += .16 * s * noise.noise(v.co * 3 / s + Vector((random.random() * .01, o.location.x * 9, o.location.y * 9)))
            me = bpy.data.meshes.new("k"); bm.to_mesh(me); bm.free(); k = obj("k", me, CRACK); k.parent = o; k.location = [random.uniform(-.1, .1) * s for _ in range(3)]; k.rotation_euler = [random.random() * 6 for _ in range(3)]
flask.parent = root
# melt snow between the chunks, deep down, so no hole looks black
bpy.ops.mesh.primitive_circle_add(vertices=64, radius=1.9, fill_type="NGON", location=(0, 0, FLOOR + .06)); sn = bpy.context.object; m, t, p = mat("snow"); p.inputs["Base Color"].default_value = (.86, .91, .95, 1); p.inputs["Roughness"].default_value = .9; sn.data.materials.append(m); sn.parent = root
# height of the heap, for the browser's relief
dg = bpy.context.evaluated_depsgraph_get(); dg.update(); trees = []
for o in kept: e = o.evaluated_get(dg); me = e.to_mesh(); trees.append(BVHTree.FromPolygons([e.matrix_world @ v.co for v in me.vertices], [q.vertices for q in me.polygons])); e.to_mesh_clear()
N = 128; px = [0.0] * (N * N * 4)
for j in range(N):
    for i in range(N):
        x, y = ((i + .5) / N * 2 - 1) * 2, ((j + .5) / N * 2 - 1) * 2; z = FLOOR
        for tr in trees:
            h = tr.ray_cast(Vector((x, y, 3)), Vector((0, 0, -1)))
            if h[0] and h[0].z > z: z = h[0].z
        v = max(0, min(1, (z + 1.6) / 2.4)); px[(j * N + i) * 4:(j * N + i) * 4 + 4] = [v, v, v, 1]
im = bpy.data.images.new("h", N, N); im.colorspace_settings.name = "Non-Color"; im.pixels = px; im.filepath_raw = os.path.join(OUT, "height.png"); im.file_format = "PNG"; im.save()
# light: one big window front left, a strip right, a top light, dark around: ice needs dark to look clear
wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; wd.node_tree.nodes["Background"].inputs[0].default_value = (.2, .225, .25, 1); wd.node_tree.nodes["Background"].inputs[1].default_value = .9
def lamp(pos, size, power, c=(1, 1, 1)):
    l = bpy.data.lights.new("l", "AREA"); l.shape = "RECTANGLE"; l.size, l.size_y = size; l.energy = power; l.color = c; o = bpy.data.objects.new("l", l); col.objects.link(o); o.location = pos; o.rotation_euler = (-Vector(pos)).to_track_quat("-Z", "Y").to_euler()
lamp((-6, -4, 7), (4, 4), 2300, (1, .98, .95)); lamp((7, 1.5, 4), (1.2, 7), 1250, (.88, .94, 1)); lamp((0, 8, 5), (7, 2), 1200, (.9, .95, 1))
cd = bpy.data.cameras.new("c"); cd.type = "ORTHO"; cd.ortho_scale = 4.4; cam = bpy.data.objects.new("c", cd); col.objects.link(cam); sc.camera = cam; el = math.radians(ELEV); cam.location = Vector((0, -math.cos(el), math.sin(el))) * 12; cam.rotation_euler = (-cam.location).to_track_quat("-Z", "Y").to_euler()
sc.render.engine = "CYCLES"; cy = sc.cycles; cy.device = "CPU"; cy.samples = SPP; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.use_denoising = True; cy.denoiser = "OPENIMAGEDENOISE"; cy.max_bounces = 18; cy.transmission_bounces = 16; cy.transparent_max_bounces = 16; cy.glossy_bounces = 6; cy.caustics_refractive = True; cy.caustics_reflective = False; cy.blur_glossy = .6; cy.sample_clamp_indirect = 6
sc.render.resolution_x = SIZE; sc.render.resolution_y = SIZE; sc.view_settings.view_transform = "Standard"; sc.render.image_settings.file_format = "PNG"
for v in VIEWS: root.rotation_euler = (0, 0, -v * math.pi / 4); sc.render.filepath = os.path.join(OUT, f"view-{v}.png"); bpy.ops.render.render(write_still=True)
