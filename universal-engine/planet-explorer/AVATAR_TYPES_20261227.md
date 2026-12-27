# V10 avatar type expansion — 2026-12-27

- Preserve the original six avatar model IDs, their outfit options, and existing saves.
- Add Type 08–18 as 11 independently selectable, reference-inspired visual presets: young adult, middle-aged, child, adolescent and older adult.
- Type 14 and 18 fill the gaps in the supplied reference sequence with a teen and a middle-aged short-haired model.
- These are parameters and material overrides on the existing six V10 GLBs, not new photorealistic sculpts: hair length/volume, facial proportions, body proportions, height and skin/hair tint differ. Shared assets load once per base model.
- Existing walk, idle, conversation, rig animation, wardrobe and JSON save paths remain in use. The editor preview accounts for preset height and body proportions. Hand attachment and city fallback draw scale track the avatar scale.
- Child/teen types are available to player, companion and civilian port residents; adult duty occupations retain adult presets. Child/teen presets use clothed outfits only; adult body study options and localized torso volume editing are not available on them.
- Existing 36 city NPCs keep their identities, paths and schedules, but now collectively use all 17 V10 types. No change to travel/collision geometry or inventory.
- Current limitation: existing ground combat, vehicle and some VR paths retain their legacy avatar representations; first-person eye height and physical collision capsules are not retargeted. High-fidelity face, short curly hair/ponytail and age skin are future separate GLB assets.
