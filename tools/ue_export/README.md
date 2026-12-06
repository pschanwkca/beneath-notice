# Prototype → Unreal: the whole world

`export_world.mjs` exports the prototype's one continuous world. `BN_BuildWorld.py` rebuilds it in
Unreal as one World Partition map (`/Game/BeneathNotice/Maps/Lvl_World`).

```
node tools/ue_export/export_world.mjs [outDir]      # default: ../ue_world_export
```

Needs Chrome + Playwright (same setup as `test/run.mjs`). It takes about half an hour, most of it
encoding textures for the reference meshes.

## What it writes (story cm, Y up, exactly the prototype's numbers)

| File | What |
|---|---|
| `BN_World.json` | zones (core boxes, atmosphere), every collider (`b` box / `c` cylinder, place, colour, flags), lights as authored, the sun, named spots (the test warps) |
| `BN_World_Slopes.glb` | the walkable roof slopes (`t: 'h'` colliders) as a mesh, sampled every 8 cm |
| `Ref/BN_Ref_<part>.glb` | how each place looks: one mesh per material, positions baked, textures ≤ 1024 px. Parts: every zone, `houseShell`, `town`, `windows` |

Every .glb has the 2 × 4 × 6 marker box at (100, 50, 200) so the importer can work out the axes.

Collider flags: `dyn` movable, `door`, `small` (< 4 cm), `noCam` (camera passes through), `noRay`,
`slick`, `grip`, `soft`, `bouncy`, `auto` (made by autoSolid), `cat`, `shell`.

## In Unreal

1. Copy the export to `<Project>/SourceArt/Prototype/World/`
2. Copy `BN_BuildWorld.py` to `<Project>/Content/Python/`
3. Tools › Execute Python Script › `BN_BuildWorld.py`

UE (x, y, z) = 35 × prototype (x, z, y) — the same rule as `BN_BuildBasement.py` and `BNScale.h`.
Lights use the basement builder's conversion (`PROTO_TO_CD = 0.1225`); one manual exposure for the
whole map. Switches at the top of the script: `IMPORT_LOOK`, `HIDE_GREYBOX_UNDER_LOOK`,
`MAKE_DEFAULT_MAP`, `HOUSE_ALWAYS_LOADED`.
