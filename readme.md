# Overview
BP Log was created out of the need of my mum to log her daily blood pressure on her smartphone.  I had fed up with the currently available apps with "advanced" fancy features bombarded with ads.  All we need is just a simple log which store all blood pressure records on the phone, with the option to output the data via email.  In short, an app never compromises the privacy and security. 

# Localised Languages
The app currently supports English, French, Spanish, Traditional Chinese and Simplified Chinese.  All of the localisation work is done by me alone.  Some of the translations may not be accurate in the perspective of native speakers.  You are more than welcome to suggest any improvements on the languages.

# Correctness checks

Run `npm run test:records` for record editing, spreadsheet import/export,
category calculations, pagination, and deletion error recovery. Run `npm test`
for all tests. Tests use synthetic records and an in-memory SQLite database;
they do not access the app's stored records. CI and release preparation run them.

Run `npm run benchmark:charts` to compare the previous and optimized chart
queries on 1,000, 5,000, and 20,000 synthetic records. The benchmark checks that
their results match. Timings use in-memory SQLite and exclude the mobile native
bridge; they are not measurements of dashboard load time on a phone.

New spreadsheet exports include an optional `Milliseconds` column to retain
timestamp precision. Older spreadsheets still import using matching within each
second. Keep the new column when available, especially for records saved within
the same second.

# End-to-end testing with Maestro (local)

Maestro drives the installed BP Log app through its native UI; it is a separate
CLI, not an npm dependency. The same flows in `.maestro/` are intended for both
iOS and Android. The usual `npm test` and GitHub Check workflow still run
without a simulator or Maestro.

**Safety:** use a dedicated, empty iOS simulator or Android emulator, not a
physical phone or a simulator containing real readings. Do not import personal
data for these tests. The scripts require an explicit booted virtual device.
The flows do not clear the database or use the delete-all button. The record
flow refuses to start when the empty-log screen is absent, creates one
synthetic reading, edits it, checks persistence after relaunch, and deletes
that reading. If it fails midway, inspect and remove only the synthetic record
marked `MAESTRO synthetic record` before rerunning.

## 1. Install Maestro once

Install Java 17 or later and ensure `JAVA_HOME` is correct. On macOS, with Xcode
and Android Studio already configured:

```sh
java -version
brew tap mobile-dev-inc/tap
brew install mobile-dev-inc/tap/maestro
maestro --version
```

See the [official installation guide](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli)
for Homebrew trust prompts and other installation options. For Android, ensure
`adb` from the Android SDK platform-tools directory is on your PATH.

## 2. Build and install the app from this branch

Use a fresh checkout if you have manually modified generated native projects.
Install JS dependencies with `npm ci`. Boot a dedicated simulator in Xcode
Device Hub or an emulator in Android Studio. Use the iOS simulator UUID or the
Android Virtual Device (AVD) name shown in Android Studio's Device Manager:

```sh
xcrun simctl list devices booted
emulator -list-avds
```

Set the device for the platform you are testing (replace the example values):

```sh
# iOS
IOS_ID="YOUR-SIMULATOR-UUID"
npx expo run:ios --configuration Release --device "$IOS_ID"

# Android
ANDROID_AVD_NAME="Pixel_9"
npx expo run:android --variant release --device "$ANDROID_AVD_NAME"
```

Choose only your dedicated virtual device. The Release configuration embeds the
JS bundle, so Metro can be stopped. A standalone simulator/emulator build with
the BP Log identifier `com.spesnaiad.bplog` is required, not Expo Go. The build
must include this branch's test IDs. These local builds are not store
submissions, and do not consume production EAS build numbers. See
[Expo local builds](https://docs.expo.dev/guides/local-app-development/).

## 3. Run the flows

Start with the navigation and filter smoke test:

```sh
npm run test:e2e:smoke -- --device "$IOS_ID"
npm run test:e2e:smoke -- --device "$ANDROID_AVD_NAME"
```

Run the record lifecycle on an empty test install, or run both together:

```sh
npm run test:e2e:records -- --device "$IOS_ID"
npm run test:e2e -- --device "$ANDROID_AVD_NAME"
```

Use the same device value for the build and any test suite. The two
flows are independent: the smoke flow visits Log, Dashboard and Log Export,
then applies and clears the default date filter; the record flow adds a
synthetic reading (114/79, pulse 63), edits systolic to 115, relaunches, checks
the persisted reading and removes it. App controls use stable React Native
`testID` selectors rather than translated labels or screen coordinates.

Local JUnit reports and debug artifacts are written to
`maestro-results/<suite>-<timestamp>/` (ignored by Git). The npm runner opts out
of CLI analytics and does not use cloud or AI commands. Screenshots and
hierarchy dumps may include displayed health data: use synthetic data and do
not publish artifacts containing real readings.

For a failed selector, inspect the device hierarchy with
`maestro --device <id> hierarchy` or Maestro Studio; check that the installed
binary is from this branch. If a record flow stops after creating data, delete
only its labelled synthetic reading in the app (not **Delete all logs**).
Platform date/time pickers, file import/export and on-device rendering still
need separate tests; the initial flows do not automate those native dialogs.
Run both suites on the simulator and emulator before treating them as a release
gate. No Maestro Cloud account or CI emulator is required by this setup.

# Expo managed workflow
To simplify the maintenance process, I choose to apply expo over react-native and let expo to manage the building process.  This allows me to focus more time on the matters of user experience rather than dealing with tangled messy npm packages.  One shortcoming is that the compiled app tends to be bigger in size (around 30 MB, compared with native apps of similar category with just a few MB).

# Versions and local releases

Use Node.js 24.15+ (recommended), 22.22.2+, or 26+ as specified in
`package.json`, then run `npm ci`. The app version stays in Git; EAS remotely manages iOS build numbers and Android version codes.
Use Conventional Commits such as `feat: add monthly summaries` and
`fix: correct date filtering` to generate release notes.

## 1. Prepare a release branch

Start from an up-to-date `main` with a clean working tree. Choose the intended
version, for example:

```sh
git switch -c release/2.7.0
npm run release:preview -- 2.7.0
npm run release:prepare -- 2.7.0
```

Preparation runs checks and tests, synchronizes `package.json`, its lockfile,
`expo.version`, and `expo.runtimeVersion`, updates `CHANGELOG.md`, and prompts to make a local commit. It creates no tag or
GitHub release and does not push. The version must match the branch name and be
newer than the current app version. `npm run release` is an alias for preparation.
Commit the preparation changes before building if you decline its commit prompt.

Preview does not modify files. Run `npm run check` and `npm test` separately when
you want validation before previewing. Push the release branch normally whenever
you want a remote backup.

## 2. Build and test locally

Before the first production EAS build after migrating, sign in to the existing
Expo project. Check the latest build number in App Store Connect (including
TestFlight) and the highest version code in Google Play Console (all tracks),
then inspect the remote counters:

```sh
eas build:version:get --platform ios --profile production
eas build:version:get --platform android --profile production
```

If either counter is unset or below a number already used, initialize it with
`eas build:version:set` for that platform to at least the highest used number.
Do not lower an existing remote counter. Production EAS builds increment each
platform independently, including when using `--local`; development and preview
builds do not increment. The values in `app.json` are only local fallbacks for
direct native builds, not the production counters. For direct Xcode or Android
Studio builds, use `eas build:version:sync` after generating native projects if
you need the current remote numbers. Do not upload direct native builds with
stale fallback values.


```sh
eas build --local --platform ios --profile production
eas build --local --platform android --profile production
```

Install and test the builds, including through TestFlight as appropriate. These
commands do not submit to stores. Update channels remain a separate decision:
review the production channel in `eas.json` before building a new release.

## 3. Prepare replacement builds

Commit any fixes first, then refresh notes:

```sh
npm run release:notes
git add CHANGELOG.md
git commit -m "chore: prepare replacement build"
```

Build and test again. The app version stays the same; EAS automatically allocates
a fresh build number for each production build. Do not repeat `release:prepare` for the same release.
`release:notes` replaces the current version's entry rather than duplicating it;
older handwritten release records are preserved. Review the generated public notes.
If you already bumped this release's version manually, skip preparation and use
`release:notes` after ensuring the package, lockfile, app, and runtime versions all
match the release branch.

## 4. Finalize after the store release

Run finalization on the clean release-branch commit used for the approved build:

```sh
npm run release:finalize:preview
npm run release:finalize
```

Finalization checks versions and notes, runs checks and tests, and prompts to tag
that exact commit, push the release branch and tag, and create a **draft** GitHub
release. It does not change files, create a new commit, or increment versions or
build numbers. Stale notes must be refreshed, reviewed, and committed before the
final build. Review and publish the GitHub draft after the store release.

Automated GitHub release creation uses `GITHUB_TOKEN` from your shell environment.
Without it, release-it can open GitHub's release form instead. Git push uses your
existing Git credentials. Keep token values and signing credentials outside
tracked files and documentation. npm publishing is disabled.

## 5. Merge back to main

Merge the released branch through your usual pull-request process. Use a merge
commit to preserve the tested, tagged release commit in `main`'s history. The next
release starts from the updated `main`; build numbers continue increasing.

The runtime version follows the app version. Native compatibility changes require
a new app version and store build before publishing matching EAS Updates. Release
scripts do not build apps, submit to stores, publish EAS Updates, or merge branches.
