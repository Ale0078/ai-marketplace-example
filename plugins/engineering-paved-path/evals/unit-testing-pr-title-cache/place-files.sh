#!/usr/bin/env bash
# Copies the fixture into the empty workspace and installs Vitest and Zod from npm. They are listed as "dependencies"
# because the eval environment skips devDependencies.
set -eu
cp -R "$(dirname "$0")/files/." .
npm install --no-audit --no-fund --silent
