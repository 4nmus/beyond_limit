export type CommonExerciseName = {
  name: string;
  aliases: string[];
};

export const commonExerciseNames: CommonExerciseName[] = [
  { name: 'Push ups', aliases: ['push up', 'push-up', 'push ups', 'pushups'] },
  { name: 'Pull ups', aliases: ['pull up', 'pull-up', 'pull ups', 'pullups'] },
  { name: 'Crunches', aliases: ['crunches'] },
  { name: 'Squats', aliases: ['band squat', 'barbell full squat'] },
  { name: 'Lunges', aliases: ['walking lunge', 'barbell lunge'] },
  { name: 'Plank', aliases: ['front plank with twist'] },
  { name: 'Sit ups', aliases: ['sit up', 'sit-up v. 2', '3/4 sit-up'] },
  { name: 'Burpees', aliases: ['burpee'] },
  { name: 'Jumping jacks', aliases: ['jack jump (male)', 'star jump (male)'] },
  { name: 'Mountain climbers', aliases: ['mountain climber'] },
  { name: 'Dips', aliases: ['bench dip (knees bent)', 'bench dip on floor'] },
  { name: 'Leg raises', aliases: ['lying leg raise flat bench'] },
  { name: 'Glute bridge', aliases: ['low glute bridge on floor', 'glute bridge march'] },
  { name: 'Calf raises', aliases: ['bodyweight standing calf raise'] },
  { name: 'Bicycle crunches', aliases: ['band bicycle crunch'] },
  { name: 'Russian twists', aliases: ['russian twist'] },
  { name: 'High knees', aliases: ['high knee against wall'] },
  { name: 'Wall sit', aliases: ['wall sit'] },
  { name: 'Superman', aliases: ['superman'] },
  { name: 'Bench press', aliases: ['barbell bench press'] },
  { name: 'Deadlift', aliases: ['barbell deadlift'] },
  { name: 'Shoulder press', aliases: ['band shoulder press', 'cable shoulder press'] },
  { name: 'Biceps curl', aliases: ['dumbbell biceps curl'] },
  { name: 'Triceps extension', aliases: ['barbell lying triceps extension'] },
  { name: 'Lat pulldown', aliases: ['cable lat pulldown full range of motion'] },
  { name: 'Row', aliases: ['barbell bent over row', 'bodyweight standing row'] },
];
