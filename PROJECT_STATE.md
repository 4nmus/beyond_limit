# Beyond Limit — Project State

Update this file after meaningful app changes.

## App overview

Beyond Limit is an Expo React Native TypeScript workout app.

The app is local-first and currently does not use:

* backend
* authentication
* payments
* AI features

## Core features

Implemented or planned:

* exercise library
* predefined workout templates
* custom workout builder
* active workout tracking
* set completion tracking
* overall workout timer
* rest timer
* workout summary
* workout history
* statistics
* charts
* settings

## Exercise library

Current exercises:

* Full generated library from `hasaneyldrm/exercises-dataset`
* Legacy compatibility remains for Push ups, Pull ups, and Crunches

## Predefined templates

Core:

* Push ups
* Crunches

Body:

* Push ups
* Pull ups
* Crunches

## Important behavior

* User can select a template.
* User can create a custom workout.
* User can start a workout.
* Overall workout timer counts upward.
* User taps a tick/check button to complete sets.
* Completing a set may start rest timer depending on settings.
* Finished workouts should be saved to history.
* Statistics should be calculated from saved history.
* Settings should persist locally and affect real behavior.

## Storage

Persistent local data should include:

* workout history
* app settings

Storage should handle:

* missing data
* invalid data
* future schema changes gracefully

## Current architecture notes

Important files/directories:

* workout types path: `src/data/workoutTemplates.ts`, `src/types/history.ts`
* exercise data path: `src/data/exercises.ts`
* generated exercise data path: `src/data/exercises/exercises.generated.json`
* exercise dataset import script path: `scripts/importExercisesDataset.mjs`
* exercise media helper path: `src/data/exerciseMedia.ts`
* exercise library screen path: `src/app/explore.tsx`
* exercise library list component path: `src/components/ExerciseLibraryList.tsx`
* exercise detail component path: `src/components/ExerciseDetailModal.tsx`
* exercise media component path: `src/components/ExerciseMedia.tsx`
* template data path: `src/data/workoutTemplates.ts`
* active workout screen path: `src/app/workout/[templateId].tsx`
* custom workout builder path: `src/app/builder.tsx`
* history storage path: `src/storage/workoutHistoryStorage.ts`
* settings storage path: `src/storage/appSettingsStorage.ts`
* statistics screen path: `src/app/statistics.tsx`
* routing/navigation paths: `src/app/_layout.tsx`, `src/app/index.tsx`, `src/app/templates/[templateId].tsx`, `src/app/workout/[templateId].tsx`, `src/app/summary.tsx`, `src/app/history.tsx`, `src/app/statistics.tsx`, `src/app/settings.tsx`, `src/app/builder.tsx`
* reusable components path: `src/components/`, `src/components/ui/`
* formatting/utils path: `src/utils/formatters.ts`, `src/utils/stats.ts`, `src/utils/workoutSession.ts`
* dashboard/recent workout path: `src/app/index.tsx`
* chart component path: `src/components/stats-bar-chart.tsx`
* statistics calculations path: `src/utils/stats.ts`

## Recent changes

Add newest changes at the top.

### Achievements and milestones

* Added achievement types at `src/types/achievements.ts`.
* Added first achievement definitions at `src/data/achievements.ts` for consistency, workout volume, strength/logging, personal records, and exploration. Program achievements are intentionally not defined yet because there is no program system.
* Added local achievement unlock storage at `src/storage/achievementStorage.ts` using key `beyond-limit.achievements.v1`; invalid or missing storage is handled safely and unlocks are keyed by stable achievement IDs.
* Added deterministic achievement calculation utilities at `src/utils/achievements.ts` for progress calculation, unlock merging, recent unlock detection, next milestone, and summary data.
* Added full achievements screen at `src/app/achievements.tsx` and route registration in `src/app/_layout.tsx`.
* Integrated unlock moments into `src/app/summary.tsx`; completed workouts recalculate achievements from saved workout history and show a compact dark unlock card when enabled.
* Integrated a restrained next milestone card into the dashboard at `src/app/index.tsx`.
* Integrated a compact achievements summary into `src/app/statistics.tsx`.
* Added persisted `showAchievementCelebrations` app setting in `src/types/settings.ts`, `src/storage/appSettingsStorage.ts`, and `src/app/settings.tsx`.
* Known limitations: exercise-detail exploration is not counted yet because no exercise-detail interaction counter existed before this change; custom builder achievement unlocks when a real custom workout is completed and saved.

### Focused UX polish and mobile consistency pass

* Updated home dashboard in `src/app/index.tsx` so the Today card has one clear `Start` CTA, reduced duplicated quick navigation, made weekly goal metrics easier to scan, and added actionable no-history buttons for `Start your first workout` and `Build a custom workout`.
* Updated `src/components/workout-card.tsx` so template cards show name, purpose, sets/exercises, recommendation labels, one primary `Start` action, and a quieter `Customize` action without nested pressables.
* Updated custom builder in `src/app/builder.tsx` into a four-step flow: name workout, add exercises, adjust sets/reps/rest, start workout. Exercise rows now scan compactly and use an edit modal for sets, reps, rest, and optional weight.
* Updated exercise picker empty search copy in `src/components/ExerciseLibraryList.tsx` and clarified disabled `Added` state accessibility.
* Updated template detail, summary, history, statistics, settings, and active workout wording in `src/app/templates/[templateId].tsx`, `src/app/summary.tsx`, `src/app/history.tsx`, `src/app/statistics.tsx`, `src/app/settings.tsx`, and `src/app/workout/[templateId].tsx`.
* Settings are now grouped as Profile & Personalization, Workout Defaults, Timers, Exercise Media, Statistics, and Data/About, with reset/destructive actions separated at the bottom.
* CTA conventions tightened around `Start`, `Customize`, `Add Exercise`, `Start Workout`, `Finish Workout`, `Done`, and direct destructive labels like `Reset Profile` and `Clear Workout History`.
* No new dependencies or storage schema changes were added.
* Known limitation: there is still no app-wide shared button primitive; this pass reused local styles and the existing template card component rather than introducing a larger design system refactor.

### Active workout mobile-first redesign

* Active workout screen path: `src/app/workout/[templateId].tsx`.
* Redesigned the active workout UI around one focused exercise and one focused set instead of showing all exercises as editable rows.
* Replaced duplicated per-exercise/per-set check buttons with one sticky bottom primary action that changes between `Complete Set`, `Skip Rest`, `Continue`, `Next Exercise`, and `Finish Workout`.
* Added compact progress metric pills, horizontal set progress chips, and large reps/weight steppers for thumb-friendly logging.
* RPE is no longer shown in the default active set flow; existing set-level RPE data is preserved and optional effort logging is available only inside the set details editor when RPE tracking is enabled.
* Rest timer remains integrated with existing timer settings and now appears as a compact dark card with next set/exercise preview plus `Skip Rest`.
* Kept `View form`, reset, cancel, manual rest, custom workout, template workout, summary/history/statistics storage behavior intact.
* Visual consistency pass kept the dark background, 8px radius cards/buttons, primary blue action, secondary outline actions, compact chips, and dark detail inputs aligned with related workout screens.
* Known limitation: effort is still stored in the existing numeric RPE field for compatibility; there is no new workout-level difficulty model yet.

### Strength logging, PRs, and progression

* Extended set-level logging types in `src/types/history.ts`; `WorkoutExercise` and `ActiveWorkout` now support optional default weight and exercise logs in `src/data/workoutTemplates.ts`.
* Added settings toggles for weight tracking, RPE tracking, and progression suggestions in `src/types/settings.ts`, `src/storage/appSettingsStorage.ts`, and `src/app/settings.tsx`.
* Added strength helpers at `src/utils/strengthTraining.ts` for weighted exercise detection, set volume, average RPE, legacy history normalization, estimated 1RM, and personal record detection.
* Added rule-based progression suggestions at `src/utils/progressiveOverload.ts`.
* Updated active workout logging in `src/app/workout/[templateId].tsx` with editable set rows for reps, optional weight, optional RPE, quick set completion, and last/default weight support.
* Updated custom builder in `src/app/builder.tsx` so selected exercises can carry optional default weight into active workouts.
* Updated session creation in `src/utils/workoutSession.ts` to save set logs, volume, average RPE, best set, and detected PRs while preserving aggregate totals.
* Updated history storage normalization in `src/storage/workoutHistoryStorage.ts` so old saved workouts synthesize basic set logs safely.
* Updated summary/history/statistics/template detail screens to show set logs, volume, average RPE, PRs, and conservative progression suggestions.
* Known limitation: bodyweight volume does not estimate body mass; volume is only calculated when external load is logged.

### Onboarding and personalization

* Added local user profile type at `src/types/userProfile.ts`.
* Added defensive profile storage at `src/storage/userProfileStorage.ts` using key `beyond-limit.user-profile.v1`.
* Added onboarding flow at `src/app/onboarding.tsx` and first-launch routing gate in `src/app/_layout.tsx`.
* Added local recommendation utility at `src/utils/recommendWorkout.ts` and profile label helpers at `src/utils/profileLabels.ts`.
* Added Settings/Profile editing in `src/app/settings.tsx` under “Profile & Personalization”, including profile reset.
* Personalized dashboard in `src/app/index.tsx` with greeting, weekly goal, recommended workout, template labels, and “Suggested for you”.
* Personalized custom workout defaults in `src/app/builder.tsx` using profile plus app settings.
* Personalized exercise library ordering/labels in `src/components/ExerciseLibraryList.tsx` and `src/app/explore.tsx`.
* Added profile-based weekly adherence messaging in `src/app/statistics.tsx`.

### Common exercise library polish

* Added curated common exercise aliases at `src/data/exercises/commonExerciseNames.ts`.
* Updated `src/data/exercises.ts` so `exerciseLibrary` contains only matched common exercises, with safe legacy starter fallbacks for Push ups, Pull ups, and Crunches.
* Simplified exercise cards in `src/components/ExerciseLibraryList.tsx` to show animated media, exercise name, and the Add action in selection mode without nested pressables.
* `src/components/ExerciseMedia.tsx` remains the central GIF/media renderer and now uses dark-friendly fallback/loading surfaces.
* Exercise search still updates while typing and now searches within the curated common library only.

### Exercise dataset integration

* Added `scripts/importExercisesDataset.mjs` to normalize `hasaneyldrm/exercises-dataset` records into app-friendly metadata.
* Generated 1,324 exercise records at `src/data/exercises/exercises.generated.json` with remote GitHub raw thumbnail and GIF URLs only.
* Expanded `src/data/exercises.ts` to expose typed `ExerciseDefinition` records and legacy fallback lookups.
* Added `src/data/exerciseMedia.ts` as the central media URL helper with a production CDN TODO.
* Replaced the starter Explore screen with a searchable/filterable FlatList exercise library at `src/app/explore.tsx`.
* Added reusable `ExerciseLibraryList`, `ExerciseDetailModal`, and `ExerciseMedia` components for thumbnails, GIF detail viewing, fallback media, and safety reminder text.
* Updated the custom workout builder to open the full searchable exercise picker, prevent duplicate dataset exercises, and keep editable sets/reps/rest values.
* Updated active workout exercises with a lightweight “View form” action that opens detail media only on demand.
* Updated Core and Body templates to use dataset exercise IDs for push-up, pull-up, and 3/4 sit-up compatibility while preserving displayed template names.
* Added dataset attribution and remote media disclosure in Settings/About and `DATA_SOURCES.md`.
* Added persisted `showExerciseAnimations` app setting; disabling it shows thumbnails instead of GIFs in detail screens.
* Expo lint auto-setup added `eslint`, `eslint-config-expo`, and `eslint.config.js`; `expo-image` was already installed.

### Production-readiness polish

* Improved home dashboard with quick actions, real recent workout summary, empty states, and real history-derived metrics.
* Added template customization entry point that preloads a template into the custom workout builder.
* Tightened custom workout validation, numeric clamping, settings-based defaults, empty state, and disabled start behavior.
* Improved active workout progress messaging, completion state, final-set rest behavior, and cancel/home wording.
* Improved statistics with real streak/week metrics and more phone-readable chart scrolling.
* Strengthened workout history storage validation for saved exercise details.

### Initial project memory setup

* Added `AGENTS.md` for persistent Codex instructions.
* Added `PROJECT_STATE.md` for persistent project context recovery.
