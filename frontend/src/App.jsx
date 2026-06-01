import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  Server, 
  Activity, 
  TrendingUp, 
  ShieldCheck, 
  Zap, 
  AlertCircle,
  RefreshCw,
  Clock
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  Legend, 
  ResponsiveContainer, 
  AreaChart, 
  Area 
} from 'recharts';
import './App.css';

const API_BASE = "http://localhost:8000";

const Toast = ({ message, type, onRemove }) => {
  useEffect(() => {
    const timer = setTimeout(onRemove, 4000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={`toast toast-${type}`}>
      {type === 'success' ? <ShieldCheck size={18} /> : <AlertCircle size={18} />}
      <span>{message}</span>
    </div>
  );
};

function App() {
  const [metrics, setMetrics] = useState([]);
  const [current, setCurrent] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [isSpiking, setIsSpiking] = useState(false);
  
  const addToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const fetchData = async () => {
    try {
      const [metricsRes, logsRes] = await Promise.all([
        axios.get(`${API_BASE}/metrics`),
        axios.get(`${API_BASE}/logs`)
      ]);
      
      const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      
      setCurrent(metricsRes.data);
      setMetrics(prev => {
        const newData = [...prev, { ...metricsRes.data, time: timestamp }];
        return newData.slice(-30); // Keep last 30 points
      });
      setLogs([...logsRes.data].reverse());
      setLoading(false);
      setError(null);
    } catch (err) {
      console.error("Dashboard failed to poll metrics:", err);
      setError("Connection to Cloud API lost. Reconnecting...");
      // Don't set loading to false here so we keep showing the dashboard with an error overlay
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 2000); // Poll every 2 seconds
    return () => clearInterval(interval);
  }, []);

  const triggerSpike = async () => {
    if (isSpiking) return;
    setIsSpiking(true);
    try {
      await axios.post(`${API_BASE}/spike`);
      addToast("High-Traffic Spike Triggered!", "success");
      setTimeout(() => setIsSpiking(false), 2000);
    } catch (e) {
      addToast("Failed to trigger spike", "error");
      setIsSpiking(false);
    }
  };

  if (loading && !current) {
    return (
      <div className="loading-container">
        <RefreshCw className="spin" size={48} color="var(--accent-blue)" />
        <h2>Initializing Cloud Monitoring...</h2>
        <p style={{ color: 'var(--text-dim)' }}>Connecting to infrastructure simulation engine</p>
      </div>
    );
  }

  const utilization = current?.utilization || 0;
  const utilColor = utilization > 85 ? 'var(--accent-red)' : utilization > 60 ? 'var(--accent-orange)' : 'var(--accent-green)';

  return (
    <div className="dashboard-container">
      <div className="toast-container">
        {toasts.map(t => (
          <Toast key={t.id} {...t} onRemove={() => removeToast(t.id)} />
        ))}
      </div>

      <header className="header animate">
        <div>
          <h1>Cloud Resource Provisioning & Scaling</h1>
          <p style={{ color: 'var(--text-dim)' }}>Predictive Infrastructure Intelligence v1.1.0</p>
        </div>
        <div className={`status-badge ${error ? 'status-error' : 'status-online'}`} 
             style={error ? {background: 'rgba(248, 81, 73, 0.1)', color: 'var(--accent-red)', border: '1px solid rgba(248, 81, 73, 0.2)'} : {}}>
          {error ? <AlertCircle size={16} /> : <ShieldCheck size={16} />}
          {error || "System Operational"}
        </div>
      </header>

      {/* Stats Overview */}
      <div className="stat-grid animate">
        <div className="glass-card stat-card">
          <div style={{ display: 'flex', gap: '8px', color: 'var(--accent-blue)' }}>
            <Activity size={18} />
            <span className="stat-label">Current Workload</span>
          </div>
          <div className="stat-value">{Math.round(current?.current_load || 0)}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Requests / Second</div>
        </div>

        <div className="glass-card stat-card">
          <div style={{ display: 'flex', gap: '8px', color: 'var(--accent-green)' }}>
            <Server size={18} />
            <span className="stat-label">Active / Total Units</span>
          </div>
          <div className="stat-value">{current?.available || 0} <span style={{fontSize: '1rem', color: 'var(--text-dim)'}}>/ {current?.instances || 0}</span></div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Provisioned Instances</div>
        </div>

        <div className="glass-card stat-card">
          <div style={{ display: 'flex', gap: '8px', color: 'var(--accent-orange)' }}>
            <TrendingUp size={18} />
            <span className="stat-label">System Capacity</span>
          </div>
          <div className="stat-value">{current?.capacity || 0}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Total Max RPS Support</div>
        </div>

        <div className="glass-card stat-card">
          <div style={{ display: 'flex', gap: '8px', color: utilColor }}>
            <Zap size={18} />
            <span className="stat-label">Utilization</span>
          </div>
          <div className="stat-value">{utilization}%</div>
          <div className="utilization-bar-container">
            <div className="utilization-bar" style={{ width: `${utilization}%`, background: utilColor }}></div>
          </div>
        </div>
      </div>

      <div className="grid-layout" style={{ marginTop: '1.5rem' }}>
        {/* Main Chart */}
        <section className="metrics-section animate">
          <div className="glass-card">
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <TrendingUp size={20} /> Real-Time Traffic & Capacity
            </h3>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics}>
                  <defs>
                    <linearGradient id="colorLoad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent-blue)" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="var(--accent-blue)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#30363d" vertical={false} />
                  <XAxis dataKey="time" stroke="#8b949e" fontSize={10} tickLine={false} />
                  <YAxis stroke="#8b949e" fontSize={10} tickLine={false} axisLine={false} />
                  <RechartsTooltip 
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="custom-tooltip">
                            <p className="tooltip-label">{label}</p>
                            {payload.map((p, i) => (
                              <div key={i} className="tooltip-item">
                                <span style={{color: p.color}}>{p.name}:</span>
                                <span style={{fontWeight: 600}}>{p.value}</span>
                              </div>
                            ))}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend verticalAlign="top" height={36}/>
                  <Area 
                    type="monotone" 
                    dataKey="current_load" 
                    name="Incoming Load"
                    stroke="var(--accent-blue)" 
                    fillOpacity={1} 
                    fill="url(#colorLoad)" 
                    strokeWidth={2}
                    isAnimationActive={false}
                  />
                  <Line 
                    type="stepAfter" 
                    dataKey="capacity" 
                    name="Available Capacity"
                    stroke="var(--accent-green)" 
                    strokeWidth={2} 
                    dot={false}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          <div className="glass-card">
            <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Server size={20} /> Instance Lifecycle Management
            </h3>
            <div className="chart-container" style={{height: '250px', minHeight: '250px'}}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#30363d" vertical={false} />
                  <XAxis dataKey="time" stroke="#8b949e" fontSize={10} tickLine={false} />
                  <YAxis stroke="#8b949e" fontSize={10} tickLine={false} axisLine={false} />
                  <RechartsTooltip contentStyle={{ background: '#161b22', border: '1px solid #30363d', borderRadius: '8px' }} />
                  <Area type="stepAfter" dataKey="instances" name="Total Units" stroke="var(--accent-blue)" fill="var(--accent-blue)" fillOpacity={0.1} strokeWidth={2} isAnimationActive={false} />
                  <Area type="stepAfter" dataKey="available" name="Available Units" stroke="var(--accent-green)" fill="var(--accent-green)" fillOpacity={0.2} strokeWidth={2} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* Sidebar */}
        <aside className="sidebar-section animate">
          <div className="glass-card">
            <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={16} /> Scaling Events
            </h3>
            <div className="scaling-log">
              {logs.length === 0 && <p style={{color: 'var(--text-dim)', fontSize: '0.8rem'}}>No scaling activities yet...</p>}
              {logs.map((log, i) => (
                <div key={i} className="log-entry">
                  <div style={{display: 'flex', alignItems: 'center'}}>
                    <span className="log-time">{log.time}</span>
                    <span className={`action-${log.action.split('_')[1]}`} style={{fontWeight: 600}}>
                      {log.action === "SCALE_UP" ? "Provisioning ↑" : "Reclaiming ↓"}
                    </span>
                  </div>
                  <span style={{color: '#fff'}}>{log.count} Unit(s)</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card">
            <h3 style={{ marginBottom: '1rem' }}>Simulation Control</h3>
            <button 
              className="simulation-btn"
              disabled={isSpiking}
              onClick={triggerSpike}
            >
              {isSpiking ? <RefreshCw className="spin" size={16} /> : <Zap size={16} />}
              {isSpiking ? "Spike In Progress..." : "Simulate Traffic Spike"}
            </button>
            <p style={{fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '10px', textAlign: 'center'}}>
              Artificial load (+200 RPS) for 10 cycles
            </p>
          </div>

          <div className="glass-card">
            <h3 style={{ marginBottom: '1rem' }}>Engine Logic</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-dim)' }}>Algorithm:</span>
                <span style={{color: 'var(--accent-blue)'}}>Hybrid Proactive SMA-5</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-dim)' }}>Instance Type:</span>
                <span>c5.xlarge (Sim)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-dim)' }}>Provisioning Delay:</span>
                <span>10.0s</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-dim)' }}>Min / Max Nodes:</span>
                <span>2 / 20</span>
              </div>
            </div>
          </div>

          {current?.provisioning > 0 && (
            <div className="glass-card animate" style={{ background: 'rgba(240, 136, 62, 0.05)', borderColor: 'rgba(240, 136, 62, 0.2)' }}>
               <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-orange)' }}>
                <Zap size={18} className="spin" />
                <span style={{ fontWeight: '600' }}>{current.provisioning} Units Booting...</span>
              </div>
              <div className="progress-container">
                <div className="progress-fill" style={{ width: '100%' }}></div>
              </div>
              <p style={{ fontSize: '0.75rem', marginTop: '8px', color: 'var(--text-dim)' }}>
                Predictive scaling in progress based on trend analysis.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default App;
