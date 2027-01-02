#!/usr/bin/env python3
"""
Checks that every Spring Boot @RestController endpoint under /api/v1 is documented
in docs/api/openapi-v1.yaml (zero external dependencies; stdlib only).
"""

from __future__ import annotations

import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONTROLLERS_DIR = ROOT / "letsagri-backend" / "src" / "main" / "java"
OPENAPI_PATH = ROOT / "docs" / "api" / "openapi-v1.yaml"

CLASS_REQ_MAP = re.compile(r'@RequestMapping\("([^"]+)"\)')
METHOD_MAP = re.compile(
    r'@(Get|Post|Put|Patch|Delete)Mapping(?:\((?:value\s*=\s*)?"([^"]*)"\)|\s*\(\s*\))?'
)
PATH_PARAM = re.compile(r"\{[^}]+\}")
OPENAPI_PATH_LINE = re.compile(r"^  (/[^:]+):\s*$")
OPENAPI_METHOD_LINE = re.compile(r"^    (get|post|put|patch|delete):\s*$")


def normalize(path: str) -> str:
    cleaned = re.sub(r"//+", "/", path).rstrip("/")
    if not cleaned:
        cleaned = "/"
    return PATH_PARAM.sub("{}", cleaned)


def extract_backend_routes() -> dict[tuple[str, str], str]:
    routes: dict[tuple[str, str], str] = {}
    for java_file in sorted(CONTROLLERS_DIR.rglob("*Controller.java")):
        text = java_file.read_text(encoding="utf-8")
        base = ""
        class_match = CLASS_REQ_MAP.search(text)
        if class_match:
            base = class_match.group(1)
        for m in METHOD_MAP.finditer(text):
            method = m.group(1).lower()
            sub = m.group(2) or ""
            full = f"{base}/{sub}" if sub else base
            if full.startswith("/api/v1"):
                full = full[len("/api/v1") :]
            if not full.startswith("/"):
                full = "/" + full
            norm = normalize(full)
            routes[(method, norm)] = f"{method.upper()} {full} ({java_file.name})"
    return routes


def extract_openapi_routes() -> set[tuple[str, str]]:
    routes: set[tuple[str, str]] = set()
    in_paths = False
    current_path: str | None = None
    for raw_line in OPENAPI_PATH.read_text(encoding="utf-8").splitlines():
        if raw_line.startswith("paths:"):
            in_paths = True
            continue
        if in_paths and raw_line and not raw_line.startswith(" "):
            break
        if not in_paths:
            continue
        pm = OPENAPI_PATH_LINE.match(raw_line)
        if pm:
            current_path = normalize(pm.group(1))
            continue
        if current_path:
            mm = OPENAPI_METHOD_LINE.match(raw_line)
            if mm:
                routes.add((mm.group(1), current_path))
    return routes


def main() -> int:
    backend = extract_backend_routes()
    openapi = extract_openapi_routes()
    missing = [label for key, label in sorted(backend.items()) if key not in openapi]
    if missing:
        print("OpenAPI drift detected — backend routes missing from docs/api/openapi-v1.yaml:")
        for item in missing:
            print(f"  - {item}")
        return 1
    print(f"OpenAPI check passed: all {len(backend)} backend /api/v1 routes are documented.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
