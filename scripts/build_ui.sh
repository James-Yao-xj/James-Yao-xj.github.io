#!/bin/sh
# Run from the repository root, after installing the pinned packages in README.
set -eu
modules=${1:-local/ui/node_modules}
mkdir -p assets/vendor/bootstrap _includes/bootstrap-icons
"$modules/.bin/sass" --load-path="$modules" --no-source-map --style=compressed scripts/bootstrap.scss assets/vendor/bootstrap/components.css
cp "$modules/bootstrap/LICENSE" assets/vendor/bootstrap/bootstrap-license.txt
cp "$modules/bootstrap-icons/LICENSE" assets/vendor/bootstrap/icons-license.txt
for icon in list x-lg moon sun; do
  cp "$modules/bootstrap-icons/icons/$icon.svg" "_includes/bootstrap-icons/$icon.svg"
done
