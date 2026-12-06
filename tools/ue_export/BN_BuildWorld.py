"""
BENEATH NOTICE (視線之下) - whole-world greybox builder.

HOW TO RUN (inside Unreal Editor):
    1. Copy the export into the project:   <Project>/SourceArt/Prototype/World/
           BN_World.json, BN_World_Slopes.glb, Ref/BN_Ref_*.glb
    2. Copy this file to                    <Project>/Content/Python/BN_BuildWorld.py
    3. Tools > Execute Python Script...  >  Content/Python/BN_BuildWorld.py

What it does:
    * creates /Game/BeneathNotice/Maps/Lvl_World, ONE World Partition map for the whole prototype world:
      house (basement, wall cavity, kitchen + living room + upstairs, garage, roof), garden, the
      neighbour's yard, road, park and school - where they are in the prototype, no loading between them
    * every prototype collider as a greybox block (35x, Z up: see Source/.../Core/BNScale.h), coloured
      by place; movable things orange, doors blue; the walkable roof slopes as a mesh
    * the prototype's lamps as Unreal lights, a sun, sky, fog and ONE exposure for the whole world
      (no per-room jumps)
    * a trigger box per place (BN_Zone_<id>) and a marker at every named spot (the prototype's test warps)
    * optional: how each place looks in the prototype (Ref/*.glb) as reference meshes; the greybox then
      stays as invisible collision
It does NOT touch Lvl_Basement or the default map. Safe to run again: it rebuilds what it built before.
"""

import json
import math
import os

import unreal

BUILDER_VERSION = '1.0.0'
SCALE = 35.0                                   # engine cm per story cm (BNScale.h)
LEVEL_PATH = '/Game/BeneathNotice/Maps/Lvl_World'
ASSET_DIR = '/Game/BeneathNotice/World'
MAT_DIR = '/Game/BeneathNotice/Materials'
MI_DIR = MAT_DIR + '/World'
TAG = 'BN_World'
GAME_MODE = '/Script/BeneathNotice.BNGameMode'

IMPORT_LOOK = True                # import Ref/*.glb (the prototype's look) - slow the first time
HIDE_GREYBOX_UNDER_LOOK = True    # once the look is in, the greybox blocks only collide
MAKE_DEFAULT_MAP = False          # True: Lvl_World becomes the editor startup / game default map
HOUSE_ALWAYS_LOADED = True        # the house never streams in or out (no popping lights indoors)
EXPOSURE = 1.1                    # the prototype's exposure: indoors about 1.25, outdoors 0.95. One value for the whole map

PROTO_TO_CD = 0.1225              # prototype light intensity -> candela in the 35x world (0.35 m per story cm, squared)
MARKER = (100.0, 50.0, 200.0)     # prototype x, y (up), z of the 2x4x6 marker box in every .glb

ZONE_COLOURS = {                  # same colours as the world map picture
    'kitchen': 0xe8b86d, 'wall': 0xd0805a, 'garage': 0x8fa3b8, 'yard': 0x6fa86a, 'road': 0x5d5e66,
    'park': 0x8cc062, 'school': 0xc98282, 'basement': 0x9a7bb5, 'portal': 0x5fc8c8, 'roof': 0xb5876b,
    'garden': 0xa9c98c,
}
HOUSE_ZONES = ('basement', 'wall', 'kitchen', 'garage', 'roof', 'portal')

eal = unreal.EditorAssetLibrary
mel = unreal.MaterialEditingLibrary
eas = None
CUBE = CYL = None
M = {}
_log = []
_n = {}


def log(msg):
    _log.append(msg)
    unreal.log('[BN World] ' + msg)


def project_path(*parts):
    return os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()), *parts)


SRC = project_path('SourceArt', 'Prototype', 'World')


# ============================================================================ coordinates
def P(x, y, z, lift=0.0):
    """Prototype point (story cm, Y up) -> Unreal location (engine cm, Z up), optionally lifted by engine cm."""
    return unreal.Vector(x * SCALE, z * SCALE, y * SCALE + lift)


def _lin(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def col(hexv, a=1.0):
    return unreal.LinearColor(_lin((hexv >> 16) & 255), _lin((hexv >> 8) & 255), _lin(hexv & 255), a)


def hexs(s, default=0xffffff):
    try:
        return int(s.lstrip('#'), 16)
    except Exception:
        return default


def shade(hexv, k):
    r, g, b = (hexv >> 16) & 255, (hexv >> 8) & 255, hexv & 255
    return (min(255, int(r * k)) << 16) | (min(255, int(g * k)) << 8) | min(255, int(b * k))


def ensure_dir(path):
    if not eal.does_directory_exist(path):
        eal.make_directory(path)


def tags(*names):
    return [unreal.Name(TAG)] + [unreal.Name(n) for n in names if n]


# ============================================================================ materials
def master_opaque():
    path = MAT_DIR + '/M_BN_Greybox'          # shared with the basement builder
    if eal.does_asset_exist(path):
        return unreal.load_asset(path)
    at = unreal.AssetToolsHelpers.get_asset_tools()
    m = at.create_asset('M_BN_Greybox', MAT_DIR, unreal.Material, unreal.MaterialFactoryNew())

    def param(cls, name, default, x, y):
        e = mel.create_material_expression(m, cls, x, y)
        e.set_editor_property('parameter_name', name)
        e.set_editor_property('default_value', default)
        return e
    c = param(unreal.MaterialExpressionVectorParameter, 'Color', unreal.LinearColor(0.5, 0.5, 0.5, 1), -600, -300)
    r = param(unreal.MaterialExpressionScalarParameter, 'Roughness', 0.8, -600, -100)
    mt = param(unreal.MaterialExpressionScalarParameter, 'Metallic', 0.0, -600, 0)
    mel.connect_material_property(c, '', unreal.MaterialProperty.MP_BASE_COLOR)
    mel.connect_material_property(r, '', unreal.MaterialProperty.MP_ROUGHNESS)
    mel.connect_material_property(mt, '', unreal.MaterialProperty.MP_METALLIC)
    mel.recompile_material(m)
    eal.save_asset(path, only_if_is_dirty=False)
    log('created ' + path)
    return m


def make_mi(name, parent, hexv, rough=0.85):
    path = MI_DIR + '/MI_W_' + name
    if eal.does_asset_exist(path):
        mi = unreal.load_asset(path)
    else:
        at = unreal.AssetToolsHelpers.get_asset_tools()
        mi = at.create_asset('MI_W_' + name, MI_DIR, unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew())
    mel.set_material_instance_parent(mi, parent)
    mel.set_material_instance_vector_parameter_value(mi, 'Color', col(hexv))
    mel.set_material_instance_scalar_parameter_value(mi, 'Roughness', rough)
    mel.update_material_instance(mi)
    eal.save_asset(path, only_if_is_dirty=False)
    return mi


def build_materials(W):
    ensure_dir(MAT_DIR)
    ensure_dir(MI_DIR)
    parent = master_opaque()
    for z in W['zones']:
        base = ZONE_COLOURS.get(z['id'], 0x9a9a9a)
        M[z['id']] = make_mi(z['id'], parent, base)
        M[z['id'] + '_small'] = make_mi(z['id'] + '_Small', parent, shade(base, 0.72))
    M['_movable'] = make_mi('Movable', parent, 0xe0842c, 0.6)
    M['_door'] = make_mi('Door', parent, 0x4f7fd6, 0.6)
    M['_slope'] = make_mi('Slope', parent, 0x8a6a58)
    log('materials: %d' % len(M))


# ============================================================================ level
def open_level():
    les = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    ensure_dir('/Game/BeneathNotice/Maps')
    if eal.does_asset_exist(LEVEL_PATH):
        les.load_level(LEVEL_PATH)
        log('opened existing ' + LEVEL_PATH)
    else:
        made = False
        try:
            made = les.new_level(LEVEL_PATH, True)          # True: a World Partition map
        except TypeError:
            made = les.new_level(LEVEL_PATH)
            log('WARNING: this Unreal made a normal level. Turn it into one World Partition map with '
                'Tools > Convert Level, then run this script again.')
        log('created ' + LEVEL_PATH + ('' if made else ' (new_level returned False)'))
    removed = 0
    for a in eas.get_all_level_actors():
        if a.actor_has_tag(TAG):
            eas.destroy_actor(a)
            removed += 1
    if removed:
        log('removed %d actors from the last build' % removed)


def always_loaded(a, zone):
    if HOUSE_ALWAYS_LOADED and zone in HOUSE_ZONES:
        try:
            a.set_editor_property('is_spatially_loaded', False)
        except Exception:
            pass


def label(a, name, folder):
    n = _n.get(name, 0) + 1
    _n[name] = n
    a.set_actor_label('%s_%04d' % (name, n))
    a.set_folder_path('BN_World/' + folder)


# ============================================================================ collision greybox
def spawn_block(mesh, loc, scale, mat, name, folder, zone, extra_tags, no_cam):
    a = eas.spawn_actor_from_object(mesh, loc, unreal.Rotator())
    a.set_actor_scale3d(scale)
    c = a.static_mesh_component
    c.set_material(0, mat)
    if no_cam:
        try:
            c.set_collision_response_to_channel(unreal.CollisionChannel.ECC_CAMERA, unreal.CollisionResponseType.ECR_IGNORE)
        except Exception:
            pass
    label(a, name, folder)
    a.set_editor_property('tags', tags('BN_Col', zone, *extra_tags))
    always_loaded(a, zone)
    return a


def build_colliders(W):
    made = 0
    with unreal.ScopedSlowTask(len(W['colliders']), 'BENEATH NOTICE: collision greybox') as task:
        task.make_dialog(True)
        for i, c in enumerate(W['colliders']):
            if i % 50 == 0:
                if task.should_cancel():
                    raise RuntimeError('cancelled')
                task.enter_progress_frame(50 if i + 50 <= len(W['colliders']) else len(W['colliders']) - i)
            z, f = c['z'], c.get('f', [])
            if 'door' in f:
                mat, sub, extra = M['_door'], 'Doors', ['BN_Door']
            elif 'dyn' in f:
                mat, sub, extra = M['_movable'], 'Movable', ['BN_Movable']
            else:
                mat, sub, extra = M[z + '_small'] if 'small' in f else M[z], 'Collision', []
            extra += ['BN_' + x for x in f if x in ('slick', 'grip', 'soft', 'bouncy', 'noCam')]
            if c['t'] == 'b':
                x0, x1, y0, y1, z0, z1 = c['b']
                loc = P((x0 + x1) / 2.0, (y0 + y1) / 2.0, (z0 + z1) / 2.0)
                sc = unreal.Vector(max(0.01, x1 - x0) * SCALE / 100.0, max(0.01, z1 - z0) * SCALE / 100.0, max(0.01, y1 - y0) * SCALE / 100.0)
                spawn_block(CUBE, loc, sc, mat, z + '_Box', z + '/' + sub, z, extra, 'noCam' in f)
            else:
                d = 2.0 * c['r'] * SCALE / 100.0
                loc = P(c['x'], (c['y0'] + c['y1']) / 2.0, c['zc'])
                sc = unreal.Vector(d, d, max(0.01, c['y1'] - c['y0']) * SCALE / 100.0)
                spawn_block(CYL, loc, sc, mat, z + '_Cyl', z + '/' + sub, z, extra, 'noCam' in f)
            made += 1
    log('collision greybox: %d blocks' % made)


# ============================================================================ .glb import (prototype axes -> Unreal)
def import_glb(filename, dest):
    if not os.path.exists(filename):
        log('WARNING: %s not found' % filename)
        return []
    if eal.does_directory_exist(dest):
        eal.delete_directory(dest)
    task = unreal.AssetImportTask()
    task.set_editor_property('filename', filename)
    task.set_editor_property('destination_path', dest)
    task.set_editor_property('automated', True)
    task.set_editor_property('replace_existing', True)
    task.set_editor_property('save', True)
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    out = []
    for path in eal.list_assets(dest, recursive=True, include_folder=False):
        a = eal.load_asset(path)
        if isinstance(a, unreal.StaticMesh):
            out.append(a)
    if not out:
        log('WARNING: %s: the import made no meshes' % os.path.basename(filename))
    return out


def nanite_off(meshes):
    """Nanite can't draw translucent materials (UE shows grey on glass and screens); greybox reference doesn't need it."""
    sme = None
    try:
        sme = unreal.get_editor_subsystem(unreal.StaticMeshEditorSubsystem)
    except Exception:
        pass
    for m in meshes:
        try:
            ns = m.get_editor_property('nanite_settings')
            if ns.get_editor_property('enabled'):
                ns.set_editor_property('enabled', False)
                if sme is not None:
                    sme.set_nanite_settings(m, ns, True)
                else:
                    m.set_editor_property('nanite_settings', ns)
                eal.save_loaded_asset(m)
        except Exception:
            pass


def place_glb(meshes, name, folder, zone, extra_tag, collide=False):
    """Spawn every mesh at the origin, then turn/scale them all so the marker lands where it should."""
    actors, marker = [], None
    for m in meshes:
        a = eas.spawn_actor_from_object(m, unreal.Vector(0, 0, 0), unreal.Rotator())
        mn = m.get_name()
        a.set_actor_label(name + '_' + mn)
        a.set_folder_path('BN_World/' + folder)
        a.set_editor_property('tags', tags(extra_tag, zone))
        c = a.static_mesh_component
        if not collide:
            c.set_collision_profile_name('NoCollision')
        if 'NoShadow' in mn:
            c.set_cast_shadow(False)
        else:
            try:
                c.set_editor_property('cast_shadow_as_two_sided', True)   # three.js shadows use back faces too
            except Exception:
                pass
        if 'marker' in mn.lower():
            marker = a
        else:
            always_loaded(a, zone)
        actors.append(a)
    if marker is None:
        log('WARNING: %s: marker not found - check its placement by eye' % name)
        return actors
    origin, _ext = marker.get_actor_bounds(False)
    cc = [origin.x, origin.y, origin.z]
    unit = max(abs(v) for v in cc) / max(MARKER)                 # engine cm per prototype unit as imported
    src = {}
    for axis, value in enumerate(MARKER):
        i = min(range(3), key=lambda k: abs(abs(cc[k]) - value * unit))
        src[axis] = (i, 1.0 if cc[i] >= 0 else -1.0)
    AX = [[0.0] * 3 for _ in range(3)]
    for ue_row, proto_axis in ((0, 0), (1, 2), (2, 1)):          # UE (x, y, z) = 35 x prototype (x, z, y)
        i, sign = src[proto_axis]
        AX[ue_row][i] = sign
    det = (AX[0][0] * (AX[1][1] * AX[2][2] - AX[1][2] * AX[2][1]) - AX[0][1] * (AX[1][0] * AX[2][2] - AX[1][2] * AX[2][0])
           + AX[0][2] * (AX[1][0] * AX[2][1] - AX[1][1] * AX[2][0]))
    mirror = det < 0
    if mirror:
        for r in range(3):
            AX[r][0] = -AX[r][0]
    rot = unreal.MathLibrary.make_rot_from_xy(unreal.Vector(AX[0][0], AX[1][0], AX[2][0]), unreal.Vector(AX[0][1], AX[1][1], AX[2][1]))
    k = SCALE / unit
    scale = unreal.Vector(-k if mirror else k, k, k)
    for a in actors:
        a.set_actor_rotation(rot, False)
        a.set_actor_scale3d(scale)
    origin, _ext = marker.get_actor_bounds(False)
    want = (MARKER[0] * SCALE, MARKER[2] * SCALE, MARKER[1] * SCALE)
    off = math.sqrt((origin.x - want[0]) ** 2 + (origin.y - want[1]) ** 2 + (origin.z - want[2]) ** 2)
    if off > 5.0:
        log('WARNING: %s: marker is %.0f cm from where it should be - check the placement' % (name, off))
    eas.destroy_actor(marker)
    return [a for a in actors if a != marker]


def build_slopes(W):
    meshes = import_glb(os.path.join(SRC, 'BN_World_Slopes.glb'), ASSET_DIR + '/Slopes')
    if not meshes:
        return
    for m in meshes:
        if 'marker' in m.get_name().lower():
            continue
        try:                                                      # walk on the mesh itself
            bs = m.get_editor_property('body_setup')
            bs.set_editor_property('collision_trace_flag', unreal.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE)
            eal.save_loaded_asset(m)
        except Exception as e:
            log('WARNING: slope %s: could not set complex collision (%s)' % (m.get_name(), e))
    actors = place_glb(meshes, 'BN_Slope', 'roof/Slopes', 'roof', 'BN_Col', collide=True)
    for a in actors:
        a.static_mesh_component.set_material(0, M['_slope'])
    log('roof slopes: %d' % len(actors))


def build_look(W):
    if not IMPORT_LOOK:
        log('look: skipped (IMPORT_LOOK = False)')
        return
    n = 0
    for ref in W.get('refs', []):
        part = ref['part']
        meshes = import_glb(os.path.join(SRC, ref['file'].replace('/', os.sep)), ASSET_DIR + '/Look/' + part)
        if not meshes:
            continue
        nanite_off(meshes)
        zone = part if part in ZONE_COLOURS else ('kitchen' if part in ('houseShell', 'windows') else 'road')
        actors = place_glb(meshes, 'BN_Look_' + part, part + '/Look', zone, 'BN_Look')
        n += len(actors)
        log('look %s: %d meshes' % (part, len(actors)))
    if n and HIDE_GREYBOX_UNDER_LOOK:
        hidden = 0
        for a in eas.get_all_level_actors():
            if a.actor_has_tag('BN_Col') and isinstance(a, unreal.StaticMeshActor) and not a.actor_has_tag('BN_Door') and not a.actor_has_tag('BN_Movable'):
                a.static_mesh_component.set_visibility(False, False)
                hidden += 1
        log('greybox: %d blocks are now invisible collision (doors and movable things stay visible)' % hidden)


# ============================================================================ lights, sky, exposure
def _movable(c):
    for fn in (lambda: c.set_mobility(unreal.ComponentMobility.MOVABLE),
               lambda: c.set_editor_property('mobility', unreal.ComponentMobility.MOVABLE)):
        try:
            fn()
            return
        except Exception:
            pass


def _props(c, props, what):
    for k, v in props:
        try:
            c.set_editor_property(k, v)
        except Exception as e:
            log('WARNING: %s: could not set %s (%s)' % (what, k, e))


def build_lights(W):
    made, skipped, suns = 0, 0, 0
    for L in W['lights']:
        t, z = L['type'], L['z']
        if L.get('sun'):                                          # each outdoor place's own fake sun: ONE real sun replaces them
            suns += 1
            continue
        if t not in ('point', 'spot') or L.get('unplaced'):
            skipped += 1
            continue
        I = float(L['intensity'])
        reach = L.get('distance') or 0
        if reach <= 0:                                            # three.js: 0 = no cut-off. Stop where it's too dim to matter
            reach = min(3000.0, max(150.0, math.sqrt(max(I, 0.0) / 0.02)))
        A = P(*L['p'])
        if t == 'spot':
            B = P(*L['tgt'])
            rot = unreal.MathLibrary.make_rot_from_x(unreal.Vector(B.x - A.x, B.y - A.y, B.z - A.z))
            a = eas.spawn_actor_from_class(unreal.SpotLight, A, rot)
            c = a.get_component_by_class(unreal.SpotLightComponent)
        else:
            a = eas.spawn_actor_from_class(unreal.PointLight, A, unreal.Rotator())
            c = a.get_component_by_class(unreal.PointLightComponent)
        _movable(c)
        props = [('intensity_units', unreal.LightUnits.CANDELAS), ('intensity', I * PROTO_TO_CD),
                 ('attenuation_radius', reach * SCALE), ('use_inverse_squared_falloff', True), ('cast_shadows', bool(L.get('shadow')))]
        if t == 'spot':
            outer = math.degrees(L.get('angle') or 0.5)
            props += [('outer_cone_angle', outer), ('inner_cone_angle', outer * (1.0 - (L.get('penumbra') or 0)))]
        _props(c, props, 'light')
        try:
            c.set_light_color(col(hexs(L['color'])))
        except Exception:
            pass
        label(a, z + ('_Spot' if t == 'spot' else '_Lamp'), z + '/Lights')
        a.set_editor_property('tags', tags('BN_Light', z, 'BN_LightOff' if I <= 0 else None))
        always_loaded(a, z)
        made += 1
    log('lights: %d lamps; %d per-place suns replaced by one sun; %d skipped (other kinds / never placed)' % (made, suns, skipped))


def build_sky(W):
    S = W.get('sun')
    if S:
        dx, dy, dz = S['dir']                                     # prototype direction (x, y up, z) -> UE (x, z, y)
        d = unreal.Vector(dx, dz, dy)
    else:
        d = unreal.Vector(-0.4, 0.5, -0.75)
    a = eas.spawn_actor_from_class(unreal.DirectionalLight, P(0, 2000, 0), unreal.MathLibrary.make_rot_from_x(d))
    c = a.get_component_by_class(unreal.DirectionalLightComponent)
    _movable(c)
    # light units match the prototype (see PROTO_TO_CD): the sun keeps the brightness the prototype's sun spots had where they land
    _props(c, [('intensity', float(S['lux']) if S else 4.5), ('atmosphere_sun_light', True), ('cast_shadows', True)], 'sun')
    if S:
        try:
            c.set_light_color(col(hexs(S['color'])))
        except Exception:
            pass
    a.set_actor_label('BN_Sun')
    a.set_folder_path('BN_World/Sky')
    a.set_editor_property('tags', tags('BN_Sun'))
    for cls, nm in ((unreal.SkyAtmosphere, 'BN_SkyAtmosphere'), (unreal.ExponentialHeightFog, 'BN_Fog'), (unreal.SkyLight, 'BN_SkyLight')):
        try:
            s = eas.spawn_actor_from_class(cls, unreal.Vector(0, 0, 0), unreal.Rotator())
            s.set_actor_label(nm)
            s.set_folder_path('BN_World/Sky')
            s.set_editor_property('tags', tags())
            if cls == unreal.SkyLight:
                sc = s.get_component_by_class(unreal.SkyLightComponent)
                _movable(sc)
                _props(sc, [('real_time_capture', True)], 'sky light')
            if cls == unreal.ExponentialHeightFog:
                fc = s.get_component_by_class(unreal.ExponentialHeightFogComponent)
                _props(fc, [('fog_density', 0.002), ('fog_height_falloff', 0.0005)], 'fog')
        except Exception as e:
            log('WARNING: %s: %s' % (nm, e))
    # ONE exposure for the whole map: the prototype changed it room by room (indoors about 1.25, outdoors 0.95),
    # which is what made the light jump. Manual, between the two (1.1): UE's EV100 0 without physical camera = x0.83.
    try:
        v = eas.spawn_actor_from_class(unreal.PostProcessVolume, unreal.Vector(0, 0, 0), unreal.Rotator())
        v.set_actor_label('BN_Exposure')
        v.set_folder_path('BN_World/Sky')
        v.set_editor_property('tags', tags())
        v.set_editor_property('unbound', True)
        s = v.get_editor_property('settings')
        for k, val in (('override_auto_exposure_method', True), ('auto_exposure_method', unreal.AutoExposureMethod.AEM_MANUAL),
                       ('override_auto_exposure_apply_physical_camera_exposure', True), ('auto_exposure_apply_physical_camera_exposure', False),
                       ('override_auto_exposure_bias', True), ('auto_exposure_bias', math.log(EXPOSURE / 0.833, 2))):
            try:
                s.set_editor_property(k, val)
            except Exception as e:
                log('WARNING: exposure: %s (%s)' % (k, e))
        v.set_editor_property('settings', s)
    except Exception as e:
        log('WARNING: exposure volume: %s' % e)
    log('sky: sun, atmosphere, sky light, fog, one manual exposure')


# ============================================================================ places, named spots, starts
def build_zones(W):
    n = 0
    for z in W['zones']:
        for i, q in enumerate(z['core']):
            x0, x1, y0, y1, z0, z1 = q
            a = eas.spawn_actor_from_class(unreal.TriggerBox, P((x0 + x1) / 2.0, (y0 + y1) / 2.0, (z0 + z1) / 2.0), unreal.Rotator())
            b = a.get_component_by_class(unreal.BoxComponent)
            try:
                b.set_box_extent(unreal.Vector((x1 - x0) * SCALE / 2.0, (z1 - z0) * SCALE / 2.0, (y1 - y0) * SCALE / 2.0), False)
            except Exception as e:
                log('WARNING: zone box %s: %s' % (z['id'], e))
            a.set_actor_label('BN_Zone_%s_%d' % (z['id'], i + 1))
            a.set_folder_path('BN_World/Zones')
            a.set_editor_property('tags', tags('BN_Zone', z['id']))
            n += 1
    log('places: %d trigger boxes (tag = place id)' % n)


def build_spots(W):
    for s in W.get('warps', []):
        x, y, z = s['p']
        fx, fz = -math.sin(s['yaw']), -math.cos(s['yaw'])         # the way you face at that spot (prototype testWarp)
        a = eas.spawn_actor_from_class(unreal.TargetPoint, P(x, y, z, 100.0), unreal.Rotator(0, math.degrees(math.atan2(fz, fx)), 0))
        a.set_actor_label('BN_Spot_%s_%s' % (s['chapter'], s['name']))
        a.set_folder_path('BN_World/Spots')
        a.set_editor_property('tags', tags('BN_Spot', s.get('z')))
    log('named spots: %d' % len(W.get('warps', [])))
    first = (W.get('warps') or [None])[0]
    if first:
        x, y, z = first['p']
        for i, (dx, dz) in enumerate(((-6, -4), (6, -4), (-6, 4), (6, 4))):
            a = eas.spawn_actor_from_class(unreal.PlayerStart, P(x + dx, y, z + dz, 100.0), unreal.Rotator())
            a.set_actor_label('BN_PlayerStart_%d' % (i + 1))
            a.set_folder_path('BN_World/PlayerStarts')
            a.set_editor_property('tags', tags())
        log('player starts: 4 at "%s"' % first['name'])


def setup_world_settings():
    world = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
    ws = world.get_world_settings()
    try:
        ws.set_editor_property('kill_z', -20000.0)
    except Exception:
        pass
    gm = unreal.load_class(None, GAME_MODE)
    if gm:
        ws.set_editor_property('default_game_mode', gm)
    else:
        log('WARNING: BNGameMode not found (rebuild the C++ code, then run again)')


def set_default_map():
    if not MAKE_DEFAULT_MAP:
        return
    ref = unreal.SoftObjectPath(LEVEL_PATH + '.' + LEVEL_PATH.split('/')[-1])
    try:
        gms = unreal.get_default_object(unreal.GameMapsSettings)
        gms.set_editor_property('editor_startup_map', ref)
        gms.set_editor_property('game_default_map', ref)
        log('Lvl_World is now the startup and default map')
    except Exception as e:
        log('WARNING: default map: %s' % e)


def frame_viewport():
    try:
        cam = P(300, 900, 1400)
        look = unreal.MathLibrary.find_look_at_rotation(cam, P(300, 0, 0))
        unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).set_level_viewport_camera_info(cam, look)
    except Exception:
        pass


# ============================================================================ run
def build():
    global eas, CUBE, CYL
    eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    CUBE = unreal.load_asset('/Engine/BasicShapes/Cube')
    CYL = unreal.load_asset('/Engine/BasicShapes/Cylinder')
    jf = os.path.join(SRC, 'BN_World.json')
    if not os.path.exists(jf):
        unreal.EditorDialog.show_message('BENEATH NOTICE', 'Export not found:\n%s\n\nCopy the prototype export into SourceArt/Prototype/World first.' % jf, unreal.AppMsgType.OK)
        return
    with open(jf, 'r', encoding='utf-8') as f:
        W = json.load(f)
    log('export from prototype %s (%s): %s' % (W.get('commit'), W.get('exported', '')[:10], json.dumps(W.get('counts'))))

    steps = [('Materials', lambda: build_materials(W)), ('Level', open_level), ('Collision greybox', lambda: build_colliders(W)),
             ('Roof slopes', lambda: build_slopes(W)), ('Places', lambda: build_zones(W)), ('Named spots', lambda: build_spots(W)),
             ('Lights', lambda: build_lights(W)), ('Sky & exposure', lambda: build_sky(W)), ('Prototype look', lambda: build_look(W)),
             ('World settings', setup_world_settings)]
    failed = []
    for name, fn in steps:
        try:
            fn()
        except Exception:
            import traceback
            failed.append(name)
            log('WARNING: step "%s" failed:\n%s' % (name, traceback.format_exc()))
            if name in ('Materials', 'Level'):
                break
    try:
        unreal.get_editor_subsystem(unreal.LevelEditorSubsystem).save_current_level()
    except Exception as e:
        log('WARNING: save: %s' % e)
    set_default_map()
    frame_viewport()
    warn = [m for m in _log if m.startswith('WARNING')]
    unreal.EditorDialog.show_message(
        'BENEATH NOTICE',
        'Lvl_World built with builder %s%s.\n\n' % (BUILDER_VERSION, ' (failed: ' + ', '.join(failed) + ')' if failed else '')
        + 'World Partition: open Window > World Partition, select all cells and Load Region From Selection to see everything.\n\n'
        + '\n'.join(warn[:12]), unreal.AppMsgType.OK)


if __name__ == '__main__':
    build()
