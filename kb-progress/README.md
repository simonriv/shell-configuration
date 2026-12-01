# kb-progress

Avance en vivo de las suites largas (pgTAP, E2E, integración) en la statusline de Claude Code. Viene de la KB en archivos (`~/kb/_system`), archivada el 2026-12-01 cuando la memoria pasó a Tarvik (V1a).

- `kb-progress run <etiqueta> -- <comando>`: corre la suite, conserva su salida y su código de salida, y publica el avance `[n/total]`.
- `hooks/statusline.mjs`: la statusline de `~/.claude/settings.json` (línea de Tarvik, segmentos de sesión y avance de las suites).
- El comando queda en el `PATH` con `ln -s ~/Projects/shell-configuration/kb-progress/bin/kb-progress ~/.local/bin/kb-progress`.
