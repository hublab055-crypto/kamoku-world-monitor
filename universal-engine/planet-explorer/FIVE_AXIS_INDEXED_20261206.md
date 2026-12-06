# 5-axis compound machine, phase 1
Archive: archive/machine-tool-pre-five-axis-20261206 (76b5674ad44187d72e822e344ca35ca0b0830a0f).
B pivots the chuck around CAD Y, after C rotation around local X. Range ±90°. B and C are stopped-spindle indexing axes; XYZ cutting is supported at a fixed angle, not simultaneous five-axis cutting. B is disabled in the analytic micron mode. The installed machine defaults to detached toolpost; turning uses upper-spindle stationary inserts and table XYZ feeds. Detached drill/tap requires reattaching the legacy post. ABS zero is a display/work coordinate offset, not a motion or machine reference reset. INT remains independent.
Known limitations: tilted metrology/zoom tool overlay and collision checking are not validated; no automatic TCP or simultaneous rotary feed. Verify on mobile and WebXR before release.

B-axis root revision: the B line is parallel to table Y and passes through the rear of the C chuck, at stock-local X = -(97.5 + stockSize/2) mm. B rotates in XZ (right-hand convention), with C applied first. The pivot is fixed relative to the carriage, not the stock center. The table's existing travel limits remain; extreme angles on long stock may be unreachable. Rendering, cut sweep and zoom point conversion use the same root geometry.

Travel extension: compound XYZ ranges X ±300, Y ±200, Z ±300 mm; independent mill and legacy toolpost retain ±100 mm. B remains ±90°. Added limits and far-end cutting tests. Travel is a simulation envelope, not verified collision-free machine clearance.
