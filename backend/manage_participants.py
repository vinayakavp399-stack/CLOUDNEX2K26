"""
CLOUDNEX 2K26 — Participant & Team Management Utility
Syncs pre-authorized participants directly to MongoDB Atlas and local storage.

Usage:
    python manage_participants.py import [path_to_participants.json]
    python manage_participants.py add
    python manage_participants.py list
"""

import sys
import json
import uuid
from pathlib import Path
from datetime import datetime, timezone

backend_dir = Path(__file__).resolve().parent
sys.path.insert(0, str(backend_dir))

from app.database import db_manager
from app.auth import get_password_hash
from app.models import UserRole, TeamStatus

DEFAULT_PARTICIPANTS_FILE = backend_dir / "data" / "participants.json"


def get_current_time_iso():
    now = datetime.now(timezone.utc).isoformat()
    if not now.endswith("Z") and "+" not in now:
        now += "Z"
    return now


def upsert_team(team_data: dict, print_status: bool = True):
    """
    Inserts or updates a team and its participant login user in MongoDB Atlas and local fallback.
    Expected keys:
      - team_id (str, e.g. "TEAM-01")
      - team_name (str, e.g. "Apex Racers")
      - leader_name (str, e.g. "Darshan G M")
      - members (list of str, e.g. ["Harish Gowda", "Suhas C"])
      - password (str, plain text password for login)
      - institution (str, optional, defaults to "GM University, Davangere")
    """
    team_id = str(team_data.get("team_id", "")).strip()
    team_name = str(team_data.get("team_name", "")).strip() or team_id
    leader_name = str(team_data.get("leader_name", "")).strip()
    members = [str(m).strip() for m in team_data.get("members", []) if str(m).strip()]
    institution = "GM University, Davangere"
    raw_password = str(team_data.get("password", "Cloudnex@2026")).strip()

    if not team_id:
        if print_status:
            print("[ERROR] team_id is required.")
        return False

    username = team_id.lower()
    hashed_pwd = get_password_hash(raw_password)
    now = get_current_time_iso()

    teams_col = db_manager.get_collection("teams")
    users_col = db_manager.get_collection("users")

    # 1. Prepare Team Document
    existing_team = teams_col.find_one({"team_id": team_id}) or teams_col.find_one({"team_id": username})
    if existing_team:
        update_fields = {
            "team_name": team_name,
            "leader_name": leader_name,
            "members": members,
            "institution": institution,
            "updated_at": now
        }
        teams_col.update_one({"_id": existing_team["_id"]}, {"$set": update_fields})
    else:
        new_team = {
            "team_id": team_id,
            "team_name": team_name,
            "leader_name": leader_name,
            "email": "",
            "institution": institution,
            "members": members,
            "status": TeamStatus.ACTIVE,
            "is_qualified_r3": False,
            "is_eliminated": False,
            "total_score": 0.0,
            "scores_by_round": {},
            "created_at": now,
            "registered_at": now
        }
        teams_col.insert_one(new_team)

    # 2. Prepare User Document for Login
    existing_user = (
        users_col.find_one({"username": username})
        or users_col.find_one({"team_id": team_id})
        or users_col.find_one({"team_id": username})
    )

    if existing_user:
        user_update = {
            "team_id": team_id,
            "team_name": team_name,
            "leader_name": leader_name,
            "members": members,
            "hashed_password": hashed_pwd,
            "role": UserRole.PARTICIPANT
        }
        users_col.update_one({"_id": existing_user["_id"]}, {"$set": user_update})
    else:
        new_user = {
            "username": username,
            "email": "",
            "role": UserRole.PARTICIPANT,
            "team_id": team_id,
            "team_name": team_name,
            "leader_name": leader_name,
            "members": members,
            "hashed_password": hashed_pwd,
            "active_session": False,
            "active_session_token": None,
            "last_active": None,
            "created_at": now
        }
        users_col.insert_one(new_user)

    # 3. Always mirror to local data/teams.json and data/users.json for local offline resilience
    sync_local_json_files()

    if print_status:
        print(f"[OK] Saved Team '{team_id}' ({team_name}) | Leader: {leader_name} | Members: {len(members)} | Password: {raw_password}")
    return True


def sync_local_json_files():
    """Syncs the current state of MongoDB to backend/data/ for high reliability."""
    try:
        data_dir = backend_dir / "data"
        data_dir.mkdir(parents=True, exist_ok=True)
        teams_col = db_manager.get_collection("teams")
        users_col = db_manager.get_collection("users")

        teams = list(teams_col.find({}))
        users = list(users_col.find({}))

        for t in teams:
            t.pop("_id", None)
        for u in users:
            u.pop("_id", None)

        with open(data_dir / "teams.json", "w", encoding="utf-8") as f:
            json.dump(teams, f, indent=2, default=str)
        with open(data_dir / "users.json", "w", encoding="utf-8") as f:
            json.dump(users, f, indent=2, default=str)
    except Exception as e:
        print(f"[WARN] Local file sync note: {e}")


def import_from_json(json_path: Path):
    if not json_path.exists():
        print(f"[ERROR] JSON file not found: {json_path}")
        return

    with open(json_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    if not isinstance(data, list):
        print("[ERROR] Expected a JSON array of team objects.")
        return

    print(f"\n[{datetime.utcnow().isoformat()}] Importing {len(data)} team(s) from {json_path.name}...")
    print(f"Target Database: {'MongoDB Atlas' if db_manager.is_atlas else 'Local JSON Document Store'}\n")

    success = 0
    for item in data:
        if upsert_team(item):
            success += 1

    print(f"\n[DONE] Successfully imported {success}/{len(data)} teams into MongoDB.")


def interactive_add():
    print("\n--- Add Participant Team ---")
    team_id = input("Team ID (e.g. TEAM-01): ").strip()
    if not team_id:
        print("Team ID cannot be empty.")
        return

    team_name = input("Team Name (e.g. Apex Racers) [default: Team ID]: ").strip() or team_id
    leader_name = input("Team Leader Name: ").strip()
    members_raw = input("Participant Members (comma-separated): ").strip()
    members = [m.strip() for m in members_raw.split(",") if m.strip()]
    password = input("Password for Login [default: Cloudnex@2026]: ").strip() or "Cloudnex@2026"

    upsert_team({
        "team_id": team_id,
        "team_name": team_name,
        "leader_name": leader_name,
        "members": members,
        "password": password
    })


def list_teams():
    teams_col = db_manager.get_collection("teams")
    all_teams = list(teams_col.find({}))
    print(f"\n[{datetime.utcnow().isoformat()}] Total Teams in Database: {len(all_teams)}")
    print(f"Database Mode: {'MongoDB Atlas' if db_manager.is_atlas else 'Local JSON'}\n")
    print(f"{'TEAM ID':<15} {'TEAM NAME':<25} {'LEADER':<20} {'MEMBERS':<10}")
    print("-" * 75)
    for t in all_teams:
        tid = t.get("team_id", "-")
        tname = t.get("team_name", "-")
        leader = t.get("leader_name", "-") or "-"
        members = len(t.get("members", []))
        print(f"{tid:<15} {tname[:24]:<25} {leader[:19]:<20} {members:<10}")
    print("-" * 75)


if __name__ == "__main__":
    action = sys.argv[1].lower() if len(sys.argv) > 1 else "import"
    if action == "import":
        target_file = Path(sys.argv[2]) if len(sys.argv) > 2 else DEFAULT_PARTICIPANTS_FILE
        import_from_json(target_file)
    elif action == "add":
        interactive_add()
    elif action == "list":
        list_teams()
    else:
        print("Invalid action. Use 'import', 'add', or 'list'.")
