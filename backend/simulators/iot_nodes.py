"""
Simulador de nodos IoT tipo ESP32.
Modela humedad de suelo y temperatura con ciclos día/noche, eventos
de sequía aleatorios y retroalimentación de riego para La Guajira.
"""

import math
import random
import time
from dataclasses import dataclass, field
from datetime import datetime
from typing import Dict

from config import (
    NODES_CONFIG, TEMP_MEAN, TEMP_AMPLITUDE,
    HUMIDITY_MIN, HUMIDITY_MAX, IRRIGATION_COOLDOWN
)


@dataclass
class _NodeState:
    node_id: str
    name: str
    row: int
    col: int
    humidity: float
    temperature: float
    # evaporation rate (%/second, negative)
    drift_rate: float = -0.0012
    drought_active: bool = False
    drought_end: float = 0.0
    last_irrigated: float = 0.0


class IoTNodeSimulator:
    """
    Simula sensores de campo con variación temporal realista.
    El método apply_irrigation_effect() debe llamarse desde el loop
    principal después de que el motor de decisión emita RIEGO_*.
    """

    def __init__(self):
        self.nodes: Dict[str, _NodeState] = {}
        self._init_nodes()

    def _init_nodes(self):
        # Inicial con diferentes niveles para mostrar variedad en el dashboard
        initial_humidities = [35.0, 22.0, 15.0, 12.0, 30.0]
        for i, cfg in enumerate(NODES_CONFIG):
            h = initial_humidities[i % len(initial_humidities)] + random.uniform(-2, 2)
            self.nodes[cfg["id"]] = _NodeState(
                node_id=cfg["id"],
                name=cfg["name"],
                row=cfg["row"],
                col=cfg["col"],
                humidity=max(HUMIDITY_MIN, min(HUMIDITY_MAX, h)),
                temperature=TEMP_MEAN + random.uniform(-2, 2),
                drift_rate=-0.001 - random.uniform(0, 0.001),
            )

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    @staticmethod
    def _hour_of_day() -> float:
        n = datetime.now()
        return n.hour + n.minute / 60.0 + n.second / 3600.0

    def _temperature(self, state: _NodeState) -> float:
        hour = self._hour_of_day()
        # Sinusoidal: peak ~14:00, trough ~02:00
        cycle = math.sin(math.pi * (hour - 2) / 12)  # -1..+1
        base = TEMP_MEAN + TEMP_AMPLITUDE * cycle
        return round(max(28.0, min(42.0, base + random.gauss(0, 0.25))), 2)

    def _update_humidity(self, state: _NodeState, dt: float) -> float:
        t = time.time()

        # Expire drought
        if state.drought_active and t > state.drought_end:
            state.drought_active = False
            state.drift_rate = -0.0012

        # Random drought onset (~1.5 % chance per update cycle)
        if not state.drought_active and random.random() < 0.015:
            state.drought_active = True
            state.drought_end = t + random.uniform(3600, 14400)  # 1–4 h
            state.drift_rate = -0.003

        # Temperature amplifies evaporation during hot hours
        hour = self._hour_of_day()
        temp_factor = 1.0 + 0.6 * max(0.0, math.sin(math.pi * (hour - 2) / 12))

        state.humidity += state.drift_rate * temp_factor * dt
        state.humidity += random.gauss(0, 0.04)
        state.humidity = max(HUMIDITY_MIN, min(HUMIDITY_MAX, state.humidity))
        return round(state.humidity, 2)

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def update(self, dt: float) -> Dict:
        result = {}
        for node_id, state in self.nodes.items():
            state.temperature = self._temperature(state)
            humidity = self._update_humidity(state, dt)
            result[node_id] = {
                "id": node_id,
                "name": state.name,
                "row": state.row,
                "col": state.col,
                "humidity": humidity,
                "temperature": state.temperature,
                "drought_active": state.drought_active,
                "timestamp": datetime.now().isoformat(),
            }
        return result

    def apply_irrigation_effect(self, node_id: str, action: str) -> None:
        """Aplica el efecto de riego: incrementa humedad y reduce tasa de pérdida."""
        state = self.nodes.get(node_id)
        if state is None:
            return
        t = time.time()
        if t - state.last_irrigated < IRRIGATION_COOLDOWN:
            return  # cooldown activo

        state.last_irrigated = t
        state.drought_active = False

        if action == "RIEGO_URGENTE":
            boost = random.uniform(12, 20)
            state.drift_rate = -0.0004
        elif action == "RIEGO_NORMAL":
            boost = random.uniform(6, 11)
            state.drift_rate = -0.0007
        else:  # RIEGO_LEVE
            boost = random.uniform(2, 5)
            state.drift_rate = -0.0009

        state.humidity = min(HUMIDITY_MAX, state.humidity + boost)

    def get_current(self) -> Dict:
        return {
            nid: {"humidity": s.humidity, "temperature": s.temperature}
            for nid, s in self.nodes.items()
        }
