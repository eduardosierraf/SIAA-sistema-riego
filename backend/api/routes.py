from fastapi import APIRouter, Query
from fastapi.responses import FileResponse
from typing import Optional
import os

router = APIRouter()

# Injected by main.py at startup
_state: dict = {}


def set_state(state: dict):
    global _state
    _state = state


@router.get("/nodes")
async def get_nodes():
    return list(_state.get("nodes", {}).values())


@router.get("/history/{node_id}")
async def get_history(node_id: str, limit: int = Query(default=100, le=500)):
    history = _state.get("history", {}).get(node_id, [])
    return history[-limit:]


@router.get("/decisions")
async def get_decisions(
    limit: int = Query(default=100, le=500),
    node_id: Optional[str] = None,
    action: Optional[str] = None,
):
    decisions = list(_state.get("decisions", []))
    if node_id:
        decisions = [d for d in decisions if d.get("node_id") == node_id]
    if action:
        decisions = [d for d in decisions if d.get("action") == action]
    return decisions[-limit:]


@router.get("/metrics")
async def get_metrics():
    return _state.get("metrics", {})


@router.get("/export/csv")
async def export_csv():
    path = "data/decision_log.csv"
    if not os.path.exists(path):
        return {"error": "Todavía no hay datos registrados"}
    return FileResponse(path, media_type="text/csv", filename="riego_log.csv")
