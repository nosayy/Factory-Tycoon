# Pixel Worlds asset library — Factory Tycoon

Source archive: `pixel_worlds_scifi_space_props_488_free_2026-11.zip`  
Pack: **Pixel Worlds – 488 Sci-Fi Space Props (Free)** by SdavGha  
Original page: https://sdavgha.itch.io/pixel-worlds-sci-fi-space-props

## Import status

This file is the curated selection/index for the user-provided archive. Imported original 1x PNGs currently include the cargo and welding drones, two crystal props, a moon sample container, and a conveyor segment. These files are stored under matching category folders in this directory. They are asset-library imports only: they are **not yet connected to live game rendering**. The remaining entries below are candidates, not installed assets.

The archive contains 488 separate transparent PNG props in 1x, 2x and 4x variants. The artwork uses a 64×32 px isometric tile at 1x (2:1 projection), light from top-left, and a shared bottom-centre pivot. The pivot belongs on the bottom corner of the world tile nearest the viewer. The 2x and 4x files are nearest-neighbour enlargements, not separately redrawn versions.

## First-pass candidates

### Core industrial / production
- `Cargo_Industrial/industrial_furnace` — candidate for furnace / smelting visual.
- `Buildings/mining_refinery_pipes_tanks` — candidate refinery landmark.
- `Buildings/ore_processing_plant_conveyor` — candidate ore-processing facility.
- `Buildings/chemical_factory` — candidate chemical production.
- `Buildings/robot_factory_building` — candidate automated production facility.
- `Cargo_Industrial/metal_press_machine` — industrial machine prop.
- `Cargo_Industrial/assembly_line_robot_arm` — assembly-line decoration.
- `Cargo_Industrial/recycler_machine_hopper` — recycling machine prop.
- `Cargo_Industrial/hydraulic_forklift_robot` and `container_handling_robot` — logistics props.
- `Cargo_Industrial/cargo_loading_crane_arm` — loading-yard prop.

### Mining / colony infrastructure
- `Planet_Base/mining_drill_rig` — mining installation.
- `Planet_Base/rock_crusher_machine` — ore processing machine.
- `Planet_Base/conveyor_belt_section` — short conveyor segment.
- `Planet_Base/ore_cart_blue_crystals` — ore transport prop.
- `Planet_Base/oxygen_generator_unit` — utility machine.
- `Planet_Base/water_storage_tank`, `horizontal_fuel_tank`, `fuel_cell_stack` — storage / utility props.
- `Planet_Base/row_solar_panels`, `solar_panel_stand`, `wind_turbine` — energy props.
- `Buildings/drone_delivery_hub_building` — possible drone/logistics hub.
- `Buildings/warehouse_depot_roller_door` — possible storage building.
- `Buildings/greenhouse_dome_plants_inside` — colony support building.
- `Buildings/research_laboratory_building_antennas` — research landmark.

### Drones / robotics
- `Robots_Drones/quadcopter_cargo_drone`
- `Robots_Drones/welding_drone`
- `Robots_Drones/round_security_drone_hovering`
- `Robots_Drones/scanning_probe_droid`
- `Robots_Drones/mining_robot_drill_arm`
- `Robots_Drones/construction_robot_carrying_beams`
- `Robots_Drones/tracked_utility_robot`

### Terrain / atmosphere / ruins
- `Alien_Nature`: crystals, alien vegetation, rocks and organic terrain details. Select per biome; do not scatter the entire category uniformly.
- `Moon_Surface`: barren/moon surface props for matching biome areas.
- `Buildings/ruined_dome_habitat_cracked`, `crashed_spaceship_wreck_half`, `abandoned_colony_house_damaged`, `satellite_crashed_into_ground`: ruin / exploration landmarks.
- `Planet_Base/crashed_satellite_debris`, `rocket_engine_nozzle_wreck`, `burnt_meteor_fragment`: smaller wreckage props.

## Imported asset files

- `Robots_Drones/quadcopter_cargo_drone_1x.png`
- `Robots_Drones/welding_drone_1x.png`
- `Alien_Nature/glowing_cyan_crystal_cluster_1x.png`
- `Alien_Nature/orange_crystal_shards_1x.png`
- `Moon_Surface/moon_sample_container_1x.png`
- `Planet_Base/conveyor_belt_section_1x.png`

## Integration rules

1. Preserve the authored isometric pivot and each prop's documented tile footprint. Never centre an image by its transparent bounding box.
2. Keep the 2:1 isometric projection and top-left lighting consistent. Use nearest-neighbour scaling for pixel assets; do not blur or apply CSS smoothing.
3. Do not mix the pack's pixel-art props into a scene of smooth SVG buildings as a permanent hybrid. A category should be integrated only as part of a coherent visual pass or isolated preview.
4. Start with industrial props and one small preview scene; compare scale, contrast, outlines and shadow against the existing game camera before replacing functional building artwork.
5. The pack has static props, not a complete set of animated human colonists or a directional astronaut player. Keep the existing astronaut/human character pipeline until a compatible animated character set is sourced.
6. Do not replace game mechanics, building footprints, hitboxes, placement rules or resource data when swapping visuals.

## Licence

The included `LICENSE.txt` says the artwork was AI-generated with Krea 2 Turbo, then cut, cleaned and converted to pixel art by SdavGha. It permits free personal and commercial project use, editing, cropping, recolouring and combining, with no attribution required. It prohibits reselling or redistributing the image files as a standalone pack, using them to train AI/ML models, or claiming the art was made entirely by hand. The licence also notes that the source artwork is non-exclusive and makes no guarantee of copyright protection or uniqueness.

Keep the original licence text with any imported assets. Do not publish the source ZIP or raw asset collection as a separate downloadable pack.
