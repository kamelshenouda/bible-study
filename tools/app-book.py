"""The Five-Day app's icon: five pages, one for each reading day, modelled and lit in 3D (Blender).
Writes books/five-day-plan/art/book.png (1024 px, no background); then run tools/app-icons.mjs, which makes every size from it.
  uv venv /tmp/bl --python 3.13 && uv pip install --python /tmp/bl/bin/python bpy && /tmp/bl/bin/python tools/app-book.py   (about a minute)
"""
import bpy, math, os
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../books/five-day-plan/art/book.png")
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def lin(h):  # "#rrggbb" to the linear colours Blender works in
    f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5))


def leaf(name, side, a0, a1, length, colors, height=1.95, thick=.042, corner=.13):
    n, m, verts, faces, x, z = 90, 40, [], [], 0, 0
    for i in range(n + 1):
        t = i / n; a = math.radians(a0 + (a1 - a0) * t); s = t * length; h = height / 2
        if i: x += math.cos(a) * length / n; z += math.sin(a) * length / n
        if s > length - corner: h += math.sqrt(max(0, corner ** 2 - (s - length + corner) ** 2)) - corner  # round outer corners
        verts += [(side * x, -h + 2 * h * j / m, z) for j in range(m + 1)]
    for i in range(n):
        for j in range(m): q = i * (m + 1) + j; f = (q, q + m + 1, q + m + 2, q + 1); faces.append(f if side > 0 else f[::-1])
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces)
    ca = me.color_attributes.new("T", "FLOAT_COLOR", "POINT")  # how far from the spine: picks the colour
    for i in range(n + 1):
        for j in range(m + 1): ca.data[i * (m + 1) + j].color = (i / n, 0, 0, 1)
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    s = o.modifiers.new("solid", "SOLIDIFY"); s.thickness = thick; s.offset = 0
    b = o.modifiers.new("bevel", "BEVEL"); b.width = thick * .42; b.segments = 4; b.limit_method = "ANGLE"; b.angle_limit = math.radians(50)
    # paper: a soft sheen, and light passing through
    mt = bpy.data.materials.new(name); mt.use_nodes = True; nt = mt.node_tree; N = nt.nodes; link = nt.links.new
    pb = next(q for q in N if q.type == "BSDF_PRINCIPLED"); end = next(q for q in N if q.type == "OUTPUT_MATERIAL")
    at = N.new("ShaderNodeVertexColor"); at.layer_name = "T"; sep = N.new("ShaderNodeSeparateColor"); ramp = N.new("ShaderNodeValToRGB")
    link(at.outputs[0], sep.inputs[0]); link(sep.outputs[0], ramp.inputs[0])
    e = ramp.color_ramp.elements; e[0].color = (*lin(colors[0]), 1); e[1].color = (*lin(colors[2]), 1); mid = e.new(.5); mid.color = (*lin(colors[1]), 1)
    pb.inputs["Roughness"].default_value = .38; pb.inputs["Coat Weight"].default_value = .25; pb.inputs["Coat Roughness"].default_value = .2
    tr = N.new("ShaderNodeBsdfTranslucent"); mix = N.new("ShaderNodeMixShader"); mix.inputs[0].default_value = .35
    link(ramp.outputs[0], pb.inputs["Base Color"]); link(ramp.outputs[0], tr.inputs[0])
    link(pb.outputs[0], mix.inputs[1]); link(tr.outputs[0], mix.inputs[2]); link(mix.outputs[0], end.inputs[0]); me.materials.append(mt)
    return o


OUTER = ["#2a50dc", "#3D6CF2", "#5b86ff"]; INNER = ["#2a86f2", "#2EA8F5", "#74ecf2"]; TODAY = ["#c6fff6", "#ffffff", "#ffffff"]
# side (-1 left, 1 right), angle at the spine, angle at the outer edge, length, colours from the spine out, place on the spine
LEAVES = [(-1, 78, -10, 1.66, OUTER, -.088), (1, 78, -10, 1.66, OUTER, .088), (-1, 87, 30, 1.56, INNER, -.044), (1, 87, 30, 1.56, INNER, .044), (1, 91, 58, 1.62, TODAY, 0)]
for i, (side, a0, a1, length, colors, x) in enumerate(LEAVES): leaf("leaf%d" % i, side, a0, a1, length, colors).location.x = x

def light(loc, size, energy, color):
    l = bpy.data.lights.new("light", "AREA"); l.shape = "DISK"; l.size = size; l.energy = energy; l.color = lin(color)
    o = bpy.data.objects.new("light", l); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, .5)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()


light((-3, -2.5, 5), 3, 330, "#ffffff"); light((3.5, 3, 3.5), 2.5, 240, "#bfe6ff"); light((0, -4, 1.5), 3, 60, "#cfe0ff")
w = bpy.data.worlds.new("sky"); sc.world = w; w.use_nodes = True; sky = next(q for q in w.node_tree.nodes if q.type == "BACKGROUND")
sky.inputs[0].default_value = (*lin("#6f9dff"), 1); sky.inputs[1].default_value = .45

cam = bpy.data.cameras.new("cam"); cam.lens = 95; co = bpy.data.objects.new("cam", cam); sc.collection.objects.link(co)
up, far, at = math.radians(46), 9.2, Vector((0, 0, .57))
co.location = at + Vector((0, -math.cos(up) * far, math.sin(up) * far)); co.rotation_euler = (at - co.location).to_track_quat("-Z", "Y").to_euler(); sc.camera = co

r = sc.render; r.engine = "CYCLES"; sc.cycles.samples = 64; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 8
r.film_transparent = True; sc.view_settings.view_transform = "Standard"; r.resolution_x = r.resolution_y = 1024
r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; r.filepath = os.path.abspath(OUT)
bpy.ops.render.render(write_still=True)
