"""Build an isolated snapshot of the working tree and test its production output."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory


ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--axe", action="store_true", help="also run axe-core in Chrome")
    args = parser.parse_args()
    env = dict(os.environ, JEKYLL_ENV="production")
    env.setdefault("BUNDLE_GEMFILE", str(ROOT / "Gemfile"))
    env.setdefault("NODE_PATH", str(ROOT / "local/qa/node_modules"))

    # Include new source files before staging, but never reuse the ignored build or caches.
    files = subprocess.check_output(
        ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"], cwd=ROOT
    )
    with TemporaryDirectory(prefix="academic-site-") as directory:
        source = Path(directory)
        for name in os.fsdecode(files).split("\0"):
            if not name or not (ROOT / name).is_file():
                continue
            target = source / name
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(ROOT / name, target)

        subprocess.run(["bundle", "exec", "jekyll", "build", "--safe"], cwd=source, env=env, check=True)
        subprocess.run(["python3", "scripts/check_site.py"], cwd=source, env=env, check=True)
        command = ["node", "scripts/check_layout.cjs"]
        if args.axe:
            command.append("--axe")
        subprocess.run(command, cwd=source, env=env, check=True)


if __name__ == "__main__":
    main()
