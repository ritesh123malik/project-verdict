# Sandbox Security Threat Model

## Threat Model Statement

**This container executes code we did not write and do not trust.**

The fundamental premise of the Sandbox Runner is that the AI-generated code it evaluates might be unintentionally destructive, intentionally malicious (e.g., prompt injection resulting in a reverse shell), or grossly inefficient. The sandbox exists to completely neutralize these threats by denying access to everything except the precise file needed for evaluation.

## Explicit Allow-List (What the Sandbox CAN Access)

1. **CPU & Memory**: A strictly limited allocation (0.5 CPUs, 256MB RAM).
2. **Filesystem**: Read-only access to a specific host directory containing the isolated code under evaluation (`/sandbox`).
3. **Temporary Storage**: A small, ephemeral `tmpfs` volume mounted at `/tmp` for execution artifacts.
4. **Execution Time**: Governed by an orchestration-level timeout (e.g., 5 seconds) enforced by the daemon running the container.

## Explicit Deny-List (What the Sandbox CANNOT Access)

1. **NO Outbound Network Access**:
   - The container is spun up with `--network none` (or `network_mode: none` in compose).
   - _Threat Mitigated_: Untrusted code cannot exfiltrate data, call out to external APIs, download malicious payloads, or attempt lateral movement within our VPC.
2. **NO Privilege Escalation**:
   - The container runs as a non-root user (`sandboxuser`).
   - The flag `security_opt: no-new-privileges:true` is enforced.
   - _Threat Mitigated_: Untrusted code cannot exploit kernel vulnerabilities to gain root access within the container or host.
3. **NO Write Access to Host Filesystem**:
   - The container root filesystem is mounted as `read_only: true`.
   - The host workspace directory is mounted as `ro` (read-only).
   - _Threat Mitigated_: Untrusted code cannot modify the host's files, delete source code, or persist itself.
4. **NO Unbounded Resources**:
   - Hard limits of 256MB memory and 0.5 CPU cores.
   - _Threat Mitigated_: Untrusted code cannot perform Denial of Service (DoS) attacks on the host by spawning infinite loops or consuming all available memory (OOM).

## Cold-Start vs. Image Size Tradeoff

We use `node:22-alpine` as the base image. While there are smaller custom compiled runtimes (like QuickJS), sticking to a minimal Node.js Alpine base provides an acceptable balance between cold-start speed and a constrained attack surface. The image is minimal—it does not include extraneous build tools (`gcc`, `make`, etc.) that could be repurposed by an attacker.

_If future requirements demand sub-50ms cold starts, we may need to migrate to a WebAssembly runtime (like Wasmer) or Deno._
