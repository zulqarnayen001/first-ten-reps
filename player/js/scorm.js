/* SCORM 2004 (4th Edition) runtime calls for The First Ten Reps.
   Finds API_1484_11 in a parent frame or the opener. With no LMS every call is a quiet no-op, so the page works on its own.
   Exposes window.SCORM for the lesson script. */
(function () {
  'use strict';
  function findAPI(win) {
    var tries = 0;
    while (win && tries < 12) {
      try { if (win.API_1484_11) return win.API_1484_11; } catch (e) { return null; }
      if (win.parent && win.parent !== win) { win = win.parent; tries++; } else break;
    }
    return null;
  }
  var api = findAPI(window);
  if (!api) { try { if (window.opener) api = findAPI(window.opener); } catch (e) { api = null; } }
  var live = false, done = false, nInter = 0, saved = null;
  var objIndex = {};

  // after Terminate nothing more is written
  function set(k, v) { if (!live || done) return false; try { return api.SetValue(k, String(v)) === 'true'; } catch (e) { return false; } }
  function get(k) { if (!live) return ''; try { return api.GetValue(k); } catch (e) { return ''; } }
  function iso(ms) { // ISO 8601 duration, e.g. PT12.4S
    var s = Math.max(0, ms) / 1000; var h = Math.floor(s / 3600); s -= h * 3600; var m = Math.floor(s / 60); s -= m * 60;
    return 'PT' + (h ? h + 'H' : '') + (m ? m + 'M' : '') + (Math.round(s * 100) / 100) + 'S';
  }
  var started = Date.now();

  if (api) {
    try { live = api.Initialize('') === 'true'; } catch (e) { live = false; }
  }
  if (live) {
    var status = get('cmi.completion_status');
    if (status === 'not attempted' || status === 'unknown' || !status) set('cmi.completion_status', 'incomplete');
    var entry = get('cmi.entry');
    var sd = get('cmi.suspend_data');
    if (entry === 'resume' && sd) { try { saved = JSON.parse(sd); } catch (e) { saved = null; } }
    var nObj = parseInt(get('cmi.objectives._count') || '0', 10) || 0;
    for (var i = 0; i < nObj; i++) objIndex[get('cmi.objectives.' + i + '.id')] = i;
    ['seeing', 'explaining', 'responding'].forEach(function (id) {
      if (!(id in objIndex)) { var n = Object.keys(objIndex).length; objIndex[id] = n; set('cmi.objectives.' + n + '.id', id); }
    });
    nInter = parseInt(get('cmi.interactions._count') || '0', 10) || 0;
    set('cmi.exit', 'suspend');
    api.Commit('');
  }

  function terminate() {
    if (!live || done) return;
    done = true;
    set('cmi.session_time', iso(Date.now() - started));
    try { api.Commit(''); api.Terminate(''); } catch (e) { /* ignore */ }
  }
  window.addEventListener('pagehide', terminate);

  window.SCORM = {
    get live() { return live; },
    resume: function () { return saved; },
    location: function (loc) { set('cmi.location', String(loc).slice(0, 1000)); },
    suspend: function (obj) {
      var s = JSON.stringify(obj);
      if (s.length >= 4000) { // keep under the limit: drop the response strings first
        var o2 = { ch: obj.ch, b: obj.b, h: obj.h, r: {} }; for (var k in obj.r) o2.r[k] = [obj.r[k][0], obj.r[k][1], '']; s = JSON.stringify(o2);
      }
      set('cmi.suspend_data', s);
    },
    // the index moves on only when the LMS accepted the new interaction's id
    interaction: function (it) {
      var p = 'cmi.interactions.' + nInter + '.';
      if (!set(p + 'id', it.id)) return;
      set(p + 'type', it.type);
      set(p + 'objectives.0.id', it.objective);
      set(p + 'timestamp', new Date().toISOString().replace(/\.\d+Z$/, ''));
      if (it.description) set(p + 'description', String(it.description).slice(0, 250));
      set(p + 'learner_response', it.response);
      set(p + 'result', it.result);
      set(p + 'latency', iso(it.latencyMs));
      set(p + 'weighting', 1);
      nInter++;
    },
    objective: function (id, o) {
      var i = objIndex[id]; if (i == null) return;
      var p = 'cmi.objectives.' + i + '.';
      set(p + 'score.raw', o.raw); set(p + 'score.min', 0); set(p + 'score.max', o.max); set(p + 'score.scaled', (o.raw / o.max).toFixed(4));
      set(p + 'completion_status', o.completed ? 'completed' : 'incomplete');
      set(p + 'success_status', 'unknown');   // no pass rule per skill
    },
    // final result: only once every check is answered
    finish: function (r) {
      set('cmi.score.raw', r.raw); set('cmi.score.min', 0); set('cmi.score.max', r.max); set('cmi.score.scaled', (r.raw / r.max).toFixed(4));
      set('cmi.success_status', r.passed ? 'passed' : 'failed');
      set('cmi.completion_status', 'completed');
    },
    // score so far while checks are still unanswered, and the reset when the learner starts the cases again
    progress: function (r) {
      set('cmi.score.raw', r.raw); set('cmi.score.min', 0); set('cmi.score.max', r.max); set('cmi.score.scaled', (r.raw / r.max).toFixed(4));
      set('cmi.success_status', 'unknown');
      set('cmi.completion_status', 'incomplete');
    },
    likert: function (resp) {
      var p = 'cmi.interactions.' + nInter + '.';
      if (!set(p + 'id', 'level1_use_tomorrow')) return;
      set(p + 'type', 'likert'); set(p + 'weighting', 1); set(p + 'learner_response', String(resp).toLowerCase().replace(/\s+/g, '_'));
      set(p + 'result', 'neutral'); set(p + 'timestamp', new Date().toISOString().replace(/\.\d+Z$/, ''));
      nInter++;
    },
    commit: function () { if (live && !done) try { api.Commit(''); } catch (e) { /* ignore */ } },
    terminate: terminate,
  };
})();
