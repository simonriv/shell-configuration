# Respaldo de la configuración de shell — 2026-11-23

Configuración de zsh, prompt y tmux que había antes de limpiarla para Smalti F4 (input inteligente): Smalti aporta
el texto fantasma, Tab y ⌃R, y los plugins chocaban con él.

## Qué hay

- `home/`: `.zshrc`, `.zshrcy`, `.zshrc.pre-kb-20261026-100817` (la `GROQ_API_KEY` que tenía escrita va redactada),
  `.zshenv`, `.profile`, `.p10k.zsh`, `.tmux.conf`.
- `config/starship.toml`.

## Lo que no se copió (se reinstala desde su origen)

| Carpeta borrada | Origen |
| --- | --- |
| `~/.zsh-autosuggestions` | https://github.com/zsh-users/zsh-autosuggestions |
| `~/.zsh-syntax-highlighting` | https://github.com/zsh-users/zsh-syntax-highlighting |
| `~/powerlevel10k` | https://github.com/romkatv/powerlevel10k |
| `~/.tmux/plugins` (`tpm`, `tmux-resurrect`, `tmux-continuum`) | se reinstalan con `tpm` desde `.tmux.conf` |

Los paquetes de Homebrew (starship, fzf, zoxide, tmux, zsh-autosuggestions, zsh-syntax-highlighting, eza) siguen
instalados; sin configuración no se cargan.

## Lo que no se tocó

`~/.zsh_secrets` (credenciales, nunca en git), `~/.zsh_history`, `~/.zsh_sessions` y la config de Ghostty.

## Restaurar

`cp home/.zshrc ~/.zshrc` (y el resto de `home/` y `config/` a su sitio) y reinstalar las carpetas de la tabla.
