from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from workload_generator import generator
from scaling_engine import engine
import time

app = FastAPI(title="Intelligent Resource Management API")

# Enable CORS for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Intelligent Resource Provisioning and Auto-Scaling API"}

@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "ok", "timestamp": time.time()}

@app.get("/metrics")
async def get_metrics():
    """Returns current real-time metrics and engine decisions."""
    current_load = generator.get_current_load()
    engine_stats = engine.decide_scaling(current_load)

    utilization = 0
    if engine_stats["capacity"] > 0:
        utilization = round((engine_stats["current_load"] / engine_stats["capacity"]) * 100, 1)

    return {
        "timestamp": time.time(),
        "utilization": utilization,
        **engine_stats
    }

@app.get("/logs")
def get_logs():
    """Returns scaling action history."""
    return engine.scaling_log

@app.post("/spike")
def trigger_spike():
    """Triggers a manual high-traffic spike for simulation."""
    generator.trigger_spike()
    return {"status": "spike_triggered", "message": "High-traffic spike activated for 10 cycles."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
