import time
import random
import math

class WorkloadGenerator:
    def __init__(self):
        self.start_time = time.time()
        self.base_load = 20  # Base requests per second
        self.noise_amplitude = 5
        self.cycle_period = 300  # 5 minutes for a full cycle (simulating daily peak)
        self.spike_chance = 0.05
        self.current_load = 20
        self.manual_spike_active = 0 # Remaining seconds of manual spike

    def get_current_load(self):
        """Generates dynamic load based on time and random spikes."""
        elapsed = time.time() - self.start_time
        
        # Periodic load (Sine wave simulation)
        periodic_load = 20 * math.sin(2 * math.pi * elapsed / self.cycle_period) + 40
        
        # Random noise
        noise = random.uniform(-self.noise_amplitude, self.noise_amplitude)
        
        total_load = periodic_load + noise
        
        # Manual spike logic
        if self.manual_spike_active > 0:
            total_load += random.uniform(150, 250)
            self.manual_spike_active -= 1

        # Random spikes (simulating sudden traffic bursts)
        if random.random() < self.spike_chance:
            total_load += random.uniform(50, 100)
            
        self.current_load = max(5, total_load)
        return self.current_load

    def trigger_spike(self):
        """Triggers a sustained 10-cycle traffic burst."""
        self.manual_spike_active = 10

# Singleton instance
generator = WorkloadGenerator()
