import { WorkoutTemplate } from '@/data/workoutTemplates';
import { CompletedWorkoutSession } from '@/types/history';
import { UserProfile } from '@/types/userProfile';
import { goalLabels } from '@/utils/profileLabels';

export type WorkoutRecommendation = {
  templateId?: string;
  title: string;
  reason: string;
  sourceLabel: string;
};

export function recommendWorkout({
  currentDate = new Date(),
  history = [],
  profile,
  templates,
}: {
  currentDate?: Date;
  history?: CompletedWorkoutSession[];
  profile?: UserProfile | null;
  templates: WorkoutTemplate[];
}): WorkoutRecommendation {
  if (templates.length === 0) {
    return {
      title: 'Create a custom workout',
      reason: 'No templates are available, so build a simple session from the exercise library.',
      sourceLabel: 'Custom',
    };
  }

  const scoredTemplates = templates.map((template) => ({
    score: scoreTemplate(template, profile, history, currentDate),
    template,
  }));
  scoredTemplates.sort((first, second) => second.score - first.score);

  const selectedTemplate = scoredTemplates[0]?.template ?? templates[0];
  const profileReason = profile
    ? getProfileReason(selectedTemplate, profile)
    : 'A safe starter template for getting moving.';

  return {
    templateId: selectedTemplate.id,
    title: selectedTemplate.name,
    reason: profileReason,
    sourceLabel: profile ? 'Profile match' : 'Starter pick',
  };
}

export function getTemplateRecommendationLabels(template: WorkoutTemplate, profile?: UserProfile | null) {
  if (!profile) {
    return template.id === 'core' ? ['Beginner-friendly'] : [];
  }

  const labels: string[] = [];

  if (profile.focusAreas.includes('core') && template.id === 'core') {
    labels.push('Recommended');
  }

  if (
    (profile.focusAreas.includes('full_body') ||
      profile.focusAreas.includes('upper_body') ||
      profile.focusAreas.includes('pull')) &&
    template.id === 'body'
  ) {
    labels.push('Matches your goal');
  }

  if (
    profile.trainingLocation === 'home' ||
    profile.availableEquipment.includes('none') ||
    profile.availableEquipment.includes('pull_up_bar') ||
    profile.preferredTrainingStyle.includes('bodyweight')
  ) {
    labels.push('Good for home');
  }

  if (profile.experienceLevel === 'beginner' && template.exercises.length <= 3) {
    labels.push('Beginner-friendly');
  }

  return Array.from(new Set(labels)).slice(0, 3);
}

export function getPersonalizedWorkoutDefaults(
  profile: UserProfile | null | undefined,
  settingsDefaults: { defaultSets: number; defaultReps: number; defaultRestSeconds: number },
) {
  let defaultSets = settingsDefaults.defaultSets;
  const defaultReps = settingsDefaults.defaultReps;

  if (profile?.experienceLevel === 'beginner') {
    defaultSets = Math.min(defaultSets, 3);
  }

  if (
    profile?.preferredTrainingStyle.includes('short_sessions') ||
    (profile?.preferredWorkoutDurationMinutes ?? 30) <= 20
  ) {
    defaultSets = Math.min(defaultSets, 3);
  }

  if (profile?.experienceLevel === 'intermediate') {
    defaultSets = Math.min(defaultSets, 4);
  }

  return {
    defaultSets: Math.max(1, defaultSets),
    defaultReps: Math.max(1, defaultReps),
    defaultRestSeconds: settingsDefaults.defaultRestSeconds,
  };
}

function scoreTemplate(
  template: WorkoutTemplate,
  profile: UserProfile | null | undefined,
  history: CompletedWorkoutSession[],
  currentDate: Date,
) {
  let score = 10;
  const lowerName = template.name.toLowerCase();
  const latestWorkout = history[0];

  if (!profile) {
    score += lowerName.includes('core') ? 3 : 0;
    return score;
  }

  if (profile.focusAreas.includes('core') && lowerName.includes('core')) {
    score += 12;
  }

  if (
    (profile.focusAreas.includes('full_body') ||
      profile.focusAreas.includes('upper_body') ||
      profile.focusAreas.includes('pull')) &&
    lowerName.includes('body')
  ) {
    score += 10;
  }

  if (profile.preferredTrainingStyle.includes('short_sessions') && template.exercises.length <= 2) {
    score += 5;
  }

  if (
    profile.preferredTrainingStyle.includes('bodyweight') ||
    profile.availableEquipment.includes('none') ||
    profile.trainingLocation === 'home'
  ) {
    score += 4;
  }

  if (profile.experienceLevel === 'beginner' && template.exercises.length <= 3) {
    score += 3;
  }

  if (latestWorkout?.workoutName === template.name && history.length > 1) {
    score -= 4;
  }

  const daysSinceLatest = latestWorkout
    ? (currentDate.getTime() - latestWorkout.completedAt) / (24 * 60 * 60 * 1000)
    : Number.POSITIVE_INFINITY;

  if (daysSinceLatest >= 3 && profile.preferredIntensity !== 'hard') {
    score += template.exercises.length <= 3 ? 2 : 0;
  }

  return score;
}

function getProfileReason(template: WorkoutTemplate, profile: UserProfile) {
  const labels = getTemplateRecommendationLabels(template, profile);

  if (labels.length > 0) {
    return `${labels[0]} for ${goalLabels[profile.primaryGoal].toLowerCase()} in about ${profile.preferredWorkoutDurationMinutes} minutes.`;
  }

  return `Fits your ${profile.experienceLevel} profile and ${profile.preferredWorkoutDaysPerWeek}-day weekly target.`;
}
