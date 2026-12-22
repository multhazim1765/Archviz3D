# ============================================================================
# VMAKITEC ArchViz 3D — Authorized SketchUp Desktop Conversion Script
# Converts an exported COLLADA (.dae) file (in meters) into a genuine native .skp
# file and adds native SketchUp linear dimension entities.
#
# Usage in SketchUp Desktop:
#   1. Place your exported `<project>.dae` in the same folder as this script.
#   2. Open SketchUp Desktop -> Window -> Ruby Console.
#   3. Run: load "/path/to/convert_to_skp.rb"
# ============================================================================

require 'sketchup.rb'

def vmakitec_convert_dae_to_skp(dae_filename, is_ticket_counter = true)
  model = Sketchup.active_model
  script_dir = File.dirname(__FILE__)
  dae_path = File.join(script_dir, dae_filename)

  unless File.exist?(dae_path)
    UI.messagebox("DAE file not found:\n#{dae_path}")
    return
  end

  model.start_operation('VMAKITEC Import & Dimension', true)

  # Force Metric (Meters)
  opts = model.options['UnitsOptions']
  opts['LengthUnit'] = 4 # Meters
  opts['LengthFormat'] = 0 # Decimal

  status = model.import(dae_path, false)
  puts "Imported #{dae_filename}: #{status}"

  if is_ticket_counter
    ents = model.entities
    dim_layer = model.layers.add('VMAKITEC_Dimensions')

    d1 = ents.add_dimension_linear(
      Geom::Point3d.new(-1.05.m, -1.05.m, 0.35.m),
      Geom::Point3d.new(1.05.m, -1.05.m, 0.35.m),
      Geom::Vector3d.new(0, 0.4.m, 0)
    )
    d1.layer = dim_layer if d1

    d2 = ents.add_dimension_linear(
      Geom::Point3d.new(-1.85.m, 1.25.m, 1.30.m),
      Geom::Point3d.new(-1.85.m, 2.15.m, 1.30.m),
      Geom::Vector3d.new(-0.5.m, 0, 0)
    )
    d2.layer = dim_layer if d2

    d3 = ents.add_dimension_linear(
      Geom::Point3d.new(-1.85.m, -1.25.m, 1.30.m),
      Geom::Point3d.new(-1.85.m, -2.15.m, 1.30.m),
      Geom::Vector3d.new(-0.5.m, 0, 0)
    )
    d3.layer = dim_layer if d3
  end

  model.commit_operation

  skp_path = dae_path.sub(/\.dae$/i, '.skp')
  model.save(skp_path)
  puts "Saved native SketchUp file: #{skp_path}"
  UI.messagebox("Genuine SketchUp .skp saved:\n#{skp_path}")
end

# Example: vmakitec_convert_dae_to_skp('temple-ticket-counter.dae', true)
