# Design decisions

[Transport for London](https://tfl.gov.uk/plan-a-journey/) informed the explicit origin and destination fields. [MTA Maps](https://www.mta.info/maps) provided a reference for separating regional reach from a legible city view. [Mapway](https://mapway.ai/mapwaytubemap/) informed the relationship between line selection and step-by-step trip instructions. No map art, text, logo or source code was imported from those products.

## View and navigation

The first frame fits the urban group rather than shrinking central Tehran to accommodate both Hashtgerd and Parand. Narrow screens use a tighter north–south window. The expand control includes every regional terminal. The selected line or journey can reframe around a floating side panel or the mobile sheet. The language switch mirrors controls and preserves north and east. A dark surface uses the same service hues and lifted rail brightness. Numbers, interchange circles and ordered service lists complement colors.

The main search, line palette and zoom cluster remain separate. The planner and station details share a collapsible surface. On narrow screens the line palette yields space to the sheet. Use close or collapse to inspect the map. Entrances appear as arrow markers at high zoom when separated. The entrance list can reframe them. Orange marks a draft. Dotted platform connections express membership only.

## Why SVG

The original's independent x and y scaling caused distortion. Web Mercator with square pixels corrects the scale ratio at each location, aligns with the optional XYZ layer and supports inversion. Mercator enlarges distances away from the equator. The scale bar compensates locally and the distance list uses geodesic arithmetic.

At 145 complexes and 2,154 shape samples, SVG allows native Persian shaping, selectable language, deterministic collision checks and simple pointer gestures without WebGL, a worker, glyph services or an RTL plugin. MapLibre would become more attractive for vector city cartography and much larger datasets. This was an architectural assessment, not an FPS benchmark. Rendering prioritizes stations, interchange markers and selected journeys. Zooming reveals names omitted at overview scale. Dense geography is never displaced to make room.
