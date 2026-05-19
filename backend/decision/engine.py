"""
Motor de decisión: fusiona datos sensoriales (suelo) + visuales (dron)
para determinar la acción de riego óptima por parcela.
Produce métricas de confianza y tiempo de procesamiento.
"""

import random
import time
from datetime import datetime
from typing import Dict, Tuple

from config import (
    W_HUMIDITY, W_TEMPERATURE, W_STRESS, W_COVERAGE,
    THRESHOLD_URGENTE, THRESHOLD_NORMAL, THRESHOLD_LEVE,
    DURATION_URGENTE, DURATION_NORMAL, DURATION_LEVE,
    HUMIDITY_MIN, HUMIDITY_MAX,
)


class DecisionEngine:
    def __init__(self):
        self._activations = 0
        self._water_actual_s = 0        # segundos de riego real
        self._water_traditional_s = 0   # segundos si fuera riego tradicional
        self._proc_times: list = []
        self._confidences: list = []
        self._counts = {"IDLE": 0, "RIEGO_LEVE": 0, "RIEGO_NORMAL": 0, "RIEGO_URGENTE": 0}

    # ------------------------------------------------------------------
    # Normalización de señales (0.0 = sin necesidad, 1.0 = urgente)
    # ------------------------------------------------------------------

    @staticmethod
    def _norm_humidity(h: float) -> float:
        # Humedad óptima ~30%; debajo de eso aumenta la necesidad
        return max(0.0, min(1.0, (30.0 - h) / 20.0))

    @staticmethod
    def _norm_temperature(t: float) -> float:
        return max(0.0, min(1.0, (t - 28.0) / 14.0))

    # ------------------------------------------------------------------
    # Core
    # ------------------------------------------------------------------

    def _score(self, humidity: float, temperature: float,
               stress: float, coverage: float) -> float:
        h = self._norm_humidity(humidity)
        t = self._norm_temperature(temperature)
        s = stress
        c = 1.0 - coverage / 100.0
        return max(0.0, min(1.0,
            W_HUMIDITY * h + W_TEMPERATURE * t + W_STRESS * s + W_COVERAGE * c
        ))

    @staticmethod
    def _action_from_score(score: float) -> Tuple[str, int, bool, str]:
        if score > THRESHOLD_URGENTE:
            return "RIEGO_URGENTE", random.randint(*DURATION_URGENTE), True, "ON"
        if score > THRESHOLD_NORMAL:
            return "RIEGO_NORMAL",  random.randint(*DURATION_NORMAL),  True, "ON"
        if score > THRESHOLD_LEVE:
            return "RIEGO_LEVE",    random.randint(*DURATION_LEVE),    True, "ON"
        return "IDLE", 0, False, "STANDBY"

    def _confidence(self, humidity: float, stress: float,
                    temperature: float) -> Tuple[float, float]:
        """
        Confianza basada en la coincidencia entre sensor suelo y visión dron.
        coincidencia alta → ambas fuentes de datos concuerdan.
        """
        h_score = self._norm_humidity(humidity)
        t_score = self._norm_temperature(temperature)
        # Coincidencia: qué tan alineados están h_score y stress (drone)
        coin_h = 1.0 - abs(h_score - stress)
        coin_t = 1.0 - abs(t_score * 0.6 - stress * 0.6)
        coincidence = (coin_h + coin_t) / 2.0
        confidence = 0.62 + 0.38 * coincidence
        return round(confidence * 100, 1), round(coincidence * 100, 1)

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def decide(self, node_id: str, sensor: Dict, drone: Dict) -> Dict:
        t0 = time.time()

        humidity    = sensor["humidity"]
        temperature = sensor["temperature"]
        stress      = drone["stress_index"]
        coverage    = drone["coverage_percent"]

        score = self._score(humidity, temperature, stress, coverage)
        action, duration, valve, pump = self._action_from_score(score)
        confidence, coincidence = self._confidence(humidity, stress, temperature)

        # Simulated AI-inference delay (normally distributed ~90 ms)
        proc_ms = max(28.0, random.gauss(90, 28))

        # Metrics accounting
        if action != "IDLE":
            self._activations += 1
            self._water_actual_s += duration
        # Traditional: always irrigate 1 h per cycle regardless
        self._water_traditional_s += 3600

        self._counts[action] += 1
        self._proc_times.append(proc_ms)
        self._confidences.append(confidence)

        return {
            "action": action,
            "score": round(score, 3),
            "duration_seg": duration,
            "valve_active": valve,
            "pump_status": pump,
            "confidence": confidence,
            "coincidence_percent": coincidence,
            "processing_time_ms": round(proc_ms, 1),
            "timestamp": datetime.now().isoformat(),
        }

    def get_metrics(self) -> Dict:
        total = sum(self._counts.values()) or 1
        trad  = self._water_traditional_s or 1
        return {
            "total_activations":     self._activations,
            "water_saved_percent":   round((1 - self._water_actual_s / trad) * 100, 1),
            "avg_processing_time_ms": round(
                sum(self._proc_times) / len(self._proc_times), 1
            ) if self._proc_times else 0,
            "avg_confidence": round(
                sum(self._confidences) / len(self._confidences), 1
            ) if self._confidences else 0,
            "decision_counts": dict(self._counts),
            "total_cycles": total,
        }
