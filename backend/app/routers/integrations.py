import asyncio
from datetime import datetime
import json
import logging
import random
import re
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
import httpx
from pydantic import BaseModel

from app.database import db_manager
from app.websocket_manager import ws_manager
from app.routers.rounds import invalidate_rounds_cache

logger = logging.getLogger("cloudnex.integrations")

router = APIRouter(prefix="/integrations", tags=["Google Form & Sheets Integrations"])


class GoogleFormSyncRequest(BaseModel):
    team_identifier: str  # Team ID, Team Name, or Leader Name/Email
    form_response_id: Optional[str] = None
    timestamp: Optional[str] = None


@router.get("/team-problem")
async def get_team_problem(
    team: str = Query(..., description="Team ID, Team Name, or Leader Name")
):
    """
    Public lookup endpoint for Google Apps Script & Google Forms.
    Given a registered Team ID, Team Name, or Leader Name, returns their assigned problem statement.
    If no problem is allocated yet, auto-allocates a balanced problem statement immediately
    for registered teams without requiring admin approval, locks webpage allocation to Google Forms,
    and reveals it across Google Form, Participant Dashboard, and Admin Dashboard.
    """
    teams_col = db_manager.get_collection("teams")
    problems_col = db_manager.get_collection("problem_statements")
    allocations_col = db_manager.get_collection("allocations")
    config_col = db_manager.get_collection("allocation_config")
    rounds_col = db_manager.get_collection("rounds")

    query_str = team.strip()
    escaped_q = re.escape(query_str)
    # Case-insensitive search on team_id, team_name, or leader_name
    team_doc = teams_col.find_one({
        "$or": [
            {"team_id": {"$regex": f"^{escaped_q}$", "$options": "i"}},
            {"team_name": {"$regex": f"^{escaped_q}$", "$options": "i"}},
            {"leader_name": {"$regex": f"^{escaped_q}$", "$options": "i"}},
            {"email": {"$regex": f"^{escaped_q}$", "$options": "i"}},
            {"username": {"$regex": f"^{escaped_q}$", "$options": "i"}}
        ]
    })

    if not team_doc or team_doc.get("is_eliminated"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Team '{team}' is not registered on the CLOUDNEX webpage."
        )

    assigned_pid = str(team_doc.get("assigned_problem_id") or "").strip()
    if assigned_pid.upper() == "UNASSIGNED":
        assigned_pid = ""
    assigned_pnum = team_doc.get("assigned_problem_number")

    problem_doc = None
    if assigned_pid:
        problem_doc = problems_col.find_one({"problem_id": {"$regex": f"^{re.escape(assigned_pid)}$", "$options": "i"}})
    elif assigned_pnum:
        problem_doc = problems_col.find_one({"problem_number": assigned_pnum})

    if not problem_doc:
        now_iso = datetime.utcnow().isoformat()
        all_problems = list(problems_col.find())
        if assigned_pid or assigned_pnum or team_doc.get("assigned_problem_title"):
            problem_doc = _resolve_or_create_problem_for_sync(
                problems_col,
                all_problems,
                {},
                assigned_pid,
                assigned_pnum,
                str(team_doc.get("assigned_problem_title") or ""),
                now_iso,
            )
        else:
            problem_doc = _pick_balanced_problem(all_problems, teams_col)

        if not problem_doc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="No problem statements configured in database."
            )

        _assign_problem_to_registered_team(
            team_doc,
            problem_doc,
            teams_col,
            allocations_col,
            now_iso,
            "GOOGLE_FORM_AUTO",
        )
        await _finalize_google_form_sync_state(
            problems_col, rounds_col, config_col, 1, "GOOGLE_FORM_AUTO", now_iso
        )
        try:
            asyncio.create_task(push_allocations_to_google_script())
        except Exception:
            pass
    else:
        # Ensure already-assigned problem is visible on participant portal without waiting for admin approval
        if not problem_doc.get("is_published"):
            now_iso = datetime.utcnow().isoformat()
            problems_col.update_one({"problem_id": problem_doc.get("problem_id")}, {"$set": {"is_published": True, "updated_at": now_iso}})
            for r_n in [1, 2, 3]:
                rounds_col.update_one({"round_number": r_n}, {"$set": {"problem_published": True, "updated_at": now_iso}})
            invalidate_rounds_cache()

    return {
        "status": "ALLOCATED",
        "team_id": team_doc.get("team_id"),
        "team_name": team_doc.get("team_name"),
        "leader_name": team_doc.get("leader_name"),
        "institution": team_doc.get("institution", "GM University"),
        "problem_id": problem_doc.get("problem_id"),
        "problem_number": problem_doc.get("problem_number"),
        "problem_title": problem_doc.get("title"),
        "tagline": problem_doc.get("tagline", ""),
        "problem_tagline": problem_doc.get("tagline", ""),
        "scenario": problem_doc.get("scenario", ""),
        "description": problem_doc.get("description", ""),
        "functional_requirements": problem_doc.get("functional_requirements", []),
        "technical_constraints": problem_doc.get("technical_constraints", []),
        "deliverables": problem_doc.get("deliverables", []),
        "allocated_at": team_doc.get("allocated_at") or datetime.utcnow().isoformat()
    }


@router.get("/allocations-list")
async def get_all_allocations_for_sheets():
    """
    Returns all championship teams and their assigned problem statements in flat format.
    Used by Google Sheets `=IMPORTDATA()` or Google Apps Script to auto-populate the response sheet.
    """
    teams_col = db_manager.get_collection("teams")
    problems_col = db_manager.get_collection("problem_statements")

    all_teams = list(teams_col.find())
    all_problems = list(problems_col.find())

    rows = []
    for t in all_teams:
        if t.get("is_eliminated"):
            continue
        pid = t.get("assigned_problem_id")
        pnum = t.get("assigned_problem_number")
        
        prob = None
        if pid:
            prob = next((p for p in all_problems if p.get("problem_id") == pid), None)
        elif pnum:
            prob = next((p for p in all_problems if p.get("problem_number") == pnum), None)

        rows.append({
            "team_id": t.get("team_id", ""),
            "team_name": t.get("team_name", ""),
            "leader_name": t.get("leader_name", ""),
            "leader_email": t.get("email", ""),
            "institution": t.get("institution", "GM University"),
            "is_registered": True,
            "problem_id": prob.get("problem_id", "") if prob else (pid or ""),
            "problem_number": prob.get("problem_number", "") if prob else (pnum or ""),
            "problem_title": prob.get("title", "") if prob else (t.get("assigned_problem_title") or ""),
            "allocated_at": t.get("allocated_at", "")
        })

    return {
        "count": len(rows),
        "teams": rows
    }


import urllib.request
import os
import urllib.error

DEFAULT_GOOGLE_APPS_SCRIPT_URL = os.getenv(
    "GOOGLE_APPS_SCRIPT_URL",
    "https://script.google.com/macros/s/AKfycbzgKTpFT3mQJo6dUET5a7TdyjQn-5ArE0F5VpJihBJcT0Yi_lt9Zh7NThTOBb68PPpo/exec"
)


def get_active_script_url(override_url: Optional[str] = None) -> str:
    if override_url and override_url.strip():
        return override_url.strip()
    try:
        conf_col = db_manager.get_collection("system_settings")
        doc = conf_col.find_one({"key": "google_script_url"})
        if doc and doc.get("url"):
            return doc["url"].strip()
    except Exception:
        pass
    return os.getenv("GOOGLE_APPS_SCRIPT_URL", DEFAULT_GOOGLE_APPS_SCRIPT_URL)


@router.get("/google-script/url")
async def get_google_script_url():
    """Returns the currently active Google Apps Script URL used for syncs and form backups."""
    return {"url": get_active_script_url()}


@router.post("/google-script/url")
async def update_google_script_url(payload: Dict[str, str]):
    """Allows Admin to update the Google Apps Script Web App URL without restarting backend."""
    new_url = (payload.get("url") or "").strip()
    if not new_url or not new_url.startswith("https://script.google.com"):
        raise HTTPException(
            status_code=400,
            detail="Invalid Google Apps Script URL. Must start with https://script.google.com/macros/s/.../exec"
        )
    conf_col = db_manager.get_collection("system_settings")
    conf_col.update_one(
        {"key": "google_script_url"},
        {"$set": {"key": "google_script_url", "url": new_url, "updated_at": datetime.utcnow().isoformat()}},
        upsert=True
    )
    return {"status": "SUCCESS", "message": "Google Apps Script URL updated successfully", "url": new_url}


async def push_allocations_to_google_script(script_url: Optional[str] = None) -> Dict[str, Any]:
    """
    Pushes all championship team allocations directly into the Google Sheet via Google Apps Script Web App.
    """
    target_url = get_active_script_url(script_url)
    allocations_data = await get_all_allocations_for_sheets()

    payload = {
        "action": "SYNC_ALLOCATIONS",
        "timestamp": datetime.utcnow().isoformat(),
        "count": allocations_data.get("count", 0),
        "teams": allocations_data.get("teams", [])
    }

    try:
        async with httpx.AsyncClient(follow_redirects=True, timeout=15.0) as client:
            resp = await client.post(
                target_url,
                json=payload,
                headers={"User-Agent": "CLOUDNEX-2K26-Engine/1.0"}
            )
            raw_text = resp.text
            try:
                res_json = resp.json()
                return {"status": "SUCCESS", "status_code": resp.status_code, "response": res_json}
            except Exception:
                if "Script function not found" in raw_text:
                    return {
                        "status": "SCRIPT_ERROR",
                        "status_code": resp.status_code,
                        "error": "Google Apps Script error: Function doGet/doPost not deployed. Please paste the updated Code.gs and deploy a new version in Apps Script."
                    }
                return {"status": "SUCCESS", "status_code": resp.status_code, "response": raw_text[:500]}
    except Exception as e:
        logger.error(f"Error pushing allocations to Google Script: {e}")
        return {"status": "FAILED", "error": str(e)}


async def push_problem_statements_to_google_script(script_url: Optional[str] = None) -> Dict[str, Any]:
    """
    Pushes all updated problem statements to Google Apps Script so that whenever an admin updates
    or creates problem statements on the website, they are instantly updated in the Google Form / Apps Script portal.
    """
    target_url = get_active_script_url(script_url)
    problems_col = db_manager.get_collection("problem_statements")
    all_problems = list(problems_col.find())
    
    clean_problems = []
    for p in all_problems:
        p_copy = dict(p)
        clean_problems.append({
            "problem_id": p_copy.get("problem_id", f"PS-{p_copy.get('problem_number', 0):02d}"),
            "problem_number": p_copy.get("problem_number", 1),
            "round_number": p_copy.get("round_number", 1),
            "title": p_copy.get("title", ""),
            "tagline": p_copy.get("tagline", ""),
            "scenario": p_copy.get("scenario", ""),
            "description": p_copy.get("description", ""),
            "functional_requirements": p_copy.get("functional_requirements", []),
            "technical_constraints": p_copy.get("technical_constraints", []),
            "deliverables": p_copy.get("deliverables", []),
            "is_published": p_copy.get("is_published", True),
            "updated_at": p_copy.get("updated_at") or datetime.utcnow().isoformat()
        })

    payload = {
        "action": "SYNC_PROBLEM_STATEMENTS",
        "timestamp": datetime.utcnow().isoformat(),
        "count": len(clean_problems),
        "problems": clean_problems
    }

    try:
        async with httpx.AsyncClient(follow_redirects=True, timeout=15.0) as client:
            resp = await client.post(
                target_url,
                json=payload,
                headers={"User-Agent": "CLOUDNEX-2K26-Engine/1.0"}
            )
            raw_text = resp.text
            try:
                res_json = resp.json()
                return {"status": "SUCCESS", "status_code": resp.status_code, "response": res_json}
            except Exception:
                if "Script function not found" in raw_text:
                    return {
                        "status": "SCRIPT_ERROR",
                        "status_code": resp.status_code,
                        "error": "Google Apps Script error: Function doGet/doPost not deployed. Please paste the updated Code.gs and deploy a new version in Apps Script."
                    }
                return {"status": "SUCCESS", "status_code": resp.status_code, "response": raw_text[:500]}
    except Exception as e:
        logger.error(f"Error pushing problem statements to Google Script: {e}")
        return {"status": "FAILED", "error": str(e)}


@router.post("/google-script/push-problems")
async def trigger_google_script_push_problems(url: Optional[str] = Query(None)):
    """
    Manually push all current problem statements from website to Google Apps Script.
    """
    result = await push_problem_statements_to_google_script(script_url=url)
    return {
        "message": "Problem statements pushed to Google Apps Script.",
        "target_url": url or DEFAULT_GOOGLE_APPS_SCRIPT_URL,
        "result": result
    }


@router.post("/google-script/sync")
async def trigger_google_script_sync(url: Optional[str] = Query(None)):
    """
    Endpoint for Admin to push all allocated problem statements to the connected Google Form / Sheet.
    """
    result = await push_allocations_to_google_script(script_url=url)
    return {
        "message": "Push to Google Apps Script executed.",
        "target_url": url or DEFAULT_GOOGLE_APPS_SCRIPT_URL,
        "result": result
    }


async def pull_allocations_from_google_script(script_url: Optional[str] = None) -> Dict[str, Any]:
    """
    Pulls backup allocations from Google Forms / Google Sheet and syncs them into Cloudnex MongoDB.
    When Cloudnex comes back online after downtime, this guarantees that whatever problem statement
    was assigned in Google Forms is identically restored and displayed on the Cloudnex website.
    """
    target_url = get_active_script_url(script_url)
    fetch_url = f"{target_url}?action=GET_ALLOCATIONS"

    data = None
    try:
        async with httpx.AsyncClient(follow_redirects=True, timeout=15.0) as client:
            resp = await client.get(fetch_url, headers={"User-Agent": "CLOUDNEX-2K26-Engine/1.0"})
            raw_text = resp.text
            try:
                data = resp.json()
            except Exception:
                if "Script function not found" in raw_text or "<html" in raw_text.lower():
                    logger.warning("Google Apps Script returned HTML error or missing doGet")
                    return {
                        "status": "SCRIPT_ERROR",
                        "synced_count": 0,
                        "message": "Google Apps Script error: Function doGet not found. Please paste Code.gs into Google Apps Script and click Deploy > New deployment."
                    }
    except Exception as e:
        logger.info(f"Google Apps Script pull status: {e}")
        return {"status": "NETWORK_ERROR", "synced_count": 0, "message": f"Connection failed: {str(e)}"}

    if not data or not isinstance(data, dict):
        return {"status": "NO_DATA", "synced_count": 0, "message": "No data returned from Google Script"}

    allocations = data.get("allocations") or data.get("teams") or []
    if not allocations:
        return {"status": "EMPTY", "synced_count": 0, "message": "No allocations found in Google Sheet"}

def _find_registered_team(teams_col, team_id: str = "", team_name: str = "", leader_email: str = ""):
    """Matches an active registered team from the webpage grid safely."""
    team_doc = None
    if team_id:
        team_doc = teams_col.find_one({"team_id": {"$regex": f"^{re.escape(team_id)}$", "$options": "i"}})
    if not team_doc and team_name:
        team_doc = teams_col.find_one({"team_name": {"$regex": f"^{re.escape(team_name)}$", "$options": "i"}})
    if not team_doc and leader_email:
        team_doc = teams_col.find_one({"email": {"$regex": f"^{re.escape(leader_email)}$", "$options": "i"}})
    if team_doc and team_doc.get("is_eliminated"):
        return None
    return team_doc


def _pick_balanced_problem(all_problems: List[Dict[str, Any]], teams_col) -> Optional[Dict[str, Any]]:
    """Picks randomly among problem statements with the lowest current team assignment count."""
    pool = [p for p in all_problems if int(p.get("round_number") or 1) == 1] or list(all_problems)
    if not pool:
        return None
    counts: Dict[str, int] = {}
    for p in pool:
        pid = str(p.get("problem_id") or f"PS-{int(p.get('problem_number') or 0):02d}").upper()
        counts[pid] = 0
    for t in teams_col.find({}):
        if t.get("is_eliminated"):
            continue
        assigned = str(t.get("assigned_problem_id") or "").strip().upper()
        if assigned in counts:
            counts[assigned] += 1
    min_cnt = min(counts.values())
    candidates = [
        p for p in pool
        if counts.get(str(p.get("problem_id") or f"PS-{int(p.get('problem_number') or 0):02d}").upper(), 0) == min_cnt
    ]
    return random.choice(candidates)


def _resolve_or_create_problem_for_sync(problems_col, all_problems, item, prob_id: str, prob_num, prob_title: str, now_iso: str):
    """Resolves a problem statement from DB or persists a custom Google Form problem."""
    parsed_num = prob_num
    if parsed_num is None and prob_id:
        m_num = re.search(r"(\d+)", prob_id)
        if m_num:
            try:
                parsed_num = int(m_num.group(1))
            except Exception:
                parsed_num = None

    problem_doc = None
    if prob_id:
        norm_candidates = {prob_id.upper()}
        if parsed_num is not None:
            norm_candidates.add(f"PS-{int(parsed_num):02d}")
        problem_doc = next(
            (p for p in all_problems if str(p.get("problem_id") or "").strip().upper() in norm_candidates),
            None
        )
    if not problem_doc and parsed_num is not None:
        try:
            target_n = int(parsed_num)
            problem_doc = next(
                (p for p in all_problems if p.get("problem_number") is not None and int(p.get("problem_number")) == target_n),
                None
            )
        except Exception:
            pass
    if not problem_doc and prob_title:
        clean_t = prob_title.lower()
        problem_doc = next(
            (p for p in all_problems if str(p.get("title") or "").strip().lower() == clean_t),
            None
        )

    if not problem_doc:
        next_num = parsed_num if parsed_num is not None else (
            max([int(p.get("problem_number") or 0) for p in all_problems], default=0) + 1
        )
        p_id_new = prob_id.upper() if prob_id else f"PS-{next_num:02d}"
        p_title_new = prob_title or f"Problem {p_id_new}"
        problem_doc = {
            "round_number": 1,
            "problem_id": p_id_new,
            "problem_number": next_num,
            "title": p_title_new,
            "tagline": str(item.get("tagline") or "Synced from Google Forms Problem Allocation"),
            "scenario": str(item.get("scenario") or ""),
            "description": str(item.get("description") or prob_title or f"Allocated problem statement {p_id_new}."),
            "functional_requirements": item.get("functional_requirements") or [],
            "technical_constraints": item.get("technical_constraints") or [],
            "deliverables": item.get("deliverables") or [],
            "max_capacity": 10,
            "is_published": True,
            "updated_at": now_iso,
        }
        problems_col.update_one(
            {"problem_id": p_id_new, "round_number": 1},
            {"$set": problem_doc},
            upsert=True
        )
        all_problems.append(problem_doc)
    return problem_doc


def _assign_problem_to_registered_team(
    team_doc: Dict[str, Any],
    problem_doc: Dict[str, Any],
    teams_col,
    allocations_col,
    allocated_at: str,
    source: str,
):
    """Persists identical problem assignment across both teams and allocations collections."""
    p_id = problem_doc.get("problem_id") or f"PS-{int(problem_doc.get('problem_number') or 0):02d}"
    p_num = problem_doc.get("problem_number")
    p_title = problem_doc.get("title") or ""

    teams_col.update_one(
        {"_id": team_doc["_id"]},
        {"$set": {
            "assigned_problem_id": p_id,
            "assigned_problem_number": p_num,
            "assigned_problem_title": p_title,
            "allocated_at": allocated_at,
            "allocation_source": source
        }}
    )
    allocations_col.update_one(
        {"team_id": team_doc.get("team_id")},
        {"$set": {
            "team_id": team_doc.get("team_id"),
            "team_name": team_doc.get("team_name"),
            "institution": team_doc.get("institution", ""),
            "problem_id": p_id,
            "problem_number": p_num,
            "problem_title": p_title,
            "allocated_at": allocated_at,
            "allocated_by": "Google Forms Auto-Allocator"
        }},
        upsert=True
    )
    return p_id, p_num, p_title


async def _finalize_google_form_sync_state(problems_col, rounds_col, config_col, synced_count: int, source: str, now_iso: str):
    """Locks webpage allocation to GOOGLE_FORMS, publishes problems, invalidates cache, and broadcasts."""
    problems_col.update_many({}, {"$set": {"is_published": True, "updated_at": now_iso}})
    for r_n in [1, 2, 3]:
        rounds_col.update_one({"round_number": r_n}, {"$set": {"problem_published": True, "updated_at": now_iso}})
    config_col.update_one(
        {"_id": "global_allocation_config"},
        {"$set": {
            "is_finalized": True,
            "allocated_via": "GOOGLE_FORMS",
            "last_allocated_at": now_iso,
            "synced_from_google_forms_at": now_iso,
            "updated_at": now_iso
        }},
        upsert=True
    )
    invalidate_rounds_cache()
    await ws_manager.broadcast("PROBLEMS_ALLOCATED", {
        "source": source,
        "synced_count": synced_count,
        "timestamp": now_iso
    })
    for r_n in [1, 2, 3]:
        await ws_manager.broadcast("PROBLEM_PUBLISHED", {
            "round_number": r_n,
            "problem_published": True,
            "timestamp": now_iso
        })


class GoogleFormAllocateRequest(BaseModel):
    team_id: Optional[str] = ""
    team_name: Optional[str] = ""
    leader_email: Optional[str] = ""
    assigned_problem_id: Optional[str] = ""
    assigned_problem_title: Optional[str] = ""
    problem_number: Optional[int] = None
    allocated_at: Optional[str] = None
    source: Optional[str] = "GOOGLE_FORM_AUTO"


@router.post("/google-form-allocate")
async def allocate_from_google_form_webhook(payload: GoogleFormAllocateRequest):
    """
    Real-time webhook invoked by Google Apps Script onFormSubmit.
    Only allocates for teams registered on the webpage, locks webpage manual/random allocation,
    and ensures both Admin and Participant dashboards display the identical allocated problem.
    """
    teams_col = db_manager.get_collection("teams")
    problems_col = db_manager.get_collection("problem_statements")
    allocations_col = db_manager.get_collection("allocations")
    config_col = db_manager.get_collection("allocation_config")
    rounds_col = db_manager.get_collection("rounds")

    team_doc = _find_registered_team(
        teams_col,
        team_id=(payload.team_id or "").strip(),
        team_name=(payload.team_name or "").strip(),
        leader_email=(payload.leader_email or "").strip(),
    )
    if not team_doc:
        return {
            "status": "IGNORED_UNREGISTERED",
            "message": f"Team '{payload.team_id or payload.team_name}' is not registered on the CLOUDNEX webpage."
        }

    # Preserve existing assignment idempotently
    existing_pid = str(team_doc.get("assigned_problem_id") or "").strip()
    if existing_pid and existing_pid.upper() != "UNASSIGNED":
        return {
            "status": "ALREADY_ALLOCATED",
            "team_id": team_doc.get("team_id"),
            "team_name": team_doc.get("team_name"),
            "assigned_problem_id": existing_pid,
            "assigned_problem_number": team_doc.get("assigned_problem_number"),
            "assigned_problem_title": team_doc.get("assigned_problem_title") or ""
        }

    now_iso = datetime.utcnow().isoformat()
    all_problems = list(problems_col.find())
    prob_id = (payload.assigned_problem_id or "").strip()
    prob_title = (payload.assigned_problem_title or "").strip()

    if prob_id or payload.problem_number or prob_title:
        problem_doc = _resolve_or_create_problem_for_sync(
            problems_col, all_problems, payload.dict(), prob_id, payload.problem_number, prob_title, now_iso
        )
    else:
        problem_doc = _pick_balanced_problem(all_problems, teams_col)

    if not problem_doc:
        raise HTTPException(status_code=400, detail="No problem statements available for allocation.")

    p_id, p_num, p_title = _assign_problem_to_registered_team(
        team_doc,
        problem_doc,
        teams_col,
        allocations_col,
        payload.allocated_at or now_iso,
        payload.source or "GOOGLE_FORM_AUTO",
    )
    await _finalize_google_form_sync_state(
        problems_col, rounds_col, config_col, 1, payload.source or "GOOGLE_FORM_AUTO", now_iso
    )

    return {
        "status": "ALLOCATED",
        "team_id": team_doc.get("team_id"),
        "team_name": team_doc.get("team_name"),
        "assigned_problem_id": p_id,
        "assigned_problem_number": p_num,
        "assigned_problem_title": p_title,
        "allocated_at": payload.allocated_at or now_iso
    }


async def pull_allocations_from_google_script(script_url: Optional[str] = None) -> Dict[str, Any]:
    """
    Pulls allocations and Form responses from Google Forms / Google Sheet and syncs them into Cloudnex MongoDB.
    Only teams registered on the webpage are allocated; form submissions without a pre-picked problem get
    auto-allocated cleanly and locked against conflicting webpage allocation.
    """
    target_url = get_active_script_url(script_url)
    fetch_url = f"{target_url}?action=GET_ALLOCATIONS"

    data = None
    try:
        async with httpx.AsyncClient(follow_redirects=True, timeout=15.0) as client:
            resp = await client.get(fetch_url, headers={"User-Agent": "CLOUDNEX-2K26-Engine/1.0"})
            raw_text = resp.text
            try:
                data = resp.json()
            except Exception:
                if "Script function not found" in raw_text or "<html" in raw_text.lower():
                    logger.warning("Google Apps Script returned HTML error or missing doGet")
                    return {
                        "status": "SCRIPT_ERROR",
                        "synced_count": 0,
                        "message": "Google Apps Script error: Function doGet not found. Please paste Code.gs into Google Apps Script and click Deploy > New deployment."
                    }
    except Exception as e:
        logger.info(f"Google Apps Script pull status: {e}")
        return {"status": "NETWORK_ERROR", "synced_count": 0, "message": f"Connection failed: {str(e)}"}

    if not data or not isinstance(data, dict):
        return {"status": "NO_DATA", "synced_count": 0, "message": "No data returned from Google Script"}

    allocations = data.get("allocations") or data.get("teams") or []
    if not allocations:
        return {"status": "EMPTY", "synced_count": 0, "message": "No allocations found in Google Sheet"}

    teams_col = db_manager.get_collection("teams")
    problems_col = db_manager.get_collection("problem_statements")
    allocations_col = db_manager.get_collection("allocations")
    config_col = db_manager.get_collection("allocation_config")
    rounds_col = db_manager.get_collection("rounds")

    all_problems = list(problems_col.find())
    now_iso = datetime.utcnow().isoformat()
    synced_count = 0
    auto_allocated_new = False

    for item in allocations:
        team_id = str(item.get("team_id") or "").strip()
        team_name = str(item.get("team_name") or "").strip()
        leader_email = str(item.get("leader_email") or item.get("email") or "").strip()
        raw_prob_id = str(
            item.get("assigned_problem_id")
            or item.get("problem_id")
            or item.get("problem_statement_id")
            or ""
        ).strip()
        if raw_prob_id.upper() == "UNASSIGNED":
            raw_prob_id = ""
        prob_num = item.get("assigned_problem_number") or item.get("problem_number")
        raw_prob_title = str(
            item.get("assigned_problem_title")
            or item.get("problem_title")
            or item.get("problem_statement")
            or item.get("title")
            or ""
        ).strip()
        if raw_prob_title.lower() == "pending allocation":
            raw_prob_title = ""

        # Handle combined string like "PS-03: Title" or "PS-03 - Title" in either field
        prob_id = raw_prob_id
        prob_title = raw_prob_title
        if not prob_id and prob_title:
            m_id = re.match(r"^(PS-\d+)\s*[:\-–]\s*(.+)$", prob_title, re.IGNORECASE)
            if m_id:
                prob_id = m_id.group(1).upper()
                prob_title = m_id.group(2).strip()
        elif prob_id:
            m_id = re.match(r"^(PS-\d+)\s*[:\-–]\s*(.+)$", prob_id, re.IGNORECASE)
            if m_id:
                prob_id = m_id.group(1).upper()
                if not prob_title:
                    prob_title = m_id.group(2).strip()

        if not team_id and not team_name and not leader_email:
            continue

        sync_status = str(item.get("sync_status") or "").strip().upper()
        is_form_submission = bool(
            item.get("submitted")
            or sync_status in ("FORM_RESPONSE", "FORM_SUBMITTED", "FORM_AUTO", "GOOGLE_FORM_AUTO")
        )
        if not prob_id and not prob_num and not prob_title and not is_form_submission:
            continue

        # Only allocate for teams registered on the webpage
        team_doc = _find_registered_team(teams_col, team_id=team_id, team_name=team_name, leader_email=leader_email)
        if not team_doc:
            continue

        if prob_id or prob_num or prob_title:
            problem_doc = _resolve_or_create_problem_for_sync(
                problems_col, all_problems, item, prob_id, prob_num, prob_title, now_iso
            )
            source = "GOOGLE_FORM_AUTO" if is_form_submission else "GOOGLE_FORMS_BACKUP"
        else:
            # Form submitted with registered Team ID only -> preserve existing or auto-allocate balanced problem
            existing_pid = str(team_doc.get("assigned_problem_id") or "").strip()
            if existing_pid:
                problem_doc = _resolve_or_create_problem_for_sync(
                    problems_col, all_problems, {}, existing_pid, team_doc.get("assigned_problem_number"),
                    team_doc.get("assigned_problem_title") or "", now_iso
                )
            else:
                problem_doc = _pick_balanced_problem(all_problems, teams_col)
                auto_allocated_new = True
            source = "GOOGLE_FORM_AUTO"

        if not problem_doc:
            continue

        _assign_problem_to_registered_team(
            team_doc,
            problem_doc,
            teams_col,
            allocations_col,
            item.get("allocated_at") or now_iso,
            source,
        )
        synced_count += 1

    if synced_count > 0:
        await _finalize_google_form_sync_state(
            problems_col, rounds_col, config_col, synced_count, "GOOGLE_FORMS_BACKUP", now_iso
        )
        if auto_allocated_new:
            try:
                asyncio.create_task(push_allocations_to_google_script(script_url=script_url))
            except Exception:
                pass

    return {
        "status": "SUCCESS",
        "synced_count": synced_count,
        "message": f"Successfully synced {synced_count} team allocations from Google Forms backup."
    }


@router.post("/google-script/pull")
async def trigger_google_script_pull(url: Optional[str] = Query(None)):
    """
    Endpoint to pull and restore all problem statement assignments from Google Forms into Cloudnex.
    """
    return await pull_allocations_from_google_script(script_url=url)
