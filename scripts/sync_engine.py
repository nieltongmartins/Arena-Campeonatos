#!/usr/bin/env python3
"""Prepare a pinned upstream engine without touching championship data."""
import argparse
import json
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UPSTREAM = "https://github.com/nieltongmartins/Futebol-HTML.git"
FILES = ("index.html", "js/arena.js", "css/arena.css")
ASSETS = ("audios", "assets", "images", "img", "fonts")

def git(*args, cwd=None):
    return subprocess.check_output(["git", *args], cwd=cwd, text=True).strip()

def adapt(source, patches, path):
    for n, patch in enumerate(patches, 1):
        if source.count(patch["old"]) != 1:
            raise ValueError(f"{path}: adaptation {n} no longer matches uniquely; manual review required")
        source = source.replace(patch["old"], patch["next"], 1)
    return source

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--ref", required=True, help="Exact upstream 40-character commit SHA")
    parser.add_argument("--check", action="store_true", help="Compare with current integrated engine without writing")
    args = parser.parse_args()
    if not re.fullmatch(r"[0-9a-fA-F]{40}", args.ref):
        parser.error("Use a full commit SHA from a homologated version.")
    patches = json.loads((ROOT / "scripts/engine-adapters.json").read_text())
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / "source"
        src.mkdir()
        git("init", "-q", cwd=src)
        git("fetch", "--depth=1", UPSTREAM, args.ref, cwd=src)
        git("checkout", "--detach", "FETCH_HEAD", cwd=src)
        sha = git("rev-parse", "HEAD", cwd=src)
        if sha.lower() != args.ref.lower():
            raise ValueError("Unexpected upstream SHA")
        stage = Path(tmp) / "stage"
        stage.mkdir()
        upstream_html = (src / "index.html").read_text(encoding="utf-8")
        version_match = re.search(r"<title>Arena Futebol V([0-9]+(?:\.[0-9]+)+)</title>", upstream_html)
        if not version_match:
            raise ValueError("Unable to identify upstream engine version")
        version = version_match.group(1)
        for path in FILES:
            content = (src / path).read_text(encoding="utf-8")
            resolved = [
                {k: v.replace("@UPSTREAM_VERSION@", version).replace("@ENGINE_CACHE@", sha[:12])
                 for k, v in patch.items()} for patch in patches[path]
            ]
            content = adapt(content, resolved, path)
            if path == "index.html":
                content, count = re.subn(r'css/arena\.css\?v=[^"]+', "css/arena.css?v=" + sha[:12], content)
                if count != 1:
                    raise ValueError("Unexpected stylesheet reference count")
            dest = stage / path
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(content, encoding="utf-8")
        for folder in ASSETS:
            if (src / folder).is_dir():
                shutil.copytree(src / folder, stage / folder)
        js = (stage / "js/arena.js").read_text()
        html = (stage / "index.html").read_text()
        for hook in ("roster", "goal", "reset", "finish", "lock", "short"):
            if "ArenaChampionship?." + hook + "(" not in js:
                raise ValueError("Missing championship hook: " + hook)
        for dep in ("../match-core.js", "js/championship-bridge.js"):
            if dep not in html:
                raise ValueError("Missing dependency: " + dep)
        for path in set(re.findall(r"""['"](audios/[^'"\n]+\.(?:mp3|wav|ogg|m4a))['"]""", js)):
            if not (stage / path).is_file():
                raise ValueError("Missing audio asset: " + path)
        subprocess.run(["node", "--check", str(stage / "js/arena.js")], check=True)
        subprocess.run(["node", "--check", str(ROOT / "arena/js/championship-bridge.js")], check=True)
        if args.check:
            for path in FILES:
                if (stage / path).read_bytes() != (ROOT / "arena" / path).read_bytes():
                    raise ValueError("Baseline differs: " + path)
            print("Baseline matches:", sha)
            return
        for path in FILES:
            shutil.copy2(stage / path, ROOT / "arena" / path)
        for folder in ASSETS:
            if (stage / folder).is_dir():
                shutil.copytree(stage / folder, ROOT / "arena" / folder, dirs_exist_ok=True)
        (ROOT / "arena/engine-source.json").write_text(json.dumps({
            "repository": "nieltongmartins/Futebol-HTML", "commit": sha
        }, indent=2) + "\n")
        print("Prepared engine:", sha)

if __name__ == "__main__":
    main()
