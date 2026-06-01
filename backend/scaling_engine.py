import time
from collections import deque
from datetime import datetime

class ResourceScalingEngine:
    def __init__(self, min_instances=2, max_instances=20, instance_capacity=50):
        self.min_instances = min_instances
        self.max_instances = max_instances
        self.instance_capacity = instance_capacity  # Each instance can handle 50 reqs/sec

        self.current_instances = min_instances
        self.available_instances = min_instances
        self.provisioning_queue = []  # List of [completion_time, count]

        # History for predictive scaling (SMA - Simple Moving Average)
        self.load_history = deque(maxlen=20)
        self.scaling_log = []

    def log_scaling(self, action, count):
        self.scaling_log.append({
            "time": datetime.now().strftime("%H:%M:%S"),
            "timestamp": time.time(),
            "action": action,
            "count": count,
            "total": self.current_instances
        })
        # Keep log to last 100 entries
        if len(self.scaling_log) > 100:
            self.scaling_log = self.scaling_log[-100:]

    def process_provisioning(self):
        """Finalizes provisioning when timer expires."""
        now = time.time()
        for item in self.provisioning_queue[:]:
            if now >= item[0]:
                self.available_instances += item[1]
                self.provisioning_queue.remove(item)
                print(f"Provisioning complete: {item[1]} instances now online.")

    def decide_scaling(self, current_load):
        self.load_history.append(current_load)
        self.process_provisioning()

        # Calculate needed capacity
        needed_reactive = max(self.min_instances, int(current_load / self.instance_capacity) + 1)

        if len(self.load_history) >= 5:
            trend = (self.load_history[-1] - self.load_history[-5]) / 5
            predicted_load = self.load_history[-1] + (trend * 3)
            needed_predictive = int(max(0, predicted_load) / self.instance_capacity) + 1
        else:
            needed_predictive = 0

        target_instances = max(needed_reactive, needed_predictive)
        target_instances = min(self.max_instances, max(self.min_instances, target_instances))

        if target_instances > self.current_instances:
            # Scale UP
            diff = target_instances - self.current_instances
            self.current_instances = target_instances
            self.provisioning_queue.append([time.time() + 10, diff])
            self.log_scaling("SCALE_UP", diff)

        elif target_instances < self.current_instances:
            # Scale DOWN
            diff = self.current_instances - target_instances
            self.current_instances = target_instances

            remaining_to_remove = diff

            # 1. Reduce from available first
            removed_from_available = min(self.available_instances - self.min_instances, remaining_to_remove)
            removed_from_available = max(0, removed_from_available)
            self.available_instances -= removed_from_available
            remaining_to_remove -= removed_from_available

            # 2. Cancel pending provisioning tasks
            if remaining_to_remove > 0:
                while remaining_to_remove > 0 and self.provisioning_queue:
                    queue_item = self.provisioning_queue.pop()
                    cancel_count = min(queue_item[1], remaining_to_remove)
                    queue_item[1] -= cancel_count
                    if queue_item[1] > 0:
                        self.provisioning_queue.append(queue_item)
                    remaining_to_remove -= cancel_count

            # Ensure available_instances stays within safe bounds
            self.available_instances = max(self.min_instances, min(self.available_instances, self.current_instances))
            self.log_scaling("SCALE_DOWN", diff)

        return {
            "current_load": round(current_load, 2),
            "instances": self.current_instances,
            "available": self.available_instances,
            "capacity": self.available_instances * self.instance_capacity,
            "provisioning": sum(item[1] for item in self.provisioning_queue)
        }

# Singleton
engine = ResourceScalingEngine()
