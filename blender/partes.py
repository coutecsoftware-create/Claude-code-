import bpy,math,traceback
def novo(): bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene
def ev(o): return o.evaluated_get(bpy.context.evaluated_depsgraph_get())
def booleano():
    for sol in ('EXACT','MANIFOLD','FLOAT'):
        novo(); bpy.ops.mesh.primitive_cube_add(); a=bpy.context.object
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1.25); b=bpy.context.object
        m=a.modifiers.new('x','BOOLEAN'); m.object=b; m.operation='DIFFERENCE'; m.solver=sol
        print('  ',sol,len(ev(a).data.polygons),'faces')
def tecido():
    s=novo(); bpy.ops.mesh.primitive_grid_add(x_subdivisions=20,y_subdivisions=20,size=3,location=(0,0,2)); o=bpy.context.object
    o.modifiers.new('c','CLOTH'); bpy.ops.mesh.primitive_uv_sphere_add(radius=.8); bpy.context.object.modifiers.new('k','COLLISION')
    for f in range(1,41): s.frame_set(f)
    z=[(ev(o).matrix_world@v.co).z for v in ev(o).data.vertices]; print('   z min/max',round(min(z),2),round(max(z),2))
def ik():
    s=novo(); bpy.ops.object.armature_add(); a=bpy.context.object; bpy.ops.object.mode_set(mode='EDIT'); e=a.data.edit_bones
    b0=e[0]; b0.head=(0,0,0); b0.tail=(0,.1,1); b1=e.new('B'); b1.head=b0.tail; b1.tail=(0,0,2); b1.parent=b0; b1.use_connect=True
    bpy.ops.object.mode_set(mode='POSE'); t=bpy.data.objects.new('t',None); s.collection.objects.link(t); t.location=(0,1,1)
    c=a.pose.bones['B'].constraints.new('IK'); c.target=t; bpy.context.view_layer.update()
    print('   ponta',[round(x,2) for x in ev(a).pose.bones['B'].tail],'alvo (0,1,1)')
def animacao():
    s=novo(); o=bpy.data.objects.new('o',None); s.collection.objects.link(o)
    o.location.x=0;o.keyframe_insert('location',frame=1);o.location.x=10;o.keyframe_insert('location',frame=21)
    r=[]
    for f in (1,6,11,16,21): s.frame_set(f); r.append(round(o.location.x,2))
    print('   x',r)
def nos():
    novo(); bpy.ops.mesh.primitive_plane_add(); o=bpy.context.object
    g=bpy.data.node_groups.new('g','GeometryNodeTree'); g.interface.new_socket('G',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    n=g.nodes.new('GeometryNodeMeshIcoSphere'); n.inputs['Subdivisions'].default_value=3; out=g.nodes.new('NodeGroupOutput'); g.links.new(n.outputs[0],out.inputs[0])
    m=o.modifiers.new('n','NODES'); m.node_group=g; print('   plano virou',len(ev(o).data.polygons),'faces')
def particulas():
    s=novo(); bpy.ops.mesh.primitive_plane_add(); o=bpy.context.object; o.modifiers.new('p','PARTICLE_SYSTEM'); o.particle_systems[0].settings.count=500
    for f in range(1,31): s.frame_set(f)
    p=ev(o).particle_systems[0].particles; print('  ',sum(x.alive_state=='ALIVE' for x in p),'vivas no quadro 30')
def exportar():
    import os
    novo(); bpy.ops.mesh.primitive_monkey_add()
    for n,f in (('glb',lambda p:bpy.ops.export_scene.gltf(filepath=p)),('obj',lambda p:bpy.ops.wm.obj_export(filepath=p)),('stl',lambda p:bpy.ops.wm.stl_export(filepath=p)),('fbx',lambda p:bpy.ops.export_scene.fbx(filepath=p)),('usdc',lambda p:bpy.ops.wm.usd_export(filepath=p))):
        p=os.path.abspath('m.'+n); f(p); print('  ',n,os.path.getsize(p))
def eevee():
    import os
    s=novo(); bpy.ops.mesh.primitive_cube_add(); bpy.ops.object.camera_add(location=(0,-6,0),rotation=(math.pi/2,0,0)); s.camera=bpy.context.object
    s.render.engine='BLENDER_EEVEE'; s.render.resolution_x=s.render.resolution_y=64; s.render.filepath=os.path.abspath('ee.png'); print('  ',bpy.ops.render.render(write_still=True))
for f in (booleano,tecido,ik,animacao,nos,particulas,exportar,eevee):
    print('##',f.__name__,flush=True)
    try: f()
    except Exception as e: print('   FALHOU',repr(e)[:300])
