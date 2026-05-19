"""
Punto de entrada: FastAPI + simulación asíncrona del sistema agro-autónomo.
Lanzar con:  uvicorn main:app --reload --port 8000
"""

import asyncio
import csv
import os
import time
from contextlib import asynccontextmanager
from datetime import datetime

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from config import (
    NODES_CONFIG, UPDATE_INTERVAL_SECONDS,
    DRONE_FLYOVER_INTERVAL_SECONDS, CSV_LOG_PATH,
)
from simulators.iot_nodes import IoTNodeSimulator
from simulators.drone import DroneSimulator
from decision.engine import DecisionEngine
from api.routes import router, set_state
from api.websocket import manager

# ---------------------------------------------------------------------------
# Global state shared between simulation loop and REST endpoints
# ---------------------------------------------------------------------------
_state: dict = {
    "nodes":     {},
    "history":   {cfg["id"]: [] for cfg in NODES_CONFIG},
    "decisions": [],
    "metrics":   {},
}

_iot    = IoTNodeSimulator()
_drone  = DroneSimulator(NODES_CONFIG)   # passes full config for fleet metadata
_engine = DecisionEngine()

_last_update  = time.time()
_last_flyover = time.time()

MAX_HISTORY   = 200   # readings per node
MAX_DECISIONS = 500   # total decision records in memory

CSV_HEADER = [
    "timestamp", "nodo_id", "humedad", "temperatura",
    "indice_estres", "cobertura_vegetal", "decision",
    "duracion_riego_seg", "valvula_activada",
    "tiempo_procesamiento_ms", "confianza_pct",
]


# ---------------------------------------------------------------------------
# CSV helpers
# ---------------------------------------------------------------------------

def _init_csv():
    os.makedirs("data", exist_ok=True)
    if not os.path.exists(CSV_LOG_PATH):
        with open(CSV_LOG_PATH, "w", newline="", encoding="utf-8") as f:
            csv.writer(f).writerow(CSV_HEADER)


def _append_csv(node_id, sensor, drone, decision):
    with open(CSV_LOG_PATH, "a", newline="", encoding="utf-8") as f:
        csv.writer(f).writerow([
            decision["timestamp"], node_id,
            sensor["humidity"],    sensor["temperature"],
            drone["stress_index"], drone["coverage_percent"],
            decision["action"],    decision["duration_seg"],
            int(decision["valve_active"]),
            decision["processing_time_ms"], decision["confidence"],
        ])


# ---------------------------------------------------------------------------
# Simulation loop
# ---------------------------------------------------------------------------

async def _simulation_loop():
    global _last_update, _last_flyover
    _init_csv()

    while True:
        now = time.time()
        dt  = now - _last_update
        _last_update = now

        # IoT sensor update
        sensor_data = _iot.update(dt)
        _drone.tick()   # update battery / status every cycle

        # Drone flyover (periodic)
        if now - _last_flyover >= DRONE_FLYOVER_INTERVAL_SECONDS:
            drone_data   = _drone.update(sensor_data)
            _last_flyover = now
        else:
            drone_data = _drone.get_state()

        # Decide + build node state
        nodes_snapshot = {}
        for node_id, sensor in sensor_data.items():
            drone = drone_data.get(node_id, {
                "stress_index": 0.30, "coverage_percent": 65.0,
                "crop_status": "SALUDABLE", "last_flyover": None,
            })

            decision = _engine.decide(node_id, sensor, drone)

            # Apply irrigation feedback to simulator
            if decision["action"] != "IDLE":
                _iot.apply_irrigation_effect(node_id, decision["action"])

            node_out = {
                **sensor,
                "drone":               drone,
                "decision":            decision["action"],
                "score":               decision["score"],
                "duration_seg":        decision["duration_seg"],
                "valve_active":        decision["valve_active"],
                "pump_status":         decision["pump_status"],
                "confidence":          decision["confidence"],
                "coincidence_percent": decision["coincidence_percent"],
                "processing_time_ms":  decision["processing_time_ms"],
                "timestamp":           decision["timestamp"],
            }
            nodes_snapshot[node_id] = node_out

            # History ring-buffer
            hist = _state["history"][node_id]
            hist.append({
                "humidity":    sensor["humidity"],
                "temperature": sensor["temperature"],
                "stress_index": drone["stress_index"],
                "timestamp":   decision["timestamp"],
            })
            if len(hist) > MAX_HISTORY:
                _state["history"][node_id] = hist[-MAX_HISTORY:]

            # Decision log (only non-IDLE)
            if decision["action"] != "IDLE":
                _state["decisions"].append({
                    "node_id":            node_id,
                    "node_name":          sensor["name"],
                    "action":             decision["action"],
                    "score":              decision["score"],
                    "timestamp":          decision["timestamp"],
                    "humidity":           sensor["humidity"],
                    "temperature":        sensor["temperature"],
                    "stress_index":       drone["stress_index"],
                    "coverage_percent":   drone["coverage_percent"],
                    "duration_seg":       decision["duration_seg"],
                    "valve_active":       decision["valve_active"],
                    "confidence":         decision["confidence"],
                    "processing_time_ms": decision["processing_time_ms"],
                })
                if len(_state["decisions"]) > MAX_DECISIONS:
                    _state["decisions"] = _state["decisions"][-MAX_DECISIONS:]

            _append_csv(node_id, sensor, drone, decision)

        _state["nodes"]   = nodes_snapshot
        _state["metrics"] = _engine.get_metrics()

        await manager.broadcast({
            "type":      "state_update",
            "nodes":     list(nodes_snapshot.values()),
            "drones":    _drone.get_fleet_state(),
            "metrics":   _state["metrics"],
            "timestamp": datetime.now().isoformat(),
        })

        await asyncio.sleep(UPDATE_INTERVAL_SECONDS)


# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    set_state(_state)
    task = asyncio.create_task(_simulation_loop())
    yield
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        pass


app = FastAPI(
    title="Sistema Agro-Autónomo SIAA",
    description="API para el Sistema Inteligente de Riego Agrícola — Univ. La Guajira",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router, prefix="/api")


@app.websocket("/ws/stream")
async def ws_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            # Keep the connection alive; broadcasting is driven by the sim loop
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)
    except Exception:
        manager.disconnect(websocket)


@app.get("/")
async def root():
    return {"status": "ok", "sistema": "SIAA v1.0", "docs": "/docs"}
