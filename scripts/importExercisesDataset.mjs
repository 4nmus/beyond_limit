import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const SOURCE_JSON_URL =
  'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/data/exercises.json';
const RAW_MEDIA_BASE_URL =
  'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main';
const OUTPUT_PATH = resolve('src/data/exercises/exercises.generated.json');

const sourcePath = process.argv[2];

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeStringArray(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map(normalizeText).filter(Boolean);
}

function toRawMediaUrl(path) {
  const normalizedPath = normalizeText(path).replace(/^\/+/, '');

  if (!normalizedPath) {
    return '';
  }

  if (/^https?:\/\//i.test(normalizedPath)) {
    return normalizedPath;
  }

  return `${RAW_MEDIA_BASE_URL}/${encodeURI(normalizedPath)}`;
}

async function readSourceJson() {
  if (sourcePath) {
    return readFile(sourcePath, 'utf8');
  }

  const response = await fetch(SOURCE_JSON_URL);

  if (!response.ok) {
    throw new Error(`Unable to fetch dataset: ${response.status} ${response.statusText}`);
  }

  return response.text();
}

function normalizeExercise(record) {
  const instructions = record && typeof record.instructions === 'object' ? record.instructions : {};

  return {
    id: normalizeText(record.id),
    name: normalizeText(record.name),
    category: normalizeText(record.category),
    bodyPart: normalizeText(record.body_part),
    equipment: normalizeText(record.equipment),
    target: normalizeText(record.target),
    muscleGroup: normalizeText(record.muscle_group),
    secondaryMuscles: normalizeStringArray(record.secondary_muscles),
    instructionsEn: normalizeText(instructions.en),
    instructionsTr: normalizeText(instructions.tr) || undefined,
    thumbnailUrl: toRawMediaUrl(record.image),
    animationUrl: toRawMediaUrl(record.gif_url),
    defaultSets: 3,
    defaultReps: 10,
    defaultRestSeconds: 60,
    source: 'exercises-dataset',
  };
}

const rawJson = await readSourceJson();
const records = JSON.parse(rawJson);

if (!Array.isArray(records)) {
  throw new Error('Expected exercises dataset to be a JSON array.');
}

const exercises = records
  .map(normalizeExercise)
  .filter((exercise) => exercise.id && exercise.name)
  .sort((a, b) => a.name.localeCompare(b.name));

await mkdir(dirname(OUTPUT_PATH), { recursive: true });
await writeFile(OUTPUT_PATH, `${JSON.stringify(exercises, null, 2)}\n`);

console.log(`Generated ${exercises.length} exercises at ${OUTPUT_PATH}`);
