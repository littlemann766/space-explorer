/* Phase 65 chunk (lazy): TIME SPEED as its own control, separate from SHIP SPEED. Gradual 1-1.5-2-3-5-7 ladder from real time to 1 Gyr/s,
   typed value + unit, forward/back, pause, big date readout. Planets follow their orbit elements inside the planet clock's range;
   beyond about 270,000 years the game keeps counting time and says so (est.). */
(function(){
if (window.P65) return;
var Y = 31557600, P65 = window.P65 = { rate:1, dir:1, paused:false, off:0, last:performance.now() };
var L = [[1, 'real time'], [10, '10 s/s'], [60, '1 min/s'], [600, '10 min/s'], [3600, '1 hr/s'], [21600, '6 hr/s'], [86400, '1 day/s'], [604800, '1 wk/s'], [2629800, '1 mo/s'], [7889400, '3 mo/s'], [15778800, '6 mo/s']], m = [1, 1.5, 2, 3, 5, 7];
for (var e = 0; e <= 9; e++) m.forEach(function(k){ var y = k*Math.pow(10, e); if (y > 1e9 + 1) return; L.push([y*Y, y >= 1e9 ? (y/1e9) + ' Gyr/s' : y >= 1e6 ? (y/1e6) + ' Myr/s' : y >= 1e3 ? (y/1e3) + 'k yr/s' : y + ' yr/s']); });
P65.L = L; var U = [['sec', 1], ['min', 60], ['hours', 3600], ['days', 86400], ['years', Y], ['kyr', 1e3*Y], ['Myr', 1e6*Y], ['Gyr', 1e9*Y]];
var LIM = 8.5e15, $ = function(id){ return document.getElementById(id); };
function plain(v){ return Number(v.toPrecision(4)).toLocaleString('en-US'); }
function yrs(s){ var y = Math.abs(s)/Y; return y < 1 ? plain(Math.abs(s)/86400) + ' days' : y < 1e6 ? plain(y) + (plain(y) === '1' ? ' year' : ' years') : y < 1e9 ? plain(y/1e6) + ' million years' : plain(y/1e9) + ' billion years'; }
function apply(){ var r = P65.paused ? 0 : P65.dir*P65.rate; if (typeof P14 !== 'undefined') P14.rate = r/1; sync(); }
function set(rate){ P65.rate = Math.max(1, Math.min(1e9*Y, rate)); P65.paused = false; apply(); }
function ui(){ if ($('p65t')) return; var bar = $('p7bar'); if (!bar) return;
  var bt = document.createElement('button'); bt.id = 'p65btn'; bt.textContent = 'Time'; bar.insertBefore(bt, bar.children[2] || null);
  var p = document.createElement('div'); p.id = 'p65t'; p.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:64px;z-index:60;background:rgba(14,20,34,.95);border:1px solid #3c5070;border-radius:12px;padding:10px 12px;color:#e6eefc;font-size:13px;display:none;width:max-content;max-width:94vw;box-sizing:border-box';
  p.innerHTML = '<div style="font-weight:700;margin-bottom:4px">Time speed <span style="font-weight:400;opacity:.75">(separate from ship speed)</span></div>' +
    '<div id="p65date" style="font-size:24px;font-weight:700;margin:2px 0"></div><div id="p65sub" style="opacity:.85;margin-bottom:6px"></div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><button data-a="back" title="Backwards">\u25c0\u25c0</button><button data-a="pause" title="Pause">\u275a\u275a</button><button data-a="real" title="Real time">\u25b6 1\u00d7</button><button data-a="fwd" title="Forwards">\u25b6\u25b6</button>' +
    '<button data-a="dn">\u2212</button><select id="p65lad" style="max-width:150px">' + L.map(function(x, i){ return '<option value="' + i + '">' + x[1] + '</option>'; }).join('') + '</select><button data-a="up">+</button><button data-a="now">Now</button></div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px">Exact: <input id="p65num" type="text" inputmode="decimal" style="width:80px"><select id="p65unit">' + U.map(function(u, i){ return '<option value="' + i + '">' + u[0] + '</option>'; }).join('') + '</select> per second</div>' +
    '<div id="p65note" style="font-size:11px;opacity:.75;margin-top:6px"></div>';
  document.body.appendChild(p);
  bt.addEventListener('click', function(){ var on = p.style.display === 'none'; p.style.display = on ? '' : 'none'; bt.classList.toggle('on', on); bt.blur(); });
  p.addEventListener('click', function(ev){ var a = ev.target.getAttribute && ev.target.getAttribute('data-a'); if (!a) return; var i = idx();
    if (a === 'back'){ P65.dir = -1; P65.paused = false; } else if (a === 'fwd'){ P65.dir = 1; P65.paused = false; } else if (a === 'pause') P65.paused = !P65.paused; else if (a === 'real'){ P65.dir = 1; P65.rate = 1; P65.paused = false; }
    else if (a === 'up') P65.rate = L[Math.min(L.length - 1, i + 1)][0]; else if (a === 'dn') P65.rate = L[Math.max(0, i - 1)][0]; else if (a === 'now'){ P65.off = 0; if (typeof P14 !== 'undefined') P14.t = Date.now(); P65.rate = 1; P65.dir = 1; P65.paused = false; }
    apply(); });
  $('p65lad').addEventListener('change', function(){ set(L[+this.value][0]); });
  var go = function(){ var v = parseFloat(String($('p65num').value).replace(/,/g, '')); if (!(v > 0)) return; set(v*U[+$('p65unit').value][1]); };
  $('p65num').addEventListener('change', go); $('p65num').addEventListener('keydown', function(e){ if (e.key === 'Enter') go(); }); $('p65unit').addEventListener('change', go);
  $('p65num').addEventListener('focus', function(){ this.select(); });
  sync(); }
function idx(){ var i = 0; L.forEach(function(x, k){ if (x[0] <= P65.rate*1.0001) i = k; }); return i; }
function sync(){ var s = $('p65lad'); if (!s) return; s.value = idx(); var n = $('p65num'), u = $('p65unit'); if (document.activeElement !== n && document.activeElement !== u){ var k = 0; U.forEach(function(x, j){ if (P65.rate >= x[1]*0.999) k = j; }); u.value = k; n.value = plain(P65.rate/U[k][1]); } }
function tick(){ var now = performance.now(), dt = Math.min(0.25, (now - P65.last)/1000); P65.last = now; ui();
  if (typeof P14 !== 'undefined' && P65.ls !== undefined && P14.rate !== P65.ls){ P65.paused = P14.rate === 0; if (P14.rate){ P65.rate = Math.abs(P14.rate); P65.dir = P14.rate < 0 ? -1 : 1; } sync(); } /* old planet-time buttons still work */
  var r = P65.paused ? 0 : P65.dir*P65.rate, wantT = Date.now() + (P65.off + r*dt)*1000;
  if (typeof P14 !== 'undefined' && P14.init && Math.abs(wantT) < LIM && Math.abs(P14.t) < LIM*0.999){ P14.rate = r; P65.off = (P14.t - Date.now())/1000; }
  else { P65.off += r*dt; if (typeof P14 !== 'undefined'){ P14.t = Math.max(-LIM, Math.min(LIM, Date.now() + P65.off*1000)); P14.rate = Math.abs(Date.now() + P65.off*1000) < LIM ? r : 0; } }
  if (typeof P14 !== 'undefined') P65.ls = P14.rate;
  var d = $('p65date'); if (!d || $('p65t').style.display === 'none') return;
  var inR = Math.abs(Date.now() + P65.off*1000) < LIM, txt;
  if (inR){ var D = new Date(Date.now() + P65.off*1000), yy = D.getUTCFullYear(); txt = (yy < 0 ? (1 - yy) + ' BC' : yy) + ' \u00b7 ' + D.toISOString().slice(5, 10) + ' ' + D.toISOString().slice(11, 16) + ' UTC'; }
  else txt = (P65.off > 0 ? '+' : '\u2212') + yrs(P65.off) + (P65.off > 0 ? ' from now' : ' ago');
  if (d.textContent !== txt) d.textContent = txt;
  var gy = P65.off/(2.3e8*Y);
  $('p65sub').textContent = (P65.paused ? 'Paused' : (P65.dir < 0 ? 'Backwards at ' : 'Forwards at ') + (P65.rate === 1 ? 'real time' : yrs(P65.rate) + ' per second')) + ' \u00b7 ' + (P65.off >= 0 ? '+' : '\u2212') + yrs(P65.off) + (Math.abs(gy) > 0.01 ? ' \u00b7 ' + plain(Math.abs(gy)) + ' laps of the Sun around the galaxy (~230 Myr each)' : '');
  var y = Math.abs(P65.off)/Y, note = y < 230 ? 'Planets: JPL approximate orbit elements (good 1800\u20132050; approx. further out).' : y < 270000 ? 'Planets: orbit elements carried forward \u2014 est. this far from today.' : 'Beyond about 270,000 years the planet clock stops (est. limit); time keeps counting here. Moving stars and galaxies with time is being added next.';
  if ($('p65note').textContent !== note) $('p65note').textContent = note; }
setInterval(function(){ try { tick(); } catch (e) {} }, 50);
/* the old planet-time limiter would stop time at the date limit; our counter keeps going, so silence its toast loop */
try { if (typeof p32tick === 'function'){ var o32 = p32tick; window.p32tick = p32tick = function(){ if (Math.abs(P65.off) > 8e12) return; return o32.apply(this, arguments); }; } } catch (e) {}
})();
