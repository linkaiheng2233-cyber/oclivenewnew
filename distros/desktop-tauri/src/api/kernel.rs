//! Kernel connection status and reconnect for the desktop host.

use crate::api::error::CommandError;
use crate::desktop_host::kernel_discovery_inputs;
use crate::kernel_lifecycle::{
    probe_health_status, reconnect_once, KernelConnectionStatus, ReconnectOptions,
    SharedKernelConnection,
};
use oclive_kernel_host::state::SharedAppState;
use oclive_kernel_runtime::shared_kernel_binary_path;
use oclive_kernel_types::AppError;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager, State};

/// Returns kernel connection status for the desktop shell (attach/spawn/offline).
#[tauri::command]
pub async fn get_kernel_connection_status(
    app: AppHandle,
) -> Result<KernelConnectionStatus, CommandError> {
    let conn = app
        .try_state::<SharedKernelConnection>()
        .ok_or(AppError::KernelOffline)?;
    Ok(probe_health_status(&conn).await)
}

/// Re-attach or respawn the loopback kernel; fails if discovery/spawn errors.
#[tauri::command]
pub async fn reconnect_kernel(
    app: AppHandle,
    state: State<'_, SharedAppState>,
) -> Result<KernelConnectionStatus, CommandError> {
    let conn = app
        .try_state::<SharedKernelConnection>()
        .ok_or(AppError::KernelOffline)?;

    conn.auto_reconnect.lock().reset();

    let resource_dir = app.path().resource_dir().ok();
    let opts = manual_reconnect_options(
        conn.port,
        state.storage.roles_dir().to_path_buf(),
        resource_dir.as_deref(),
    );
    Ok(reconnect_once(&app, &conn, &opts).await?)
}

fn manual_reconnect_options(
    port: u16,
    roles_dir: PathBuf,
    resource_dir: Option<&Path>,
) -> ReconnectOptions {
    let (anchors, bundled_binary) = kernel_discovery_inputs(resource_dir);
    ReconnectOptions {
        port,
        roles_dir,
        anchors,
        bundled_binary,
    }
}

/// Extended kernel diagnostics for settings UI.
#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct KernelDiagnostics {
    pub status: KernelConnectionStatus,
    pub shared_runtime_path: String,
    pub shared_runtime_exists: bool,
    pub shared_runtime_modified_ms: Option<i64>,
    pub health_json: Option<serde_json::Value>,
}

/// Returns extended kernel diagnostics for settings; fails when kernel connection state is missing.
#[tauri::command]
pub async fn get_kernel_diagnostics(app: AppHandle) -> Result<KernelDiagnostics, CommandError> {
    let conn = app
        .try_state::<SharedKernelConnection>()
        .ok_or(AppError::KernelOffline)?;
    let status = probe_health_status(&conn).await;

    let shared = shared_kernel_binary_path();
    let shared_runtime_exists = shared.is_file();
    let shared_runtime_modified_ms = shared.metadata().ok().and_then(|m| {
        m.modified()
            .ok()
            .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as i64)
    });

    let health_json = if status.healthy {
        match conn
            .http_client()
            .get(format!("{}/health", conn.base_url))
            .header("accept", "application/json")
            .send()
            .await
        {
            Ok(res) => res.json().await.ok(),
            Err(_) => None,
        }
    } else {
        None
    };

    Ok(KernelDiagnostics {
        status,
        shared_runtime_path: shared.to_string_lossy().into_owned(),
        shared_runtime_exists,
        shared_runtime_modified_ms,
        health_json,
    })
}

#[cfg(test)]
mod tests {
    use super::manual_reconnect_options;
    use oclive_kernel_runtime::{discover_spawn_kernel_candidates, KernelTier};

    #[test]
    fn manual_reconnect_discovers_the_installed_kernel_under_resources() {
        let install = tempfile::tempdir().expect("install directory");
        let resources = install.path().join("resources");
        std::fs::create_dir(&resources).expect("resource directory");
        let binary = resources.join(if cfg!(windows) {
            "oclive-kernel-server.exe"
        } else {
            "oclive-kernel-server"
        });
        std::fs::write(&binary, b"bundled kernel fixture").expect("bundle fixture");
        let opts = manual_reconnect_options(
            8420,
            install.path().join("fixture-role-packs"),
            Some(install.path()),
        );

        let candidates =
            discover_spawn_kernel_candidates(&opts.anchors, None, opts.bundled_binary.as_deref());
        assert!(
            candidates.iter().any(|candidate|
                candidate.tier == KernelTier::Bundled && candidate.binary == binary
            ),
            "manual reconnect must discover the packaged kernel when Tauri returns the install root"
        );
    }
}
