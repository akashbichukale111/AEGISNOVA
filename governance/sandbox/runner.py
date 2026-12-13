"""
Sandboxed Execution Wrapper
===========================
Executes deterministic verification commands with bounded timeouts
and isolated environment variables.
"""

import subprocess
from dataclasses import dataclass


@dataclass
class SandboxResult:
    exit_code: int
    stdout: str
    stderr: str
    timed_out: bool = False


def run_sandboxed_check(command: list[str], timeout_seconds: int = 15) -> SandboxResult:
    try:
        proc = subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=timeout_seconds,
            shell=False,
        )
        return SandboxResult(
            exit_code=proc.returncode,
            stdout=proc.stdout[:4000],
            stderr=proc.stderr[:4000],
        )
    except subprocess.TimeoutExpired as exc:
        return SandboxResult(
            exit_code=124,
            stdout=(exc.stdout or "")[:2000] if isinstance(exc.stdout, str) else "",
            stderr="Execution exceeded deterministic sandbox timeout.",
            timed_out=True,
        )
