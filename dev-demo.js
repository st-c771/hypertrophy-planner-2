function getDevDemoDateIso(daysAgo) {
  const date = new Date();
  date.setHours(18, 0, 0, 0);
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString();
}

function getDevDemoBaseWeight(templateExercise, libraryExercise) {
  const weightsByExerciseId = {
    "incline-dumbbell-press": 32,
    "barbell-bench-press": 75,
    "low-to-high-cable-fly": 22.5,
    "straight-arm-pulldown": 45,
    "seated-cable-row-medium-neutral-grip": 65,
    "machine-preacher-curl": 35,
    "lateral-raise-machine": 35,
    "reverse-pec-deck-rear-delt": 40,
    "seated-cable-machine-shoulder-press-back-supported": 55,
    "leg-press": 170,
    "seated-leg-curl": 45,
    "seated-calf-raise": 70,
    "lat-pulldown-close-neutral-grip": 65,
    "tbar-row-chest-supported": 70,
    "machine-chest-press-upper": 65,
    "pec-deck-fly": 45,
    "seated-single-dumbbell-overhead-extension": 28,
    "barbell-biceps-curl-standing": 35,
    "seated-triceps-dip-machine": 75,
    "hammer-dumbbell-curl": 18,
    "rope-pushdown": 40,
    "seated-supported-dumbbell-lateral-raise": 12
  };
  const selectedExerciseId = getStringValue(templateExercise && templateExercise.selectedExerciseId, "");
  if (Object.prototype.hasOwnProperty.call(weightsByExerciseId, selectedExerciseId)) {
    return weightsByExerciseId[selectedExerciseId];
  }

  const targetMuscle = getStringValue(libraryExercise && libraryExercise.targetMuscle, "");
  if (targetMuscle === "legs") return 80;
  if (targetMuscle === "back") return 55;
  if (targetMuscle === "chest") return 50;
  if (targetMuscle === "shoulders") return 20;
  if (targetMuscle === "triceps") return 35;
  if (targetMuscle === "biceps") return 22.5;
  return 40;
}

function getDevDemoWeightStep(baseWeight) {
  if (baseWeight >= 120) return 10;
  if (baseWeight >= 50) return 5;
  if (baseWeight >= 25) return 2.5;
  return 2;
}

function getDevDemoWeightForOccurrence(baseWeight, occurrenceIndex, selectedExerciseId) {
  const step = getDevDemoWeightStep(baseWeight);
  const plateauIds = new Set(["pec-deck-fly", "reverse-pec-deck-rear-delt", "rope-pushdown"]);
  if (plateauIds.has(selectedExerciseId) && occurrenceIndex >= 2) {
    return baseWeight + step;
  }

  const increments = [0, 0, step, step, step * 2];
  return baseWeight + (increments[occurrenceIndex] || 0);
}

function getDevDemoFirstSetReps(bounds, occurrenceIndex, selectedExerciseId) {
  const plateauIds = new Set(["pec-deck-fly", "reverse-pec-deck-rear-delt", "rope-pushdown"]);
  const normalizedOccurrenceIndex = Number.isInteger(occurrenceIndex) && occurrenceIndex >= 0 ? occurrenceIndex : 0;
  const profileIndex = plateauIds.has(selectedExerciseId) && normalizedOccurrenceIndex >= 2 ? 0 : normalizedOccurrenceIndex;
  const offsets = [0, 1, 0, 1, 0];
  const middleReps = Math.ceil((bounds.minReps + bounds.maxReps) / 2);
  return Math.min(bounds.maxReps, middleReps + (offsets[profileIndex] || 0));
}

function getDevDemoRepsProfile(occurrenceIndex, plannedSets, selectedExerciseId, repRange) {
  const normalizedPlannedSets = normalizePlannedSetsValue(plannedSets) || 3;
  const bounds = getRepRangeBounds(repRange);
  const firstSetReps = getDevDemoFirstSetReps(bounds, occurrenceIndex, selectedExerciseId);
  return Array.from({ length: normalizedPlannedSets }, (_, index) => {
    if (index === 0) {
      return firstSetReps;
    }

    const lowerLimit = index === normalizedPlannedSets - 1 ? bounds.allowedSoftFloor : bounds.minReps;
    return Math.max(firstSetReps - index, lowerLimit);
  });
}

function shouldCreateDevDemoShortfall(templateId, templateExercise, occurrenceIndex) {
  const selectedExerciseId = getStringValue(templateExercise && templateExercise.selectedExerciseId, "");
  return (
    (templateId === DEFAULT_WORKOUT_TEMPLATE_ID && selectedExerciseId === "machine-preacher-curl" && occurrenceIndex === 4) ||
    (templateId === "legs-shoulders" && selectedExerciseId === "seated-leg-curl" && occurrenceIndex === 4) ||
    (templateId === "arms-side-rear-delt" && selectedExerciseId === "rope-pushdown" && occurrenceIndex === 4) ||
    (templateId === "arms-side-rear-delt" && selectedExerciseId === "reverse-pec-deck-rear-delt" && occurrenceIndex === 3)
  );
}

function createDevDemoSets(templateId, templateExercise, occurrenceIndex, libraryExercise) {
  const plannedSets = normalizePlannedSetsValue(templateExercise && templateExercise.plannedSets) || 3;
  const hasShortfall = shouldCreateDevDemoShortfall(templateId, templateExercise, occurrenceIndex);
  const setCount = Math.max(plannedSets - (hasShortfall ? 1 : 0), 1);
  const selectedExerciseId = getStringValue(templateExercise && templateExercise.selectedExerciseId, "");
  const baseWeight = getDevDemoBaseWeight(templateExercise, libraryExercise);
  const weight = getDevDemoWeightForOccurrence(baseWeight, occurrenceIndex, selectedExerciseId);
  const repRange = getStringValue(libraryExercise && libraryExercise.repRange, "8-12");
  const reps = getDevDemoRepsProfile(occurrenceIndex, plannedSets, selectedExerciseId, repRange);

  return reps.slice(0, setCount).map((repCount, index) => ({
    setNumber: index + 1,
    weight,
    reps: repCount
  }));
}

function createDevDemoExerciseSnapshot(template, templateExercise, exerciseIndex, occurrenceIndex, cycleId) {
  const libraryExercise = getLibraryExerciseById(templateExercise.selectedExerciseId);
  return {
    id: getStringValue(templateExercise.id, `dev-demo-exercise-${exerciseIndex + 1}`),
    cycleId,
    templateId: getStringValue(template.id, ""),
    slotId: getStringValue(templateExercise.slotId, ""),
    slotName: getStringValue(templateExercise.slotName, ""),
    slotRole: getStringValue(templateExercise.slotRole, ""),
    selectedExerciseId: getStringValue(templateExercise.selectedExerciseId, ""),
    exerciseName: getStringValue(libraryExercise && libraryExercise.name, getStringValue(templateExercise.slotName, "Упражнение")),
    targetMuscle: getStringValue(libraryExercise && libraryExercise.targetMuscle, "unknown"),
    targetMuscleLabel: getStringValue(libraryExercise && libraryExercise.targetMuscleLabel, "Мышца"),
    muscleSubgroups: libraryExercise
      ? toNormalizedStringArray(libraryExercise.muscleSubgroups)
      : toNormalizedStringArray(templateExercise.slotMuscleSubgroups),
    plannedSets: normalizePlannedSetsValue(templateExercise.plannedSets),
    sets: createDevDemoSets(template.id, templateExercise, occurrenceIndex, libraryExercise)
  };
}

function createDevDemoCompletedWorkout(template, cycle, cycleWorkoutIndex, daysAgo) {
  const workoutsPerRotation =
    Number.isInteger(cycle.workoutsPerRotation) && cycle.workoutsPerRotation > 0
      ? cycle.workoutsPerRotation
      : ACTIVE_CYCLE_WORKOUTS_PER_ROTATION;
  const rotationNumber = Math.floor((cycleWorkoutIndex - 1) / workoutsPerRotation) + 1;
  const workoutNumberInRotation = ((cycleWorkoutIndex - 1) % workoutsPerRotation) + 1;
  const occurrenceIndex = rotationNumber - 1;
  const exercises = template.exercises.map((exercise, exerciseIndex) =>
    createDevDemoExerciseSnapshot(template, exercise, exerciseIndex, occurrenceIndex, cycle.id)
  );
  const recordedSetCount = exercises.reduce((total, exercise) => total + exercise.sets.length, 0);

  return {
    id: `dev-demo-workout-${cycleWorkoutIndex}`,
    completedAt: getDevDemoDateIso(daysAgo),
    programId: getActiveCycleProgramId(cycle),
    programName: getActiveCycleProgramName(cycle),
    cycleId: cycle.id,
    cycleName: getStringValue(cycle.name, ACTIVE_CYCLE_NAME),
    cycleWorkoutIndex,
    rotationNumber,
    workoutNumberInRotation,
    templateId: template.id,
    templateName: template.name,
    sourceWorkoutId: template.id,
    exercises,
    summary: {
      exerciseCount: exercises.length,
      recordedSetCount
    }
  };
}

function createDevDemoState() {
  const templates = getActiveCycleTemplates();
  const activeCycleState = {
    id: "dev-demo-cycle-v1",
    name: ACTIVE_CYCLE_NAME,
    status: "active",
    startedAt: getDevDemoDateIso(40),
    totalRotations: ACTIVE_CYCLE_TOTAL_ROTATIONS,
    workoutsPerRotation: ACTIVE_CYCLE_WORKOUTS_PER_ROTATION,
    totalTargetWorkouts: ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS,
    templateIds: templates.map((template) => template.id),
    templateSnapshot: createActiveCycleTemplateSnapshot()
  };
  const daysAgoByWorkoutIndex = Array.from({ length: DEV_DEMO_COMPLETED_WORKOUT_COUNT }, (_, index) =>
    Math.max((DEV_DEMO_COMPLETED_WORKOUT_COUNT - index - 1) * 2, 0)
  );
  const demoCompletedWorkouts = Array.from({ length: DEV_DEMO_COMPLETED_WORKOUT_COUNT }, (_, index) => {
    const cycleWorkoutIndex = index + 1;
    const template = templates[index % templates.length];
    return createDevDemoCompletedWorkout(template, activeCycleState, cycleWorkoutIndex, daysAgoByWorkoutIndex[index]);
  });
  const nextTemplate = templates[DEV_DEMO_COMPLETED_WORKOUT_COUNT % templates.length] || templates[0];

  return {
    activeCycle: activeCycleState,
    completedWorkouts: demoCompletedWorkouts.slice().reverse(),
    activeWorkoutTemplateId: nextTemplate ? nextTemplate.id : DEFAULT_WORKOUT_TEMPLATE_ID
  };
}
