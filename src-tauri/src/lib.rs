mod commands;
mod config;
mod core;
mod db;
mod fsutil;
mod pdftext;
mod state;
mod workspace;

use state::AppCtx;
use tauri::menu::{MenuBuilder, MenuItemBuilder, PredefinedMenuItem, SubmenuBuilder};
use tauri::{Emitter, Manager};

/// 把系统红绿灯从窗口左上角挪进侧栏浮层卡的标题区。
/// AppKit 默认把它们放在距窗口左边、上边各 9pt 的位置，正好贴着卡片 8pt 的边与圆角；
/// 这里右移 11pt、下移 9pt，落到距卡片左边 12pt（与内容轴对齐）、距顶边 10pt。
#[cfg(target_os = "macos")]
pub(crate) mod traffic_lights {
    use objc2::msg_send;
    use objc2::runtime::AnyObject;
    use objc2_core_foundation::{CGPoint, CGRect};
    use std::sync::OnceLock;

    /// 左移/下移的偏移量（相对 AppKit 的默认位置，单位 pt）。
    const DX: f64 = 12.0;
    const DY: f64 = 13.0;

    /// AppKit 在某些事件后会重置按钮位置，这里记住默认位，保证反复调用不会累积偏移。
    static BASE: OnceLock<[(f64, f64); 3]> = OnceLock::new();

    pub fn apply(window: &tauri::WebviewWindow) {
        let Ok(ptr) = window.ns_window() else {
            return;
        };
        let ns_window = ptr as *mut AnyObject;
        unsafe {
            let mut frames = [(0.0_f64, 0.0_f64); 3];
            for (i, slot) in frames.iter_mut().enumerate() {
                let button: *mut AnyObject = msg_send![ns_window, standardWindowButton: i];
                if button.is_null() {
                    return;
                }
                let frame: CGRect = msg_send![button, frame];
                *slot = (frame.origin.x, frame.origin.y);
            }
            // 首帧若还没完成布局，按钮位不可信（会被后续 layout 覆盖），此时不缓存基准。
            // 三颗是并排的（x≈9/32/55），只有第一颗的 x 能判断是否还在默认角落。
            let plausible = (4.0..24.0).contains(&frames[0].0);
            let base = match BASE.get() {
                Some(cached) => *cached,
                None if plausible => *BASE.get_or_init(|| frames),
                None => return,
            };
            for (i, origin) in base.iter().enumerate() {
                let button: *mut AnyObject = msg_send![ns_window, standardWindowButton: i];
                if button.is_null() {
                    continue;
                }
                // AppKit 坐标原点在窗口左下，向下移动即 y 减小。
                let point = CGPoint::new(origin.0 + DX, origin.1 - DY);
                let _: () = msg_send![button, setFrameOrigin: point];
            }
        }
    }
}

/// 原生菜单。只保留 Wails 版已有的两项文件操作，其余交给系统标准项，
/// 避免前端还没实现的入口在菜单里出现。
fn build_menu(app: &tauri::AppHandle) -> tauri::Result<tauri::menu::Menu<tauri::Wry>> {
    let app_menu = SubmenuBuilder::new(app, "Prime Mark")
        .item(&PredefinedMenuItem::about(app, Some("关于 Prime Mark"), None)?)
        .separator()
        .item(&PredefinedMenuItem::hide(app, Some("隐藏 Prime Mark"))?)
        .item(&PredefinedMenuItem::hide_others(app, Some("隐藏其他"))?)
        .separator()
        .item(&PredefinedMenuItem::quit(app, Some("退出 Prime Mark"))?)
        .build()?;

    let save = MenuItemBuilder::with_id("save", "保存")
        .accelerator("CmdOrCtrl+S")
        .build(app)?;
    let save_as = MenuItemBuilder::with_id("save_as", "另存为…")
        .accelerator("CmdOrCtrl+Shift+S")
        .build(app)?;
    let file_menu = SubmenuBuilder::new(app, "文件")
        .item(&save)
        .item(&save_as)
        .separator()
        .item(&PredefinedMenuItem::close_window(app, Some("关闭窗口"))?)
        .build()?;

    let edit_menu = SubmenuBuilder::new(app, "编辑")
        .item(&PredefinedMenuItem::undo(app, Some("撤销"))?)
        .item(&PredefinedMenuItem::redo(app, Some("重做"))?)
        .separator()
        .item(&PredefinedMenuItem::cut(app, Some("剪切"))?)
        .item(&PredefinedMenuItem::copy(app, Some("拷贝"))?)
        .item(&PredefinedMenuItem::paste(app, Some("粘贴"))?)
        .item(&PredefinedMenuItem::select_all(app, Some("全选"))?)
        .build()?;

    let window_menu = SubmenuBuilder::new(app, "窗口")
        .item(&PredefinedMenuItem::minimize(app, Some("最小化"))?)
        .item(&PredefinedMenuItem::maximize(app, Some("缩放"))?)
        .build()?;

    MenuBuilder::new(app)
        .items(&[&app_menu, &file_menu, &edit_menu, &window_menu])
        .build()
}

pub fn run() {
    config::prepare_dirs().expect("无法准备配置目录");
    let db = db::Db::open(&config::db_path()).expect("无法打开数据库");

    let app = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(AppCtx::new(db))
        .setup(|app| {
            // 原生菜单：文件 → 保存/另存为，转发成前端已有的 menu:* 事件。
            let handle = app.handle().clone();
            let menu = build_menu(&handle)?;
            app.set_menu(menu)?;
            app.on_menu_event(|app, event| match event.id().as_ref() {
                "save" => {
                    let _ = app.emit("menu:save", ());
                }
                "save_as" => {
                    let _ = app.emit("menu:saveas", ());
                }
                _ => {}
            });

            // α 真玻璃：把窗口底色换成系统材质，前端只负责在外壳条上放内容。
            #[cfg(target_os = "macos")]
            if let Some(window) = app.get_webview_window("main") {
                use window_vibrancy::{apply_vibrancy, NSVisualEffectMaterial, NSVisualEffectState};
                let _ = apply_vibrancy(
                    &window,
                    NSVisualEffectMaterial::UnderWindowBackground,
                    Some(NSVisualEffectState::Active),
                    Some(12.0),
                );
                // 红绿灯默认贴在窗口左上角，这里挪进侧栏卡片的标题区。
                traffic_lights::apply(&window);
            }

            // AppKit 在窗口重建/切全屏后会重置按钮位置，跟着再挪一次。
            #[cfg(target_os = "macos")]
            {
                let handle = app.handle().clone();
                if let Some(window) = app.get_webview_window("main") {
                    window.on_window_event(move |event| {
                        if matches!(
                            event,
                            tauri::WindowEvent::Resized(_)
                                | tauri::WindowEvent::Moved(_)
                                | tauri::WindowEvent::Focused(true)
                                | tauri::WindowEvent::ThemeChanged(_)
                                | tauri::WindowEvent::ScaleFactorChanged { .. }
                        ) {
                            if let Some(window) = handle.get_webview_window("main") {
                                traffic_lights::apply(&window);
                            }
                        }
                    });
                }

                // setup 时窗口可能还没完成 AppKit 的首轮布局，按钮位会被随后的一次
                // layout 覆盖回角上。这里补两次延迟重放（BASE 已缓存，不会叠加偏移）。
                let handle = app.handle().clone();
                std::thread::spawn(move || {
                    for delay in [260_u64, 900] {
                        std::thread::sleep(std::time::Duration::from_millis(delay));
                        let inner = handle.clone();
                        let _ = handle.run_on_main_thread(move || {
                            if let Some(window) = inner.get_webview_window("main") {
                                traffic_lights::apply(&window);
                            }
                        });
                    }
                });
            }

            // 打开窗口时沿用上次记住的尺寸；没有记录就用手册里的默认值。
            if let Some(window) = app.get_webview_window("main") {
                let stored = app
                    .state::<AppCtx>()
                    .db
                    .lock()
                    .map(|db| db.state_get("windowSize"))
                    .unwrap_or_default();
                if !stored.trim().is_empty() {
                    let (width, height) = commands::window::parse_window_size(&stored);
                    let _ = window.set_size(tauri::LogicalSize::new(width as f64, height as f64));
                }
            }

            // sidecar 常驻：启动失败不阻塞应用，搜索调用时会再试一次。
            if let Ok(mut core) = app.state::<AppCtx>().core.lock() {
                if let Err(error) = core.start() {
                    eprintln!("sidecar 启动失败: {}", error);
                }
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::app::app_info_get,
            commands::app::app_version_get,
            commands::app::app_state_get,
            commands::app::app_state_save,
            commands::settings::settings_get_all,
            commands::settings::settings_set,
            commands::recent::recent_list,
            commands::recent::recent_add,
            commands::recent::recent_remove,
            commands::recent::recent_open,
            commands::workspace::workspace_pick_directory,
            commands::workspace::workspace_set_root,
            commands::workspace::workspace_root_get,
            commands::workspace::document_open_dialog,
            commands::workspace::document_accept_drop,
            commands::document::document_list,
            commands::document::document_tree,
            commands::document::document_read,
            commands::document::document_write,
            commands::document::document_write_if_unchanged,
            commands::document::document_create,
            commands::document::document_delete,
            commands::document::document_rename,
            commands::document::document_reveal,
            commands::document::document_recycle_list,
            commands::document::document_recycle_restore,
            commands::document::document_recycle_purge,
            commands::document::document_save_as,
            commands::document::document_save_export,
            commands::image::image_write,
            commands::image::image_read,
            commands::icon::app_icon_ratio_get,
            commands::icon::window_set_app_icon,
            commands::theme::theme_dir_get,
            commands::theme::theme_list,
            commands::theme::theme_save,
            commands::theme::theme_delete,
            commands::theme::theme_reveal,
            commands::plugin::plugin_dir_get,
            commands::plugin::plugin_list,
            commands::plugin::plugin_save,
            commands::plugin::plugin_delete,
            commands::plugin::plugin_reveal,
            commands::window::recovery_save,
            commands::window::recovery_load,
            commands::window::recovery_clear,
            commands::window::window_size_get,
            commands::window::window_size_remember,
            commands::window::window_set_material,
            commands::window::window_set_pending_changes,
            commands::window::window_confirm_close,
            commands::window::window_open_document,
            commands::window::window_open_settings,
            commands::search::search_sync,
            commands::search::search_query,
            commands::search::document_outline,
            commands::search::core_status,
            commands::update::update_check,
            commands::update::update_install,
            commands::window::window_print,
            commands::pdf::pdf_pick_path,
            commands::pdf::pdf_export_path,
            commands::history::history_save,
            commands::history::history_list,
            commands::history::history_read,
            commands::history::history_delete,
            commands::history::history_clear,
            commands::history::history_summary,
            commands::update::update_relaunch,
        ])
        .build(tauri::generate_context!())
        .expect("failed to start Prime Mark");

    app.run(|handle, event| {
        if let tauri::RunEvent::Exit = event {
            if let Ok(mut core) = handle.state::<AppCtx>().core.lock() {
                core.stop();
            }
        }
    });
}