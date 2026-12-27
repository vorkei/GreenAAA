import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { test } from 'node:test';

const root = join(__dirname, '..');
const lock = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')) as {
  packages: Record<string, { version?: string }>;
};

test('minimatch je opravená verzia (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4)', () => {
  const versions = Object.entries(lock.packages)
    .filter(([path]) => path.endsWith('node_modules/minimatch'))
    .map(([, entry]) => entry.version ?? '');
  assert.ok(versions.length > 0);
  for (const version of versions) {
    const [major, minor, patch] = version.split('.').map(Number);
    assert.ok(major > 11 || (major === 11 && (minor > 0 || patch >= 8)), `minimatch ${version} je zraniteľný`);
  }
});

/* Verziu vnucuje "overrides", @expo/fingerprint žiada 10.x. Overuje sa preto správanie, ktoré z nej používa. */
test('@expo/fingerprint s novým minimatch ignoruje tie isté cesty', () => {
  const load = createRequire(join(root, 'package.json'));
  const { isIgnoredPath } = load('./node_modules/@expo/fingerprint/build/utils/Path.js') as {
    isIgnoredPath(path: string, ignore: string[]): boolean;
  };
  const ignore = [
    '**/android/build/**/*', '**/ios/Pods/**/*', '**/ios/**/project.xcworkspace', '**/.DS_Store',
    '**/node_modules/expo-sqlite/ios/sqlite3.[ch]', '**/node_modules/sharp/{build,vendor}/**/*', '**/node_modules/@img/sharp-*/**/*',
  ];
  for (const path of [
    'android/build/x/y.txt', 'node_modules/a/android/build/.hidden/x', 'ios/Pods/A/B.h', 'ios/App/project.xcworkspace', '.DS_Store',
    'node_modules/expo-sqlite/ios/sqlite3.c', 'node_modules/sharp/vendor/lib/a.so', 'node_modules/@img/sharp-darwin/lib/a.node',
  ]) assert.equal(isIgnoredPath(path, ignore), true, path);
  for (const path of ['android/app/build.gradle', 'ios/Podfile', 'node_modules/expo-sqlite/ios/sqlite3.swift', 'node_modules/sharp/lib/index.js', 'app.json'])
    assert.equal(isIgnoredPath(path, ignore), false, path);
  assert.equal(isIgnoredPath('ios/Podfile', ['ios/**/*', '!ios/Podfile']), false);
  assert.equal(isIgnoredPath('ios/Info.plist', ['ios/**/*', '!ios/Podfile']), true);
});
