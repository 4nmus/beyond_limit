# Beyond Limit — Codex Project Instructions

You are working on “Beyond Limit”, an Expo React Native TypeScript workout app.

## Stack

* Expo React Native
* TypeScript
* Expo Go compatibility required
* Local-first MVP
* Persistent local storage where needed
* No backend yet
* No authentication yet
* No payments yet
* No AI features yet
* No Redux
* Avoid unnecessary dependencies

## Current product direction

Beyond Limit is a customizable workout tracker.

Core features:

* predefined workout templates
* custom workout builder
* exercise library
* active workout tracking
* set completion tracking
* overall workout timer
* rest timer
* workout summary
* workout history
* statistics
* charts
* settings


## Development rules

Before changing code:

1. Inspect the current project structure.
2. Inspect routing/navigation.
3. Inspect existing types, storage modules, screens, and components relevant to the task.
4. Preserve existing working behavior.
5. Make focused incremental changes.
6. Do not rewrite the app from scratch.

Implementation rules:

* Use TypeScript throughout.
* Prefer simple, readable code.
* Keep components small.
* Keep data models extensible.
* Use existing patterns in the repo.
* Use local state unless persistence is required.
* Use AsyncStorage or the existing local storage approach for persistent local data.
* Handle invalid or missing stored data safely.
* Keep UI mobile-first and touch-friendly.
* Do not create fake UI controls that do nothing unless clearly labeled “Coming soon”.
* Do not add large dependencies unless necessary.
* If adding a dependency, use Expo-compatible installation and keep it minimal.

Workout rules:

* Completing a set should update exercise progress and total progress.
* Rest timer defaults to 60 seconds unless app settings specify otherwise.
* Overall workout timer and rest timer must not interfere with each other.
* Clear intervals on unmount.
* Avoid memory leaks.
* Summary/history/statistics must be based on real completed workout data.

History/statistics rules:

* Save completed workouts only when the user finishes a workout.
* Statistics must be derived from saved workout history.
* Do not use fake statistics once real history exists.
* Charts must use real saved history.
* Empty states must work when there is no history.

Settings rules:

* Settings must persist locally.
* Settings should affect real app behavior where practical.
* Default workout settings should affect newly created custom workout exercises.
* Timer settings should affect active workout behavior.
* Statistics settings should affect statistics defaults.

Safety rules:

* Do not give medical advice.
* Do not make health claims.
* Safety reminders should be short and general.
* Example: “Train safely. Stop if you feel pain, dizziness, or unusual discomfort.”

## Quality checks

After implementation:

* Run the smallest useful checks available in the repo.
* Prefer:

  * TypeScript check if configured
  * lint if configured
  * tests if configured
  * `npx expo-doctor` only if dependency/config changes were made
* Do not claim checks passed unless they actually ran.
* If a check cannot run, state why briefly.

## Response style

Keep final responses short.

Do not provide long summaries.

Return only:

1. Changed: one short paragraph
2. Checks: commands run
3. Blockers: only if any

Do not include long explanations unless asked.
