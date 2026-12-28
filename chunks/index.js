/* Versioned chunk loader — bounded concurrent downloads and deterministic execution. */
(function(){
  var v='20261228-earth-overhaul-37-traffic-flow', files=['p162_impact_world.js','p118_beth_vehicles.js','p119_beth_gauges.js','p120_beth_buildings.js','p121_beth_roads.js','p122_beth_traffic.js','p124_beth_air_record.js','p125_lucky_satellites.js','p126_rachel_living.js','p131_beth_expansion.js','p136_beth_characters.js','p137_beth_heavy.js','p163_armored_sandbox.js','p139_beth_earth_realism.js','p140_beth_cockpits.js','p65_time.js', 'p66_mwfield.js', 'p67_frame.js', 'p68_sunmark.js', 'p69_sstars.js', 'p70_galmove.js', 'p71_starmove.js', 'p72_orbitcam.js', 'p73_sunrings.js', 'p74_place.js', 'p75_sbedit.js', 'p76_texfix.js', 'p77_throw.js', 'p78_mwsize.js', 'p79_clouds.js', 'p80_fixes.js', 'p81_mag.js', 'p82_peters.js', 'p83_comfort.js', 'p84_chaos.js', 'p85_ismclouds.js', 'p86_hotfix.js', 'p87_mwspin.js', 'p88_pause.js', 'p89_fade.js', 'p90_speed.js', 'p91_dust.js', 'p92_sbrev.js', 'p93_ffrw.js', 'p94_clouds4k.js', 'p95_noselect.js', 'p96_beth.js', 'p97_fly.js', 'p98_exosys.js','p99_final.js','p100_cosmo.js','p101_wave2.js','p102_livesky.js','p103_famous.js','p104_clickall.js','p105_mwglow.js','p106_customspeed.js','p107_garage.js','p108_terrain3d.js','p109_vehicles3d.js','p110_beth_scenery.js','p111_ocean_sat.js','p112_microworld.js','p113_hud_sandbox.js','p114_dummy_xray.js','p115_weather_flight.js','p116_bridges_signs.js','p117_indy_rival.js','p146_rachel_road_solver.js','p123_world_wave14b.js','p127_wave14c.js','p128_earth_geo.js','p128_wave14d.js','p129_wave14e.js','p130_wave14f.js','p132_wave14g.js','p133_wave14h.js','p134_multiplayer.js','p135_wave14i.js','p138_wave14j.js','p141_wave14k.js','p142_wave14l_physics_garage.js','p143_lucky_gettysburg.js','p144_beth_xray.js','p145_rachel_garage.js','p147_beth_mechanic_scenes.js','p148_rachel_airports.js','p149_lucky_road_realism.js','p150_beth_gettysburg_real.js','p151_beth_fleet_polish.js','p152_rachel_wildlife.js','p178_rail_crossings.js','p179_traffic_flow.js','p153_railroads_trains.js','p154_water_bridges_jetski.js','p155_perf_stream_cache.js','p156_bridge_underpass_fix.js','p157_river_clear.js','p158_road_elevation_fix.js','p159_beth_space_accuracy.js','p161_all_3d_buildings.js','p175_highway_contracts.js','p164_public_works.js','p165_work_equipment.js','p166_resurfacing.js','p167_sidewalk_works.js','p168_excavation.js','p169_construction_traffic.js','p170_ambient_maintenance.js','p171_road_condition.js','p172_pothole_work.js','p173_work_zone.js','p174_highway_projects.js','p176_highway_condition.js','p177_vehicle_condition.js'], next=0, pending=0, failed=[], complete=0;
  window.__SE_RELEASE=v;window.__SE_CHUNKS={release:v,total:files.length,complete:0,failed:failed};
  function load(n,attempt,done){
    var s=document.createElement('script');s.src='chunks/'+n+'?v='+v+(attempt?'&retry='+attempt:'');s.async=false;
    s.onload=function(){done(null);};s.onerror=function(){s.remove();if(!attempt){setTimeout(function(){load(n,1,done);},300);}else done(n);};
    document.head.appendChild(s);
  }
  function pump(){
    while(pending<6&&next<files.length){
      pending++;load(files[next++],0,function(err){pending--;complete++;window.__SE_CHUNKS.complete=complete;if(err){failed.push(err);console.warn('chunk failed',err);}setTimeout(pump,20);});
    }
  }
  pump();
})();

