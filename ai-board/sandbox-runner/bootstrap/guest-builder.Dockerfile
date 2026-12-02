# Guest builder with the sources baked in: Portainer Git stacks cannot bind-mount the repo. Build from the repo root.
FROM docker:27-cli
COPY ai-board/harness /src/ai-board/harness
COPY server/ai-board /src/server/ai-board
COPY scripts/smoke-user-state.sh /src/scripts/smoke-user-state.sh
COPY ai-board/sandbox-runner/guest /src/ai-board/sandbox-runner/guest
COPY ai-board/sandbox-runner/sandbox-policy.dev.yaml ai-board/sandbox-runner/sandbox-policy.large.yaml /src/ai-board/sandbox-runner/
COPY ai-board/sandbox-runner/bootstrap/guest-builder.sh /src/ai-board/sandbox-runner/bootstrap/guest-builder.sh
