import bpy,os,math
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
def mat(n,c,r=.45,m=0):
    x=bpy.data.materials.new(n); x.use_nodes=True; b=next(k for k in x.node_tree.nodes if k.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m; return x
lar=mat('l',(.85,.2,.01)); esc=mat('e',(.012,.012,.014),.5); chao=mat('c',(.78,.78,.76),.9)
def peca(x,stage):
    for wire in (0,1):
        bpy.ops.mesh.primitive_monkey_add(size=2.1,location=(x,0,1.04),rotation=(0,0,.35)); o=bpy.context.object
        if stage==0:
            pass
        if stage>=1: d=o.modifiers.new('s','SUBSURF'); d.levels=d.render_levels=stage
        if wire: w=o.modifiers.new('w','WIREFRAME'); w.thickness=[.03,.018,.009][stage]; w.offset=0; w.use_even_offset=False; o.data.materials.append(esc)
        else: o.data.materials.append(lar)
        if stage==2 and wire: bpy.data.objects.remove(o)
        elif stage==2: bpy.ops.object.shade_smooth()
for i in range(3): peca((i-1)*2.75,i)
bpy.ops.mesh.primitive_plane_add(size=200); bpy.context.object.data.materials.append(chao)
w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; bg=next(k for k in w.node_tree.nodes if k.type=='BACKGROUND'); bg.inputs[0].default_value=(1,1,1,1); bg.inputs[1].default_value=.55
bpy.ops.object.light_add(type='AREA',location=(-5,-5,7)); l=bpy.context.object; l.data.energy=900; l.data.size=3; l.rotation_euler=(math.radians(45),0,math.radians(-45))
bpy.ops.object.camera_add(location=(0,-12.6,5.2),rotation=(math.radians(71.5),0,0)); c=bpy.context.object; c.data.lens=52; s.camera=c
s.render.engine='CYCLES'; s.cycles.samples=32; s.cycles.use_denoising=True; s.view_settings.view_transform='Standard'
s.render.resolution_x=1600; s.render.resolution_y=600; s.render.image_settings.file_format='JPEG'; s.render.image_settings.quality=84
s.render.filepath=os.path.abspath('capa.jpg'); bpy.ops.render.render(write_still=True)
