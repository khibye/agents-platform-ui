import subprocess
import sys
import time


class Supervisor:
    def __init__(self, cwd, environment):
        self.cwd = cwd
        self.environment = environment
        self.children = {}

    def start(self, commands):
        for name, command in commands:
            env = self.environment if name == "core" else {
                key: value for key, value in self.environment.items() if not key.startswith("ZAI_")
            }
            self.children[name] = subprocess.Popen(command, cwd=self.cwd, env=env)

    def wait(self):
        while True:
            for name, process in self.children.items():
                if process.poll() is not None:
                    print(f"{name} exited with status {process.returncode}", file=sys.stderr)
                    return process.returncode or 1
            time.sleep(0.25)

    def close(self):
        for process in reversed(self.children.values()):
            if process.poll() is None:
                process.terminate()
        for process in self.children.values():
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()
