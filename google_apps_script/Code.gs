/**
 * CLOUDNEX 2K26 — GOOGLE APPS SCRIPT PORTAL & AUTO-ALLOCATION ENGINE
 * 1. Open Extensions > Apps Script, delete everything, paste this file, Save.
 * 2. Run setupSheets() and installFormTrigger() once.
 * 3. Deploy > New deployment > Web app (Execute as: Me, Access: Anyone).
 */

var SHEET_ALLOCATIONS = "Allocations";
var SHEET_PROBLEMS = "ProblemStatements";
var SHEET_REGISTERED = "RegisteredTeams";
var BACKEND_URL = "https://cloudnex2k26.duckdns.org/api/v1";

var FALLBACK_PROBLEMS = [
  { problem_id: "PS-01", problem_number: 1, title: "Autonomous Pit Strategy Optimizer with High-Frequency Telemetry Ingestion" },
  { problem_id: "PS-02", problem_number: 2, title: "Distributed Fault-Tolerant Race Control & Telemetry Gateway" },
  { problem_id: "PS-03", problem_number: 3, title: "Real-Time AI Aerodynamic Anomaly & Sensor Drift Detection Engine" },
  { problem_id: "PS-04", problem_number: 4, title: "Autonomous Aerodynamic Simulation & Cloud HPC Grid" },
  { problem_id: "PS-05", problem_number: 5, title: "Zero-Trust Pit Lane Edge Security & Telemetry Encryption Mesh" },
  { problem_id: "PS-06", problem_number: 6, title: "Autonomous Pit-Stop Telemetry & Predictive Component Failure Engine" },
  { problem_id: "PS-07", problem_number: 7, title: "Live 4K Ultra-HD Onboard Video Streaming & Edge CDN Fabric" },
  { problem_id: "PS-08", problem_number: 8, title: "Sustainable Cloud FinOps & Dynamic Green Compute Autoscaler" },
  { problem_id: "PS-09", problem_number: 9, title: "AI-Driven Tire Degradation & Weather Predictive Microservices" },
  { problem_id: "PS-10", problem_number: 10, title: "Grand Prix Ticket Rush: DDoS-Resilient Serverless Microservices" },
  { problem_id: "PS-11", problem_number: 11, title: "Autonomous Pit-Stop Computer Vision & Pneumatic Telemetry Edge Mesh" },
  { problem_id: "PS-12", problem_number: 12, title: "Grand Prix Global Supply Chain & Budget-Cap Asset Tracking ERP" },
  { problem_id: "PS-13", problem_number: 13, title: "FIA Race Steward AI Video Analytics & Track-Limit Infringement Engine" },
  { problem_id: "PS-14", problem_number: 14, title: "Connected Cockpit Biometrics & Driver Cognitive Fatigue Telemetry" },
  { problem_id: "PS-15", problem_number: 15, title: "Grand Prix Hybrid Energy Recovery (ERS-K / ERS-H) Predictive Cloud Optimizer" },
  { problem_id: "PS-16", problem_number: 16, title: "Grand Prix Distributed Brake-by-Wire & Dynamic Thermal Dissipation Telemetry" },
  { problem_id: "PS-17", problem_number: 17, title: "Autonomous Safety Car & Virtual Safety Car (VSC) Speed Delta Compliance Cloud Monitor" },
  { problem_id: "PS-18", problem_number: 18, title: "Grand Prix Pit Stop Crew Computer Vision & Sub-Two-Second Gantry Synchronizer" },
  { problem_id: "PS-19", problem_number: 19, title: "Race Control Distributed Multi-Camera Track Limits & Acoustic Curb Telemetry Engine" },
  { problem_id: "PS-20", problem_number: 20, title: "Pit-to-Car Multi-Channel Encrypted Radio & Acoustic AI Speech-to-Telemetry Synthesizer" }
];

// -----------------------------------------------------------------------------
// HTTP HANDLERS
// -----------------------------------------------------------------------------
function doGet(e) {
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action.toUpperCase() : "";
  var teamParam = (e && e.parameter && e.parameter.team) ? e.parameter.team.trim() : "";

  if (action === "GET_ALLOCATIONS") return jsonOut({ status: "SUCCESS", allocations: getAllocationsFromSheet(false), synced_at: new Date().toISOString() });
  if (action === "GET_PROBLEMS") return jsonOut({ status: "SUCCESS", problems: getProblemsFromSheet(), synced_at: new Date().toISOString() });
  if (action === "LOOKUP") return jsonOut(lookupTeamProblem(teamParam));

  return renderParticipantHtmlPortal(teamParam);
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) return jsonOut({ status: "ERROR", message: "No payload received" });
    var p = JSON.parse(e.postData.contents);
    var action = (p.action || "").toUpperCase();

    if (action === "SYNC_ALLOCATIONS") return jsonOut({ status: "SUCCESS", count: saveAllocationsToSheet(p.teams || []) });
    if (action === "SYNC_PROBLEM_STATEMENTS") return jsonOut({ status: "SUCCESS", count: saveProblemsToSheet(p.problems || []) });
    if (action === "LOOKUP") return jsonOut(lookupTeamProblem(p.team || p.team_id || ""));

    return jsonOut({ status: "IGNORED", message: "Unknown action: " + action });
  } catch (err) {
    return jsonOut({ status: "ERROR", message: err.toString() });
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// -----------------------------------------------------------------------------
// SHEET SETUP & FORM TRIGGER
// -----------------------------------------------------------------------------
function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheet(ss, SHEET_ALLOCATIONS, ["Team ID", "Team Name", "Leader Name", "Leader Email", "Problem ID", "Problem Title", "Allocated At", "Sync Status"], "#8B0000");
  ensureSheet(ss, SHEET_REGISTERED, ["Team ID", "Team Name", "Leader Name", "Leader Email", "Synced At"], "#0F172A");
  var pSheet = ensureSheet(ss, SHEET_PROBLEMS, ["Problem ID", "Problem Number", "Title", "Tagline", "Scenario", "Description", "Functional Requirements", "Technical Constraints", "Deliverables", "Updated At"], "#1E293B");
  if (pSheet.getLastRow() <= 1) saveProblemsToSheet(fetchProblemsFromBackend() || FALLBACK_PROBLEMS);
  getRegisteredTeamsMap(true);
}

function ensureSheet(ss, name, headers, bgColor) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground(bgColor).setFontColor("#FFFFFF");
    sh.setFrozenRows(1);
  }
  return sh;
}

function installFormTrigger() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === "onFormSubmit") ScriptApp.deleteTrigger(triggers[i]);
  }
  ScriptApp.newTrigger("onFormSubmit").forSpreadsheet(ss).onFormSubmit().create();
}

// -----------------------------------------------------------------------------
// BACKEND & REGISTERED TEAM HELPERS
// -----------------------------------------------------------------------------
function fetchJson(path, options) {
  try {
    var opts = options || {};
    opts.muteHttpExceptions = true;
    var resp = UrlFetchApp.fetch(BACKEND_URL + path, opts);
    if (resp.getResponseCode() === 200) return JSON.parse(resp.getContentText());
  } catch (err) {
    Logger.log("Backend fetch skipped (" + path + "): " + err);
  }
  return null;
}

function fetchProblemsFromBackend() {
  var data = fetchJson("/integrations/problems-list");
  return (data && data.problems && data.problems.length) ? data.problems : null;
}

function getRegisteredTeamsMap(forceFetch) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var map = {};
  var regSheet = ss.getSheetByName(SHEET_REGISTERED);

  if (regSheet && regSheet.getLastRow() > 1) {
    var rows = regSheet.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) addTeamToMap(map, rows[i][0], rows[i][1], rows[i][2], rows[i][3]);
  }
  var allocSheet = ss.getSheetByName(SHEET_ALLOCATIONS);
  if (allocSheet && allocSheet.getLastRow() > 1) {
    var aRows = allocSheet.getDataRange().getValues();
    for (var j = 1; j < aRows.length; j++) addTeamToMap(map, aRows[j][0], aRows[j][1], aRows[j][2], aRows[j][3]);
  }

  if (forceFetch || Object.keys(map).length === 0) {
    var data = fetchJson("/integrations/allocations-list");
    if (data && data.teams && data.teams.length) {
      saveRegisteredTeamsToSheet(data.teams);
      for (var k = 0; k < data.teams.length; k++) {
        var t = data.teams[k];
        addTeamToMap(map, t.team_id, t.team_name, t.leader_name, t.leader_email || t.email);
      }
    }
  }
  return map;
}

function addTeamToMap(map, tid, tname, leader, email) {
  var id = String(tid || "").trim();
  var name = String(tname || "").trim();
  if (!id && !name) return;
  var obj = { team_id: id, team_name: name, leader_name: String(leader || "").trim(), leader_email: String(email || "").trim().toLowerCase() };
  if (id && !map[id.toLowerCase()]) map[id.toLowerCase()] = obj;
  if (name && !map[name.toLowerCase()]) map[name.toLowerCase()] = obj;
}

function saveRegisteredTeamsToSheet(teamsList) {
  if (!teamsList || !teamsList.length) return;
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ensureSheet(ss, SHEET_REGISTERED, ["Team ID", "Team Name", "Leader Name", "Leader Email", "Synced At"], "#0F172A");
  var byId = {};

  if (sh.getLastRow() > 1) {
    var ex = sh.getDataRange().getValues();
    for (var i = 1; i < ex.length; i++) {
      var id = String(ex[i][0] || "").trim();
      if (id) byId[id.toLowerCase()] = [id, String(ex[i][1] || ""), String(ex[i][2] || ""), String(ex[i][3] || ""), String(ex[i][4] || "")];
    }
  }
  var now = new Date().toISOString();
  for (var j = 0; j < teamsList.length; j++) {
    var t = teamsList[j];
    var tid = String(t.team_id || "").trim();
    if (tid) byId[tid.toLowerCase()] = [tid, t.team_name || "", t.leader_name || "", t.leader_email || t.email || "", now];
  }
  writeTableRows(sh, Object.keys(byId).sort().map(function (k) { return byId[k]; }));
}

function writeTableRows(sheet, rows) {
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clearContent();
  if (rows.length > 0) sheet.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

// -----------------------------------------------------------------------------
// PROBLEM STATEMENTS & ALLOCATIONS SHEETS
// -----------------------------------------------------------------------------
function getProblemsFromSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_PROBLEMS);
  var problems = [];
  var seen = {};

  if (sh && sh.getLastRow() > 1) {
    var rows = sh.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      var r = rows[i];
      var pid = String(r[0] || "").trim();
      if (!pid) continue;
      seen[pid.toUpperCase()] = true;
      problems.push({
        problem_id: pid,
        problem_number: Number(r[1]) || i,
        title: String(r[2] || ""),
        tagline: String(r[3] || ""),
        scenario: String(r[4] || ""),
        description: String(r[5] || ""),
        functional_requirements: parseListCell(r[6]),
        technical_constraints: parseListCell(r[7]),
        deliverables: parseListCell(r[8]),
        updated_at: String(r[9] || "")
      });
    }
  }
  for (var d = 0; d < FALLBACK_PROBLEMS.length; d++) {
    var fp = FALLBACK_PROBLEMS[d];
    if (!seen[fp.problem_id.toUpperCase()]) problems.push(fp);
  }
  return problems;
}

function parseListCell(val) {
  if (typeof val === "string" && val.indexOf("[") === 0) {
    try { return JSON.parse(val); } catch (e) {}
  }
  return String(val || "").split("\n").filter(Boolean);
}

function saveProblemsToSheet(list) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ensureSheet(ss, SHEET_PROBLEMS, ["Problem ID", "Problem Number", "Title", "Tagline", "Scenario", "Description", "Functional Requirements", "Technical Constraints", "Deliverables", "Updated At"], "#1E293B");
  var now = new Date().toISOString();
  var rows = [];
  for (var i = 0; i < list.length; i++) {
    var p = list[i];
    var num = p.problem_number || (i + 1);
    rows.push([
      p.problem_id || ("PS-" + ("0" + num).slice(-2)), num, p.title || "", p.tagline || "", p.scenario || "",
      p.description || "", JSON.stringify(p.functional_requirements || []), JSON.stringify(p.technical_constraints || []),
      JSON.stringify(p.deliverables || []), p.updated_at || now
    ]);
  }
  writeTableRows(sh, rows);
  return rows.length;
}

function cleanPid(v) {
  var s = String(v || "").trim();
  return s.toUpperCase() === "UNASSIGNED" ? "" : s;
}

function cleanTitle(v) {
  var s = String(v || "").trim();
  return s.toLowerCase() === "pending allocation" ? "" : s;
}

function pickBalancedProblem(problems, allocations) {
  var counts = {};
  for (var i = 0; i < problems.length; i++) counts[String(problems[i].problem_id).toUpperCase()] = 0;
  for (var j = 0; j < allocations.length; j++) {
    var pid = String(allocations[j].assigned_problem_id || "").toUpperCase();
    if (pid && counts[pid] !== undefined) counts[pid]++;
  }
  var minCnt = 999999;
  for (var k in counts) if (counts[k] < minCnt) minCnt = counts[k];
  var pool = problems.filter(function (p) { return counts[String(p.problem_id).toUpperCase()] === minCnt; });
  return pool[Math.floor(Math.random() * pool.length)] || problems[0];
}

function getAllocationsFromSheet(skipAuto) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var problems = getProblemsFromSheet();
  var titleById = {};
  for (var p = 0; p < problems.length; p++) titleById[String(problems[p].problem_id).toLowerCase()] = problems[p].title || "";

  var allocations = [];
  var seen = {};
  var sh = ss.getSheetByName(SHEET_ALLOCATIONS);

  if (sh && sh.getLastRow() > 1) {
    var data = sh.getDataRange().getValues();
    for (var i = 1; i < data.length; i++) {
      var r = data[i], tid = String(r[0] || "").trim(), tname = String(r[1] || "").trim();
      if (!tid && !tname) continue;
      var pid = cleanPid(r[4]), ptitle = cleanTitle(r[5]) || (pid ? (titleById[pid.toLowerCase()] || "") : "");
      allocations.push({
        team_id: tid, team_name: tname, leader_name: String(r[2] || ""), leader_email: String(r[3] || ""),
        assigned_problem_id: pid, assigned_problem_title: ptitle, problem_id: pid, problem_title: ptitle,
        allocated_at: String(r[6] || ""), sync_status: String(r[7] || "SYNCED")
      });
      if (tid) seen[tid.toLowerCase()] = allocations.length - 1;
    }
  }

  var formSheet = findFormResponseSheet(ss);
  if (formSheet && formSheet.getLastRow() > 1) {
    var fData = formSheet.getDataRange().getValues();
    var cols = detectFormColumns(fData[0]);
    if (cols.tid !== -1 || cols.tname !== -1) {
      var regMap = skipAuto ? {} : getRegisteredTeamsMap(false);
      var newAuto = [];
      for (var rowIdx = 1; rowIdx < fData.length; rowIdx++) {
        var fRow = fData[rowIdx];
        var fTid = cols.tid !== -1 ? String(fRow[cols.tid] || "").trim() : "";
        var fTname = cols.tname !== -1 ? String(fRow[cols.tname] || "").trim() : "";
        var fProb = cols.prob !== -1 ? String(fRow[cols.prob] || "").trim() : "";
        if (!fTid && !fTname) continue;

        var key = (fTid || fTname).toLowerCase();
        var regTeam = regMap[key] || null;
        if (!regTeam && !skipAuto) {
          regMap = getRegisteredTeamsMap(true);
          regTeam = regMap[key] || null;
        }
        if (!regTeam) continue;

        var cTid = regTeam.team_id || fTid, cKey = cTid.toLowerCase();
        if (seen[cKey] !== undefined && (allocations[seen[cKey]].assigned_problem_id || allocations[seen[cKey]].assigned_problem_title)) continue;

        var parsed = splitProblemField(fProb, titleById);
        if (!parsed.pid && !parsed.ptitle && !skipAuto) {
          var picked = pickBalancedProblem(problems, allocations);
          if (picked) { parsed.pid = picked.problem_id; parsed.ptitle = picked.title; }
        }
        if (!parsed.pid && !parsed.ptitle) continue;

        var entry = {
          team_id: cTid, team_name: regTeam.team_name || fTname,
          leader_name: regTeam.leader_name || (cols.leader !== -1 ? String(fRow[cols.leader] || "") : ""),
          leader_email: regTeam.leader_email || (cols.email !== -1 ? String(fRow[cols.email] || "") : ""),
          assigned_problem_id: parsed.pid, assigned_problem_title: parsed.ptitle,
          problem_id: parsed.pid, problem_title: parsed.ptitle,
          allocated_at: fRow[0] ? String(fRow[0]) : new Date().toISOString(),
          sync_status: "GOOGLE_FORM_AUTO", submitted: true
        };
        if (seen[cKey] !== undefined) allocations[seen[cKey]] = entry;
        else { allocations.push(entry); seen[cKey] = allocations.length - 1; }
        newAuto.push(entry);
      }
      if (newAuto.length > 0 && sh) saveAllocationsToSheet(newAuto);
    }
  }
  return allocations;
}

function saveAllocationsToSheet(teamsList) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ensureSheet(ss, SHEET_ALLOCATIONS, ["Team ID", "Team Name", "Leader Name", "Leader Email", "Problem ID", "Problem Title", "Allocated At", "Sync Status"], "#8B0000");
  saveRegisteredTeamsToSheet(teamsList);

  var existing = getAllocationsFromSheet(true);
  var teamMap = {};
  for (var i = 0; i < existing.length; i++) teamMap[existing[i].team_id.toLowerCase()] = existing[i];

  for (var j = 0; j < teamsList.length; j++) {
    var t = teamsList[j], tid = String(t.team_id || "").trim();
    if (!tid) continue;
    var prev = teamMap[tid.toLowerCase()];
    var finalPid = cleanPid(t.assigned_problem_id || t.problem_id) || (prev ? prev.assigned_problem_id : "");
    var finalTitle = cleanTitle(t.assigned_problem_title || t.problem_title) || (prev ? prev.assigned_problem_title : "");
    teamMap[tid.toLowerCase()] = {
      team_id: tid,
      team_name: t.team_name || (prev ? prev.team_name : ""),
      leader_name: t.leader_name || (prev ? prev.leader_name : ""),
      leader_email: t.email || t.leader_email || (prev ? prev.leader_email : ""),
      assigned_problem_id: finalPid,
      assigned_problem_title: finalTitle,
      allocated_at: finalPid ? (t.allocated_at || (prev ? prev.allocated_at : "") || new Date().toISOString()) : "",
      sync_status: t.sync_status || (finalPid ? "SYNCED_CLOUDNEX" : "REGISTERED_ONLY")
    };
  }

  var rows = Object.keys(teamMap).sort().map(function (k) {
    var it = teamMap[k];
    return [it.team_id, it.team_name, it.leader_name, it.leader_email, it.assigned_problem_id, it.assigned_problem_title, it.allocated_at, it.sync_status];
  });
  writeTableRows(sh, rows);
  return rows.length;
}

function findFormResponseSheet(ss) {
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var n = sheets[i].getName().toLowerCase();
    if (n !== SHEET_ALLOCATIONS.toLowerCase() && n !== SHEET_REGISTERED.toLowerCase() && n !== SHEET_PROBLEMS.toLowerCase() && (n.indexOf("form") !== -1 || n.indexOf("response") !== -1)) {
      return sheets[i];
    }
  }
  return null;
}

function detectFormColumns(headers) {
  var cols = { tid: -1, tname: -1, leader: -1, email: -1, prob: -1 };
  for (var c = 0; c < headers.length; c++) {
    var h = String(headers[c] || "").toLowerCase();
    if (cols.tid === -1 && (h.indexOf("team id") !== -1 || h === "teamid" || h === "team_id")) cols.tid = c;
    else if (cols.tname === -1 && (h.indexOf("team name") !== -1 || h === "team")) cols.tname = c;
    else if (cols.leader === -1 && (h.indexOf("leader") !== -1 || h.indexOf("name") !== -1)) cols.leader = c;
    else if (cols.email === -1 && h.indexOf("email") !== -1) cols.email = c;
    if (cols.prob === -1 && (h.indexOf("problem") !== -1 || h.indexOf("statement") !== -1)) cols.prob = c;
  }
  return cols;
}

function splitProblemField(raw, titleById) {
  var pid = "", ptitle = "";
  if (raw) {
    var m = raw.match(/^(PS-\d+)\s*[:\-]?\s*(.*)$/i);
    if (m) {
      pid = m[1].toUpperCase();
      ptitle = (m[2] || "").trim() || (titleById[pid.toLowerCase()] || "");
    } else {
      ptitle = raw;
    }
  }
  return { pid: pid, ptitle: ptitle };
}

// -----------------------------------------------------------------------------
// GOOGLE FORM SUBMIT TRIGGER (Instant Auto-Allocation for Registered Teams)
// -----------------------------------------------------------------------------
function onFormSubmit(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = (e && e.range) ? e.range.getSheet() : ss.getActiveSheet();
    var rowIdx = (e && e.range) ? e.range.getRow() : sh.getLastRow();
    var headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
    var values = (e && e.values) ? e.values : sh.getRange(rowIdx, 1, 1, sh.getLastColumn()).getValues()[0];
    var cols = detectFormColumns(headers);

    var teamId = cols.tid !== -1 ? String(values[cols.tid] || "").trim() : "";
    var teamName = cols.tname !== -1 ? String(values[cols.tname] || "").trim() : "";
    var email = cols.email !== -1 ? String(values[cols.email] || "").trim() : "";
    var probRaw = cols.prob !== -1 ? String(values[cols.prob] || "").trim() : "";
    if (!teamId && !teamName && !email) return;

    var regMap = getRegisteredTeamsMap(true);
    var regTeam = regMap[(teamId || teamName).toLowerCase()] || null;
    if (!regTeam) return; // Ignore unregistered submissions

    var parsed = splitProblemField(probRaw, {});
    var nowIso = new Date().toISOString();
    var pid = parsed.pid, ptitle = parsed.ptitle;

    var apiRes = fetchJson("/integrations/google-form-allocate", {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({
        team_id: regTeam.team_id,
        team_name: regTeam.team_name,
        leader_email: regTeam.leader_email || email,
        assigned_problem_id: pid,
        assigned_problem_title: ptitle,
        allocated_at: nowIso,
        source: "GOOGLE_FORM_AUTO"
      })
    });

    if (apiRes && apiRes.status === "IGNORED_UNREGISTERED") return;
    if (apiRes && (apiRes.assigned_problem_id || apiRes.assigned_problem_title)) {
      pid = apiRes.assigned_problem_id || pid;
      ptitle = apiRes.assigned_problem_title || ptitle;
    }

    if (!pid && !ptitle) {
      var picked = pickBalancedProblem(getProblemsFromSheet(), getAllocationsFromSheet(true));
      if (picked) { pid = picked.problem_id; ptitle = picked.title; }
    }
    if (pid || ptitle) {
      saveAllocationsToSheet([{
        team_id: regTeam.team_id, team_name: regTeam.team_name, leader_name: regTeam.leader_name,
        leader_email: regTeam.leader_email || email, assigned_problem_id: pid, assigned_problem_title: ptitle,
        allocated_at: nowIso, sync_status: "GOOGLE_FORM_AUTO"
      }]);
    }
  } catch (err) {
    Logger.log("onFormSubmit error: " + err);
  }
}

// -----------------------------------------------------------------------------
// PORTAL TEAM LOOKUP (Visible Immediately on Google Form Without Admin Approval)
// -----------------------------------------------------------------------------
function lookupTeamProblem(teamQuery) {
  if (!teamQuery) return { status: "ERROR", message: "Please enter your Team ID." };

  // 1. Live lookup / registered auto-allocation on backend first (no admin approval needed in Google portal)
  var live = fetchJson("/integrations/team-problem?team=" + encodeURIComponent(teamQuery.trim()));
  if (live && live.status === "ALLOCATED") {
    saveAllocationsToSheet([{
      team_id: live.team_id, team_name: live.team_name, leader_name: live.leader_name,
      assigned_problem_id: live.problem_id, assigned_problem_title: live.problem_title,
      allocated_at: live.allocated_at || new Date().toISOString(), sync_status: "SYNCED_CLOUDNEX"
    }]);
    return live;
  }

  // 2. Local sheet lookup + offline balanced fallback for registered teams
  var clean = teamQuery.trim().toLowerCase();
  var allocations = getAllocationsFromSheet(false);
  var matchedTeam = null;
  for (var i = 0; i < allocations.length; i++) {
    var a = allocations[i];
    if (a.team_id.toLowerCase() === clean || a.team_name.toLowerCase() === clean || a.leader_name.toLowerCase() === clean || (a.leader_email && a.leader_email.toLowerCase() === clean)) {
      matchedTeam = a;
      break;
    }
  }

  var problems = getProblemsFromSheet();
  var pid = matchedTeam ? cleanPid(matchedTeam.assigned_problem_id) : "";
  var ptitle = matchedTeam ? cleanTitle(matchedTeam.assigned_problem_title) : "";

  if (!matchedTeam || (!pid && !ptitle)) {
    var regMap = getRegisteredTeamsMap(true);
    var regTeam = regMap[clean] || null;
    if (!regTeam) {
      return { status: "NOT_FOUND", message: "Team '" + teamQuery + "' is not registered on the CLOUDNEX webpage. Please register first or verify your Team ID." };
    }
    var picked = pickBalancedProblem(problems, allocations);
    if (!picked) return { status: "PENDING_ALLOCATION", message: "No problem statements configured yet." };
    saveAllocationsToSheet([{
      team_id: regTeam.team_id, team_name: regTeam.team_name, leader_name: regTeam.leader_name, leader_email: regTeam.leader_email,
      assigned_problem_id: picked.problem_id, assigned_problem_title: picked.title, allocated_at: new Date().toISOString(), sync_status: "GOOGLE_FORM_AUTO"
    }]);
    return formatProblemResponse(regTeam, picked, picked.problem_id, picked.title);
  }

  var matchedProb = findMatchingProblem(problems, pid, ptitle);
  return formatProblemResponse(matchedTeam, matchedProb, pid, ptitle);
}

function findMatchingProblem(problems, pid, title) {
  var pLow = String(pid || "").trim().toLowerCase();
  var tLow = String(title || "").trim().toLowerCase();
  var m = pLow.match(/(\d+)/);
  var pNum = m ? parseInt(m[1], 10) : null;
  for (var i = 0; i < problems.length; i++) {
    var cur = problems[i], cid = String(cur.problem_id || "").toLowerCase();
    if (pLow && cid === pLow) return cur;
    if (pNum !== null && (cid === ("ps-" + ("0" + pNum).slice(-2)) || Number(cur.problem_number) === pNum)) return cur;
    if (tLow && String(cur.title || "").trim().toLowerCase() === tLow) return cur;
  }
  return null;
}

function formatProblemResponse(team, prob, fallbackId, fallbackTitle) {
  return {
    status: "ALLOCATED",
    team_id: team.team_id,
    team_name: team.team_name,
    leader_name: team.leader_name,
    problem_id: prob ? prob.problem_id : (fallbackId || "PS-01"),
    problem_number: prob ? prob.problem_number : 1,
    problem_title: prob ? prob.title : (fallbackTitle || ("Problem " + fallbackId)),
    tagline: (prob && prob.tagline) ? prob.tagline : "Synced from Race Control Allocation",
    scenario: (prob && (prob.scenario || prob.description)) ? (prob.scenario || prob.description) : (fallbackTitle || "Refer to Race Control briefing."),
    description: (prob && prob.description) ? prob.description : "",
    functional_requirements: (prob && prob.functional_requirements) ? prob.functional_requirements : [],
    technical_constraints: (prob && prob.technical_constraints) ? prob.technical_constraints : [],
    deliverables: (prob && prob.deliverables) ? prob.deliverables : []
  };
}

// -----------------------------------------------------------------------------
// COMPACT HTML PORTAL UI
// -----------------------------------------------------------------------------
function renderParticipantHtmlPortal(initialTeam) {
  var safeInitial = initialTeam ? initialTeam.replace(/"/g, "&quot;") : "";
  var html = '<!DOCTYPE html><html><head><base target="_top"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>CLOUDNEX 2K26 — Problem Portal</title>' +
    '<style>' +
    '*{box-sizing:border-box;margin:0;padding:0}' +
    'body{background:#0a0c10;color:#f1f5f9;font-family:Inter,Arial,sans-serif;padding:24px 16px}' +
    '.wrap{max-width:820px;margin:0 auto}' +
    '.card{background:#11151c;border:1px solid #232a36;border-radius:14px;padding:22px;margin-bottom:18px}' +
    '.top{border-top:4px solid #E10600;text-align:center}' +
    '.brand{font-size:24px;font-weight:900;letter-spacing:2px}.brand span{color:#E10600}' +
    '.sub{font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:1.2px;margin-top:6px}' +
    '.row{display:flex;gap:10px;margin-top:10px}@media(max-width:600px){.row{flex-direction:column}}' +
    'input{flex:1;background:#080b0f;border:1px solid #2d3748;color:#fff;padding:12px 14px;border-radius:10px;font-size:14px;text-transform:uppercase}' +
    'button{background:#E10600;color:#fff;border:0;padding:12px 20px;border-radius:10px;font-weight:700;cursor:pointer}' +
    '.err{display:none;background:rgba(225,6,0,.12);border:1px solid rgba(225,6,0,.35);color:#fca5a5;padding:14px;border-radius:10px;margin-bottom:16px;text-align:center}' +
    '.res{display:none}.hdr{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #232a36;padding-bottom:12px;margin-bottom:14px}' +
    '.pill{background:#E10600;color:#fff;font-size:11px;font-weight:800;padding:4px 10px;border-radius:6px;display:inline-block;margin-bottom:8px}' +
    '.tag{color:#38bdf8;font-size:13px;margin:6px 0 14px}' +
    '.box{background:#080b0f;border:1px solid #1e2634;padding:14px;border-radius:10px;font-size:13.5px;line-height:1.6;color:#cbd5e1;margin-bottom:14px}' +
    'ul{list-style:none;display:flex;flex-direction:column;gap:8px}li{background:#0d1117;border-left:3px solid #38bdf8;padding:9px 12px;font-size:13px}' +
    '</style></head><body><div class="wrap">' +
    '<div class="card top"><div class="brand">CLOUDNEX <span>2K26</span></div>' +
    '<div class="sub">GM University &bull; Official Problem Statement Allocation Portal</div></div>' +
    '<div class="card"><div style="font-size:12px;color:#94a3b8;font-weight:700">ENTER REGISTERED TEAM ID</div>' +
    '<div class="row"><input id="teamInput" placeholder="e.g. T-01" value="' + safeInitial + '">' +
    '<button id="btn" onclick="lookup()">Reveal Problem Statement</button></div></div>' +
    '<div id="err" class="err"></div>' +
    '<div id="res" class="card res"><div class="hdr"><strong id="tOut"></strong><span style="color:#34d399;font-size:12px;font-weight:700">ALLOCATED</span></div>' +
    '<div class="pill" id="pId"></div><h2 id="pTitle"></h2><div class="tag" id="pTag"></div>' +
    '<div class="box" id="pScen"></div><ul id="pList"></ul></div></div>' +
    '<script>function lookup(){var t=document.getElementById("teamInput").value.trim(),err=document.getElementById("err"),res=document.getElementById("res"),b=document.getElementById("btn");' +
    'if(!t){err.innerText="Please enter your Team ID.";err.style.display="block";res.style.display="none";return;}' +
    'b.innerText="Searching...";b.disabled=true;err.style.display="none";' +
    'google.script.run.withSuccessHandler(function(d){b.innerText="Reveal Problem Statement";b.disabled=false;' +
    'if(!d||d.status!=="ALLOCATED"){err.innerText=(d&&d.message)||"Allocation pending.";err.style.display="block";res.style.display="none";return;}' +
    'document.getElementById("tOut").innerText="TEAM "+(d.team_id||t).toUpperCase();' +
    'document.getElementById("pId").innerText=d.problem_id||"PS-01";document.getElementById("pTitle").innerText=d.problem_title||"";' +
    'document.getElementById("pTag").innerText=d.tagline||"";document.getElementById("pScen").innerText=d.scenario||d.description||"Refer to Race Control briefing.";' +
    'var ul=document.getElementById("pList");ul.innerHTML="";var items=(d.deliverables&&d.deliverables.length)?d.deliverables:(d.functional_requirements||[]);' +
    'for(var i=0;i<items.length;i++){var li=document.createElement("li");li.innerText=items[i];ul.appendChild(li);}' +
    'err.style.display="none";res.style.display="block";})' +
    '.withFailureHandler(function(e){b.innerText="Reveal Problem Statement";b.disabled=false;err.innerText="Lookup error: "+(e.message||e);err.style.display="block";res.style.display="none";})' +
    '.lookupTeamProblem(t);}window.onload=function(){if(document.getElementById("teamInput").value.trim())lookup();};</script>' +
    '</body></html>';
  return HtmlService.createHtmlOutput(html).setTitle("CLOUDNEX 2K26 — Problem Portal").setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
