function createAiAnalysisExportFileName(date = new Date()) {
  return [
    AI_ANALYSIS_EXPORT_FILE_PREFIX,
    `${date.getFullYear()}-${formatDataExportFilePart(date.getMonth() + 1)}-${formatDataExportFilePart(date.getDate())}`,
    `${formatDataExportFilePart(date.getHours())}-${formatDataExportFilePart(date.getMinutes())}-${formatDataExportFilePart(date.getSeconds())}`
  ].join("-") + ".json";
}

function getAiAnalysisBaseTemplate(templateId, cycle = activeCycle) {
  const normalizedTemplateId = getStringValue(templateId, "");
  const programTemplates = getTrainingProgramTemplates(getActiveCycleProgramId(cycle));
  return programTemplates.find((template) => template.id === normalizedTemplateId) || getWorkoutTemplateById(normalizedTemplateId);
}

function getAiAnalysisBaseTemplateExercise(baseTemplate, slotId) {
  const normalizedSlotId = getStringValue(slotId, "");
  const exercises = baseTemplate && Array.isArray(baseTemplate.exercises) ? baseTemplate.exercises : [];
  return exercises.find((exercise) => getStringValue(exercise && exercise.slotId, "") === normalizedSlotId) || null;
}

function createAiAnalysisMuscleInfo(source, libraryExercise = null) {
  const targetMuscle = getStringValue(
    source && source.targetMuscle,
    getStringValue(libraryExercise && libraryExercise.targetMuscle, "unknown")
  );
  const targetMuscleLabel = getStringValue(
    source && source.targetMuscleLabel,
    getStringValue(libraryExercise && libraryExercise.targetMuscleLabel, "Мышца")
  );

  return {
    targetMuscle,
    targetMuscleLabel,
    primaryMuscles: libraryExercise ? cloneStringArray(libraryExercise.primaryMuscles) : [],
    secondaryMuscles: libraryExercise ? cloneStringArray(libraryExercise.secondaryMuscles) : [],
    muscleSubgroups:
      source && Array.isArray(source.muscleSubgroups) && source.muscleSubgroups.length > 0
        ? toNormalizedStringArray(source.muscleSubgroups)
        : libraryExercise
          ? cloneStringArray(libraryExercise.muscleSubgroups)
          : toNormalizedStringArray(source && source.slotMuscleSubgroups)
  };
}

function createAiAnalysisPlanExercise(templateExercise, baseExercise, orderIndex) {
  const selectedExerciseId = getStringValue(templateExercise && templateExercise.selectedExerciseId, "");
  const selectedLibraryExercise = selectedExerciseId ? getLibraryExerciseById(selectedExerciseId) : null;
  const originalSelectedExerciseId = getStringValue(baseExercise && baseExercise.selectedExerciseId, "");
  const originalLibraryExercise = originalSelectedExerciseId ? getLibraryExerciseById(originalSelectedExerciseId) : null;
  const isReplacement = Boolean(
    originalSelectedExerciseId &&
      selectedExerciseId &&
      originalSelectedExerciseId !== selectedExerciseId
  );

  return {
    order: orderIndex + 1,
    slotName: getStringValue(templateExercise && templateExercise.slotName, "Слот тренировки"),
    exerciseName: getStringValue(
      selectedLibraryExercise && selectedLibraryExercise.name,
      selectedExerciseId || "Упражнение"
    ),
    role: getStringValue(selectedLibraryExercise && selectedLibraryExercise.roleLabel, ""),
    slotRole: getStringValue(templateExercise && templateExercise.slotRole, ""),
    plannedSets: normalizePlannedSetsValue(templateExercise && templateExercise.plannedSets),
    repRange: getStringValue(selectedLibraryExercise && selectedLibraryExercise.repRange, ""),
    recommendedRest: getStringValue(selectedLibraryExercise && selectedLibraryExercise.rest, ""),
    movementPattern: getStringValue(templateExercise && templateExercise.movementPattern, ""),
    muscle: createAiAnalysisMuscleInfo(templateExercise, selectedLibraryExercise),
    replacement: {
      isReplacement,
      originalExerciseName: isReplacement
        ? getStringValue(originalLibraryExercise && originalLibraryExercise.name, originalSelectedExerciseId)
        : ""
    },
    technical: {
      slotId: getStringValue(templateExercise && templateExercise.slotId, ""),
      selectedExerciseId,
      originalSelectedExerciseId
    }
  };
}

function createAiAnalysisCyclePlan(cycle = activeCycle) {
  const workouts = getActiveCycleTemplateOrder(cycle).map((templateItem) => {
    const template = getCycleAwareTemplate(templateItem.templateId, cycle);
    const baseTemplate = getAiAnalysisBaseTemplate(templateItem.templateId, cycle);
    const exercises = Array.isArray(template && template.exercises)
      ? template.exercises.map((exercise, exerciseIndex) =>
          createAiAnalysisPlanExercise(
            exercise,
            getAiAnalysisBaseTemplateExercise(baseTemplate, exercise && exercise.slotId),
            exerciseIndex
          )
        )
      : [];

    return {
      order: templateItem.orderIndex + 1,
      workoutName: getStringValue(templateItem.templateName, getStringValue(template && template.name, "Тренировка")),
      plannedSetsTotal: exercises.reduce((total, exercise) => total + (exercise.plannedSets || 0), 0),
      exercises,
      technical: {
        templateId: templateItem.templateId
      }
    };
  });

  return {
    description: "Порядок тренировок и упражнений зафиксирован по текущему активному циклу.",
    workouts
  };
}

function createAiAnalysisWorkoutAssignmentState(cycle = activeCycle, source = completedWorkouts) {
  const plannedSlots = getActiveCyclePlannedSlots(cycle);
  const slotByIndex = new Map(plannedSlots.map((slot) => [slot.cycleWorkoutIndex, slot]));
  const assignmentsBySlotIndex = new Map();
  const assignmentRecords = [];
  const pendingWorkouts = [];
  const unassignedCompletedWorkouts = [];
  const workouts = getSortedCompletedCycleWorkouts(cycle, source);

  const assignWorkoutToSlot = (workout, slot, reason) => {
    const record = { workout, slot, reason };
    assignmentsBySlotIndex.set(slot.cycleWorkoutIndex, record);
    assignmentRecords.push(record);
  };

  workouts.forEach((workout) => {
    const templateId = getStringValue(workout && workout.templateId, "");
    const storedCycleWorkoutIndex =
      Number.isInteger(workout && workout.cycleWorkoutIndex) && workout.cycleWorkoutIndex > 0
        ? workout.cycleWorkoutIndex
        : null;
    const storedSlot = storedCycleWorkoutIndex ? slotByIndex.get(storedCycleWorkoutIndex) || null : null;

    if (
      storedSlot &&
      storedSlot.templateId === templateId &&
      !assignmentsBySlotIndex.has(storedSlot.cycleWorkoutIndex)
    ) {
      assignWorkoutToSlot(workout, storedSlot, "stored_cycle_slot");
      return;
    }

    pendingWorkouts.push(workout);
  });

  pendingWorkouts.forEach((workout) => {
    const templateId = getStringValue(workout && workout.templateId, "");
    const matchingSlot =
      plannedSlots.find(
        (slot) => slot.templateId === templateId && !assignmentsBySlotIndex.has(slot.cycleWorkoutIndex)
      ) || null;

    if (matchingSlot) {
      assignWorkoutToSlot(workout, matchingSlot, "derived_first_open_template_slot");
      return;
    }

    unassignedCompletedWorkouts.push(workout);
  });

  return {
    plannedSlots,
    assignmentsBySlotIndex,
    assignmentRecords,
    unassignedCompletedWorkouts,
    nextOpenSlot: plannedSlots.find((slot) => !assignmentsBySlotIndex.has(slot.cycleWorkoutIndex)) || null
  };
}

function createAiAnalysisPlannedTimeline(cycle, assignmentState) {
  return assignmentState.plannedSlots.map((slot) => {
    const assignment = assignmentState.assignmentsBySlotIndex.get(slot.cycleWorkoutIndex) || null;
    const isCurrent = Boolean(
      !assignment &&
        assignmentState.nextOpenSlot &&
        assignmentState.nextOpenSlot.cycleWorkoutIndex === slot.cycleWorkoutIndex
    );

    return {
      cycleWorkoutIndex: slot.cycleWorkoutIndex,
      rotationNumber: slot.rotationNumber,
      workoutNumberInRotation: slot.workoutNumberInRotation,
      workoutName: slot.templateName,
      status: assignment ? "completed" : isCurrent ? "current" : "future",
      completedAt: assignment ? getStringValue(assignment.workout && assignment.workout.completedAt, "") : "",
      technical: {
        templateId: slot.templateId
      }
    };
  });
}

function createAiAnalysisSetEntry(set, index) {
  return {
    setNumber: Number.isInteger(set && set.setNumber) && set.setNumber > 0 ? set.setNumber : index + 1,
    weight: toNumber(set && set.weight),
    reps: toNumber(set && set.reps) !== null ? Math.round(toNumber(set && set.reps)) : null
  };
}

function createAiAnalysisCompletedExercise(exercise, orderIndex) {
  const selectedExerciseId = getStringValue(exercise && exercise.selectedExerciseId, "");
  const libraryExercise = selectedExerciseId ? getLibraryExerciseById(selectedExerciseId) : null;
  const sourceSets = Array.isArray(exercise && exercise.sets) ? exercise.sets : [];
  const sets = sourceSets
    .slice()
    .sort((left, right) => {
      const leftNumber = Number.isInteger(left && left.setNumber) ? left.setNumber : Number.MAX_SAFE_INTEGER;
      const rightNumber = Number.isInteger(right && right.setNumber) ? right.setNumber : Number.MAX_SAFE_INTEGER;
      return leftNumber - rightNumber;
    })
    .map((set, setIndex) => createAiAnalysisSetEntry(set, setIndex));
  const plannedSets = normalizePlannedSetsValue(exercise && exercise.plannedSets);

  return {
    order: orderIndex + 1,
    slotName: getStringValue(exercise && exercise.slotName, "Слот тренировки"),
    exerciseName: getStringValue(exercise && exercise.exerciseName, getStringValue(libraryExercise && libraryExercise.name, "Упражнение")),
    slotRole: getStringValue(exercise && exercise.slotRole, ""),
    plannedSets,
    recordedSets: sets.length,
    setProfile: formatSetProfile(sets, plannedSets || sets.length),
    repRange: getStringValue(libraryExercise && libraryExercise.repRange, ""),
    recommendedRest: getStringValue(libraryExercise && libraryExercise.rest, ""),
    muscle: createAiAnalysisMuscleInfo(exercise, libraryExercise),
    sets,
    technical: {
      exerciseId: getStringValue(exercise && exercise.id, ""),
      slotId: getStringValue(exercise && exercise.slotId, ""),
      selectedExerciseId
    }
  };
}

function createAiAnalysisCompletedWorkoutEntry(workout, slot, statusInCycle, completedOrder) {
  const exercises = Array.isArray(workout && workout.exercises)
    ? workout.exercises.map((exercise, exerciseIndex) => createAiAnalysisCompletedExercise(exercise, exerciseIndex))
    : [];
  const recordedSetCount = exercises.reduce((total, exercise) => total + exercise.recordedSets, 0);

  return {
    completedOrder,
    completedAt: getStringValue(workout && workout.completedAt, ""),
    cycleWorkoutIndex: slot
      ? slot.cycleWorkoutIndex
      : Number.isInteger(workout && workout.cycleWorkoutIndex) && workout.cycleWorkoutIndex > 0
        ? workout.cycleWorkoutIndex
        : null,
    rotationNumber: slot
      ? slot.rotationNumber
      : Number.isInteger(workout && workout.rotationNumber) && workout.rotationNumber > 0
        ? workout.rotationNumber
        : null,
    workoutNumberInRotation: slot
      ? slot.workoutNumberInRotation
      : Number.isInteger(workout && workout.workoutNumberInRotation) && workout.workoutNumberInRotation > 0
        ? workout.workoutNumberInRotation
        : null,
    workoutName: getStringValue(workout && workout.templateName, getStringValue(slot && slot.templateName, "Тренировка")),
    statusInCycle,
    summary: {
      exerciseCount: exercises.length,
      recordedSetCount
    },
    exercises,
    technical: {
      workoutId: getStringValue(workout && workout.id, ""),
      templateId: getStringValue(workout && workout.templateId, getStringValue(slot && slot.templateId, ""))
    }
  };
}

function createAiAnalysisCompletedTimeline(assignmentState) {
  const creditedWorkouts = assignmentState.assignmentRecords
    .slice()
    .sort((left, right) => left.slot.cycleWorkoutIndex - right.slot.cycleWorkoutIndex)
    .map((record, index) =>
      createAiAnalysisCompletedWorkoutEntry(record.workout, record.slot, "credited_to_cycle", index + 1)
    );
  const uncreditedWorkouts = assignmentState.unassignedCompletedWorkouts
    .slice()
    .sort((left, right) => getWorkoutTimestamp(left) - getWorkoutTimestamp(right))
    .map((workout, index) =>
      createAiAnalysisCompletedWorkoutEntry(workout, null, "not_credited_to_cycle_plan", creditedWorkouts.length + index + 1)
    );

  return creditedWorkouts.concat(uncreditedWorkouts);
}

function getAiAnalysisEntryReference(entry) {
  if (!entry) {
    return null;
  }

  return {
    completedAt: getStringValue(entry.workout && entry.workout.completedAt, ""),
    cycleWorkoutIndex:
      Number.isInteger(entry.workout && entry.workout.cycleWorkoutIndex) && entry.workout.cycleWorkoutIndex > 0
        ? entry.workout.cycleWorkoutIndex
        : null,
    workoutName: getStringValue(entry.workout && entry.workout.templateName, "Тренировка"),
    profile: getStringValue(entry.profile, "")
  };
}

function createAiAnalysisExerciseDynamics(cycle = activeCycle, source = completedWorkouts) {
  return getActiveCycleTemplateOrder(cycle).flatMap((templateItem) => {
    const template = getCycleAwareTemplate(templateItem.templateId, cycle);
    const exercises = Array.isArray(template && template.exercises) ? template.exercises : [];

    return exercises.map((exercise, exerciseIndex) => {
      const context = createExerciseReferenceContext(exercise, {
        cycle,
        templateId: getStringValue(template && template.id, templateItem.templateId),
        templateName: getStringValue(template && template.name, templateItem.templateName)
      });
      const analytics = getExerciseReferenceAnalytics(context, cycle, source);
      const entries = Array.isArray(analytics.entries)
        ? analytics.entries.slice().sort((left, right) => left.timestamp - right.timestamp)
        : [];
      const categoryId = getStrengthProgressCategoryId(analytics);

      return {
        workoutName: templateItem.templateName,
        exerciseOrder: exerciseIndex + 1,
        exerciseName: getStringValue(context && context.exerciseName, "Упражнение"),
        slotName: getStringValue(context && context.slotName, ""),
        appearances: entries.length,
        firstAppearance: getAiAnalysisEntryReference(entries[0] || null),
        lastAppearance: getAiAnalysisEntryReference(entries.length ? entries[entries.length - 1] : null),
        bestProfile: analytics.bestEntry ? getStringValue(analytics.bestText, "") : "",
        category: {
          id: categoryId,
          label: getStrengthProgressCategoryLabel(categoryId)
        },
        weightProgressText: getStrengthProgressWeightText(analytics, categoryId),
        repsProgressText: getStrengthProgressRepsText(analytics),
        taskText: getStringValue(analytics.taskText, ""),
        technical: {
          templateId: templateItem.templateId,
          slotId: getStringValue(context && context.slotId, ""),
          selectedExerciseId: getStringValue(context && context.selectedExerciseId, "")
        }
      };
    });
  });
}

function getAiAnalysisMuscleBucket(map, muscleKey, muscleLabel) {
  const normalizedKey = getStringValue(muscleKey, "unknown");
  if (!map[normalizedKey]) {
    map[normalizedKey] = {
      muscle: normalizedKey,
      muscleLabel: getStringValue(muscleLabel, normalizedKey),
      plannedDirectSets: 0,
      completedDirectSets: 0,
      plannedTouches: 0,
      completedTouches: 0
    };
  }

  return map[normalizedKey];
}

function createAiAnalysisMuscleSummary(cycle, completedTimeline) {
  const muscleMap = {};
  const plannedSlots = getActiveCyclePlannedSlots(cycle);

  plannedSlots.forEach((slot) => {
    const template = getCycleAwareTemplate(slot.templateId, cycle);
    const touchedMuscles = new Set();
    const exercises = Array.isArray(template && template.exercises) ? template.exercises : [];

    exercises.forEach((exercise) => {
      const libraryExercise = getLibraryExerciseById(getStringValue(exercise && exercise.selectedExerciseId, ""));
      const muscleKey = getStringValue(libraryExercise && libraryExercise.targetMuscle, "unknown");
      const muscleLabel = getStringValue(libraryExercise && libraryExercise.targetMuscleLabel, "Мышца");
      const plannedSets = normalizePlannedSetsValue(exercise && exercise.plannedSets) || 0;
      const bucket = getAiAnalysisMuscleBucket(muscleMap, muscleKey, muscleLabel);

      bucket.plannedDirectSets += plannedSets;
      if (plannedSets > 0) {
        touchedMuscles.add(muscleKey);
      }
    });

    touchedMuscles.forEach((muscleKey) => {
      getAiAnalysisMuscleBucket(muscleMap, muscleKey, muscleKey).plannedTouches += 1;
    });
  });

  completedTimeline.forEach((workout) => {
    const touchedMuscles = new Set();
    const exercises = Array.isArray(workout && workout.exercises) ? workout.exercises : [];

    exercises.forEach((exercise) => {
      const muscle = exercise && exercise.muscle ? exercise.muscle : {};
      const muscleKey = getStringValue(muscle.targetMuscle, "unknown");
      const muscleLabel = getStringValue(muscle.targetMuscleLabel, "Мышца");
      const recordedSets = Number.isInteger(exercise && exercise.recordedSets) && exercise.recordedSets > 0 ? exercise.recordedSets : 0;
      const bucket = getAiAnalysisMuscleBucket(muscleMap, muscleKey, muscleLabel);

      bucket.completedDirectSets += recordedSets;
      if (recordedSets > 0) {
        touchedMuscles.add(muscleKey);
      }
    });

    touchedMuscles.forEach((muscleKey) => {
      getAiAnalysisMuscleBucket(muscleMap, muscleKey, muscleKey).completedTouches += 1;
    });
  });

  return {
    method: "Считаются только прямые подходы по целевой мышце упражнения. Косвенная нагрузка не добавляется в объём.",
    muscles: Object.values(muscleMap).sort((left, right) => left.muscleLabel.localeCompare(right.muscleLabel))
  };
}

function createAiAnalysisDeviations(cyclePlan, completedTimeline, assignmentState) {
  const replacements = [];
  const setCountDifferences = [];

  cyclePlan.workouts.forEach((workout) => {
    workout.exercises.forEach((exercise) => {
      if (exercise.replacement && exercise.replacement.isReplacement) {
        replacements.push({
          workoutName: workout.workoutName,
          slotName: exercise.slotName,
          currentExerciseName: exercise.exerciseName,
          originalExerciseName: exercise.replacement.originalExerciseName
        });
      }
    });
  });

  completedTimeline.forEach((workout) => {
    workout.exercises.forEach((exercise) => {
      if (Number.isInteger(exercise.plannedSets) && exercise.plannedSets > 0 && exercise.recordedSets !== exercise.plannedSets) {
        setCountDifferences.push({
          completedAt: workout.completedAt,
          workoutName: workout.workoutName,
          cycleWorkoutIndex: workout.cycleWorkoutIndex,
          exerciseName: exercise.exerciseName,
          plannedSets: exercise.plannedSets,
          recordedSets: exercise.recordedSets
        });
      }
    });
  });

  return {
    summary: {
      replacements: replacements.length,
      setCountDifferences: setCountDifferences.length,
      uncreditedCompletedWorkouts: assignmentState.unassignedCompletedWorkouts.length
    },
    replacements,
    setCountDifferences,
    uncreditedCompletedWorkouts: assignmentState.unassignedCompletedWorkouts.map((workout) => ({
      completedAt: getStringValue(workout && workout.completedAt, ""),
      workoutName: getStringValue(workout && workout.templateName, "Тренировка"),
      reason: "Тренировка относится к текущему cycleId, но не смогла быть привязана к свободному плановому слоту."
    }))
  };
}

function getAiAnalysisLimitations() {
  return [
    "В текущей модели подход хранит только вес и повторы.",
    "RIR, отказ, качество техники, разминка, дроп-сеты и фактический отдых между подходами не сохраняются как действующие поля текущей версии.",
    "Самочувствие, питание, вес тела, причины пропусков и внешние тренировки в отчёте отсутствуют, потому что приложение их не хранит.",
    "Косвенные мышцы из библиотеки могут присутствовать как справочная информация упражнения, но не считаются активным объёмом.",
    "Старые записи без cycleId не включаются в отчёт текущего цикла."
  ];
}

function createAiCycleAnalysisExportPayload(cycle = activeCycle, source = completedWorkouts) {
  if (!cycle) {
    return null;
  }

  const progress = getActiveCycleProgress(cycle, source);
  const assignmentState = createAiAnalysisWorkoutAssignmentState(cycle, source);
  const cyclePlan = createAiAnalysisCyclePlan(cycle);
  const plannedTimeline = createAiAnalysisPlannedTimeline(cycle, assignmentState);
  const completedTimeline = createAiAnalysisCompletedTimeline(assignmentState);
  const totalTargetWorkouts =
    progress && Number.isInteger(progress.totalTargetWorkouts) && progress.totalTargetWorkouts > 0
      ? progress.totalTargetWorkouts
      : cycle.totalTargetWorkouts;
  const completedCount = progress && Number.isInteger(progress.completedCount) ? progress.completedCount : 0;

  return {
    report: {
      type: "hypertrophy-cycle-ai-analysis",
      schemaVersion: AI_ANALYSIS_EXPORT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      readOnly: true,
      importable: false,
      description: "Самодостаточный отчёт текущего тренировочного цикла для внешнего ИИ-анализа. Это не бэкап приложения."
    },
    cycle: {
      name: getStringValue(cycle.name, ACTIVE_CYCLE_NAME),
      status: progress && progress.isCompleted ? "completed" : "active",
      startedAt: getStringValue(cycle.startedAt, ""),
      structure: `${cycle.workoutsPerRotation} тренировок в ротации × ${cycle.totalRotations} ротаций`,
      totalRotations: cycle.totalRotations,
      workoutsPerRotation: cycle.workoutsPerRotation,
      totalPlannedWorkouts: totalTargetWorkouts,
      completedWorkouts: completedCount,
      remainingWorkouts: Math.max(totalTargetWorkouts - completedCount, 0),
      currentPosition: progress && progress.isCompleted
        ? "Цикл завершён"
        : `Следующая тренировка: ${getStringValue(progress && progress.nextTemplateName, "Тренировка")}`,
      nextWorkoutName: progress && !progress.isCompleted ? getStringValue(progress.nextTemplateName, "") : "",
      humanSummary: `${completedCount} из ${totalTargetWorkouts} тренировок выполнено`,
      technical: {
        cycleId: getStringValue(cycle.id, ""),
        programId: getActiveCycleProgramId(cycle),
        programName: getActiveCycleProgramName(cycle)
      }
    },
    cyclePlan,
    plannedTimeline,
    completedTimeline,
    exerciseDynamics: createAiAnalysisExerciseDynamics(cycle, source),
    muscleSummary: createAiAnalysisMuscleSummary(cycle, completedTimeline),
    deviations: createAiAnalysisDeviations(cyclePlan, completedTimeline, assignmentState),
    notes: [
      "Отчёт собран только чтением текущих данных приложения.",
      "Файл не предназначен для импорта обратно в приложение.",
      "Внутренние ID оставлены только как вторичные технические поля для связности и отладки."
    ],
    limitations: getAiAnalysisLimitations()
  };
}
