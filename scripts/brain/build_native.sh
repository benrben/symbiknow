#!/bin/sh
# Build the two native helpers (rocfl 1.7.0 and symbiknow-ocfl-reader) and place them in the package:
#   backend/symbiknow/_native/<platform>/{rocfl,symbiknow-ocfl-reader}
# Platforms: darwin-arm64 (built here with cargo), linux-x86_64 and linux-aarch64 (built static, musl,
# inside a rust:alpine container, so they run on any Linux libc). The results are committed to Git; the
# install of the package needs no Rust. Run again only when rocfl or native/ocfl-reader changes.
#
#   scripts/brain/build_native.sh [darwin-arm64] [linux-x86_64] [linux-aarch64]   (default: all three)
#
# Optional targets (not in the default set): symbiknow-sense-worker (native/sense-worker), built with
# `load-dynamic` (no cdn.pyke.io download) plus libonnxruntime next to the binary. Committed like rocfl (shipped in the wheel).
#   scripts/brain/build_native.sh sense-worker                  # host: darwin-arm64 only
#   scripts/brain/build_native.sh sense-worker-linux-aarch64    # docker: linux/arm64 + pip onnxruntime
#   scripts/brain/build_native.sh sense-worker-linux-x86_64     # docker: linux/amd64 + pip onnxruntime
# On Linux, ORT_DYLIB_SOURCE is unused; the wheel inside the container supplies libonnxruntime*.so*.
set -eu
project_dir=$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)
out_root="$project_dir/backend/symbiknow/_native"
build_dir="${SYMBIKNOW_BUILD_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/symbiknow/rocfl-build}"
[ "$#" -gt 0 ] || set -- darwin-arm64 linux-x86_64 linux-aarch64

build_darwin_arm64() {
    [ "$(uname -s)-$(uname -m)" = "Darwin-arm64" ] || { echo "darwin-arm64 needs an Apple Silicon Mac" >&2; return 1; }
    export CARGO_HOME="$build_dir/cargo" RUSTUP_HOME="$build_dir/rustup"
    export CARGO_TARGET_DIR="$build_dir/brain-target" MACOSX_DEPLOYMENT_TARGET=12.0
    if [ ! -x "$CARGO_HOME/bin/cargo" ]; then sh "$project_dir/scripts/setup/install_rocfl.sh"; fi
    stage=$(mktemp -d)
    "$CARGO_HOME/bin/cargo" install rocfl --version 1.7.0 --no-default-features --locked --root "$stage"
    "$CARGO_HOME/bin/cargo" build --release --locked --bin symbiknow-ocfl-reader \
        --manifest-path "$project_dir/native/ocfl-reader/Cargo.toml"
    dest="$out_root/darwin-arm64"; mkdir -p "$dest"
    install -m 755 "$stage/bin/rocfl" "$dest/rocfl"
    install -m 755 "$CARGO_TARGET_DIR/release/symbiknow-ocfl-reader" "$dest/symbiknow-ocfl-reader"
    strip "$dest/rocfl" "$dest/symbiknow-ocfl-reader" 2>/dev/null || true
    rm -rf "$stage"
}

build_sense_worker_darwin() {
    [ "$(uname -s)-$(uname -m)" = "Darwin-arm64" ] || { echo "sense-worker needs an Apple Silicon Mac (use sense-worker-linux-aarch64 in docker)" >&2; return 1; }
    lib="${ORT_DYLIB_SOURCE:-}"
    [ -n "$lib" ] || lib=$(ls "$project_dir"/.venv/lib/python3.*/site-packages/onnxruntime/capi/libonnxruntime*.dylib 2>/dev/null | head -n 1)
    [ -f "$lib" ] || { echo "no libonnxruntime*.dylib found; set ORT_DYLIB_SOURCE" >&2; return 1; }
    export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$build_dir/sense-worker-target}" MACOSX_DEPLOYMENT_TARGET=12.0
    cargo build --release --locked --no-default-features --features load-dynamic \
        --manifest-path "$project_dir/native/sense-worker/Cargo.toml"
    dest="$out_root/darwin-arm64"; mkdir -p "$dest"
    install -m 755 "$CARGO_TARGET_DIR/release/symbiknow-sense-worker" "$dest/symbiknow-sense-worker"
    install -m 755 "$lib" "$dest/$(basename "$lib")"
}

build_sense_worker_linux() { # $1 = x86_64 | aarch64
    case "$1" in
        x86_64) docker_platform=linux/amd64; dest_name=linux-x86_64 ;;
        aarch64) docker_platform=linux/arm64; dest_name=linux-aarch64 ;;
        *) echo "build_sense_worker_linux: unknown arch $1" >&2; return 1 ;;
    esac
    dest="$out_root/$dest_name"; mkdir -p "$dest"
    docker run --rm --platform "$docker_platform" \
        -v "$project_dir/native/sense-worker:/src:ro" -v "$dest:/out" \
        -v "symbiknow-sense-worker-cargo-$1:/usr/local/cargo/registry" \
        -v "symbiknow-sense-worker-target-$1:/target" \
        -e CARGO_TARGET_DIR=/target \
        rust:1-bookworm sh -ec '
            apt-get update -qq && apt-get install -y -qq python3 python3-venv >/dev/null
            python3 -m venv /ort-venv
            # ort crate api-31 needs ONNX Runtime >= 1.31; pin so rebuilds stay reproducible.
            /ort-venv/bin/pip install -q 'onnxruntime==1.32.0'
            lib=$(ls /ort-venv/lib/python3.*/site-packages/onnxruntime/capi/libonnxruntime*.so* 2>/dev/null | head -n 1)
            [ -n "$lib" ] || { echo "no libonnxruntime*.so in onnxruntime wheel" >&2; exit 1; }
            cargo build --release --locked --no-default-features --features load-dynamic --manifest-path /src/Cargo.toml
            install -m 755 /target/release/symbiknow-sense-worker /out/symbiknow-sense-worker
            install -m 755 "$lib" "/out/$(basename "$lib")"'
}

build_linux() { # $1 = x86_64 | aarch64
    case "$1" in x86_64) docker_platform=linux/amd64 ;; aarch64) docker_platform=linux/arm64 ;; esac
    dest="$out_root/linux-$1"; mkdir -p "$dest"
    # Named volumes keep the cargo registry and target between runs (one per architecture).
    docker run --rm --platform "$docker_platform" \
        -v "$project_dir/native/ocfl-reader:/src:ro" -v "$dest:/out" \
        -v "symbiknow-native-cargo-$1:/usr/local/cargo/registry" -v "symbiknow-native-target-$1:/target" \
        -e CARGO_TARGET_DIR=/target rust:1-alpine sh -ec '
            apk add --no-cache musl-dev >/dev/null
            cargo install rocfl --version 1.7.0 --no-default-features --locked --root /target/rocfl
            cargo build --release --locked --bin symbiknow-ocfl-reader --manifest-path /src/Cargo.toml
            install -m 755 /target/rocfl/bin/rocfl /out/rocfl
            install -m 755 /target/release/symbiknow-ocfl-reader /out/symbiknow-ocfl-reader
            strip /out/rocfl /out/symbiknow-ocfl-reader || true'
}

for platform in "$@"; do
    echo "== $platform"
    case "$platform" in
        darwin-arm64) build_darwin_arm64 ;;
        linux-x86_64) build_linux x86_64 ;;
        linux-aarch64) build_linux aarch64 ;;
        sense-worker) build_sense_worker_darwin ;;
        sense-worker-linux-x86_64) build_sense_worker_linux x86_64 ;;
        sense-worker-linux-aarch64) build_sense_worker_linux aarch64 ;;
        *) echo "unknown platform $platform" >&2; exit 2 ;;
    esac
done
for f in "$out_root"/*/*; do echo "$f"; done
