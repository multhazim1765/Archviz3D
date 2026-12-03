export const PUBLIC_RECREATION_PROMPT = `VMAKITEC ARCHVIZ 3D — THE AURELIA VILLA (VMK-VILLA-001)
PUBLIC RECREATION & CUSTOM PROPERTY PROMPT

Choose one of the two starting paths below:

1. RECREATE THE INCLUDED AURELIA VILLA TEMPLATE
   Use the bundled house-config.json (Project ID: VMK-VILLA-001) to generate the complete 4BHK modern luxury duplex villa on a 50 ft x 70 ft east-facing plot (40 ft x 45 ft building footprint, 1,800 sq ft per floor) with Ground Floor (+1.5 ft FFL, 11 ft clear), First Floor (+13.0 ft FFL, 10 ft clear), and Walkable Roof Terrace (+23.5 ft, 3.5 ft parapet).

2. BUILD A CUSTOM PROPERTY FROM YOUR OWN ARCHITECTURAL DRAWINGS
   Supply your own plot dimensions, setbacks, vertical level elevations, room zoning polygons [x, z, width, depth], wall segments, door/window openings, staircase flights, and material palette in the validated house-config.json schema.

ARCHITECTURAL & ENGINE SPECIFICATION:
- Coordinate System: 1 unit = 1 ft; X = South to North (0..40 ft); Y = vertical height; Z = East to West (0..45 ft, Z=0 front facade).
- Ground Floor Rooms: Double-Height Living [0,0,15,18], Entrance Foyer [15,0,10,12], Formal Lounge [25,0,15,18], Family Lounge [0,18,15,12], Stair & Circulation [15,12,10,18], Dining [25,18,15,12], Guest Bedroom [0,30,15,15], Utility [15,30,10,7], Guest Bathroom [15,37,10,8], Kitchen [25,30,15,15].
- First Floor Rooms: Open-to-Below Void [0,0,15,18], Front Balcony [15,0,25,6], Upper Passage [15,6,10,6], Master Bedroom [25,6,15,12], Stair & Landing [15,12,10,18], Upper Family Lounge [0,18,15,12], Walk-in Dressing [25,18,15,6], Master Bathroom [25,24,15,6], Bedroom 3 [0,30,15,15], Rear Passage [15,30,10,7], Common Bathroom [15,37,10,8], Bedroom 4 [25,30,15,15].
- Roof Terrace: Open Terrace, Pergola Lounge, Stair Enclosure, Rooftop Garden, 6.0 kW Solar Zone, and Water Tank & Service Zone.
- Dog-Legged Staircase: 20 risers (GF->FF, 11.5 ft rise) and 18 risers (FF->Roof, 10.5 ft rise), 3.75 ft flight width, 0.9 ft tread depth, 4.0 ft landing, continuous collision & step elevation tracking.
- Four Interactive View Modes: Exterior Orbit, Dollhouse (shared horizontal clipping planes), Plan (true top-down orthographic), and First-Person Walkthrough (WASD/Arrows + Shift sprint + Mobile Joystick + wall/furniture/void collision).
- Stack: React, TypeScript, Vite, Three.js, React Three Fiber, Drei, Zustand, Zod, Tailwind CSS, Lucide React.`;
