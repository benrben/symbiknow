use anyhow::Result;
use clap::{Parser, Subcommand};
use std::io::{self, BufRead, Write};
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::Arc;
use symbiknow_core::auth::load_or_create_admin_token;
use symbiknow_core::error::Error;
use symbiknow_core::types::Principal;
use symbiknow_core::Library;
use symbiknow_server::http::{build_router, AppState};
use symbiknow_server::mcp;
use tracing_subscriber::EnvFilter;

#[derive(Parser)]
#[command(name = "symbiknow", version, about = "Zero-ML local OCFL document library with ripgrep search")]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Start the HTTP + MCP server (binds 127.0.0.1 only)
    Serve {
        #[arg(long, env = "SYMBIKNOW_DATA_DIR", default_value = "data")]
        data_dir: PathBuf,
        #[arg(long, env = "SYMBIKNOW_PORT", default_value_t = 8765)]
        port: u16,
        /// Enable Brain mode (Bearer auth + scoped Factory keys + /brain/keys admin API)
        #[arg(long, env = "SYMBIKNOW_BRAIN_MODE", default_value_t = false)]
        brain: bool,
        /// Path to the admin token file (created with 0600 permissions if missing)
        #[arg(long, env = "SYMBIKNOW_BRAIN_ADMIN_TOKEN_FILE")]
        admin_token_file: Option<PathBuf>,
        /// Optional built frontend dist directory to serve statically
        #[arg(long)]
        frontend_dist: Option<PathBuf>,
    },
    /// Run a standalone MCP server over stdin/stdout
    Stdio {
        #[arg(long, env = "SYMBIKNOW_DATA_DIR", default_value = "data")]
        data_dir: PathBuf,
    },
}

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::try_from_default_env().unwrap_or_else(|_| "info".into()))
        .with_writer(io::stderr)
        .init();

    let cli = Cli::parse();
    match cli.command {
        Commands::Serve {
            data_dir,
            port,
            brain,
            admin_token_file,
            frontend_dist,
        } => {
            let admin_token = if brain {
                let token_path =
                    admin_token_file.unwrap_or_else(|| data_dir.join("admin-token"));
                Some(load_or_create_admin_token(&token_path)?)
            } else {
                None
            };

            let library = match Library::open(&data_dir, brain, admin_token) {
                Ok(l) => Arc::new(l),
                Err(Error::Locked(msg)) => {
                    eprintln!("Error: {msg}");
                    std::process::exit(2);
                }
                Err(e) => return Err(e.into()),
            };

            let addr: SocketAddr = ([127, 0, 0, 1], port).into();
            let listener = match tokio::net::TcpListener::bind(addr).await {
                Ok(l) => l,
                Err(e) => {
                    eprintln!("Error: cannot bind {addr}: {e}");
                    std::process::exit(2);
                }
            };

            tracing::info!(
                "Symbiknow {} listening on http://{} (brain_mode={}, data_dir={})",
                env!("CARGO_PKG_VERSION"),
                addr,
                brain,
                library.data_dir().display()
            );

            let router = build_router(AppState { library }, frontend_dist);
            axum::serve(listener, router).await?;
        }
        Commands::Stdio { data_dir } => {
            let library = match Library::open(&data_dir, false, None) {
                Ok(l) => l,
                Err(Error::Locked(msg)) => {
                    eprintln!("Error: {msg}");
                    std::process::exit(2);
                }
                Err(e) => return Err(e.into()),
            };
            let principal = Principal::admin(Some("stdio".into()));
            let stdin = io::stdin();
            let mut stdout = io::stdout();
            for line in stdin.lock().lines() {
                let line = line?;
                if line.trim().is_empty() {
                    continue;
                }
                let Ok(req) = serde_json::from_str::<serde_json::Value>(&line) else {
                    continue;
                };
                if let Some(resp) = mcp::handle_rpc(&library, &principal, &req) {
                    writeln!(stdout, "{}", serde_json::to_string(&resp)?)?;
                    stdout.flush()?;
                }
            }
        }
    }
    Ok(())
}
