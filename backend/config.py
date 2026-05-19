UPDATE_INTERVAL_SECONDS = 2.5
DRONE_FLYOVER_INTERVAL_SECONDS = 30
CSV_LOG_PATH = "data/decision_log.csv"

NODES_CONFIG = [
    {"id": "node_01", "name": "Parcela Norte A", "row": 0, "col": 0},
    {"id": "node_02", "name": "Parcela Norte B", "row": 0, "col": 1},
    {"id": "node_03", "name": "Parcela Centro",  "row": 1, "col": 0},
    {"id": "node_04", "name": "Parcela Sur A",   "row": 1, "col": 1},
    {"id": "node_05", "name": "Parcela Sur B",   "row": 2, "col": 0},
]

# La Guajira climate
TEMP_MEAN      = 35.0   # °C baseline
TEMP_AMPLITUDE = 7.0    # °C peak-to-trough half-swing
HUMIDITY_MIN   = 10.0   # %
HUMIDITY_MAX   = 45.0   # %

# Decision score thresholds
THRESHOLD_URGENTE = 0.72
THRESHOLD_NORMAL  = 0.52
THRESHOLD_LEVE    = 0.32

# Sensor fusion weights (must sum to 1)
W_HUMIDITY    = 0.45
W_TEMPERATURE = 0.15
W_STRESS      = 0.30
W_COVERAGE    = 0.10

# Irrigation durations (real-world seconds)
DURATION_URGENTE = (1800, 3600)   # 30–60 min
DURATION_NORMAL  = (900,  1800)   # 15–30 min
DURATION_LEVE    = (300,  900)    #  5–15 min

# Simulation cooldown between irrigation boosts (seconds)
IRRIGATION_COOLDOWN = 60
