function getHistorySetText(set) {
  const reps = toNumber(set && set.reps);
  if (reps === null || reps < 1) {
    return "";
  }

  const roundedReps = Math.round(reps);
  const weight = toNumber(set && set.weight);
  if (weight !== null && weight > 0) {
    return `${formatWeight(weight)} кг × ${roundedReps}`;
  }

  return getRepCounterText(roundedReps);
}

function getHistoryFilterOptions() {
  return [
    { id: "all", label: "Все" },
    ...getTrainingProgramTemplates().map((template) => ({
      id: template.id,
      label: template.name
    }))
  ];
}

function normalizeHistoryFilterId(value) {
  const normalized = getStringValue(value, "all");
  return getHistoryFilterOptions().some((option) => option.id === normalized) ? normalized : "all";
}

function getSortedCompletedWorkouts() {
  return [...completedWorkouts].sort((left, right) => {
    const leftTime = new Date(left.completedAt).getTime();
    const rightTime = new Date(right.completedAt).getTime();
    return rightTime - leftTime;
  });
}

function getFilteredCompletedWorkouts() {
  const sorted = getSortedCompletedWorkouts();
  if (activeHistoryFilterId === "all") {
    return sorted;
  }

  return sorted.filter((workout) => workout.templateId === activeHistoryFilterId);
}

function getVisibleHistoryState() {
  const filteredWorkouts = getFilteredCompletedWorkouts();
  const visibleWorkouts = filteredWorkouts.slice(0, visibleHistoryCount);

  return {
    filteredWorkouts,
    visibleWorkouts,
    hasMore: filteredWorkouts.length > visibleWorkouts.length
  };
}

function getHistoryEmptyStateMessage(filteredWorkouts) {
  const filteredCount = Array.isArray(filteredWorkouts) ? filteredWorkouts.length : 0;
  if (filteredCount > 0) {
    return "";
  }

  return completedWorkouts.length === 0
    ? "История тренировок пока пустая. Завершите первую тренировку, чтобы увидеть её здесь."
    : "По выбранному типу тренировки пока нет завершённых записей.";
}

function getHistoryMuscleBlockSummaryText(block) {
  const label = getStringValue(block && block.label, "Блок");
  const completedExerciseCount =
    Number.isInteger(block && block.completedExerciseCount) && block.completedExerciseCount >= 0
      ? block.completedExerciseCount
      : 0;
  const totalExerciseCount =
    Number.isInteger(block && block.totalExerciseCount) && block.totalExerciseCount >= 0
      ? block.totalExerciseCount
      : 0;
  const recordedSetCount =
    Number.isInteger(block && block.recordedSetCount) && block.recordedSetCount >= 0 ? block.recordedSetCount : 0;
  const plannedSetCount =
    Number.isInteger(block && block.plannedSetCount) && block.plannedSetCount >= 0 ? block.plannedSetCount : 0;

  return `${label} · упражнения ${completedExerciseCount}/${totalExerciseCount} · подходы ${recordedSetCount}/${plannedSetCount}`;
}

function getHistoryWorkoutSummary(workout) {
  const exerciseCount = getCompletedWorkoutExerciseTotal(workout);
  const completedExerciseCount = getCompletedWorkoutRecordedExerciseCount(workout);
  const recordedSetCount = getCompletedWorkoutRecordedSetCount(workout);
  const plannedSetCount = getCompletedWorkoutPlannedSetCount(workout);
  const muscleBlocks = getCompletedWorkoutMuscleBlocks(workout);
  const orderedExercises = getCompletedWorkoutExercises(workout);

  return {
    exerciseCount,
    completedExerciseCount,
    recordedSetCount,
    plannedSetCount,
    muscleBlocks,
    orderedExercises,
    titleText: `${formatCompletedWorkoutShortDate(workout && workout.completedAt)} · ${getStringValue(workout && workout.templateName, "Тренировка")}`,
    cardMetaText: `Упражнения ${completedExerciseCount}/${exerciseCount} · Подходы ${recordedSetCount}/${plannedSetCount}`
  };
}
