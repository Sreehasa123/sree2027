# MY 2027 Windows Desktop Widget (Tauri v2)

This folder contains the native Windows Desktop Widget (`my-2027-widget`):
- Frameless, transparent, resizable pink glass card (`/widget`)
- Draggable via `data-tauri-drag-region`
- Remembers window position & size (`tauri-plugin-window-state`)
- Always-on-top toggle & system tray (`Show / Hide Widget`, `Open My Planner`, `Toggle Always on Top`, `Quit`)
- Optional launch at startup (`tauri-plugin-autostart`)
- Works independently of the browser and syncs directly with Supabase

## Prerequisites on Windows to Build Installer
1. Install Rust (`rustup` from https://rustup.rs) so `rustc` and `cargo` are available.
2. Install `@tauri-apps/cli`: `npm install -D @tauri-apps/cli`
3. Run in dev mode: `npx tauri dev`
4. Build Windows `.msi` / `.exe` installer: `npx tauri build`
