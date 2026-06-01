# Parshuram Project: Intelligent Resource Provisioning and Auto-Scaling

## 1. Project Overview
This project is a real-time cloud infrastructure simulation that demonstrates intelligent auto-scaling algorithms based on workload dynamics. It visualizes how a system dynamically provisions and de-provisions resources (like virtual machines or server instances) in response to changing traffic patterns.

The application simulates:
- Incoming traffic with periodic cycles, random noise, and unpredictable spikes.
- A scaling engine that monitors this load and adjusts the number of provisioned instances.
- A "provisioning delay" (simulated as 10 seconds), reflecting the real-world time it takes to boot up a new server.
- A frontend dashboard that displays real-time metrics and the history of scaling events.

## 2. Technology Stack
- **Backend:** Python, FastAPI, Uvicorn, Pydantic
- **Frontend:** React, Vite, Recharts (for data visualization), Lucide-React (for icons), Axios (for API communication)
- **Styling:** Vanilla CSS with a custom modern dark mode and glassmorphism aesthetic.

## 3. Directory Structure
```
parshuram/
├── .venv/                         # Python virtual environment
├── Project_Detailed_Description.doc # Detailed project document
├── README.md                      # Basic project documentation
├── project information.md         # This comprehensive analysis file
├── backend/                       # Python FastAPI Backend
│   ├── main.py                    # API Endpoints and server entry
│   ├── requirements.txt           # Python dependencies
│   ├── scaling_engine.py          # Core logic for auto-scaling
│   └── workload_generator.py      # Generates simulated traffic load
└── frontend/                      # React/Vite Frontend
    ├── index.html                 # Main HTML entry point
    ├── package.json               # Node.js dependencies and scripts
    ├── vite.config.js             # Vite bundler configuration
    ├── public/                    # Public static assets
    └── src/                       # React Source Code
        ├── App.jsx                # Main Dashboard Component
        ├── main.jsx               # React initialization
        ├── App.css                # Component-specific styles
        └── index.css              # Global styles & theming
```

## 4. Backend Architecture & Components

The backend is built with FastAPI and runs on port 8000. It's responsible for generating the simulated load and deciding how many instances should be running.

### 4.1 Workload Generator (`workload_generator.py`)
This component simulates the fluctuating incoming web traffic (Requests Per Second - RPS).
- **Periodic Load:** Uses a sine wave simulation `20 * math.sin(...) + 40` over a 5-minute cycle to simulate daily peaks and troughs.
- **Random Noise:** Adds random variations between -5 and +5 RPS.
- **Random Spikes:** A 5% chance on every check to suddenly add 50-100 RPS simulating unexpected traffic bursts.
- **Manual Spike:** Provides a mechanism (`trigger_spike`) to artificially boost traffic by 150-250 RPS for a sustained 10 cycles, triggered from the UI.
- The load will never drop below 5 RPS.

### 4.2 Scaling Engine (`scaling_engine.py`)
This is the core intelligence of the application, managing instances that each have a capacity of 50 RPS.
- **Dual-Mode Scaling Strategy:**
  - **Reactive:** Calculates instances needed right now (`needed_reactive = current_load / 50`).
  - **Predictive:** Uses a Simple Moving Average (SMA) of the last 5 load readings to calculate a trend. It predicts the load 3 steps into the future (`predicted_load = current + trend * 3`) and calculates `needed_predictive`.
  - The engine provisions instances based on `max(needed_reactive, needed_predictive)`.
- **Instance Constraints:** Keeps instances between `min_instances` (2) and `max_instances` (20).
- **Provisioning Simulation:** When scaling UP, it doesn't add instances immediately. It adds them to a `provisioning_queue` with a 10-second delay. This realistically models server boot times.
- **Intelligent Scale Down:** When scaling DOWN, it first tries to cancel instances that are currently in the `provisioning_queue` (booting up) before terminating active, running instances. This prevents resource wastage.
- **Logging:** Maintains a history of all scaling actions (up to 100 entries) for the frontend dashboard.

### 4.3 API Layer (`main.py`)
Exposes REST endpoints for the frontend to interact with:
- `GET /metrics`: Returns the current load, utilization, available instances, total instances, and active provisioning count.
- `GET /logs`: Returns the history of scaling events.
- `POST /spike`: Triggers the manual workload spike in the generator.
- `GET /health` & `GET /`: Basic health checks.

## 5. Frontend Architecture & Components

The frontend is a React application bootstrapped with Vite, providing a premium, dark-themed operational dashboard.

### 5.1 Main Application (`App.jsx`)
This component acts as the control center and handles all data fetching and UI rendering.
- **Polling:** Uses `useEffect` with `setInterval` to call the `/metrics` and `/logs` API endpoints every 2 seconds.
- **State Management:** Maintains `metrics` (an array of the last 30 data points for charting), `current` (the latest metric data), `logs` (scaling event history), and `toasts` (for notifications).
- **Visuals:**
  - **Top Summary Cards:** Displays "Current Workload", "Active/Total Units", "System Capacity", and a dynamic "Utilization" percentage with a colored progress bar (Green > Orange > Red based on load).
  - **Main Charts (Recharts):**
    - A real-time Area/Line chart comparing "Incoming Load" (blue area) vs "Available Capacity" (green step line).
    - An Instance Lifecycle chart showing "Total Units" vs "Available Units", visually representing the delay when units are booting up.
  - **Sidebar:**
    - **Scaling Events Log:** A scrolling list of "Provisioning ↑" and "Reclaiming ↓" events with timestamps.
    - **Simulation Control:** A button to trigger the `POST /spike` endpoint to test the auto-scaler's reaction.
    - **Engine Logic:** Static display of the algorithm parameters.
    - **Booting Indicator:** A dynamic widget that appears only when instances are currently in the provisioning queue, showing a spinning icon and an orange progress bar.

### 5.2 Styling (`index.css` & `App.css`)
- Implements a modern "Glassmorphism" design using `backdrop-filter: blur(12px)` and semi-transparent backgrounds.
- Uses CSS variables for consistent theming (e.g., `--accent-blue`, `--accent-green`, `--bg-color`).
- Incorporates subtle animations (`@keyframes fadeIn`, `spin`) and custom scrollbars to give a premium feel.

## 6. How It Works (The Complete Flow)

1. **Initialization:** The user starts the Python backend and the Vite frontend.
2. **Dashboard Load:** The React app mounts, displays a loading spinner, and begins polling `http://localhost:8000/metrics` every 2 seconds.
3. **Data Generation:** On every request to `/metrics`, the `main.py` asks the `workload_generator` for the current load. The generator calculates the value based on the sine wave, time elapsed, and random noise.
4. **Scaling Decision:** The `main.py` passes this load to the `scaling_engine`.
   - The engine logs the load into its history.
   - It checks if any booting instances have finished their 10-second timer and makes them "available".
   - It calculates the required instances (reactive vs predictive).
   - If more instances are needed, it queues them up with a +10s timestamp.
   - If fewer are needed, it removes them (preferring to cancel queued ones first).
5. **Data Return:** The API returns a snapshot object containing: current load, utilization %, available instances, total instances (including booting), and the number of currently booting instances.
6. **UI Update:** React receives the data:
   - It appends the new data point to the `metrics` array (keeping the last 30).
   - It updates the Recharts graphs, making them slide to the left over time.
   - It updates the metric cards.
   - If the API says instances are booting, it renders the orange "Booting..." panel.
7. **Simulation:** The user clicks "Simulate Traffic Spike". The frontend sends a `POST` request. The backend activates a flag, artificially adding ~200 RPS for the next 10 polling cycles. The user can watch the graphs spike, the utilization turn red, and the scaling engine quickly queue up new instances to handle the load, demonstrating the 10-second delay before capacity catches up.

## 7. How to Run the Project

### Running the Backend
1. Open a terminal and navigate to the `backend` directory.
2. Install requirements: `pip install -r requirements.txt` (or install manually: `pip install fastapi uvicorn pydantic`)
3. Run the server: `python main.py`
4. The API will be available at `http://localhost:8000`

### Running the Frontend
1. Open a new terminal and navigate to the `frontend` directory.
2. Install Node dependencies: `npm install`
3. Start the development server: `npm run dev`
4. Access the dashboard in your browser (typically `http://localhost:5173`)
