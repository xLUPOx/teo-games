#!/bin/sh
# Builds motore.wasm (the same file is loaded by the server and by the browser). Needs: pip install ziglang
# -Dthread_local= : the engine keeps some caches per thread; WebAssembly here has one thread and does not link them otherwise
cd "$(dirname "$0")" || exit 1
ZIG="${ZIG:-python3 -m ziglang}"
$ZIG c++ -target wasm32-wasi -std=c++17 -O3 -fno-exceptions -mexec-model=reactor -Dthread_local= -Wl,--strip-all -o motore.wasm api.cpp && ls -l motore.wasm
