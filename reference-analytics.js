function getSetProfileAnalysisSets(sets, plannedSets) {
  const sourceSets = Array.isArray(sets) ? sets : [];
  const normalizedPlannedSets = Number.isInteger(plannedSets) && plannedSets > 0 ? plannedSets : sourceSets.length;
  return normalizedPlannedSets > 0 ? sourceSets.slice(0, normalizedPlannedSets) : sourceSets;
}

function hasSharpSetProfileDrop(repsList, bounds) {
  if (!Array.isArray(repsList) || repsList.length < 2) {
    return false;
  }

  const allowedDrop = Math.max(bounds.maxReps - bounds.minReps, 3);
  return repsList.some((reps, index) => {
    if (index === 0) {
      return false;
    }

    return repsList[index - 1] - reps > allowedDrop;
  });
}

function analyzeSetProfile(sets, plannedSets, repRange) {
  const bounds = getRepRangeBounds(repRange);
  const profileSets = getSetProfileAnalysisSets(sets, plannedSets)
    .map((set) => {
      const reps = toNumber(set && set.reps);
      if (reps === null || reps < 1) {
        return null;
      }

      const weight = toNumber(set && set.weight);
      return {
        reps: Math.round(reps),
        weight: weight !== null && weight > 0 ? weight : 0
      };
    })
    .filter(Boolean);

  if (profileSets.length === 0) {
    return {
      status: "empty",
      bounds,
      anchorWeight: 0,
      repSum: 0,
      firstReps: 0,
      isWorking: false
    };
  }

  const repsList = profileSets.map((set) => set.reps);
  const firstReps = repsList[0];
  const belowMinCount = repsList.filter((reps) => reps < bounds.minReps).length;
  const hasBelowSoftFloor = repsList.some((reps) => reps < bounds.allowedSoftFloor);
  const hasSharpDrop = hasSharpSetProfileDrop(repsList, bounds);
  const anchorWeight = profileSets[0].weight;
  const repSum = repsList.reduce((total, reps) => total + reps, 0);

  if (firstReps > bounds.maxReps) {
    return {
      status: "light",
      bounds,
      anchorWeight,
      repSum,
      firstReps,
      isWorking: false
    };
  }

  if (firstReps < bounds.minReps || belowMinCount >= 2 || hasBelowSoftFloor || hasSharpDrop) {
    return {
      status: "heavy",
      bounds,
      anchorWeight,
      repSum,
      firstReps,
      isWorking: false
    };
  }

  return {
    status: "working",
    bounds,
    anchorWeight,
    repSum,
    firstReps,
    workingSetCount: profileSets.length,
    isWorking: true
  };
}

function isReadyForSmallWeightStep(analysis) {
  const { bounds, firstReps, repSum, workingSetCount } = analysis;
  if (firstReps < bounds.maxReps - 1) {
    return false;
  }
  if (!workingSetCount || workingSetCount < 1) {
    return false;
  }
  const avgReps = repSum / workingSetCount;
  const maturityThreshold = bounds.minReps + Math.floor((bounds.maxReps - bounds.minReps) * 0.6);
  return avgReps >= maturityThreshold;
}

function getReferenceTaskText(analysis, bounds) {
  if (!analysis || analysis.status === "empty") {
    const middleReps = Math.floor((bounds.minReps + bounds.maxReps) / 2);
    const upperMiddleReps = Math.min(bounds.maxReps, middleReps + 1);
    const middleText = upperMiddleReps > middleReps ? `${middleReps}-${upperMiddleReps}` : String(middleReps);
    return `подбери вес примерно под ${middleText} повторов в первом подходе.`;
  }

  if (analysis.status === "light") {
    return "можно попробовать небольшой шаг вверх.";
  }

  if (analysis.status === "heavy") {
    return "закрепи или снизь вес, верни подходы в рабочий диапазон.";
  }

  if (analysis.firstReps >= bounds.maxReps) {
    return "можно попробовать небольшой шаг вверх.";
  }

  if (isReadyForSmallWeightStep(analysis)) {
    return "можно попробовать небольшой шаг вверх.";
  }

  return "держи вес и добирай повторы.";
}

function compareWorkingProfileEntries(left, right) {
  if (right.analysis.anchorWeight !== left.analysis.anchorWeight) {
    return right.analysis.anchorWeight - left.analysis.anchorWeight;
  }

  if (right.analysis.repSum !== left.analysis.repSum) {
    return right.analysis.repSum - left.analysis.repSum;
  }

  return right.timestamp - left.timestamp;
}

function getWorkoutTimestamp(workout) {
  const value = getStringValue(workout && workout.completedAt, "");
  const time = value ? new Date(value).getTime() : NaN;
  return Number.isFinite(time) ? time : 0;
}

function createExerciseReferenceContext(exercise, options = {}) {
  if (!exercise || typeof exercise !== "object") {
    return null;
  }

  const cycle = Object.prototype.hasOwnProperty.call(options, "cycle") ? options.cycle : activeCycle;
  const templateId = getStringValue(
    options.templateId,
    getStringValue(exercise.templateId, getStringValue(workoutState.id, activeWorkoutTemplateId))
  );
  const templateName = getStringValue(options.templateName, "Тренировка");
  const slotId = getStringValue(exercise.slotId, "");
  const selectedExerciseId = getWorkoutExerciseSelectedId(exercise);
  const exerciseData = getWorkoutExerciseDisplayData(exercise);

  return {
    cycleId: getStringValue(cycle && cycle.id, ""),
    cycleName: getStringValue(cycle && cycle.name, ""),
    templateId,
    templateName,
    slotId,
    slotName: getStringValue(exercise.slotName, ""),
    selectedExerciseId,
    exerciseName: getStringValue(exerciseData.name, "Упражнение"),
    plannedSets: getReferencePlannedSets(null, exercise),
    repRange: getStringValue(exerciseData.repRange, "8-12")
  };
}

function getExerciseReferenceEntriesForContext(context, source = completedWorkouts) {
  const normalizedCycleId = getStringValue(context && context.cycleId, "");
  const normalizedTemplateId = getStringValue(context && context.templateId, "");
  const normalizedSlotId = getStringValue(context && context.slotId, "");
  const normalizedSelectedExerciseId = getStringValue(context && context.selectedExerciseId, "");

  if (!normalizedCycleId || !normalizedTemplateId || !normalizedSlotId || !normalizedSelectedExerciseId) {
    return [];
  }

  const repRange = getStringValue(context && context.repRange, "8-12");
  const entries = [];
  source.forEach((workout) => {
    if (getStringValue(workout.cycleId, "") !== normalizedCycleId || getStringValue(workout.templateId, "") !== normalizedTemplateId) {
      return;
    }

    getCompletedWorkoutExercises(workout).forEach((completedExercise) => {
      const exerciseTemplateId = getStringValue(completedExercise.templateId, normalizedTemplateId);
      if (
        exerciseTemplateId !== normalizedTemplateId ||
        getStringValue(completedExercise.slotId, "") !== normalizedSlotId ||
        getStringValue(completedExercise.selectedExerciseId, "") !== normalizedSelectedExerciseId
      ) {
        return;
      }

      const plannedSets = getReferencePlannedSets(completedExercise, context);
      const sets = Array.isArray(completedExercise.sets) ? completedExercise.sets : [];
      const profile = formatSetProfile(sets, plannedSets);
      if (!profile) {
        return;
      }

      entries.push({
        workout,
        exercise: completedExercise,
        profile,
        analysis: analyzeSetProfile(sets, plannedSets, repRange),
        isFullProfile: plannedSets > 0 ? sets.length >= plannedSets : sets.length > 0,
        plannedSets,
        timestamp: getWorkoutTimestamp(workout)
      });
    });
  });

  return entries;
}

function getComparableReferenceEntries(entries) {
  const workingEntries = Array.isArray(entries) ? entries.filter((entry) => entry.analysis.isWorking) : [];
  const fullWorkingEntries = workingEntries.filter((entry) => entry.isFullProfile);
  return fullWorkingEntries.length > 0 ? fullWorkingEntries : workingEntries;
}

function getBestDisplayReferenceEntry(entries) {
  const displayEntries = Array.isArray(entries) ? entries : [];
  return displayEntries.length > 0 ? [...displayEntries].sort(compareWorkingProfileEntries)[0] : null;
}

function getExerciseReferenceAnalytics(context, cycle = activeCycle, source = completedWorkouts) {
  const bounds = getRepRangeBounds(getStringValue(context && context.repRange, "8-12"));

  if (!cycle || !getStringValue(context && context.cycleId, "")) {
    return {
      status: "no_cycle",
      bounds,
      message: "Начните цикл, чтобы видеть прошлые результаты.",
      entries: [],
      displayEntries: [],
      comparableEntries: [],
      previousEntry: null,
      bestEntry: null,
      startEntry: null,
      firstDisplayEntry: null,
      previousDisplayEntry: null,
      bestDisplayEntry: null,
      previousText: "данных нет",
      bestText: "Недостаточно рабочего профиля для сравнения",
      startText: "Недостаточно рабочего профиля для сравнения",
      taskText: getReferenceTaskText(null, bounds)
    };
  }

  const entries = getExerciseReferenceEntriesForContext(context, source);
  const previousEntry = entries.length > 0 ? [...entries].sort((left, right) => right.timestamp - left.timestamp)[0] : null;
  const firstDisplayEntry = entries.length > 0 ? [...entries].sort((left, right) => left.timestamp - right.timestamp)[0] : null;
  const bestDisplayEntry = getBestDisplayReferenceEntry(entries);
  const comparableEntries = getComparableReferenceEntries(entries);
  const hasComparableBaseline = comparableEntries.length >= 2;
  const bestComparableEntry = comparableEntries.length > 0 ? [...comparableEntries].sort(compareWorkingProfileEntries)[0] : null;
  const startComparableEntry = comparableEntries.length > 0 ? [...comparableEntries].sort((left, right) => left.timestamp - right.timestamp)[0] : null;
  const bestEntry = hasComparableBaseline ? bestComparableEntry : bestDisplayEntry;
  const startEntry = hasComparableBaseline ? startComparableEntry : firstDisplayEntry;
  const taskBounds = previousEntry && previousEntry.analysis && previousEntry.analysis.bounds ? previousEntry.analysis.bounds : bounds;

  return {
    status: entries.length === 0 ? "empty" : "ready",
    bounds,
    message: entries.length === 0 ? "Прошлых данных пока нет" : "",
    entries,
    displayEntries: entries,
    comparableEntries,
    previousEntry,
    bestEntry,
    startEntry,
    firstDisplayEntry,
    previousDisplayEntry: previousEntry,
    bestDisplayEntry,
    bestComparableEntry,
    startComparableEntry,
    previousText: previousEntry ? previousEntry.profile : "данных нет",
    bestText: bestEntry ? bestEntry.profile : "Недостаточно рабочего профиля для сравнения",
    startText: startEntry ? startEntry.profile : "Недостаточно рабочего профиля для сравнения",
    taskText: getReferenceTaskText(previousEntry ? previousEntry.analysis : null, taskBounds)
  };
}

function getExerciseReferenceEntries(exercise) {
  const context = createExerciseReferenceContext(exercise, {
    cycle: activeCycle,
    templateId: getStringValue(workoutState.id, activeWorkoutTemplateId),
    templateName: getStringValue(workoutState.name, "Тренировка")
  });

  if (!context) {
    return [];
  }

  return getExerciseReferenceEntriesForContext(context, completedWorkouts);
}
