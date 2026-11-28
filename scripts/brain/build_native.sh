#!/bin/sh
# Build the two native helpers (rocfl 1.7.0 and symbiknow-ocfl-reader) and place them in the package:
#   backend/symbiknow/_native/<platform>/{rocfl,symbiknow-ocfl-reader}
# Platforms: darwin-arm64 (built here with cargo), linux-x86_64 and linux-aarch64 (built static, musl,
# inside a rust:alpine container, so they run on any Linux libc). The results are committed to Git; the
# install of the package needs no Rust. Run again only when rocfl or native/ocfl-reader changes.
#
#   scripts/brain/build_native.sh [darwin-arm64] [linux-x86_64] [linux-aarch64]   (default: all three)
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
        *) echo "unknown platform $platform" >&2; exit 2 ;;
    esac
done
for f in "$out_root"/*/*; do echo "$f"; done
