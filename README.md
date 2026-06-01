# Intelligent Resource Provisioning and Auto-Scaling

A real-time cloud infrastructure simulation that demonstrates intelligent auto-scaling algorithms based on workload dynamics.

## Features
- **Dynamic Workload Simulation**: Generates synthetic traffic patterns including periodic cycles, random noise, and unpredictable spikes.
- **Interactive Simulation Control**: Manual "Trigger Spike" button to test the system's response to sudden, massive traffic bursts.
- **Intelligent Scaling Engine**: Uses a dual-mode approach:
  - **Reactive**: Immediate scaling based on current load thresholds.
  - **Predictive**: Proactive scaling by analyzing short-term trends using Simple Moving Averages (SMA).
- **Premium Dashboard**: Real-time visualization of metrics, system capacity, and resource lifecycle events.
- **Provisioning Simulation**: Models realistic instance spin-up times (10 seconds) to demonstrate scaling lag.

## Tech Stack
- **Backend**: Python, FastAPI, Uvicorn
- **Frontend**: React, Vite, Recharts, Lucide-React, Axios
- **Styling**: Vanilla CSS (Modern Dark Mode / Glassmorphism)

## Architecture
1. **Workload Generator**: Simulates incoming requests per second.
2. **Scaling Engine**: Analyzes metrics and determines the target number of "Provisioned Units".
3. **API Layer**: Exposes metrics and logs for the dashboard.
4. **Dashboard**: Polls the API every 2 seconds to update charts and status badges.

## Getting Started

### Prerequisites
- Python 3.8+
- Node.js & npm

### Backend Setup
```bash
cd backend
pip install fastapi uvicorn pydantic
python main.py
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## Scaling Logic Detail
The engine maintains a `provisioning_queue` for instances in the "booting" state. When scaling down, it intelligently cancels pending provisioning tasks before terminating active instances to prevent resource wastage.
