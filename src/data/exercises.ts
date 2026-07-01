import generatedExercises from './exercises/exercises.generated.json';
import { commonExerciseNames } from './exercises/commonExerciseNames';
import { getExerciseDatasetMediaUrl } from './exerciseMedia';

export type ExerciseDefinition = {
  id: string;
  name: string;
  category: string;
  bodyPart: string;
  equipment: string;
  target: string;
  muscleGroup: string;
  secondaryMuscles: string[];
  instructionsEn: string;
  instructionsTr?: string;
  thumbnailUrl: string;
  animationUrl: string;
  defaultSets: number;
  defaultReps: number;
  defaultRestSeconds: number;
  source: 'exercises-dataset' | 'legacy';
};

const fallbackExercises: ExerciseDefinition[] = [
  {
    id: 'push-ups',
    name: 'Push ups',
    category: 'Upper body',
    bodyPart: 'chest',
    equipment: 'body weight',
    target: 'pectorals',
    muscleGroup: 'triceps',
    secondaryMuscles: ['triceps', 'deltoids', 'core'],
    instructionsEn: 'Keep a straight plank, lower with control, and press back up.',
    thumbnailUrl: '',
    animationUrl: '',
    defaultSets: 5,
    defaultReps: 10,
    defaultRestSeconds: 60,
    source: 'legacy',
  },
  {
    id: 'pull-ups',
    name: 'Pull ups',
    category: 'Upper body',
    bodyPart: 'back',
    equipment: 'body weight',
    target: 'lats',
    muscleGroup: 'back',
    secondaryMuscles: ['biceps', 'forearms'],
    instructionsEn: 'Pull from a dead hang with control, then lower without swinging.',
    thumbnailUrl: '',
    animationUrl: '',
    defaultSets: 5,
    defaultReps: 10,
    defaultRestSeconds: 60,
    source: 'legacy',
  },
  {
    id: 'crunches',
    name: 'Crunches',
    category: 'Core',
    bodyPart: 'waist',
    equipment: 'body weight',
    target: 'abs',
    muscleGroup: 'abs',
    secondaryMuscles: [],
    instructionsEn: 'Curl your upper body with control and avoid pulling on your neck.',
    thumbnailUrl: '',
    animationUrl: '',
    defaultSets: 5,
    defaultReps: 15,
    defaultRestSeconds: 60,
    source: 'legacy',
  },
];

const normalizedGeneratedExercises = (generatedExercises as ExerciseDefinition[]).map((exercise) => ({
  ...exercise,
  thumbnailUrl: getExerciseDatasetMediaUrl(exercise.thumbnailUrl),
  animationUrl: getExerciseDatasetMediaUrl(exercise.animationUrl),
}));
const allExercises =
  normalizedGeneratedExercises.length > 0
    ? [...normalizedGeneratedExercises, ...fallbackExercises]
    : fallbackExercises;
const exerciseById = new Map(
  allExercises.map((exercise) => [exercise.id, exercise]),
);

const legacyExerciseIdMap: Record<string, string> = {
  'push-ups': '0662',
  'pull-ups': '0652',
  crunches: '0001',
};

function normalizeExerciseName(name: string) {
  return name
    .toLowerCase()
    .replace(/[-_]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function buildCommonExerciseLibrary() {
  const selectedExercises: ExerciseDefinition[] = [];
  const selectedIds = new Set<string>();

  commonExerciseNames.forEach(({ aliases }) => {
    const matchingExercise = aliases
      .map((alias) => normalizeExerciseName(alias))
      .map((aliasKey) =>
        allExercises.find((exercise) => normalizeExerciseName(exercise.name) === aliasKey),
      )
      .find((exercise) => exercise);

    if (matchingExercise && !selectedIds.has(matchingExercise.id)) {
      selectedExercises.push(matchingExercise);
      selectedIds.add(matchingExercise.id);
    }
  });

  return selectedExercises.length > 0 ? selectedExercises : fallbackExercises;
}

export const exerciseLibrary: ExerciseDefinition[] = buildCommonExerciseLibrary();

export function getExerciseDefinition(exerciseId: string) {
  return exerciseById.get(exerciseId) ?? exerciseById.get(legacyExerciseIdMap[exerciseId]);
}

export function getExerciseFilterOptions(field: 'bodyPart' | 'category' | 'equipment' | 'target') {
  return Array.from(new Set(exerciseLibrary.map((exercise) => exercise[field]).filter(Boolean))).sort(
    (a, b) => a.localeCompare(b),
  );
}
