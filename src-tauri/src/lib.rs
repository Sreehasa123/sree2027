use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    Manager, WebviewUrl, WebviewWindowBuilder,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .setup(|app| {
            let show_item = MenuItem::with_id(app, "show", "Show / Hide Widget", true, None::<&str>)?;
            let planner_item = MenuItem::with_id(app, "open_planner", "Open My Planner", true, None::<&str>)?;
            let pin_item = MenuItem::with_id(app, "toggle_pin", "Toggle Always on Top", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_item, &planner_item, &pin_item, &quit_item])?;

            TrayIconBuilder::new()
                .menu(&menu)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => {
                        if let Some(win) = app.get_webview_window("widget") {
                            let visible = win.is_visible().unwrap_or(true);
                            if visible {
                                let _ = win.hide();
                            } else {
                                let _ = win.show();
                                let _ = win.set_focus();
                            }
                        }
                    }
                    "open_planner" => {
                        if let Some(win) = app.get_webview_window("planner") {
                            let _ = win.show();
                            let _ = win.set_focus();
                        } else {
                            let _ = WebviewWindowBuilder::new(
                                app,
                                "planner",
                                WebviewUrl::App("/".into()),
                            )
                            .title("MY 2027: The Year of Becoming")
                            .inner_size(1240.0, 840.0)
                            .build();
                        }
                    }
                    "toggle_pin" => {
                        if let Some(win) = app.get_webview_window("widget") {
                            let current = win.is_always_on_top().unwrap_or(true);
                            let _ = win.set_always_on_top(!current);
                        }
                    }
                    "quit" => {
                        app.exit(0);
                    }
                    _ => {}
                })
                .build(app)?;

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running MY 2027 Desktop Widget");
}
