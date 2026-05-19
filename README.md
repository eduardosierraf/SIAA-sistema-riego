# SIAA — Sistema Inteligente Agro-Autónomo
**Universidad de La Guajira · Ingeniería de Sistemas · RSIGINV20251104_3973**

Sistema de riego agrícola con fusión sensorial (IoT + dron) y motor de
decisión basado en reglas ponderadas. Corre 100 % local, sin internet
ni hardware real.

---

## Arquitectura

```
[Simulador IoT (ESP32)]  →  Motor de decisión  →  [Válvulas / Bombas]
       ↕ humedad, temp             ↕
[Simulador Dron]         →  índice estrés hídrico (NDVI)
       ↕
[FastAPI + WebSocket]  ←→  [React Dashboard]
```

| Capa | Tecnología |
|------|-----------|
| Frontend | Vite + React 18 + TypeScript + Tailwind CSS + Recharts |
| Backend  | Python + FastAPI + asyncio + WebSockets |
| Datos    | CSV local (`backend/data/decision_log.csv`) |

---

## Instalación y arranque

### Requisitos previos
- Python 3.11+
- Node.js 18+

### 1 · Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate          # macOS/Linux
# venv\Scripts\activate           # Windows

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

La API queda disponible en <http://localhost:8000>  
Documentación interactiva: <http://localhost:8000/docs>

### 2 · Frontend (en otra terminal)

```bash
cd frontend
npm install
npm run dev
```

El dashboard abre en <http://localhost:5173>

---

## Estructura del proyecto

```
SistemaDeRiego/
├── backend/
│   ├── main.py                  # Punto de entrada FastAPI
│   ├── config.py                # Parámetros configurables
│   ├── requirements.txt
│   ├── simulators/
│   │   ├── iot_nodes.py         # Simulador sensores ESP32
│   │   └── drone.py             # Simulador dron / NDVI
│   ├── decision/
│   │   └── engine.py            # Motor de fusión sensorial
│   ├── api/
│   │   ├── routes.py            # Endpoints REST
│   │   └── websocket.py         # Gestor de conexiones WS
│   └── data/
│       └── decision_log.csv     # Log automático (se crea al iniciar)
└── frontend/
    └── src/
        ├── types/index.ts       # Tipos TypeScript compartidos
        ├── hooks/useWebSocket.ts
        └── components/
            ├── Dashboard/       # NodeGrid, NodeCard, GlobalStats
            ├── NodeDetail/      # Gráficas históricas por nodo
            ├── DecisionLog/     # Tabla filtrable de decisiones
            └── Metrics/         # KPIs y distribución de decisiones
```

---

## API REST

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/api/nodes` | Estado actual de todos los nodos |
| GET | `/api/history/{node_id}?limit=100` | Histórico de lecturas |
| GET | `/api/decisions?node_id=&action=` | Log de decisiones (filtrable) |
| GET | `/api/metrics` | Métricas globales del sistema |
| GET | `/api/export/csv` | Descarga el log completo como CSV |
| WS  | `/ws/stream` | Stream en tiempo real (cada ~2.5 s) |

---

## Parámetros configurables (`backend/config.py`)

| Parámetro | Valor por defecto | Descripción |
|-----------|-------------------|-------------|
| `UPDATE_INTERVAL_SECONDS` | 2.5 | Frecuencia de emisión WebSocket |
| `DRONE_FLYOVER_INTERVAL_SECONDS` | 30 | Intervalo de sobrevuelo del dron |
| `THRESHOLD_URGENTE` | 0.72 | Score mínimo para RIEGO_URGENTE |
| `THRESHOLD_NORMAL` | 0.52 | Score mínimo para RIEGO_NORMAL |
| `THRESHOLD_LEVE` | 0.32 | Score mínimo para RIEGO_LEVE |
| `W_HUMIDITY` | 0.45 | Peso: humedad del suelo |
| `W_TEMPERATURE` | 0.15 | Peso: temperatura |
| `W_STRESS` | 0.30 | Peso: índice de estrés (dron) |
| `W_COVERAGE` | 0.10 | Peso: cobertura vegetal |

---

## Motor de decisión — lógica de fusión

```
score = 0.45·norm(humedad) + 0.15·norm(temperatura)
      + 0.30·estrés_hídrico + 0.10·(1 − cobertura/100)

score > 0.72  →  RIEGO_URGENTE  (30–60 min)
score > 0.52  →  RIEGO_NORMAL   (15–30 min)
score > 0.32  →  RIEGO_LEVE     ( 5–15 min)
score ≤ 0.32  →  IDLE
```

La **confianza** mide el nivel de acuerdo entre sensores terrestres y
visión del dron (alta coincidencia = decisión más fiable).

---

## Notas de escalabilidad

El simulador está diseñado para reemplazarse pieza a pieza por
componentes reales sin cambiar la arquitectura:

- `IoTNodeSimulator` → cliente MQTT real que suscribe a tópicos de ESP32  
- `DroneSimulator`   → módulo de procesamiento de imagen (OpenCV/NDVI real)  
- `DecisionEngine`   → modelo ML entrenado con datos históricos  
- WebSocket          → misma interfaz, broker MQTT real detrás
