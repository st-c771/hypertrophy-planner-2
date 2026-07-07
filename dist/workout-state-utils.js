function getSetCounterText(count) {
  if (count % 10 === 1 && count % 100 !== 11) {
    return `${count} подход`;
  }

  if ([2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100)) {
    return `${count} подхода`;
  }

  return `${count} подходов`;
}

function getPlannedSetsText(value) {
  const normalizedValue = normalizePlannedSetsValue(value);
  if (typeof normalizedValue === "number") {
    return getSetCounterText(normalizedValue);
  }

  return "";
}

function getRepCounterText(count) {
  if (count % 10 === 1 && count % 100 !== 11) {
    return `${count} повтор`;
  }

  if ([2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100)) {
    return `${count} повтора`;
  }

  return `${count} повторов`;
}

function getWorkoutPlanText(workout) {
  const summary = calculateWorkoutSummaryV2(workout);
  return `План: ${getSetCounterText(summary.plannedSetsTotal)}`;
}

function getWorkoutExerciseSelectedId(exercise) {
  if (!exercise || typeof exercise !== "object") {
    return "";
  }

  return getStringValue(exercise.selectedExerciseId, "") || getStringValue(exercise.sourceLibraryExerciseId, "");
}

function getWorkoutExerciseLibrarySource(exercise) {
  const selectedExerciseId = getWorkoutExerciseSelectedId(exercise);
  if (!selectedExerciseId) {
    return null;
  }

  return getLibraryExerciseById(selectedExerciseId);
}

function getWorkoutExerciseDisplayData(exercise) {
  const librarySource = getWorkoutExerciseLibrarySource(exercise);
  if (librarySource) {
    return {
      name: getStringValue(librarySource.name, "Упражнение"),
      targetMuscle: getStringValue(librarySource.targetMuscle, "unknown"),
      targetMuscleLabel: getStringValue(librarySource.targetMuscleLabel, "Мышца"),
      typeAccent: getLibraryTypeAccentLabel(librarySource),
      repRange: getStringValue(librarySource.repRange, "8-12"),
      rest: getStringValue(librarySource.rest, "60-120 секунд"),
      hint: getStringValue(librarySource.hint, "Следите за техникой и контролируйте движение.")
    };
  }

  const fallbackTypeAccent = getLibraryTypeAccentLabel({
    name: getStringValue(exercise.fallbackName, ""),
    targetMuscle: getStringValue(exercise.fallbackTargetMuscle, ""),
    targetMuscleLabel: getStringValue(exercise.fallbackTargetMuscleLabel, "Мышца"),
    roleTags: [],
    muscleSubgroups: toNormalizedStringArray(exercise.slotMuscleSubgroups),
    movementPattern: getStringValue(exercise.movementPattern, "")
  });

  return {
    name: getStringValue(exercise.fallbackName, "Упражнение"),
    targetMuscle: getStringValue(exercise.fallbackTargetMuscle, "unknown"),
    targetMuscleLabel: getStringValue(exercise.fallbackTargetMuscleLabel, "Мышца"),
    typeAccent: fallbackTypeAccent,
    repRange: getStringValue(exercise.fallbackRepRange, "8-12"),
    rest: getStringValue(exercise.fallbackRest, "60-120 секунд"),
    hint: getStringValue(exercise.fallbackHint, "Следите за техникой и контролируйте движение.")
  };
}

function getSetProfileItemText(set) {
  const reps = toNumber(set && set.reps);
  if (reps === null || reps < 1) {
    return "";
  }

  const roundedReps = Math.round(reps);
  const weight = toNumber(set && set.weight);
  if (weight !== null && weight > 0) {
    return `${formatWeight(weight)}×${roundedReps}`;
  }

  return getRepCounterText(roundedReps);
}

function getReferencePlannedSets(completedExercise, currentExercise) {
  const completedPlannedSets = normalizePlannedSetsValue(completedExercise && completedExercise.plannedSets);
  if (typeof completedPlannedSets === "number" && completedPlannedSets > 0) {
    return completedPlannedSets;
  }

  const currentPlannedSets = normalizePlannedSetsValue(currentExercise && currentExercise.plannedSets);
  if (typeof currentPlannedSets === "number" && currentPlannedSets > 0) {
    return currentPlannedSets;
  }

  const sets = Array.isArray(completedExercise && completedExercise.sets) ? completedExercise.sets : [];
  return sets.length;
}

function getAdditionalSetCounterText(count) {
  if (count % 10 === 1 && count % 100 !== 11) {
    return `+${count} доп.`;
  }

  return `+${count} доп.`;
}

function formatSetProfile(sets, plannedSets) {
  const sourceSets = Array.isArray(sets) ? sets : [];
  const normalizedPlannedSets = Number.isInteger(plannedSets) && plannedSets > 0 ? plannedSets : sourceSets.length;
  const visibleSets = normalizedPlannedSets > 0 ? sourceSets.slice(0, normalizedPlannedSets) : sourceSets;
  const items = visibleSets.map(getSetProfileItemText).filter(Boolean);
  if (items.length === 0) {
    return "";
  }

  const extraSetCount = normalizedPlannedSets > 0 ? Math.max(sourceSets.length - normalizedPlannedSets, 0) : 0;
  const missingSetCount = normalizedPlannedSets > 0 ? Math.max(normalizedPlannedSets - sourceSets.length, 0) : 0;
  const suffix = extraSetCount > 0
    ? getAdditionalSetCounterText(extraSetCount)
    : missingSetCount > 0
      ? `${sourceSets.length} из ${normalizedPlannedSets}`
      : "";

  return suffix ? `${items.join(" / ")} · ${suffix}` : items.join(" / ");
}

function getExerciseReferenceRepRange(exercise) {
  return getWorkoutExerciseDisplayData(exercise).repRange;
}

function getRepRangeBounds(repRange) {
  const text = getStringValue(repRange, "");
  const match = text.match(/(\d+)\s*[-–]\s*(\d+)/);
  if (!match) {
    return { minReps: 8, maxReps: 12, allowedSoftFloor: 7 };
  }

  const minReps = Number.parseInt(match[1], 10);
  const maxReps = Number.parseInt(match[2], 10);
  if (!Number.isInteger(minReps) || !Number.isInteger(maxReps) || minReps < 1 || maxReps < minReps) {
    return { minReps: 8, maxReps: 12, allowedSoftFloor: 7 };
  }

  return {
    minReps,
    maxReps,
    allowedSoftFloor: Math.max(minReps - 1, 1)
  };
}

function calculateWorkoutSummary(workout) {
  return calculateWorkoutSummaryV2(workout);
}

function getWorkoutWarnings(summary) {
  return getWorkoutWarningsV2(summary);
}

function calculateWorkoutSummaryV2(workout) {
  const summary = {
    plannedSetsTotal: 0,
    recordedSetsTotal: 0,
    remainingSets: 0,
    directSetsByMuscle: {}
  };

  const exercises = workout && Array.isArray(workout.exercises) ? workout.exercises : [];

  for (const exercise of exercises) {
    const exerciseData = getWorkoutExerciseDisplayData(exercise);
    const muscleKey = getStringValue(exerciseData.targetMuscle, exerciseData.targetMuscleLabel);
    const muscleLabel = getStringValue(exerciseData.targetMuscleLabel, "Мышца");
    const plannedSets = pickPlannedSetsValue(exercise.plannedSets) || 0;
    const recordedSets = Array.isArray(exercise.sets) ? exercise.sets : [];

    if (!summary.directSetsByMuscle[muscleKey]) {
      summary.directSetsByMuscle[muscleKey] = {
        key: muscleKey,
        label: muscleLabel,
        directSets: 0,
        plannedSets: 0
      };
    }

    summary.plannedSetsTotal += plannedSets;
    summary.recordedSetsTotal += recordedSets.length;
    summary.directSetsByMuscle[muscleKey].plannedSets += plannedSets;
    summary.directSetsByMuscle[muscleKey].directSets += recordedSets.length;
  }

  summary.remainingSets = Math.max(summary.plannedSetsTotal - summary.recordedSetsTotal, 0);

  return summary;
}

function getWorkoutWarningsV2(summary) {
  return [];
}

function getSetById(exercise, setId) {
  if (!exercise || !Array.isArray(exercise.sets) || typeof setId !== "string" || !setId) {
    return null;
  }

  return exercise.sets.find((set) => set.id === setId) || null;
}
