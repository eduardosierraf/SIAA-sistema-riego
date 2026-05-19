"""
Simulador de flota de drones agrícolas.
Cada dron cubre una parcela, cicla entre PATROLLING → RETURNING → CHARGING → STANDBY.
"""

import random
import time
from dataclasses import dataclass, field
from datetime import datetime
from typing import Dict, List, Optional


# GPS base positions for each node (La Guajira, near Riohacha)
_NODE_COORDS: Dict[str, tuple] = {
    "node_01": (11.5608, -72.9241),
    "node_02": (11.5581, -72.9163),
    "node_03": (11.5487, -72.9202),
    "node_04": (11.5382, -72.9247),
    "node_05": (11.5350, -72.9161),
}

_DRONE_IDS: Dict[str, str] = {
    "node_01": "DRON-01",
    "node_02": "DRON-02",
    "node_03": "DRON-03",
    "node_04": "DRON-04",
    "node_05": "DRON-05",
}

# Starting battery levels (staggered so drones are in different states)
_INITIAL_BATTERY: Dict[str, float] = {
    "node_01": 92.0,
    "node_02": 68.0,
    "node_03": 45.0,
    "node_04": 81.0,
    "node_05": 23.0,
}


@dataclass
class _DroneNodeState:
    node_id:          str
    drone_id:         str
    node_name:        str
    base_lat:         float
    base_lng:         float
    # NDVI / stress fields
    stress_index:     float = 0.30
    coverage_percent: float = 65.0
    crop_status:      str   = "SALUDABLE"
    last_flyover:     Optional[datetime] = None
    # Fleet management fields
    battery_percent:  float = 90.0
    drone_status:     str   = "STANDBY"    # PATROLLING | RETURNING | CHARGING | STANDBY
    altitude_m:       float = 0.0
    lat:              float = 0.0
    lng:              float = 0.0
    # Internal timing
    flyover_ts:       float = field(default_factory=lambda: time.time() - 999)

    def __post_init__(self):
        self.lat = self.base_lat
        self.lng = self.base_lng


class DroneSimulator:
    """
    Flota de drones que sobrevuelan el campo periódicamente.
    tick() debe llamarse en cada ciclo de simulación.
    update() se llama solo en cada sobrevuelo para actualizar datos NDVI.
    """

    def __init__(self, nodes_config: List[dict]):
        self.nodes: Dict[str, _DroneNodeState] = {}
        for cfg in nodes_config:
            nid = cfg["id"]
            coords = _NODE_COORDS.get(nid, (11.55, -72.92))
            self.nodes[nid] = _DroneNodeState(
                node_id=nid,
                drone_id=_DRONE_IDS.get(nid, f"DRON-{nid}"),
                node_name=cfg.get("name", nid),
                base_lat=coords[0],
                base_lng=coords[1],
                battery_percent=_INITIAL_BATTERY.get(nid, 80.0),
            )
        self._last_tick: float = time.time()

    # ── Internal helpers ──────────────────────────────────────────────────────

    @staticmethod
    def _stress_from_sensors(humidity: float, temperature: float) -> float:
        h_stress = 1.0 - (humidity - 10.0) / 35.0
        t_stress = (temperature - 28.0) / 14.0
        base = 0.70 * h_stress + 0.30 * t_stress
        return max(0.0, min(1.0, round(base + random.gauss(0, 0.04), 3)))

    @staticmethod
    def _coverage_from_humidity(humidity: float) -> float:
        base = 25.0 + 75.0 * (humidity - 10.0) / 35.0
        return max(10.0, min(100.0, round(base + random.gauss(0, 2.5), 1)))

    @staticmethod
    def _crop_status(stress: float) -> str:
        if stress < 0.25:  return "SALUDABLE"
        if stress < 0.50:  return "ESTRES_LEVE"
        if stress < 0.75:  return "ESTRES_MODERADO"
        return "ESTRES_SEVERO"

    # ── Public API ────────────────────────────────────────────────────────────

    def tick(self):
        """Llamar en cada ciclo de simulación para actualizar batería y estado."""
        now = time.time()
        dt  = now - self._last_tick
        self._last_tick = now

        for s in self.nodes.values():
            secs_since = now - s.flyover_ts

            # Battery critically low → force charging
            if s.battery_percent <= 8.0 and s.drone_status != "CHARGING":
                s.drone_status = "RETURNING"

            if s.drone_status == "PATROLLING":
                s.battery_percent = max(0.0, s.battery_percent - 0.07 * dt)
                s.altitude_m      = round(44.0 + random.gauss(0, 1.2), 1)
                s.lat = round(s.base_lat + random.gauss(0, 0.0008), 6)
                s.lng = round(s.base_lng + random.gauss(0, 0.0008), 6)
                if secs_since > 22:
                    s.drone_status = "RETURNING"

            elif s.drone_status == "RETURNING":
                s.battery_percent = max(0.0, s.battery_percent - 0.018 * dt)
                s.altitude_m      = max(0.0, round(s.altitude_m - 6.0 * dt, 1))
                s.lat             = s.base_lat
                s.lng             = s.base_lng
                if s.altitude_m <= 0:
                    s.drone_status = "CHARGING" if s.battery_percent < 88.0 else "STANDBY"

            elif s.drone_status == "CHARGING":
                s.battery_percent = min(100.0, s.battery_percent + 0.28 * dt)
                s.altitude_m      = 0.0
                s.lat             = s.base_lat
                s.lng             = s.base_lng
                if s.battery_percent >= 95.0:
                    s.drone_status = "STANDBY"

            else:  # STANDBY
                s.battery_percent = max(0.0, s.battery_percent - 0.003 * dt)
                s.altitude_m      = 0.0
                s.lat             = s.base_lat
                s.lng             = s.base_lng

    def update(self, sensor_data: Dict) -> Dict:
        """Ejecutar en cada sobrevuelo — actualiza NDVI y lanza el dron."""
        now = datetime.now()
        ts  = time.time()
        for node_id, state in self.nodes.items():
            s = sensor_data.get(node_id, {})
            humidity    = s.get("humidity", 25.0)
            temperature = s.get("temperature", 35.0)

            state.stress_index     = self._stress_from_sensors(humidity, temperature)
            state.coverage_percent = self._coverage_from_humidity(humidity)
            state.crop_status      = self._crop_status(state.stress_index)
            state.last_flyover     = now
            state.flyover_ts       = ts

            # Launch drone if not critically low battery
            if state.battery_percent > 8.0:
                state.drone_status = "PATROLLING"

        return self.get_state()

    def get_state(self) -> Dict:
        """Datos NDVI por nodo — compatibilidad con el motor de decisión."""
        return {
            nid: {
                "stress_index":     s.stress_index,
                "coverage_percent": s.coverage_percent,
                "crop_status":      s.crop_status,
                "last_flyover":     s.last_flyover.isoformat() if s.last_flyover else None,
            }
            for nid, s in self.nodes.items()
        }

    def get_fleet_state(self) -> List[dict]:
        """Estado completo de la flota para el broadcast WebSocket."""
        return [
            {
                "drone_id":         s.drone_id,
                "node_id":          s.node_id,
                "node_name":        s.node_name,
                "battery_percent":  round(s.battery_percent, 1),
                "drone_status":     s.drone_status,
                "altitude_m":       round(s.altitude_m, 1),
                "lat":              s.lat,
                "lng":              s.lng,
                "stress_index":     s.stress_index,
                "coverage_percent": s.coverage_percent,
                "crop_status":      s.crop_status,
                "last_flyover":     s.last_flyover.isoformat() if s.last_flyover else None,
            }
            for s in self.nodes.values()
        ]
