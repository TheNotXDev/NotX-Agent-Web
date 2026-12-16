#!/usr/bin/env sh
# Run from the source checkout in private storage on the device under test.
set -eu
node -p 'process.platform+" "+process.arch+" "+process.version'
npm ci --ignore-scripts --offline --no-audit
npm run doctor
node tests/platform.mjs
npm run test:native
node --test --test-name-pattern='terminal cancellation|bounded terminal|file actions require|restart interrupts|authenticated backups|named profiles|local edit binds|private link|shell off' tests/node.test.mjs
echo 'Automated checks ended. Complete the matching manual checks in docs/RELEASE_REVIEW.md.'
