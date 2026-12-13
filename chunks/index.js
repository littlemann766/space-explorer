/* chunk index: lists the lazy chunks so new features never need the 24 MB page to change */
(function(){ var v = (typeof P57_BUILD !== 'undefined' ? encodeURIComponent(P57_BUILD) : '1') + '-' + Date.now().toString(36).slice(0, 5);
  ['p65_time.js', 'p66_mwfield.js', 'p67_frame.js', 'p68_sunmark.js', 'p69_sstars.js', 'p70_galmove.js', 'p71_starmove.js', 'p72_orbitcam.js'].forEach(function(n){ var s = document.createElement('script'); s.src = 'chunks/' + n + '?v=' + v; s.async = true; s.onerror = function(){ console.warn('chunk failed', n); }; document.head.appendChild(s); }); })();
