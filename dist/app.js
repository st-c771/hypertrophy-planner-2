const DATA_EXPORT_FILE_PREFIX = "hypertrophy-pwa-export";
const AI_ANALYSIS_EXPORT_SCHEMA_VERSION = 1;
const AI_ANALYSIS_EXPORT_FILE_PREFIX = "hypertrophy-cycle-ai-analysis";
const AI_PLANNING_EXPORT_FILE_PREFIX = "hypertrophy-ai-planning-context";
const AI_ANALYSIS_EXPORT_NO_CYCLE_MESSAGE =
  "Активный цикл не начат. Сначала начните цикл, чтобы экспортировать отчёт для ИИ-анализа.";
const DATA_IMPORT_INVALID_JSON_MESSAGE = "Не удалось прочитать JSON из выбранного файла.";
const DATA_IMPORT_READ_ERROR_MESSAGE = "Не удалось прочитать выбранный файл.";
const DATA_IMPORT_SUCCESS_MESSAGE = "Данные импортированы.";
const AI_PROGRAM_IMPORT_READ_ERROR_MESSAGE = "Не удалось прочитать выбранный файл AI-программы.";
const AI_PROGRAM_IMPORT_SUCCESS_MESSAGE = "AI-программа импортирована.";
const AI_PLANNING_EXPORT_ERROR_MESSAGE = "Не удалось экспортировать контекст для AI-планирования.";
const SWITCH_TEMPLATE_CONFIRM_MESSAGE =
  "В текущей тренировке есть записанные подходы. При переключении шаблона текущая незавершённая тренировка будет заменена. Продолжить?";

const COMPLETE_WORKOUT_CONFIRM_MESSAGE = "Сохранить тренировку в историю?";
const RESET_WORKOUT_CONFIRM_MESSAGE = "Удалить все добавленные подходы в текущей тренировке?";
const DELETE_HISTORY_WORKOUT_CONFIRM_MESSAGE = "Удалить эту тренировку из истории?";
const EMPTY_WORKOUT_COMPLETE_MESSAGE = "В тренировке пока нет подходов. Сначала добавьте хотя бы один подход.";
const COMPLETE_WORKOUT_SUCCESS_MESSAGE = "Тренировка сохранена в историю.";
const HISTORY_PAGE_SIZE = 10;

function getDefaultActiveCycleWorkoutsPerRotation(cycle = activeCycle) {
  const selectableTemplateCount = getActiveCycleTemplates(cycle).length;
  return Number.isInteger(selectableTemplateCount) && selectableTemplateCount > 0
    ? selectableTemplateCount
    : ACTIVE_CYCLE_WORKOUTS_PER_ROTATION;
}

function resolveStoredActiveCycleRotations(raw, workoutsPerRotation = getDefaultActiveCycleWorkoutsPerRotation(raw)) {
  if (ACTIVE_CYCLE_ALLOWED_ROTATION_COUNTS.includes(raw && raw.totalRotations)) {
    return raw.totalRotations;
  }

  const rawTotalTargetWorkouts =
    raw && Number.isInteger(raw.totalTargetWorkouts) && raw.totalTargetWorkouts > 0 ? raw.totalTargetWorkouts : null;
  const derivedRotations =
    rawTotalTargetWorkouts && rawTotalTargetWorkouts % workoutsPerRotation === 0
      ? rawTotalTargetWorkouts / workoutsPerRotation
      : null;

  return ACTIVE_CYCLE_ALLOWED_ROTATION_COUNTS.includes(derivedRotations)
    ? derivedRotations
    : ACTIVE_CYCLE_TOTAL_ROTATIONS;
}

function getSanitizedActiveCycleMetrics(raw, workoutsPerRotation = getDefaultActiveCycleWorkoutsPerRotation(raw)) {
  const normalizedWorkoutsPerRotation =
    Number.isInteger(workoutsPerRotation) && workoutsPerRotation > 0
      ? workoutsPerRotation
      : getDefaultActiveCycleWorkoutsPerRotation(raw);
  const totalRotations = resolveStoredActiveCycleRotations(raw, normalizedWorkoutsPerRotation);
  const totalTargetWorkouts = getActiveCycleTotalTargetWorkouts(totalRotations, normalizedWorkoutsPerRotation);

  return {
    totalRotations,
    workoutsPerRotation: normalizedWorkoutsPerRotation,
    totalTargetWorkouts,
    name: getActiveCycleName(totalRotations)
  };
}

const DEV_DEMO_COMPLETED_WORKOUT_COUNT = 20;
let userTrainingPrograms = [];
let additionalTrainingProgramsForTest = [];
let trainingPrograms = [];
let trainingProgramById = {};
let workoutTemplateById = {};
let trainingProgramIdByTemplateId = {};

function rebuildTrainingProgramsCatalog() {
  trainingPrograms = buildTrainingProgramsCatalog([...userTrainingPrograms, ...additionalTrainingProgramsForTest]);
  trainingProgramById = trainingPrograms.reduce((map, program) => {
    map[program.id] = program;
    return map;
  }, {});
  trainingProgramIdByTemplateId = {};
  workoutTemplateById = trainingPrograms.reduce((map, program) => {
    program.templates.forEach((template) => {
      if (!map[template.id]) {
        map[template.id] = template;
      }
      if (!trainingProgramIdByTemplateId[template.id]) {
        trainingProgramIdByTemplateId[template.id] = program.id;
      }
    });
    return map;
  }, {});
}

function loadUserTrainingProgramsFromStorage(storage = getStorage()) {
  userTrainingPrograms = readStoredUserTrainingPrograms(storage);
  rebuildTrainingProgramsCatalog();
  return userTrainingPrograms;
}

function setAdditionalTrainingProgramsForTest(programs = []) {
  additionalTrainingProgramsForTest = Array.isArray(programs) ? programs : [];
  rebuildTrainingProgramsCatalog();
  return trainingPrograms;
}

function resetAdditionalTrainingProgramsForTest() {
  additionalTrainingProgramsForTest = [];
  rebuildTrainingProgramsCatalog();
  return trainingPrograms;
}

rebuildTrainingProgramsCatalog();
const libraryFilterOptions = [
  { id: "all", label: "Все", muscleGroup: null },
  { id: "chest", label: "Грудь", muscleGroup: "chest" },
  { id: "biceps", label: "Бицепс", muscleGroup: "biceps" },
  { id: "triceps", label: "Трицепс", muscleGroup: "triceps" },
  { id: "back", label: "Спина", muscleGroup: "back" },
  { id: "shoulders", label: "Плечи", muscleGroup: "shoulders" },
  { id: "legs", label: "Ноги", muscleGroup: "legs" }
];

const librarySubgroupFilterOptions = {
  chest: [
    { id: "all", label: "Все акценты", subgroup: null },
    { id: "upper_chest", label: "Верх груди", subgroup: "upper_chest" },
    { id: "mid_chest", label: "Средняя грудь", subgroup: "mid_chest" },
    { id: "lower_chest", label: "Низ груди", subgroup: "lower_chest" }
  ],
  biceps: [
    { id: "all", label: "Все акценты", subgroup: null },
    { id: "biceps_mass", label: "Общая масса бицепса", subgroup: "biceps_mass" },
    { id: "brachialis_focus", label: "Брахиалис / плечелучевая", subgroup: "brachialis_focus" },
    { id: "biceps_lengthened", label: "Растянутая позиция", subgroup: "biceps_lengthened" },
    { id: "biceps_tension_peak", label: "Постоянное натяжение / пик", subgroup: "biceps_tension_peak" }
  ],
  triceps: [
    { id: "all", label: "Все акценты", subgroup: null },
    { id: "triceps_mass", label: "Общая масса трицепса", subgroup: "triceps_mass" },
    { id: "triceps_long_head", label: "Длинная головка трицепса", subgroup: "triceps_long_head" },
    { id: "triceps_lateral_medial", label: "Латеральная и медиальная головки", subgroup: "triceps_lateral_medial" },
    { id: "triceps_unilateral", label: "Односторонний акцент трицепса", subgroup: "triceps_unilateral" },
    { id: "triceps_medial_head", label: "Медиальная головка трицепса", subgroup: "triceps_medial_head" },
    { id: "triceps_finish", label: "Добивка трицепса", subgroup: "triceps_finish" }
  ],
  back: [
    { id: "all", label: "Все акценты", subgroup: null },
    { id: "lat_width", label: "Широчайшие", subgroup: "lat_width" },
    { id: "mid_back", label: "Средняя спина", subgroup: "mid_back" },
    { id: "spinal_erectors", label: "Разгибатели спины", subgroup: "spinal_erectors" }
  ],
  shoulders: [
    { id: "all", label: "Все акценты", subgroup: null },
    { id: "side_delt", label: "Средняя дельта", subgroup: "side_delt" },
    { id: "rear_delt", label: "Задняя дельта", subgroup: "rear_delt" },
    { id: "front_delt", label: "Передняя дельта", subgroup: "front_delt" },
    { id: "traps", label: "Трапеции", subgroup: "traps" }
  ],
  legs: [
    { id: "all", label: "Все акценты", subgroup: null },
    { id: "quads_glutes", label: "Квадрицепс / ягодицы", subgroup: "quads_glutes" },
    { id: "quads", label: "Квадрицепс", subgroup: "quads" },
    { id: "hamstrings_glutes", label: "Задняя поверхность бедра / ягодицы", subgroup: "hamstrings_glutes" },
    { id: "hamstrings", label: "Задняя поверхность бедра", subgroup: "hamstrings" },
    { id: "glutes", label: "Ягодицы", subgroup: "glutes" },
    { id: "adductors", label: "Приводящие мышцы бедра", subgroup: "adductors" },
    { id: "abductors", label: "Отводящие мышцы бедра / средняя ягодичная", subgroup: "abductors" },
    { id: "calves", label: "Икры", subgroup: "calves" },
    { id: "posterior_chain", label: "Задняя цепь", subgroup: "posterior_chain" }
  ]
};

const libraryExerciseOrderById = createLibraryExerciseOrderById(exerciseLibrary);

const techniqueLabels = {
  normal: "норм",
  unstable: "поплыла",
  bad: "плохо"
};

const warningMessages = {};

let memoryStorage;
let activeWorkoutTemplateId = DEFAULT_WORKOUT_TEMPLATE_ID;
let activeCycle = null;
let pendingActiveCycleRotations = ACTIVE_CYCLE_TOTAL_ROTATIONS;
let pendingActiveCycleProgramId = DEFAULT_TRAINING_PROGRAM_ID;
let isTodayCycleProgramPickerExpanded = false;
let workoutState = createEmptyWorkoutState(activeWorkoutTemplateId);
let activeExerciseId = null;
let modalExerciseId = activeExerciseId;
let replacingExerciseId = null;
let editingSetContext = null;
let activeLibraryFilterId = "all";
let activeLibrarySubgroupFilterId = "all";
let librarySearchQuery = "";
let libraryFeedbackMessage = "";
let libraryFeedbackType = "info";
let completedWorkouts = [];
let activeHistoryFilterId = "all";
let visibleHistoryCount = HISTORY_PAGE_SIZE;
let expandedHistoryWorkoutIds = new Set();
let isProgressWindowExpanded = false;
let isProgressStrengthDetailsExpanded = false;
let expandedProgressStrengthTemplateId = "";
let expandedProgressStrengthExerciseKey = "";
let activeProgressMonitorView = "cycle";
let activeProgressStrengthMetricId = "";
let expandedProgressStrengthMetricTemplateId = "";
let isProgressCurrentBlockExpanded = false;
let workoutActionFeedbackMessage = "";
let workoutActionFeedbackType = "info";
let devDemoFeedbackMessage = "";
let devDemoFeedbackType = "info";

function getActiveWorkoutTemplate() {
  return getCycleAwareTemplate(activeWorkoutTemplateId);
}

function getWorkoutStatusPresentation(status) {
  if (status === "draft") {
    return { label: "Черновик", className: "low" };
  }

  if (status === "planned") {
    return { label: "План", className: "low" };
  }

  return { label: "В процессе", className: "ok" };
}

function getActiveCycleWorkoutCreditDecisionLegacy(workout = workoutState, cycle = activeCycle, source = completedWorkouts) {
  if (!cycle) {
    return {
      hasCycle: false,
      cycleId: "",
      cycleName: "",
      templateId: "",
      templateName: "",
      isOffPlan: false,
      isTemplateClosed: false,
      countsForCycle: false,
      completedCount: 0,
      totalTargetWorkouts: ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS
    };
  }

  const templateId = getStringValue(workout && workout.id, activeWorkoutTemplateId);
  const templateName = getStringValue(workout && workout.name, "Тренировка");
  const progressItems = getActiveCycleTemplateProgressItems(cycle, source);
  const templateItem = progressItems.find((item) => item.templateId === templateId) || null;
  const nextTemplateItem = progressItems.find((item) => !item.isClosed) || null;
  const completedCount = progressItems.reduce((total, item) => total + item.completedCount, 0);
  const totalTargetWorkouts =
    Number.isInteger(cycle.totalTargetWorkouts) && cycle.totalTargetWorkouts > 0
      ? cycle.totalTargetWorkouts
      : ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS;
  const workoutsPerRotation =
    Number.isInteger(cycle.workoutsPerRotation) && cycle.workoutsPerRotation > 0
      ? cycle.workoutsPerRotation
      : ACTIVE_CYCLE_WORKOUTS_PER_ROTATION;
  const countsForCycle = Boolean(templateItem && !templateItem.isClosed);
  const creditedCycleWorkoutIndex = countsForCycle ? Math.min(completedCount + 1, totalTargetWorkouts) : null;
  const rotationNumber =
    Number.isInteger(creditedCycleWorkoutIndex) && creditedCycleWorkoutIndex > 0
      ? Math.floor((creditedCycleWorkoutIndex - 1) / workoutsPerRotation) + 1
      : null;
  const workoutNumberInRotation =
    Number.isInteger(creditedCycleWorkoutIndex) && creditedCycleWorkoutIndex > 0
      ? ((creditedCycleWorkoutIndex - 1) % workoutsPerRotation) + 1
      : null;

  return {
    hasCycle: true,
    cycleId: cycle.id,
    cycleName: getStringValue(cycle.name, ACTIVE_CYCLE_NAME),
    templateId,
    templateName,
    expectedCount: templateItem ? templateItem.expectedCount : getActiveCycleExpectedTemplateCount(cycle),
    rawCompletedCountForTemplate: templateItem ? templateItem.rawCompletedCount : 0,
    completedCountForTemplate: templateItem ? templateItem.completedCount : 0,
    completedCount,
    totalTargetWorkouts,
    nextTemplateId: nextTemplateItem ? nextTemplateItem.templateId : "",
    nextTemplateName: nextTemplateItem ? nextTemplateItem.templateName : "",
    isOffPlan: Boolean(nextTemplateItem && nextTemplateItem.templateId !== templateId),
    isTemplateClosed: Boolean(templateItem && templateItem.isClosed),
    countsForCycle,
    creditedCycleWorkoutIndex,
    rotationNumber,
    workoutNumberInRotation
  };
}

function getCompleteWorkoutConfirmMessage(workout = workoutState, cycle = activeCycle, source = completedWorkouts) {
  const decision = getActiveCycleWorkoutCreditDecision(workout, cycle, source);
  if (!decision.hasCycle) {
    return COMPLETE_WORKOUT_CONFIRM_MESSAGE;
  }

  if (decision.isTemplateClosed) {
    return "Этот шаблон уже закрыт в текущем цикле. Тренировка сохранится в историю, но не увеличит прогресс цикла. Продолжить?";
  }

  if (decision.isOffPlan) {
    return `Это не следующая тренировка по плану. Она сохранится в историю и будет засчитана в свой шаблон цикла, если он ещё не закрыт. Продолжить?\n\nПо плану: ${decision.nextTemplateName}\nВыбрано: ${decision.templateName}`;
  }

  return COMPLETE_WORKOUT_CONFIRM_MESSAGE;
}

function getActiveCycleProgressLegacy(cycle = activeCycle, source = completedWorkouts) {
  if (!cycle) {
    return null;
  }

  const totalTargetWorkouts =
    Number.isInteger(cycle.totalTargetWorkouts) && cycle.totalTargetWorkouts > 0
      ? cycle.totalTargetWorkouts
      : ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS;
  const workoutsPerRotation =
    Number.isInteger(cycle.workoutsPerRotation) && cycle.workoutsPerRotation > 0
      ? cycle.workoutsPerRotation
      : ACTIVE_CYCLE_WORKOUTS_PER_ROTATION;
  const totalRotations = getActiveCycleExpectedTemplateCount(cycle);
  const progressItems = getActiveCycleTemplateProgressItems(cycle, source);
  const rawCompletedCount = progressItems.reduce((total, item) => total + item.rawCompletedCount, 0);
  const completedCount = Math.min(
    progressItems.reduce((total, item) => total + item.completedCount, 0),
    totalTargetWorkouts
  );
  const nextTemplate = progressItems.find((item) => !item.isClosed) || null;
  const isCompleted = !nextTemplate;

  if (isCompleted) {
    return {
      cycleId: cycle.id,
      completedCount,
      rawCompletedCount,
      totalTargetWorkouts,
      workoutsPerRotation,
      totalRotations,
      nextTemplateId: "",
      nextTemplateName: "",
      isCompleted: true
    };
  }

  return {
    cycleId: cycle.id,
    completedCount,
    rawCompletedCount,
    totalTargetWorkouts,
    workoutsPerRotation,
    totalRotations,
    nextTemplateId: nextTemplate ? nextTemplate.templateId : "",
    nextTemplateName: nextTemplate ? nextTemplate.templateName : "",
    isCompleted: false
  };
}

function getActiveCycleWorkoutCreditDecision(workout = workoutState, cycle = activeCycle, source = completedWorkouts) {
  if (!cycle) {
    return {
      hasCycle: false,
      cycleId: "",
      cycleName: "",
      templateId: "",
      templateName: "",
      isOffPlan: false,
      isTemplateClosed: false,
      countsForCycle: false,
      completedCount: 0,
      totalTargetWorkouts: ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS
    };
  }

  const templateId = getStringValue(workout && workout.id, activeWorkoutTemplateId);
  const templateName = getStringValue(workout && workout.name, "Тренировка");
  const assignmentState = getActiveCycleSlotAssignmentState(cycle, source);
  const progressItems = getActiveCycleTemplateProgressItems(cycle, source);
  const templateItem = progressItems.find((item) => item.templateId === templateId) || null;
  const nextPlannedSlot = assignmentState.nextOpenSlot;
  const creditedSlot =
    assignmentState.plannedSlots.find(
      (slot) => slot.templateId === templateId && !assignmentState.occupiedSlotIndexes.has(slot.cycleWorkoutIndex)
    ) || null;
  const completedCount = Math.min(assignmentState.completedCount, assignmentState.totalTargetWorkouts);
  const countsForCycle = Boolean(creditedSlot);

  return {
    hasCycle: true,
    cycleId: cycle.id,
    cycleName: getStringValue(cycle.name, ACTIVE_CYCLE_NAME),
    templateId,
    templateName,
    expectedCount: templateItem ? templateItem.expectedCount : getActiveCycleExpectedTemplateCount(cycle),
    rawCompletedCountForTemplate: templateItem ? templateItem.rawCompletedCount : 0,
    completedCountForTemplate: templateItem ? templateItem.completedCount : 0,
    completedCount,
    totalTargetWorkouts: assignmentState.totalTargetWorkouts,
    nextTemplateId: nextPlannedSlot ? nextPlannedSlot.templateId : "",
    nextTemplateName: nextPlannedSlot ? nextPlannedSlot.templateName : "",
    isOffPlan: Boolean(creditedSlot && nextPlannedSlot && creditedSlot.cycleWorkoutIndex !== nextPlannedSlot.cycleWorkoutIndex),
    isTemplateClosed: Boolean(templateItem && templateItem.isClosed),
    countsForCycle,
    creditedCycleWorkoutIndex: creditedSlot ? creditedSlot.cycleWorkoutIndex : null,
    rotationNumber: creditedSlot ? creditedSlot.rotationNumber : null,
    workoutNumberInRotation: creditedSlot ? creditedSlot.workoutNumberInRotation : null
  };
}

function createEmptyProgressMuscleMap() {
  return PROGRESS_MUSCLE_GROUPS.reduce((map, muscle) => {
    map[muscle.key] = {
      key: muscle.key,
      label: muscle.label,
      actualSets: 0,
      plannedSets: 0,
      actualTouches: 0,
      plannedTouches: 0,
      lastCompletedAt: null,
      lastText: "нет данных"
    };
    return map;
  }, {});
}

function getProgressMuscleKey(value) {
  const normalizedValue = getStringValue(value, "");
  if (!normalizedValue || normalizedValue === "unknown") {
    return "";
  }

  return PROGRESS_MUSCLE_GROUPS.some((muscle) => muscle.key === normalizedValue) ? normalizedValue : "";
}

function getProgressMuscleKeyForExercise(exercise) {
  const directKey = getProgressMuscleKey(exercise && exercise.targetMuscle);
  if (directKey) {
    return directKey;
  }

  const selectedExerciseId = getStringValue(exercise && exercise.selectedExerciseId, "");
  const libraryExercise = selectedExerciseId ? getLibraryExerciseById(selectedExerciseId) : null;
  return getProgressMuscleKey(libraryExercise && libraryExercise.targetMuscle);
}

function getProgressMuscleKeyForTemplateExercise(exercise) {
  const selectedExerciseId = getStringValue(exercise && exercise.selectedExerciseId, "");
  const libraryExercise = selectedExerciseId ? getLibraryExerciseById(selectedExerciseId) : null;
  return getProgressMuscleKey(libraryExercise && libraryExercise.targetMuscle);
}

function calculateProgressPlannedRound(sourceTemplates = getActiveCycleTemplates()) {
  const muscleMap = createEmptyProgressMuscleMap();
  const templates = Array.isArray(sourceTemplates) ? sourceTemplates : [];

  templates.forEach((template) => {
    const templateTouchedMuscles = new Set();
    const exercises = template && Array.isArray(template.exercises) ? template.exercises : [];

    exercises.forEach((exercise) => {
      const muscleKey = getProgressMuscleKeyForTemplateExercise(exercise);
      const plannedSets = normalizePlannedSetsValue(exercise && exercise.plannedSets) || 0;
      if (!muscleKey || plannedSets <= 0 || !muscleMap[muscleKey]) {
        return;
      }

      muscleMap[muscleKey].plannedSets += plannedSets;
      templateTouchedMuscles.add(muscleKey);
    });

    templateTouchedMuscles.forEach((muscleKey) => {
      muscleMap[muscleKey].plannedTouches += 1;
    });
  });

  return muscleMap;
}

function calculateProgressTenDayMuscles(source = completedWorkouts, now = new Date()) {
  const muscleMap = calculateProgressPlannedRound();
  const workouts = Array.isArray(source) ? source : [];

  workouts.forEach((workout) => {
    const completedDate = getValidCompletedWorkoutDate(workout && workout.completedAt);
    if (!completedDate) {
      return;
    }

    const isInsideWindow = isDateInsideProgressWindow(completedDate, now);
    const touchedMusclesInWorkout = new Set();
    const exercises = workout && Array.isArray(workout.exercises) ? workout.exercises : [];

    exercises.forEach((exercise) => {
      const muscleKey = getProgressMuscleKeyForExercise(exercise);
      const sets = exercise && Array.isArray(exercise.sets) ? exercise.sets : [];
      if (!muscleKey || !muscleMap[muscleKey] || sets.length === 0) {
        return;
      }

      if (isInsideWindow) {
        muscleMap[muscleKey].actualSets += sets.length;
        touchedMusclesInWorkout.add(muscleKey);
      }

      const previousDate = muscleMap[muscleKey].lastCompletedAt
        ? getValidCompletedWorkoutDate(muscleMap[muscleKey].lastCompletedAt)
        : null;
      if (!previousDate || completedDate.getTime() > previousDate.getTime()) {
        muscleMap[muscleKey].lastCompletedAt = workout.completedAt;
      }
    });

    touchedMusclesInWorkout.forEach((muscleKey) => {
      muscleMap[muscleKey].actualTouches += 1;
    });
  });

  return PROGRESS_MUSCLE_GROUPS.map((muscle) => ({
    ...muscleMap[muscle.key],
    lastText: formatProgressLastText(muscleMap[muscle.key].lastCompletedAt, now),
    daysSinceLastTouch: muscleMap[muscle.key].lastCompletedAt
      ? getCalendarDayDiff(now, getValidCompletedWorkoutDate(muscleMap[muscle.key].lastCompletedAt))
      : null
  }));
}

function getProgressMuscleDetailText(muscle) {
  return `${muscle.label} — последнее касание ${muscle.lastText}`;
}

function calculateProgressCycleExecution(cycle = activeCycle, source = completedWorkouts) {
  if (!cycle) {
    return {
      hasCycle: false,
      items: []
    };
  }

  const items = getActiveCycleTemplateProgressItems(cycle, source).map((template) => ({
    templateId: template.templateId,
    templateName: template.templateName,
    completedCount: template.completedCount,
    expectedCount: template.expectedCount
  }));

  return {
    hasCycle: true,
    items
  };
}

function getProgressCurrentBlockWorkoutCount(cycle = activeCycle) {
  const activeCycleTemplateCount = getActiveCycleTemplateOrder(cycle).length;
  if (Number.isInteger(activeCycleTemplateCount) && activeCycleTemplateCount > 0) {
    return activeCycleTemplateCount;
  }

  const currentProgramTemplateCount = getTrainingProgramWorkoutsPerRotation(getCurrentWorkoutProgramId(cycle));
  if (Number.isInteger(currentProgramTemplateCount) && currentProgramTemplateCount > 0) {
    return currentProgramTemplateCount;
  }

  return getTrainingProgramWorkoutsPerRotation(DEFAULT_TRAINING_PROGRAM_ID);
}

function calculateProgressCurrentBlockExecution(cycle = activeCycle, source = completedWorkouts) {
  const fallbackTotalCount = getProgressCurrentBlockWorkoutCount(cycle);
  if (!cycle) {
    return {
      hasCycle: false,
      isCompleted: false,
      title: "Текущий блок",
      badgeText: `0 / ${fallbackTotalCount}`,
      noteText: "Начните активный цикл, чтобы видеть выполнение текущего блока.",
      completedCount: 0,
      totalCount: fallbackTotalCount,
      blockNumber: 1,
      totalBlocks: 0,
      nextTemplateName: "—",
      items: []
    };
  }

  const assignmentState = getActiveCycleSlotAssignmentState(cycle, source);
  const progress = getActiveCycleProgress(cycle, source);
  const plannedSlots = Array.isArray(assignmentState.plannedSlots) ? assignmentState.plannedSlots : [];
  const totalBlocks = getActiveCycleExpectedTemplateCount(cycle);
  const nextOpenSlot = assignmentState.nextOpenSlot;
  const isCompleted = Boolean(progress && progress.isCompleted);
  const lastSlot = plannedSlots.length > 0 ? plannedSlots[plannedSlots.length - 1] : null;
  const currentRotationNumber = isCompleted
    ? Number.isInteger(lastSlot && lastSlot.rotationNumber)
      ? lastSlot.rotationNumber
      : totalBlocks
    : Number.isInteger(nextOpenSlot && nextOpenSlot.rotationNumber)
      ? nextOpenSlot.rotationNumber
      : 1;

  const blockSlots = plannedSlots.filter((slot) => slot.rotationNumber === currentRotationNumber);
  const items = blockSlots.map((slot) => {
    const isDone = assignmentState.occupiedSlotIndexes.has(slot.cycleWorkoutIndex);
    return {
      templateId: slot.templateId,
      templateName: slot.templateName,
      cycleWorkoutIndex: slot.cycleWorkoutIndex,
      workoutNumberInBlock: slot.workoutNumberInRotation,
      completedCount: isDone ? 1 : 0,
      expectedCount: 1,
      isDone,
      isNext: Boolean(nextOpenSlot && nextOpenSlot.cycleWorkoutIndex === slot.cycleWorkoutIndex)
    };
  });
  const completedCount = items.reduce((total, item) => total + item.completedCount, 0);
  const totalCount = items.length || fallbackTotalCount;

  return {
    hasCycle: true,
    isCompleted,
    title: totalBlocks > 0 ? `Блок ${currentRotationNumber} из ${totalBlocks}` : "Текущий блок",
    badgeText: `${completedCount} / ${totalCount}`,
    noteText: "Показывается строго текущий блок без смешивания с прошлым блоком.",
    completedCount,
    totalCount,
    blockNumber: currentRotationNumber,
    totalBlocks,
    nextTemplateName: isCompleted ? "Цикл завершён" : getStringValue(nextOpenSlot && nextOpenSlot.templateName, "Тренировка"),
    items
  };
}

function resetProgressStrengthMetricQuickDetailState() {
  expandedProgressStrengthMetricTemplateId = "";
}

function getProgressStrengthMetricDetailGroups(overview, exercises) {
  const sourceItems =
    overview && overview.strengthProgress && Array.isArray(overview.strengthProgress.items) ? overview.strengthProgress.items : [];
  const groups = [];
  const groupsByTemplateId = new Map();
  const orderedTemplateIds = new Set();

  sourceItems.forEach((template, index) => {
    const templateId = getStringValue(template && template.templateId, "");
    if (!templateId || groupsByTemplateId.has(templateId)) {
      return;
    }

    groupsByTemplateId.set(templateId, {
      templateId,
      templateName: getStringValue(template && template.templateName, "Тренировка"),
      cycleOrderIndex: Number.isInteger(template && template.orderIndex) ? template.orderIndex : index,
      firstEncounterIndex: Number.MAX_SAFE_INTEGER,
      exercises: []
    });
    orderedTemplateIds.add(templateId);
  });

  (Array.isArray(exercises) ? exercises : []).forEach((exercise, index) => {
    const templateId = getStringValue(exercise && exercise.templateId, "");
    if (!templateId) {
      return;
    }

    if (!groupsByTemplateId.has(templateId)) {
      groupsByTemplateId.set(templateId, {
        templateId,
        templateName: getStringValue(exercise && exercise.templateName, "Тренировка"),
        cycleOrderIndex: Number.MAX_SAFE_INTEGER,
        firstEncounterIndex: index,
        exercises: []
      });
    }

    const group = groupsByTemplateId.get(templateId);
    if (group.firstEncounterIndex === Number.MAX_SAFE_INTEGER) {
      group.firstEncounterIndex = index;
    }
    group.exercises.push(exercise);
  });

  groupsByTemplateId.forEach((group, templateId) => {
    if (!group.exercises.length) {
      return;
    }

    if (!orderedTemplateIds.has(templateId)) {
      group.firstEncounterIndex = Number.isFinite(group.firstEncounterIndex) ? group.firstEncounterIndex : Number.MAX_SAFE_INTEGER;
    }

    groups.push(group);
  });

  return groups.sort((left, right) => {
    if (left.cycleOrderIndex !== right.cycleOrderIndex) {
      return left.cycleOrderIndex - right.cycleOrderIndex;
    }

    return left.firstEncounterIndex - right.firstEncounterIndex;
  });
}

function getProgressMonitorStrengthSummaryOptions() {
  return {};
}

function getProgressStrengthArchiveTemplates(overview) {
  const sourceItems = overview && overview.strengthProgress && Array.isArray(overview.strengthProgress.items)
    ? overview.strengthProgress.items
    : [];
  const options = getProgressMonitorStrengthSummaryOptions(overview);
  const allowedTemplateIds = Array.isArray(options.allowedTemplateIds)
    ? new Set(options.allowedTemplateIds.map((templateId) => getStringValue(templateId, "")).filter(Boolean))
    : null;

  return sourceItems
    .filter((template) => {
      return !allowedTemplateIds || allowedTemplateIds.has(getStringValue(template.templateId, ""));
    })
    .map((template) => {
      return {
        ...template,
        exercises: Array.isArray(template.exercises) ? template.exercises : []
      };
    });
}

function scrollToProgressStrengthMetricDetails() {
  const scrollToDetails = () => {
    scrollElementIntoView("#progress-strength-metric-details");
  };

  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(() => {
      requestAnimationFrame(scrollToDetails);
    });
  } else {
    scrollToDetails();
  }
}

function calculateProgressMuscleControl(muscles, source = completedWorkouts) {
  const workouts = Array.isArray(source) ? source : [];
  if (workouts.length === 0) {
    return {
      status: "insufficient",
      title: "Недостаточно истории для контроля",
      items: []
    };
  }

  const items = muscles
    .filter((muscle) => {
      return (
        Number.isInteger(muscle.daysSinceLastTouch) &&
        muscle.daysSinceLastTouch >= PROGRESS_MUSCLE_ATTENTION_DAYS
      );
    })
    .map((muscle) => ({
      key: muscle.key,
      label: muscle.label,
      daysSinceLastTouch: muscle.daysSinceLastTouch,
      text: `${muscle.label} — последнее касание ${muscle.lastText}`
    }));

  if (items.length === 0) {
    return {
      status: "ok",
      title: "Покрытие по плану",
      items: []
    };
  }

  return {
    status: "attention",
    title: "Требует внимания:",
    items
  };
}

function getStrengthProgressCategoryLabel(categoryId) {
  return STRENGTH_PROGRESS_CATEGORY_LABELS[categoryId] || STRENGTH_PROGRESS_CATEGORY_LABELS.no_clear_progress;
}

function isStrengthProgressAnalysisBetter(leftAnalysis, rightAnalysis) {
  if (!leftAnalysis || !rightAnalysis) {
    return false;
  }

  if (leftAnalysis.anchorWeight !== rightAnalysis.anchorWeight) {
    return leftAnalysis.anchorWeight > rightAnalysis.anchorWeight;
  }

  return leftAnalysis.repSum > rightAnalysis.repSum;
}

function getLatestComparableStrengthProgressEntry(analytics) {
  const establishedEntries = Array.isArray(analytics && analytics.establishedEntries) ? analytics.establishedEntries : [];
  const sourceEntries = establishedEntries.length > 0
    ? establishedEntries
    : Array.isArray(analytics && analytics.comparableEntries)
      ? analytics.comparableEntries
      : [];
  if (!sourceEntries.length) {
    return null;
  }

  return [...sourceEntries].sort((left, right) => right.timestamp - left.timestamp)[0] || null;
}

function getStrengthProgressWeightIncreaseWord(count) {
  const normalizedCount = Number.isInteger(count) && count > 0 ? count : 0;
  const lastTwo = normalizedCount % 100;
  const lastOne = normalizedCount % 10;

  if (lastTwo >= 11 && lastTwo <= 14) {
    return "повышений";
  }

  if (lastOne === 1) {
    return "повышение";
  }

  if (lastOne >= 2 && lastOne <= 4) {
    return "повышения";
  }

  return "повышений";
}

function getStrengthProgressEstablishedWeightChain(analytics) {
  const establishedEntries = Array.isArray(analytics && analytics.establishedEntries) ? analytics.establishedEntries : [];
  const sourceEntries = establishedEntries.length > 0
    ? establishedEntries
    : Array.isArray(analytics && analytics.comparableEntries)
      ? analytics.comparableEntries
      : [];
  if (!sourceEntries.length) {
    return [];
  }

  const sortedEntries = [...sourceEntries].sort((left, right) => left.timestamp - right.timestamp);
  const weights = [];

  sortedEntries.forEach((entry) => {
    const weight = toNumber(entry && entry.analysis && entry.analysis.anchorWeight);
    if (weight === null || weight <= 0) {
      return;
    }

    if (!weights.length || weight > weights[weights.length - 1]) {
      weights.push(weight);
    }
  });

  return weights;
}

function getStrengthProgressWeightChainText(weights) {
  const normalizedWeights = Array.isArray(weights) ? weights.filter((weight) => toNumber(weight) !== null) : [];
  if (normalizedWeights.length < 2) {
    return "";
  }

  const increaseCount = normalizedWeights.length - 1;
  const sequenceText = normalizedWeights.map((weight) => formatWeight(weight)).join(" → ");
  return `${increaseCount} ${getStrengthProgressWeightIncreaseWord(increaseCount)} · ${sequenceText} кг`;
}

function getVisibleStrengthProgressSummaryItems(summaryItems) {
  const sourceItems = Array.isArray(summaryItems) ? summaryItems : [];
  const itemsByCategoryId = sourceItems.reduce((map, item) => {
    const categoryId = getStringValue(item && item.categoryId, "");
    if (categoryId) {
      map[categoryId] = item;
    }
    return map;
  }, {});

  return STRENGTH_PROGRESS_SUMMARY_DISPLAY_ORDER.map((categoryId) => {
    const item = itemsByCategoryId[categoryId];
    if (!item || !(item.count > 0)) {
      return null;
    }

    return item;
  }).filter(Boolean);
}

function hasStrengthProgressFailedHeavierAttempt(analytics) {
  const previousEntry = analytics && analytics.previousEntry;
  const latestFailedAttemptEntry = analytics && analytics.latestFailedAttemptEntry;
  return Boolean(
    previousEntry &&
      latestFailedAttemptEntry &&
      previousEntry === latestFailedAttemptEntry
  );
}

function getStrengthProgressFailedAttemptText(analytics, categoryId) {
  if (categoryId === "failed_weight_attempt" || !hasStrengthProgressFailedHeavierAttempt(analytics)) {
    return "";
  }

  const failedWeight = toNumber(
    analytics &&
      analytics.latestFailedAttemptEntry &&
      analytics.latestFailedAttemptEntry.analysis &&
      analytics.latestFailedAttemptEntry.analysis.anchorWeight
  );
  if (failedWeight !== null && failedWeight > 0) {
    return `${formatWeight(failedWeight)} кг не закрепились`;
  }

  return "повышение веса не закрепилось";
}

function hasStrengthProgressNoNewProgress(analytics, categoryId = "") {
  if (categoryId !== "weight_up" && categoryId !== "reps_up") {
    return false;
  }

  const latestComparableEntry = getLatestComparableStrengthProgressEntry(analytics);
  if (!latestComparableEntry) {
    return false;
  }

  const establishedEntries = Array.isArray(analytics && analytics.establishedEntries) ? analytics.establishedEntries : [];
  const sourceEntries = establishedEntries.length > 0
    ? establishedEntries
    : Array.isArray(analytics && analytics.comparableEntries)
      ? analytics.comparableEntries
      : [];
  const previousComparableEntries = sourceEntries.filter((entry) => entry !== latestComparableEntry);
  if (!previousComparableEntries.length) {
    return false;
  }

  const bestBeforeLatest = [...previousComparableEntries].sort(compareWorkingProfileEntries)[0] || null;
  if (!bestBeforeLatest || !bestBeforeLatest.analysis || !latestComparableEntry.analysis) {
    return false;
  }

  return !isStrengthProgressAnalysisBetter(latestComparableEntry.analysis, bestBeforeLatest.analysis);
}

function hasComparableStrengthProgressBaseline(analytics) {
  const comparableEntries = Array.isArray(analytics && analytics.comparableEntries) ? analytics.comparableEntries : [];
  return comparableEntries.length >= 2;
}

function getStrengthProgressWeightText(analytics, categoryId = "") {
  if (!hasComparableStrengthProgressBaseline(analytics)) {
    return "Прогресс веса: недостаточно данных";
  }

  if (hasStrengthProgressFailedHeavierAttempt(analytics) && categoryId === "failed_weight_attempt") {
    return "Прогресс веса: попытка повышения веса не закрепилась";
  }

  const deltaWeight = analytics.bestEntry.analysis.anchorWeight - analytics.startEntry.analysis.anchorWeight;
  if (deltaWeight > 0) {
    const weightChainText = getStrengthProgressWeightChainText(getStrengthProgressEstablishedWeightChain(analytics));
    return weightChainText
      ? `Прогресс веса: ${weightChainText}`
      : `Прогресс веса: +${formatWeight(deltaWeight)} кг`;
  }

  return "Прогресс веса: без роста веса";
}

function getStrengthProgressRepsText(analytics) {
  if (!hasComparableStrengthProgressBaseline(analytics)) {
    return "Прогресс по повторам: недостаточно данных";
  }

  const startEntry = analytics.startEntry;
  const bestEntry = analytics.bestEntry;
  if (
    bestEntry.analysis.anchorWeight === startEntry.analysis.anchorWeight &&
    bestEntry.analysis.repSum > startEntry.analysis.repSum
  ) {
    return `Прогресс по повторам: +${bestEntry.analysis.repSum - startEntry.analysis.repSum} повторов при том же весе`;
  }

  if (bestEntry.analysis.anchorWeight > startEntry.analysis.anchorWeight) {
    return "Прогресс по повторам: без отдельного роста повторов";
  }

  return "Прогресс по повторам: без роста повторов";
}

function getStrengthProgressCategoryId(analytics) {
  if (!hasComparableStrengthProgressBaseline(analytics)) {
    return "insufficient_data";
  }

  const startEntry = analytics.startEntry;
  const bestEntry = analytics.bestEntry;
  if (bestEntry.analysis.anchorWeight > startEntry.analysis.anchorWeight) {
    return "weight_up";
  }

  if (
    bestEntry.analysis.anchorWeight === startEntry.analysis.anchorWeight &&
    bestEntry.analysis.repSum > startEntry.analysis.repSum
  ) {
    return "reps_up";
  }

  if (hasStrengthProgressFailedHeavierAttempt(analytics)) {
    return "failed_weight_attempt";
  }

  if (!Array.isArray(analytics.comparableEntries) || analytics.comparableEntries.length < 2) {
    return "insufficient_data";
  }

  return "no_clear_progress";
}

function getStrengthProgressExerciseItem(exercise, template, cycle = activeCycle, source = completedWorkouts, orderIndex = 0) {
  const context = createExerciseReferenceContext(exercise, {
    cycle,
    templateId: getStringValue(template && template.id, getStringValue(template && template.templateId, "")),
    templateName: getStringValue(template && template.name, getStringValue(template && template.templateName, "Тренировка"))
  });
  const analytics = getExerciseReferenceAnalytics(context, cycle, source);
  const categoryId = getStrengthProgressCategoryId(analytics);
  const hasNoNewProgress = hasStrengthProgressNoNewProgress(analytics, categoryId);

  return {
    slotId: getStringValue(context && context.slotId, ""),
    selectedExerciseId: getStringValue(context && context.selectedExerciseId, ""),
    exerciseName: getStringValue(context && context.exerciseName, "Упражнение"),
    orderIndex,
    categoryId,
    categoryLabel: getStrengthProgressCategoryLabel(categoryId),
    startText: analytics.startText,
    previousText: analytics.previousText,
    bestText: analytics.bestText,
    weightProgressText: getStrengthProgressWeightText(analytics, categoryId),
    failedAttemptText: getStrengthProgressFailedAttemptText(analytics, categoryId),
    repsProgressText: getStrengthProgressRepsText(analytics),
    taskText: analytics.taskText,
    hasNoNewProgress
  };
}

function calculateProgressStrengthOverview(cycle = activeCycle, source = completedWorkouts) {
  if (!cycle) {
    return {
      hasCycle: false,
      items: []
    };
  }

  const items = getActiveCycleTemplateOrder(cycle).map((templateItem) => {
    const template = getCycleAwareTemplate(templateItem.templateId, cycle);
    const exercises = Array.isArray(template && template.exercises)
      ? template.exercises.map((exercise, index) => getStrengthProgressExerciseItem(exercise, template, cycle, source, index))
      : [];
    const summaryCounts = STRENGTH_PROGRESS_CATEGORY_ORDER.reduce((map, categoryId) => {
      map[categoryId] = 0;
      return map;
    }, {});

    exercises.forEach((exercise) => {
      summaryCounts[exercise.categoryId] += 1;
    });

    return {
      templateId: templateItem.templateId,
      templateName: templateItem.templateName,
      orderIndex: templateItem.orderIndex,
      summaryItems: STRENGTH_PROGRESS_CATEGORY_ORDER.map((categoryId) => ({
        categoryId,
        label: getStrengthProgressCategoryLabel(categoryId),
        count: summaryCounts[categoryId]
      })),
      exercises
    };
  });

  return {
    hasCycle: true,
    items
  };
}

function calculateProgressOverview(options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const source = Array.isArray(options.completedWorkouts) ? options.completedWorkouts : completedWorkouts;
  const cycle = Object.prototype.hasOwnProperty.call(options, "activeCycle") ? options.activeCycle : activeCycle;
  const muscles = calculateProgressTenDayMuscles(source, now);

  return {
    cycle: getProgressCycleSummary(cycle, source),
    cycleExecution: calculateProgressCycleExecution(cycle, source),
    currentBlock: calculateProgressCurrentBlockExecution(cycle, source),
    strengthProgress: calculateProgressStrengthOverview(cycle, source),
    muscleControl: calculateProgressMuscleControl(muscles, source),
    muscles
  };
}

function getTemplateReplacementState(
  templateId = activeWorkoutTemplateId,
  cycle = activeCycle,
  source = completedWorkouts
) {
  if (!cycle) {
    return { canReplace: true, reason: "no_cycle", message: "" };
  }

  if (getCompletedWorkoutCountForCycleTemplate(cycle.id, templateId, source) > 0) {
    return {
      canReplace: false,
      reason: "template_completed",
      message: "Состав этой тренировки зафиксирован в текущем цикле."
    };
  }

  return { canReplace: true, reason: "allowed", message: "" };
}

function getExerciseReplacementState(
  exercise,
  templateId = activeWorkoutTemplateId,
  cycle = activeCycle,
  source = completedWorkouts
) {
  if (!exercise || !isSlotExercise(exercise)) {
    return { canReplace: false, reason: "not_slot", message: "" };
  }

  if (!cycle) {
    return { canReplace: true, reason: "no_cycle", message: "" };
  }

  const templateState = getTemplateReplacementState(templateId, cycle, source);
  if (!templateState.canReplace) {
    return templateState;
  }

  if (Array.isArray(exercise.sets) && exercise.sets.length > 0) {
    return {
      canReplace: false,
      reason: "exercise_has_sets",
      message: "Замена недоступна после добавления подходов в этом упражнении."
    };
  }

  return { canReplace: true, reason: "allowed", message: "" };
}

function getResetActiveCycleConfirmMessage(cycle = activeCycle, source = completedWorkouts) {
  const completedCount = cycle ? getCompletedWorkoutCountForCycle(cycle.id, source) : 0;
  return `Сбросить активный цикл?\n\nБудут удалены:\n- активный цикл;\n- текущая незавершённая тренировка;\n- завершённые тренировки этого цикла: ${completedCount}.\n\nБиблиотека упражнений и шаблоны тренировок не изменятся.`;
}

function shouldResetActiveCycle(cycle = activeCycle, source = completedWorkouts) {
  if (!cycle) {
    return false;
  }

  if (typeof window === "undefined" || typeof window.confirm !== "function") {
    return true;
  }

  return window.confirm(getResetActiveCycleConfirmMessage(cycle, source));
}

function getTabButtonTargetForScreen(target) {
  if (target === "history" || target === "library") {
    return "menu";
  }

  return target;
}

function syncTopbarHero(target) {
  if (typeof document === "undefined") {
    return false;
  }

  const topbar = document.querySelector(".topbar");
  const heroImage = document.querySelector("#topbar-hero-image");
  if (!topbar || !heroImage) {
    return false;
  }

  const screen = TOPBAR_HERO_SCREEN_BY_TAB[target] || "menu";
  const imagePath = TOPBAR_HERO_IMAGE_BY_SCREEN[screen] || TOPBAR_HERO_IMAGE_BY_SCREEN.menu;
  topbar.setAttribute("data-hero-screen", screen);
  if (heroImage.getAttribute("src") !== imagePath) {
    heroImage.setAttribute("src", imagePath);
  }

  return true;
}

function activateTabByTarget(target) {
  const tabButtons = Array.from(document.querySelectorAll("[data-tab-target]"));
  const tabScreens = Array.from(document.querySelectorAll("[data-tab]"));
  const pageTitle = document.querySelector("#page-title");
  const nextScreen = tabScreens.find((screen) => screen.getAttribute("data-tab") === target);
  if (!nextScreen) {
    return false;
  }

  const tabButtonTarget = getTabButtonTargetForScreen(target);
  const nextButton = tabButtons.find((button) => button.getAttribute("data-tab-target") === tabButtonTarget);
  if (!nextButton) {
    return false;
  }

  tabButtons.forEach((item) => {
    item.classList.toggle("is-active", item === nextButton);
  });

  tabScreens.forEach((screen) => {
    screen.classList.toggle("is-active", screen === nextScreen);
  });

  const tabTitle = nextScreen.getAttribute("data-title") || nextButton.getAttribute("data-title");
  if (pageTitle && tabTitle) {
    pageTitle.textContent = tabTitle;
  }

  syncTopbarHero(target);
  syncGlobalScrollTopButtonVisibility();
  return true;
}

function createTodayCycleGaugeSvg(totalTargetWorkouts, completedCount, workoutsPerRotation) {
  var SVG_NS = "http://www.w3.org/2000/svg";
  var safeTotalTargetWorkouts =
    Number.isInteger(totalTargetWorkouts) && totalTargetWorkouts > 0
      ? totalTargetWorkouts
      : ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS;
  var safeCompletedCount =
    Number.isInteger(completedCount) && completedCount >= 0
      ? Math.min(completedCount, safeTotalTargetWorkouts)
      : 0;
  var safeWorkoutsPerRotation =
    Number.isInteger(workoutsPerRotation) && workoutsPerRotation > 0
      ? workoutsPerRotation
      : ACTIVE_CYCLE_WORKOUTS_PER_ROTATION;
  var pct = safeTotalTargetWorkouts > 0 ? safeCompletedCount / safeTotalTargetWorkouts : 0;
  pct = Math.min(Math.max(pct, 0), 1);
  var radius = 85;
  var circum = Math.PI * radius;
  var dashOffset = circum - circum * pct;

  var svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "-100 -105 200 110");
  svg.style.width = "100%";
  svg.style.display = "block";
  svg.style.overflow = "visible";

  var glowBase = document.createElementNS(SVG_NS, "line");
  glowBase.setAttribute("x1", "-95");
  glowBase.setAttribute("y1", "2");
  glowBase.setAttribute("x2", "95");
  glowBase.setAttribute("y2", "2");
  glowBase.setAttribute("stroke", "rgba(212, 175, 55, 0.4)");
  glowBase.setAttribute("stroke-width", "4");
  glowBase.setAttribute("filter", "blur(4px)");
  svg.appendChild(glowBase);

  var bgTrack = document.createElementNS(SVG_NS, "path");
  bgTrack.setAttribute("d", "M -85 0 A 85 85 0 0 1 85 0");
  bgTrack.setAttribute("fill", "none");
  bgTrack.setAttribute("stroke", "#262628");
  bgTrack.setAttribute("stroke-width", "12");
  svg.appendChild(bgTrack);

  var fgTrack = document.createElementNS(SVG_NS, "path");
  fgTrack.setAttribute("d", "M -85 0 A 85 85 0 0 1 85 0");
  fgTrack.setAttribute("fill", "none");
  fgTrack.setAttribute("stroke", "#d4af37");
  fgTrack.setAttribute("stroke-width", "12");
  fgTrack.setAttribute("stroke-dasharray", String(circum));
  fgTrack.setAttribute("stroke-dashoffset", String(dashOffset));
  fgTrack.style.transition = "stroke-dashoffset 0.4s ease-out";
  svg.appendChild(fgTrack);

  for (var i = 0; i <= safeTotalTargetWorkouts; i++) {
    var angle = Math.PI - (i / safeTotalTargetWorkouts) * Math.PI;
    var isRotationEnd = i > 0 && i % safeWorkoutsPerRotation === 0;
    var innerR = isRotationEnd ? 60 : 67;
    var outerR = 75;
    var strokeW = isRotationEnd ? "4" : "2.5";
    var color = isRotationEnd ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.55)";
    var x1 = Math.cos(angle) * outerR;
    var y1 = -Math.sin(angle) * outerR;
    var x2 = Math.cos(angle) * innerR;
    var y2 = -Math.sin(angle) * innerR;
    var tick = document.createElementNS(SVG_NS, "line");
    tick.setAttribute("x1", String(x1));
    tick.setAttribute("y1", String(y1));
    tick.setAttribute("x2", String(x2));
    tick.setAttribute("y2", String(y2));
    tick.setAttribute("stroke", color);
    tick.setAttribute("stroke-width", strokeW);
    svg.appendChild(tick);
  }

  var centerDiv = document.createElement("div");
  centerDiv.className = "today-cycle-visual-gauge-center";
  centerDiv.innerHTML =
    '<div class="today-cycle-visual-gauge-fraction">' +
    '<span class="today-cycle-visual-gauge-current">' +
    safeCompletedCount +
    "</span>" +
    '<span class="today-cycle-visual-gauge-total"> / ' +
    safeTotalTargetWorkouts +
    "</span>" +
    "</div>" +
    '<div class="today-cycle-visual-gauge-label">тренировок</div>';

  return { svg: svg, centerDiv: centerDiv };
}

function renderTodayCycleCard() {
  const headingEl = document.querySelector("#today-cycle-heading");
  const statusEl = document.querySelector("#today-cycle-status");
  const titleEl = document.querySelector("#today-cycle-title");
  const programNameEl = document.querySelector("#today-cycle-program-name");
  const primaryEl = document.querySelector("#today-cycle-primary");
  const secondaryEl = document.querySelector("#today-cycle-secondary");
  const tertiaryEl = document.querySelector("#today-cycle-tertiary");
  const programPicker = document.querySelector("#today-cycle-program-picker");
  const programToggleButton = document.querySelector("#today-cycle-program-toggle-btn");
  const programCurrentEl = document.querySelector("#today-cycle-program-current");
  const programOptionsEl = document.querySelector("#today-cycle-program-options");
  const cycleLengthPicker = document.querySelector("#today-cycle-length-picker");
  const cycleLengthLabel = document.querySelector("#today-cycle-length-label");
  const cycleLength6Button = document.querySelector("#today-cycle-length-6-btn");
  const cycleLength7Button = document.querySelector("#today-cycle-length-7-btn");
  const cycleLength8Button = document.querySelector("#today-cycle-length-8-btn");
  const startButton = document.querySelector("#today-cycle-start-btn");
  const openNextButton = document.querySelector("#today-cycle-open-next-btn");
  const resetButton = document.querySelector("#today-cycle-reset-btn");
  const visualBlock = document.querySelector("#today-cycle-visual");
  const gaugeContainer = document.querySelector("#today-cycle-gauge-container");
  const visualProgramNameEl = document.querySelector("#today-cycle-visual-program-name");
  const visualMetaEl = document.querySelector("#today-cycle-visual-meta");
  const visualCompletedEl = document.querySelector("#today-cycle-visual-completed");
  const visualPlanned = document.querySelector("#today-cycle-visual-planned");
  const visualPlannedLabel = document.querySelector("#today-cycle-visual-planned-label");
  const visualPlannedName = document.querySelector("#today-cycle-visual-planned-name");

  if (
    !headingEl ||
    !statusEl ||
    !titleEl ||
    !programNameEl ||
    !primaryEl ||
    !secondaryEl ||
    !tertiaryEl ||
    !programPicker ||
    !programToggleButton ||
    !programCurrentEl ||
    !programOptionsEl ||
    !cycleLengthPicker ||
    !cycleLengthLabel ||
    !cycleLength6Button ||
    !cycleLength7Button ||
    !cycleLength8Button ||
    !startButton ||
    !openNextButton ||
    !resetButton
  ) {
    return;
  }

  const cycleCardView = getTodayCycleCardViewModel({
    cycle: activeCycle,
    pendingRotations: pendingActiveCycleRotations,
    pendingProgramId: getPendingTrainingProgramId(),
    availablePrograms: getTrainingPrograms(),
    isProgramPickerExpanded: isTodayCycleProgramPickerExpanded,
    source: completedWorkouts
  });
  const cycleLengthButtons = [
    { rotations: 6, element: cycleLength6Button },
    { rotations: 7, element: cycleLength7Button },
    { rotations: 8, element: cycleLength8Button }
  ];

  cycleLengthButtons.forEach(({ rotations, element }) => {
    const state = cycleCardView.cycleLengthButtons.find((button) => button.rotations === rotations);
    const isActive = Boolean(state && state.isActive);
    element.classList.toggle("is-active", isActive);
    element.setAttribute("aria-pressed", isActive ? "true" : "false");
  });

  programCurrentEl.textContent = cycleCardView.pendingProgramName;
  programToggleButton.setAttribute("aria-expanded", cycleCardView.programPickerExpanded ? "true" : "false");
  programToggleButton.classList.toggle("is-expanded", cycleCardView.programPickerExpanded);
  programOptionsEl.hidden = !cycleCardView.programPickerExpanded;
  programOptionsEl.classList.toggle("is-open", cycleCardView.programPickerExpanded);
  programOptionsEl.innerHTML = cycleCardView.programOptions
    .map((program) => {
      const activeClass = program.isActive ? " is-active-program" : "";
      return `
        <button
          class="secondary-action-btn today-cycle-program-option${activeClass}"
          data-select-program-id="${escapeAttr(program.id)}"
          type="button"
          aria-pressed="${program.isActive ? "true" : "false"}"
        >
          <span class="today-cycle-program-option-name">${escapeHtml(program.name)}</span>
        </button>
      `;
    })
    .join("");

  programPicker.hidden = !cycleCardView.showProgramPicker;
  cycleLengthPicker.hidden = !cycleCardView.showCycleLengthPicker;
  cycleLengthLabel.hidden = !cycleCardView.showCycleLengthPicker;
  startButton.hidden = !cycleCardView.showStartButton;
  openNextButton.hidden = !cycleCardView.showOpenNextButton;
  resetButton.hidden = !cycleCardView.showResetButton;

  if (!cycleCardView.hasActiveCycle) {
    headingEl.textContent = "Активный цикл";
    statusEl.textContent = "Цикл не начат";
    statusEl.className = "status-pill low";
    titleEl.textContent = "";
    titleEl.hidden = true;
    programNameEl.textContent = "";
    programNameEl.hidden = true;
    primaryEl.textContent = "";
    primaryEl.hidden = true;
    secondaryEl.textContent = "";
    secondaryEl.hidden = true;
    tertiaryEl.textContent = "";
    tertiaryEl.hidden = true;
    if (visualBlock) {
      visualBlock.hidden = true;
    }
    programPicker.hidden = false;
    cycleLengthPicker.hidden = false;
    cycleLengthLabel.hidden = false;
    startButton.hidden = false;
    openNextButton.hidden = true;
    resetButton.hidden = true;
    return;
  }

  isTodayCycleProgramPickerExpanded = false;
  programNameEl.textContent = cycleCardView.activeProgramName;
  programNameEl.hidden = true;
  titleEl.textContent = cycleCardView.titleText;
  titleEl.hidden = true;
  primaryEl.hidden = true;
  secondaryEl.hidden = true;
  tertiaryEl.hidden = true;
  const progress = getActiveCycleProgress(activeCycle, completedWorkouts);
  const totalTargetWorkouts = cycleCardView.totalTargetWorkouts;
  const completedCount = cycleCardView.completedCount;
  const totalRotations = cycleCardView.totalRotations;
  if (visualBlock && gaugeContainer) {
    visualBlock.hidden = cycleCardView.visualHidden;
    gaugeContainer.innerHTML = "";
    const gauge = createTodayCycleGaugeSvg(
      cycleCardView.totalTargetWorkouts,
      cycleCardView.completedCount,
      cycleCardView.workoutsPerRotation
    );
    gaugeContainer.appendChild(gauge.svg);
    gaugeContainer.appendChild(gauge.centerDiv);

    if (visualProgramNameEl) {
      visualProgramNameEl.textContent = cycleCardView.visualProgramName;
    }

    if (visualMetaEl) {
      visualMetaEl.textContent =
        getActiveCycleWeekCountLabel(totalRotations) + " · " + getActiveCycleWorkoutCountLabel(totalTargetWorkouts);
    }

    if (visualCompletedEl) {
      visualCompletedEl.textContent = "Выполнено: " + completedCount + " из " + totalTargetWorkouts;
    }
  }

  if (cycleCardView.isCompleted) {
    headingEl.textContent = "Активный цикл завершён";
    statusEl.textContent = "Завершён";
    statusEl.className = "status-pill ok";
    if (visualPlanned && visualPlannedLabel && visualPlannedName) {
      visualPlannedLabel.textContent = "Статус:";
      visualPlannedName.textContent = "Цикл завершён";
    }
    startButton.hidden = true;
    openNextButton.hidden = true;
    resetButton.hidden = false;
    return;
  }

  headingEl.textContent = "Активный цикл";
  statusEl.textContent = "Активен";
  statusEl.className = "status-pill ok";
  if (visualPlanned && visualPlannedLabel && visualPlannedName) {
    visualPlannedLabel.textContent = "Тренировка по плану:";
    visualPlannedName.textContent = getStringValue(progress.nextTemplateName, "Тренировка");
  }
  openNextButton.textContent = cycleCardView.openNextButtonText;
  startButton.hidden = true;
  openNextButton.textContent = "Открыть тренировку";
  openNextButton.hidden = false;
  resetButton.hidden = false;
}

function resetPendingActiveCycleSetup() {
  pendingActiveCycleRotations = ACTIVE_CYCLE_TOTAL_ROTATIONS;
  pendingActiveCycleProgramId = DEFAULT_TRAINING_PROGRAM_ID;
  isTodayCycleProgramPickerExpanded = false;
}

function toggleTodayCycleProgramPicker(forceExpanded) {
  if (activeCycle) {
    return false;
  }

  isTodayCycleProgramPickerExpanded =
    typeof forceExpanded === "boolean" ? forceExpanded : !isTodayCycleProgramPickerExpanded;
  renderTodayCycleCard();
  return isTodayCycleProgramPickerExpanded;
}

function selectPendingTrainingProgram(programId) {
  if (activeCycle) {
    return { ok: false, reason: "cycle_started", programId: getActiveCycleProgramId(activeCycle) };
  }

  const normalizedProgramId = normalizeTrainingProgramId(programId);
  const previousProgramId = getPendingTrainingProgramId();
  pendingActiveCycleProgramId = normalizedProgramId;
  isTodayCycleProgramPickerExpanded = false;

  if (normalizedProgramId === previousProgramId) {
    renderTodayCycleCard();
    return { ok: true, reason: "unchanged", programId: normalizedProgramId };
  }

  applyActiveTemplateState(getCurrentWorkoutTemplateFallbackId());
  return { ok: true, reason: "changed", programId: normalizedProgramId };
}

function startActiveCycle(options = {}) {
  if (activeCycle) {
    renderTodayTemplateSection();
    return { ok: false, reason: "already_exists", cycleId: activeCycle.id };
  }

  const cycleProgramId = Object.prototype.hasOwnProperty.call(options, "programId")
    ? normalizeTrainingProgramId(options.programId)
    : getPendingTrainingProgramId();

  activeCycle = createActiveCycleState({
    ...options,
    programId: cycleProgramId
  });
  isTodayCycleProgramPickerExpanded = false;
  activeWorkoutTemplateId = normalizeActiveWorkoutTemplateId(activeWorkoutTemplateId);
  saveActiveWorkoutTemplateId();
  workoutState = loadWorkoutState(activeWorkoutTemplateId);
  activeExerciseId = null;
  modalExerciseId = activeExerciseId;
  replacingExerciseId = null;
  clearWorkoutActionFeedback();
  expandedProgressStrengthTemplateId = "";
  expandedProgressStrengthExerciseKey = "";
  resetProgressStrengthMetricQuickDetailState();
  updateActiveCycleTemplateSnapshot(activeWorkoutTemplateId, workoutState.exercises);
  saveActiveCycle();
  saveWorkoutState();
  renderTodayTemplateSection();
  renderWorkout();
  const didUpdateDom = syncProgressStrengthTemplateDomState();
  const didUpdateExerciseDom = syncProgressStrengthExerciseDomState();
  if (!didUpdateDom || !didUpdateExerciseDom) {
    renderProgress();
  }
  return { ok: true, reason: "started", cycleId: activeCycle.id };
}

function openNextPlannedWorkout() {
  if (!activeCycle) {
    return { ok: false, reason: "no_active_cycle" };
  }

  const progress = getActiveCycleProgress(activeCycle, completedWorkouts);
  if (!progress || progress.isCompleted || !progress.nextTemplateId) {
    return { ok: false, reason: "cycle_completed" };
  }

  const result = selectWorkoutTemplate(progress.nextTemplateId);
  if (!result.ok) {
    return result;
  }

  activateTabByTarget("workout");
  return { ok: true, reason: result.reason, templateId: progress.nextTemplateId };
}

function getPlannedTemplateForActiveCycle() {
  if (!activeCycle) {
    return null;
  }

  const progress = getActiveCycleProgress(activeCycle, completedWorkouts);
  if (!progress || progress.isCompleted || !progress.nextTemplateId) {
    return null;
  }

  return getCycleAwareTemplate(progress.nextTemplateId, activeCycle);
}

function shouldConfirmNonPlannedTodayTemplate(template) {
  const plannedTemplate = getPlannedTemplateForActiveCycle();
  return Boolean(plannedTemplate && template && plannedTemplate.id !== template.id);
}

function shouldOpenNonPlannedTodayTemplate(template) {
  if (!shouldConfirmNonPlannedTodayTemplate(template)) {
    return true;
  }

  const plannedTemplate = getPlannedTemplateForActiveCycle();
  const plannedName = plannedTemplate ? plannedTemplate.name : "Тренировка";
  const selectedName = template ? template.name : "Тренировка";

  if (typeof window === "undefined" || typeof window.confirm !== "function") {
    return true;
  }

  return window.confirm(`Не по плану\n\nПо плану: ${plannedName}\nВыбрано: ${selectedName}\n\nОткрыть выбранную?`);
}

function selectTodayWorkoutTemplate(templateId, options = {}) {
  const template = findCurrentWorkoutProgramTemplateById(templateId);
  if (!template || !isSelectableWorkoutTemplate(template)) {
    return { ok: false, reason: "not_selectable" };
  }

  if (!options.skipPlanConfirm && !shouldOpenNonPlannedTodayTemplate(template)) {
    return { ok: false, reason: "cancelled" };
  }

  const result = selectWorkoutTemplate(templateId, options);
  if (!result.ok) {
    return result;
  }

  activateTabByTarget("workout");
  return { ...result, opened: true };
}

function resetActiveCycle(options = {}) {
  if (!activeCycle) {
    return { ok: false, reason: "no_active_cycle" };
  }

  const cycleId = activeCycle.id;
  const deletedCompletedCount = getCompletedWorkoutCountForCycle(cycleId, completedWorkouts);
  if (!options.skipConfirm && !shouldResetActiveCycle(activeCycle, completedWorkouts)) {
    return { ok: false, reason: "cancelled" };
  }

  activeCycle = null;
  resetPendingActiveCycleSetup();
  saveActiveCycle();
  completedWorkouts = completedWorkouts.filter((workout) => getStringValue(workout.cycleId, "") !== cycleId);
  saveCompletedWorkouts();
  activeHistoryFilterId = normalizeHistoryFilterId(activeHistoryFilterId);
  visibleHistoryCount = HISTORY_PAGE_SIZE;
  expandedHistoryWorkoutIds = new Set();
  expandedProgressStrengthTemplateId = "";
  expandedProgressStrengthExerciseKey = "";
  resetProgressStrengthMetricQuickDetailState();
  activeWorkoutTemplateId = normalizeActiveWorkoutTemplateId(activeWorkoutTemplateId);
  saveActiveWorkoutTemplateId();
  workoutState = createEmptyWorkoutState(activeWorkoutTemplateId);
  activeExerciseId = null;
  modalExerciseId = activeExerciseId;
  replacingExerciseId = null;
  clearWorkoutActionFeedback();
  saveWorkoutState();
  renderTodayTemplateSection();
  renderWorkout();
  renderLibrary();
  renderProgress();
  renderHistory();
  return { ok: true, reason: "reset", deletedCompletedCount };
}

function renderToday() {
  const currentWorkoutCard = document.querySelector("#today-current-workout-card");
  const currentWorkoutName = document.querySelector("#today-current-workout");
  const currentWorkoutNote = document.querySelector("#today-current-workout-note");
  const activeTemplate = getActiveWorkoutTemplate();

  if (currentWorkoutCard) {
    currentWorkoutCard.hidden = true;
  }

  if (currentWorkoutName) {
    currentWorkoutName.textContent = activeTemplate.name;
  }

  if (currentWorkoutNote) {
    currentWorkoutNote.textContent = "Этот шаблон откроется на вкладке «Тренировка» и останется выбранным после обновления страницы.";
  }

  renderTodayCycleCard();
}

function renderTodayTemplateCountBadge() {
  const templateCountBadge = document.querySelector("#today-template-count-badge");
  if (!templateCountBadge) {
    return;
  }

  templateCountBadge.textContent = getWorkoutTemplateCountLabel(getCurrentWorkoutProgramTemplates().length);
}

function renderTodayTemplateList() {
  const templateList = document.querySelector("#today-template-list");
  if (!templateList) {
    return;
  }

  const templateItems = getTodayTemplateListItemViewModels({
    cycle: activeCycle,
    templates: getCurrentWorkoutProgramTemplates(),
    activeTemplateId: activeWorkoutTemplateId,
    source: completedWorkouts
  });
  const progress = getActiveCycleProgress(activeCycle, completedWorkouts);
  const nextTemplateId = progress && !progress.isCompleted ? getStringValue(progress.nextTemplateId, "") : "";
  const cycleId = activeCycle ? activeCycle.id : "";
  const totalPerTemplate = getActiveCycleExpectedTemplateCount(activeCycle);

  templateList.innerHTML = templateItems
    .map((template) => {
      const isHighlightedTemplate = Boolean(template.rowClass);
      const isSelectableTemplate = !template.disabled;
      const buttonLabel = isHighlightedTemplate ? "Выбран" : isSelectableTemplate ? "Выбрать" : "Будет позже";
      const buttonClass = isHighlightedTemplate ? " is-active-template" : "";
      const rowClass = isHighlightedTemplate ? " is-active-template-row" : "";
      const disabledAttr = isSelectableTemplate ? "" : "disabled";
      const statusClass = isHighlightedTemplate ? "ok" : getStringValue(template.todayStatusClass, "low");
      const statusLabel = isHighlightedTemplate
        ? "Выбран"
        : getStringValue(template.todayStatusLabel, isSelectableTemplate ? "Доступен" : "Будет позже");
      const draftHint =
        template.status === "draft"
          ? '<p class="small">Трицепс будет добавлен позже.</p>'
          : "";
      const completedInCycle = cycleId ? getCompletedWorkoutCreditCountForCycleTemplate(activeCycle, template.id, completedWorkouts) : 0;
      const nextPlanHint = nextTemplateId === template.id ? '<p class="small">Тренировка по плану</p>' : "";
      const completedInCycleHint = cycleId
        ? `<p class="small">Выполнено в цикле: ${completedInCycle} из ${totalPerTemplate}</p>`
        : "";

      return `
        <li class="muscle-row today-template-row${rowClass}">
          <div class="muscle-top">
            <strong class="muscle-name">${escapeHtml(template.name)}</strong>
            <span class="status-pill ${escapeAttr(statusClass)}">${escapeHtml(statusLabel)}</span>
          </div>
          ${nextPlanHint}
          ${completedInCycleHint}
          ${draftHint}
          <div class="today-template-actions">
            <button
              class="secondary-action-btn today-template-select-btn${buttonClass}"
              data-select-template-id="${escapeAttr(template.id)}"
              type="button"
              ${disabledAttr}
            >${escapeHtml(buttonLabel)}</button>
          </div>
        </li>
      `;
    })
    .join("");
}

function renderTodayTemplateSection() {
  renderToday();
  renderTodayTemplateCountBadge();
  renderTodayTemplateList();
}

function setupTodayTemplateEvents() {
  const templateList = document.querySelector("#today-template-list");
  const cycleProgramToggleButton = document.querySelector("#today-cycle-program-toggle-btn");
  const cycleProgramOptions = document.querySelector("#today-cycle-program-options");
  const cycleLength6Button = document.querySelector("#today-cycle-length-6-btn");
  const cycleLength7Button = document.querySelector("#today-cycle-length-7-btn");
  const cycleLength8Button = document.querySelector("#today-cycle-length-8-btn");
  const startCycleButton = document.querySelector("#today-cycle-start-btn");
  const openNextButton = document.querySelector("#today-cycle-open-next-btn");
  const resetCycleButton = document.querySelector("#today-cycle-reset-btn");
  if (!templateList) {
    return;
  }

  templateList.addEventListener("click", (event) => {
    const target = event.target;
    if (!target) {
      return;
    }

    const templateId = getDataAttrFromEventTarget(target, "data-select-template-id");
    if (!templateId) {
      return;
    }

    selectTodayWorkoutTemplate(templateId);
  });

  if (cycleProgramToggleButton) {
    cycleProgramToggleButton.addEventListener("click", () => {
      toggleTodayCycleProgramPicker();
    });
  }

  if (cycleProgramOptions) {
    cycleProgramOptions.addEventListener("click", (event) => {
      const target = event.target;
      if (!target) {
        return;
      }

      const programId = getDataAttrFromEventTarget(target, "data-select-program-id");
      if (!programId) {
        return;
      }

      selectPendingTrainingProgram(programId);
    });
  }

  [
    { rotations: 6, element: cycleLength6Button },
    { rotations: 7, element: cycleLength7Button },
    { rotations: 8, element: cycleLength8Button }
  ].forEach(({ rotations, element }) => {
    if (!element) {
      return;
    }

    element.addEventListener("click", () => {
      pendingActiveCycleRotations = rotations;
      renderTodayCycleCard();
    });
  });

  if (startCycleButton) {
    startCycleButton.addEventListener("click", () => {
      startActiveCycle({
        totalRotations: pendingActiveCycleRotations,
        programId: getPendingTrainingProgramId()
      });
    });
  }

  if (openNextButton) {
    openNextButton.addEventListener("click", () => {
      openNextPlannedWorkout();
    });
  }

  if (resetCycleButton) {
    resetCycleButton.addEventListener("click", () => {
      resetActiveCycle();
    });
  }
}

function renderDevDemoControls() {
  const root = document.querySelector("#dev-demo-root");
  if (!root) {
    return;
  }

  if (!isDevDemoMode()) {
    root.hidden = true;
    root.innerHTML = "";
    return;
  }

  const hasBackup = hasDevDemoBackup();
  const feedbackHtml = devDemoFeedbackMessage
    ? `<p class="small dev-demo-feedback dev-demo-feedback-${escapeAttr(devDemoFeedbackType)}">${escapeHtml(devDemoFeedbackMessage)}</p>`
    : "";
  root.hidden = false;
  root.innerHTML = `
    <section class="dev-demo-card" aria-label="Демо-данные">
      <h3>Демо-данные</h3>
      <p class="small">Для визуальной проверки интерфейса и вкладки “Прогресс”.</p>
      <div class="dev-demo-actions">
        <button class="secondary-action-btn" id="dev-demo-load-btn" data-dev-demo-action="load" type="button">Загрузить демо-цикл</button>
        <button class="secondary-action-btn" id="dev-demo-restore-btn" data-dev-demo-action="restore" type="button" ${hasBackup ? "" : "hidden disabled"}>Восстановить данные до демо</button>
      </div>
      ${feedbackHtml}
    </section>
  `;
}

function setupDevDemoEvents() {
  const root = document.querySelector("#dev-demo-root");
  if (!root) {
    return;
  }

  root.addEventListener("click", (event) => {
    const action = getDataAttrFromEventTarget(event.target, "data-dev-demo-action");
    if (action === "load") {
      loadDevDemoCycle();
      return;
    }

    if (action === "restore") {
      restoreDevDemoBackup();
    }
  });
}

function setupTabs() {
  const tabButtons = document.querySelectorAll("[data-tab-target]");
  const goToWorkoutButton = document.querySelector("#today-go-workout-btn");
  const menuButtons = document.querySelectorAll("[data-menu-open-target]");
  const exportDataButton = document.querySelector("#menu-export-btn");
  const importDataButton = document.querySelector("#menu-import-btn");
  const importDataInput = document.querySelector("#menu-import-input");
  const aiPlanningExportButton = document.querySelector("#menu-ai-planning-export-btn");
  const aiProgramImportButton = document.querySelector("#menu-ai-program-import-btn");
  const aiProgramImportInput = document.querySelector("#menu-ai-program-import-input");
  const aiAnalysisExportButton = document.querySelector("#menu-ai-analysis-export-btn");

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.getAttribute("data-tab-target");
      if (target) {
        activateTabByTarget(target);
      }
    });
  });

  if (goToWorkoutButton) {
    goToWorkoutButton.addEventListener("click", () => {
      activateTabByTarget("workout");
    });
  }

  menuButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.getAttribute("data-menu-open-target");
      if (target) {
        activateTabByTarget(target);
      }
    });
  });

  if (exportDataButton) {
    exportDataButton.addEventListener("click", () => {
      exportUserData();
    });
  }

  if (aiAnalysisExportButton) {
    aiAnalysisExportButton.addEventListener("click", () => {
      exportAiCycleAnalysisData();
    });
  }

  if (aiPlanningExportButton) {
    aiPlanningExportButton.addEventListener("click", () => {
      exportAiPlanningData();
    });
  }

  if (importDataButton && importDataInput) {
    importDataButton.addEventListener("click", () => {
      if (typeof importDataInput.value !== "undefined") {
        importDataInput.value = "";
      }

      if (typeof importDataInput.click === "function") {
        importDataInput.click();
      }
    });

    importDataInput.addEventListener("change", async (event) => {
      const target = event.currentTarget;
      const file = target && target.files && target.files[0] ? target.files[0] : null;
      if (!file) {
        return;
      }

      await importUserDataFromFile(file);

      if (target && typeof target.value !== "undefined") {
        target.value = "";
      }
    });
  }

  if (aiProgramImportButton && aiProgramImportInput) {
    aiProgramImportButton.addEventListener("click", () => {
      if (typeof aiProgramImportInput.value !== "undefined") {
        aiProgramImportInput.value = "";
      }

      if (typeof aiProgramImportInput.click === "function") {
        aiProgramImportInput.click();
      }
    });

    aiProgramImportInput.addEventListener("change", async (event) => {
      const target = event.currentTarget;
      const file = target && target.files && target.files[0] ? target.files[0] : null;
      if (!file) {
        return;
      }

      await importAiProgramFromFile(file);

      if (target && typeof target.value !== "undefined") {
        target.value = "";
      }
    });
  }

  setupDevDemoEvents();
  renderDevDemoControls();
}

function toNormalizedStringArray(values) {
  if (!Array.isArray(values)) {
    return [];
  }

  const result = [];
  values.forEach((value) => {
    if (typeof value !== "string") {
      return;
    }
    const normalized = value.trim();
    if (!normalized || result.includes(normalized)) {
      return;
    }
    result.push(normalized);
  });
  return result;
}

function hasStringIntersection(left, right) {
  const rightSet = new Set(toNormalizedStringArray(right));
  if (rightSet.size === 0) {
    return false;
  }

  return toNormalizedStringArray(left).some((value) => rightSet.has(value));
}

const replacementMovementFamilies = {
  horizontal_press: "chest_press_horizontal",
  dumbbell_horizontal_press: "chest_press_horizontal",
  smith_horizontal_press: "chest_press_horizontal",
  machine_chest_press: "chest_press_horizontal",
  selectorized_chest_press: "chest_press_horizontal",
  standing_machine_chest_press: "chest_press_horizontal",
  cable_chest_press: "chest_press_horizontal",
  incline_press: "chest_press_incline",
  smith_incline_press: "chest_press_incline",
  machine_incline_chest_press: "chest_press_incline",
  machine_decline_chest_press: "chest_press_decline",
  chest_dip: "chest_press_decline",
  chest_fly: "chest_fly",
  machine_chest_fly: "chest_fly",
  cable_chest_fly: "chest_fly",
  low_to_high_cable_fly: "chest_fly",
  high_to_low_cable_fly: "chest_fly",
  dumbbell_chest_fly: "chest_fly",
  incline_dumbbell_fly: "chest_fly",
  biceps_curl: "biceps_curl_main",
  barbell_curl: "biceps_curl_main",
  ez_bar_curl: "biceps_curl_main",
  dumbbell_curl: "biceps_curl_main",
  dumbbell_supination_curl: "biceps_curl_main",
  incline_dumbbell_curl: "biceps_curl_main",
  machine_biceps_curl: "biceps_curl_main",
  hammer_curl: "biceps_curl_brachialis",
  rope_hammer_curl: "biceps_curl_brachialis",
  reverse_barbell_curl: "biceps_curl_brachialis",
  reverse_ez_bar_curl: "biceps_curl_brachialis",
  biceps_finish: "biceps_finish",
  preacher_machine_curl: "biceps_finish",
  preacher_ez_curl: "biceps_finish",
  cable_low_curl: "biceps_finish",
  single_arm_preacher_dumbbell_curl: "biceps_finish",
  single_arm_cable_curl: "biceps_finish",
  concentration_dumbbell_curl: "biceps_finish",
  machine_triceps_extension: "triceps_press",
  machine_triceps_dip: "triceps_press",
  bodyweight_triceps_dip: "triceps_press",
  close_grip_barbell_press: "triceps_press",
  lying_ez_french_press: "triceps_extension",
  lying_dumbbell_french_press: "triceps_extension",
  single_dumbbell_overhead_extension: "triceps_extension",
  seated_single_dumbbell_overhead_extension: "triceps_extension",
  overhead_cable_triceps_extension: "triceps_extension",
  standing_ez_french_press: "triceps_extension",
  rope_pushdown: "triceps_pushdown",
  straight_bar_pushdown: "triceps_pushdown",
  vbar_pushdown: "triceps_pushdown",
  single_arm_cable_triceps_extension: "triceps_pushdown",
  reverse_grip_pushdown: "triceps_pushdown",
  dumbbell_triceps_kickback: "triceps_pushdown",
  bodyweight_close_grip_push_up: "triceps_pushdown",
  bodyweight_vertical_pull: "back_vertical_pull",
  lat_pulldown: "back_vertical_pull",
  high_lever_pull: "back_vertical_pull",
  machine_vertical_pull: "back_vertical_pull",
  horizontal_row: "back_horizontal_row",
  chest_supported_row: "back_horizontal_row",
  barbell_bent_row: "back_horizontal_row",
  machine_horizontal_row: "back_horizontal_row",
  cable_horizontal_row: "back_horizontal_row",
  single_arm_row: "back_horizontal_row",
  chest_supported_dumbbell_row: "back_horizontal_row",
  smith_bent_row: "back_horizontal_row",
  straight_arm_pulldown: "back_lat_isolation",
  back_extension: "back_erectors",
  lateral_raise_machine: "shoulders_side_delt",
  lateral_raise: "shoulders_side_delt",
  single_arm_cable_lateral_raise: "shoulders_side_delt",
  vertical_press: "shoulders_vertical_press",
  machine_vertical_press: "shoulders_vertical_press",
  smith_vertical_press: "shoulders_vertical_press",
  standing_vertical_press: "shoulders_vertical_press",
  arnold_press: "shoulders_vertical_press",
  single_arm_vertical_press: "shoulders_vertical_press",
  landmine_press: "shoulders_vertical_press",
  rear_delt_fly: "shoulders_rear_delt",
  cable_rear_delt_fly: "shoulders_rear_delt",
  face_pull: "shoulders_rear_delt",
  face_pull_external_rotation: "shoulders_rear_delt",
  front_raise: "shoulders_front_delt",
  cable_front_raise: "shoulders_front_delt",
  shrug: "shoulders_traps",
  smith_machine_shrug: "shoulders_traps",
  back_squat: "legs_knee_dominant",
  hack_squat: "legs_knee_dominant",
  plate_loaded_leg_press: "legs_knee_dominant",
  selectorized_leg_press: "legs_knee_dominant",
  smith_squat: "legs_knee_dominant",
  front_squat: "legs_knee_dominant",
  bulgarian_split_squat: "legs_knee_dominant",
  dumbbell_lunge: "legs_knee_dominant",
  barbell_lunge: "legs_knee_dominant",
  leg_extension: "legs_quad_isolation",
  barbell_romanian_deadlift: "legs_hip_hinge",
  dumbbell_romanian_deadlift: "legs_hip_hinge",
  stiff_leg_deadlift: "legs_hip_hinge",
  hamstring_hyperextension: "legs_hip_hinge",
  seated_leg_curl: "legs_hamstrings_isolation",
  lying_leg_curl: "legs_hamstrings_isolation",
  conventional_deadlift: "legs_posterior_chain",
  barbell_hip_thrust: "legs_glutes_thrust",
  machine_hip_thrust: "legs_glutes_thrust",
  machine_glute_kickback: "legs_glutes_isolation",
  glute_hyperextension: "legs_glutes_isolation",
  hip_adduction_machine: "legs_adductors",
  hip_abduction_machine: "legs_abductors",
  seated_calf_raise: "legs_calves",
  leg_press_calf_raise: "legs_calves"
};

function getReplacementMovementFamily(movementPattern) {
  const normalized = getStringValue(movementPattern, "");
  return replacementMovementFamilies[normalized] || normalized;
}

function isMovementPatternCompatible(slotMovementPattern, candidateMovementPattern) {
  const normalizedSlotPattern = getStringValue(slotMovementPattern, "");
  if (!normalizedSlotPattern) {
    return true;
  }

  const normalizedCandidatePattern = getStringValue(candidateMovementPattern, "");
  if (!normalizedCandidatePattern) {
    return false;
  }

  if (normalizedSlotPattern === normalizedCandidatePattern) {
    return true;
  }

  return getReplacementMovementFamily(normalizedSlotPattern) === getReplacementMovementFamily(normalizedCandidatePattern);
}

function sortReplacementCandidatesByPriority(source) {
  return source
    .map((exercise, index) => ({ exercise, fallbackIndex: index }))
    .sort((leftItem, rightItem) => {
      const left = leftItem.exercise;
      const right = rightItem.exercise;

      const leftPriorityRank = getLibraryPrioritySortRank(left);
      const rightPriorityRank = getLibraryPrioritySortRank(right);
      if (leftPriorityRank !== rightPriorityRank) {
        return leftPriorityRank - rightPriorityRank;
      }

      const leftManualIndex = getLibraryManualOrderIndex(left, leftItem.fallbackIndex);
      const rightManualIndex = getLibraryManualOrderIndex(right, rightItem.fallbackIndex);
      if (leftManualIndex !== rightManualIndex) {
        return leftManualIndex - rightManualIndex;
      }

      return String(left.id || "").localeCompare(String(right.id || ""), "ru-RU");
    })
    .map((item) => item.exercise);
}

const libraryAllowedRoles = new Set(["main", "second", "isolation", "pump"]);
const libraryAllowedPriorities = new Set(["high", "medium", "low"]);
const libraryRequiredExerciseFieldNames = [
  "muscleGroup",
  "muscleSubgroups",
  "movementPattern",
  "repRange",
  "rest",
  "priority",
  "suitableRoles",
  "suitableSlots",
  "primaryMuscles",
  "secondaryMuscles",
  "hint"
];


function renderLibraryFilters() {
  const filterRow = document.querySelector("#library-filter-row");
  if (!filterRow) {
    return;
  }

  filterRow.innerHTML = libraryFilterOptions
    .map((option) => {
      const activeClass = option.id === activeLibraryFilterId ? "is-active" : "";
      return `<button class="library-filter-btn ${activeClass}" type="button" data-library-filter-id="${escapeAttr(option.id)}">${escapeHtml(option.label)}</button>`;
    })
    .join("");
}

function renderLibrarySubgroupFilters() {
  const filterBlock = document.querySelector("#library-subgroup-filter-block");
  const filterRow = document.querySelector("#library-subgroup-filter-row");
  if (!filterBlock || !filterRow) {
    return;
  }

  const options = getLibrarySubgroupOptions(activeLibraryFilterId);
  if (options.length === 0) {
    filterBlock.hidden = true;
    filterRow.innerHTML = "";
    activeLibrarySubgroupFilterId = "all";
    return;
  }

  filterBlock.hidden = false;
  filterRow.innerHTML = options
    .map((option) => {
      const activeClass = option.id === activeLibrarySubgroupFilterId ? "is-active" : "";
      return `<button class="library-filter-btn ${activeClass}" type="button" data-library-subgroup-filter-id="${escapeAttr(option.id)}">${escapeHtml(option.label)}</button>`;
    })
    .join("");
}

function isLibraryExerciseInWorkout(libraryExerciseId) {
  return workoutState.exercises.some((exercise) => {
    if (getWorkoutExerciseSelectedId(exercise) === libraryExerciseId) {
      return true;
    }

    return exercise.id === libraryExerciseId;
  });
}

function renderLibraryFeedback() {
  const feedback = document.querySelector("#library-feedback");
  if (!feedback) {
    return;
  }

  if (!libraryFeedbackMessage) {
    feedback.textContent = "";
    feedback.classList.remove("is-visible");
    feedback.classList.remove("is-success");
    feedback.classList.remove("is-warning");
    return;
  }

  feedback.textContent = libraryFeedbackMessage;
  feedback.classList.add("is-visible");
  feedback.classList.toggle("is-success", libraryFeedbackType === "success");
  feedback.classList.toggle("is-warning", libraryFeedbackType === "warning");
}

function setLibraryFeedback(message, type = "info") {
  libraryFeedbackMessage = String(message || "");
  libraryFeedbackType = type === "success" || type === "warning" ? type : "info";
  renderLibraryFeedback();
}

function createUniqueWorkoutExerciseId(baseId) {
  const normalizedBase = getStringValue(baseId, "exercise");
  let candidate = `${normalizedBase}-custom`;
  let counter = 2;

  while (workoutState.exercises.some((exercise) => exercise.id === candidate)) {
    candidate = `${normalizedBase}-custom-${counter}`;
    counter += 1;
  }

  return candidate;
}

function createWorkoutExerciseFromLibrary(libraryExercise) {
  const slotRule = getExerciseSlotRule(libraryExercise.id);

  return createWorkoutExercise({
    id: createUniqueWorkoutExerciseId(libraryExercise.id),
    fallbackName: libraryExercise.name,
    fallbackTargetMuscle: libraryExercise.targetMuscle,
    fallbackTargetMuscleLabel: libraryExercise.targetMuscleLabel,
    fallbackRole: slotRule.roleLabel || getExerciseRoleValue(libraryExercise),
    fallbackRepRange: libraryExercise.repRange,
    fallbackRest: libraryExercise.rest,
    fallbackHint: libraryExercise.hint,
    movementPattern: slotRule.movementPattern,
    sourceLibraryExerciseId: libraryExercise.id,
    selectedExerciseId: libraryExercise.id,
    sets: []
  });
}

function addLibraryExerciseToWorkout(libraryExerciseId) {
  const libraryExercise = getLibraryExerciseById(libraryExerciseId);
  if (!libraryExercise) {
    setLibraryFeedback("Упражнение не найдено в библиотеке.", "warning");
    return { ok: false, reason: "not_found", exerciseId: null };
  }

  setLibraryFeedback("Прямое добавление отключено. Используйте замену внутри слота на вкладке “Тренировка”.", "warning");
  renderLibrary();

  return { ok: false, reason: "slot_only", exerciseId: null };
}

function renderLibraryList() {
  const list = document.querySelector("#library-list");
  const count = document.querySelector("#library-result-count");
  if (!list || !count) {
    return;
  }

  const filteredExercises = getFilteredLibraryExercises(
    exerciseLibrary,
    activeLibraryFilterId,
    librarySearchQuery,
    activeLibrarySubgroupFilterId
  );
  count.textContent = `Найдено упражнений: ${filteredExercises.length} из ${exerciseLibrary.length}`;

  if (filteredExercises.length === 0) {
    list.innerHTML = `
      <article class="card library-exercise-card">
        <h3>Ничего не найдено</h3>
        <p>Попробуйте очистить поиск или выбрать фильтр “Все”.</p>
      </article>
    `;
    return;
  }

  list.innerHTML = filteredExercises
    .map((exercise) => {
      const tags = getLibraryDisplayTags(exercise)
        .map((tag) => `<span class="chip library-chip">${escapeHtml(tag)}</span>`)
        .join("");
      const isAlreadyInWorkout = isLibraryExerciseInWorkout(exercise.id);
      return `
        <article class="card library-exercise-card" data-library-exercise-id="${escapeAttr(exercise.id)}">
          <div class="card-title-row">
            <h3>${escapeHtml(exercise.name)}</h3>
            <span class="status-pill ok">${escapeHtml(exercise.targetMuscleLabel)}</span>
          </div>
          <div class="library-meta-grid">
            <div class="line-item">
              <span>Диапазон повторений</span>
              <strong>${escapeHtml(exercise.repRange)}</strong>
            </div>
            <div class="line-item">
              <span>Отдых</span>
              <strong>${escapeHtml(exercise.rest)}</strong>
            </div>
          </div>
          <div class="library-tag-row">
            ${tags}
          </div>
          <p class="workout-tip">${escapeHtml(exercise.hint)}</p>
          <p class="small library-slot-note ${isAlreadyInWorkout ? "is-active" : ""}">${
            isAlreadyInWorkout
              ? "Сейчас уже выбрано в одном из слотов тренировки."
              : "Выбор делается через замену в нужном слоте на вкладке “Тренировка”."
          }</p>
        </article>
      `;
    })
    .join("");
}

function renderLibrary() {
  renderLibraryFilters();
  renderLibrarySubgroupFilters();
  renderLibraryList();
  renderLibraryFeedback();
}

function setLibraryFilter(filterId) {
  if (!libraryFilterOptions.some((option) => option.id === filterId)) {
    return;
  }

  activeLibraryFilterId = filterId;
  activeLibrarySubgroupFilterId = "all";
  renderLibrary();
}

function setLibrarySubgroupFilter(filterId) {
  if (!getLibrarySubgroupOptions(activeLibraryFilterId).some((option) => option.id === filterId)) {
    return;
  }

  activeLibrarySubgroupFilterId = filterId;
  renderLibrary();
}

function setLibrarySearchQuery(value) {
  librarySearchQuery = String(value || "");
  renderLibrary();
}

function setupLibraryEvents() {
  const filterRow = document.querySelector("#library-filter-row");
  const subgroupFilterRow = document.querySelector("#library-subgroup-filter-row");
  const searchInput = document.querySelector("#library-search-input");
  const libraryList = document.querySelector("#library-list");

  if (filterRow) {
    filterRow.addEventListener("click", (event) => {
      const target = event.target;
      if (!target) {
        return;
      }

      const filterId = getDataAttrFromEventTarget(target, "data-library-filter-id");
      if (filterId) {
        setLibraryFilter(filterId);
      }
    });
  }

  if (subgroupFilterRow) {
    subgroupFilterRow.addEventListener("click", (event) => {
      const target = event.target;
      if (!target) {
        return;
      }

      const filterId = getDataAttrFromEventTarget(target, "data-library-subgroup-filter-id");
      if (filterId) {
        setLibrarySubgroupFilter(filterId);
      }
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", (event) => {
      const target = event.target;
      setLibrarySearchQuery(target && typeof target.value === "string" ? target.value : "");
    });
  }

  if (libraryList) {
    libraryList.addEventListener("click", (event) => {
      const target = event.target;
      if (!target) {
        return;
      }

      const libraryExerciseId = getDataAttrFromEventTarget(target, "data-add-library-exercise-id");
      if (libraryExerciseId) {
        addLibraryExerciseToWorkout(libraryExerciseId);
      }
    });
  }
}

function initLibrary() {
  renderLibrary();
  setupLibraryEvents();
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./service-worker.js").catch(() => {
        // Silent fail for local preview without HTTPS.
      });
    });
  }
}

function getTemplateExerciseById(templateExerciseId, template = getActiveWorkoutTemplate()) {
  const sourceTemplate = template || getActiveWorkoutTemplate();
  return sourceTemplate.exercises.find((exercise) => exercise.id === templateExerciseId) || null;
}

function isSlotExercise(exercise) {
  return Boolean(exercise && typeof exercise.slotId === "string" && exercise.slotId.trim());
}

function isLibraryExerciseAllowedForSlot(libraryExerciseId, slotId, slotRole) {
  const slotIds = getExerciseSlotIds(libraryExerciseId);
  const suitableRoles = getExerciseSuitableRoles(libraryExerciseId);

  if (!slotIds.includes(slotId)) {
    return false;
  }

  if (!slotRole || suitableRoles.length === 0) {
    return true;
  }

  return suitableRoles.includes(slotRole);
}

function createSlotWorkoutExercises(sourceExercises = [], template = getActiveWorkoutTemplate()) {
  const sourceTemplate = template || getActiveWorkoutTemplate();
  const bySlotId = new Map();

  for (const sourceExercise of sourceExercises) {
    if (!isSlotExercise(sourceExercise)) {
      continue;
    }

    const normalizedSlotId = sourceExercise.slotId.trim();
    if (bySlotId.has(normalizedSlotId)) {
      continue;
    }

    const hasTemplateSlot = sourceTemplate.exercises.some((templateExercise) => templateExercise.slotId === normalizedSlotId);
    if (!hasTemplateSlot) {
      continue;
    }

    bySlotId.set(normalizedSlotId, sourceExercise);
  }

  return sourceTemplate.exercises.map((templateExercise) => {
    const sourceExercise = bySlotId.get(templateExercise.slotId);
    if (!sourceExercise) {
      return createTemplateWorkoutExercise(templateExercise);
    }

    const selectedExerciseId = getStringValue(sourceExercise.selectedExerciseId, templateExercise.selectedExerciseId);
    const isAllowedSelectedExercise = isLibraryExerciseAllowedForSlot(
      selectedExerciseId,
      templateExercise.slotId,
      templateExercise.slotRole
    );
    const nextSelectedExerciseId = isAllowedSelectedExercise ? selectedExerciseId : templateExercise.selectedExerciseId;
    const sourceSets = Array.isArray(sourceExercise.sets) ? sourceExercise.sets : [];
    const sets = normalizeSetNumbers(
      sourceSets
        .map((item, index) => sanitizeSet(item, index))
        .filter((item) => item !== null)
    );

    return createWorkoutExercise({
      id: templateExercise.id,
      slotId: templateExercise.slotId,
      slotName: templateExercise.slotName,
      slotRole: templateExercise.slotRole,
      slotMuscleSubgroups:
        Array.isArray(templateExercise.slotMuscleSubgroups) && templateExercise.slotMuscleSubgroups.length > 0
          ? templateExercise.slotMuscleSubgroups
          : sourceExercise.slotMuscleSubgroups,
      movementPattern: templateExercise.movementPattern,
      selectedExerciseId: nextSelectedExerciseId,
      plannedSets: pickPlannedSetsValue(templateExercise.plannedSets, sourceExercise.plannedSets),
      fallbackName: getStringValue(sourceExercise.fallbackName, getStringValue(sourceExercise.name, "")),
      fallbackTargetMuscle: getStringValue(sourceExercise.fallbackTargetMuscle, getStringValue(sourceExercise.targetMuscle, "")),
      fallbackTargetMuscleLabel: getStringValue(
        sourceExercise.fallbackTargetMuscleLabel,
        getStringValue(sourceExercise.targetMuscleLabel, "")
      ),
      fallbackRole: getStringValue(sourceExercise.fallbackRole, getStringValue(sourceExercise.role, "")),
      fallbackRepRange: getStringValue(sourceExercise.fallbackRepRange, getStringValue(sourceExercise.repRange, "")),
      fallbackRest: getStringValue(sourceExercise.fallbackRest, getStringValue(sourceExercise.rest, "")),
      fallbackHint: getStringValue(sourceExercise.fallbackHint, getStringValue(sourceExercise.hint, "")),
      sourceLibraryExerciseId: getStringValue(sourceExercise.sourceLibraryExerciseId, ""),
      sets
    });
  });
}

function getExerciseRoleValue(source, fallback = "Рабочее упражнение") {
  if (source && typeof source.role === "string" && source.role.trim()) {
    return source.role.trim();
  }

  if (source && Array.isArray(source.roleTags) && source.roleTags.length > 0) {
    const firstTag = source.roleTags[0];
    if (typeof firstTag === "string" && firstTag.trim()) {
      return firstTag.trim();
    }
  }

  return fallback;
}

function getStringValue(value, fallback) {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }
  return fallback;
}

function cloneStringArray(values) {
  return Array.isArray(values) ? [...values] : [];
}

function cloneLibraryExercise(exercise) {
  return {
    ...exercise,
    roleTags: cloneStringArray(exercise.roleTags),
    muscleSubgroups: cloneStringArray(exercise.muscleSubgroups),
    suitableSlots: cloneStringArray(exercise.suitableSlots),
    suitableRoles: cloneStringArray(exercise.suitableRoles),
    primaryMuscles: cloneStringArray(exercise.primaryMuscles),
    secondaryMuscles: cloneStringArray(exercise.secondaryMuscles)
  };
}

function getExerciseSlotRule(libraryExerciseId) {
  const id = getStringValue(libraryExerciseId, "");
  const libraryExercise = getLibraryExerciseById(id);

  if (!libraryExercise) {
    return { slotIds: [], movementPattern: "", roleLabel: "", suitableRoles: [] };
  }

  return {
    slotIds: cloneStringArray(libraryExercise.suitableSlots),
    movementPattern: getStringValue(libraryExercise.movementPattern, ""),
    roleLabel: getStringValue(libraryExercise.roleLabel, ""),
    suitableRoles: cloneStringArray(libraryExercise.suitableRoles)
  };
}

function getExerciseSlotIds(libraryExerciseId) {
  const rule = getExerciseSlotRule(libraryExerciseId);
  return Array.isArray(rule.slotIds) ? rule.slotIds : [];
}

function getExerciseSuitableRoles(libraryExerciseId) {
  const rule = getExerciseSlotRule(libraryExerciseId);
  return Array.isArray(rule.suitableRoles) ? rule.suitableRoles : [];
}

function normalizePlannedSetsValue(value) {
  if (Number.isInteger(value) && value > 0) {
    return value;
  }

  return null;
}

function pickPlannedSetsValue(primaryValue, fallbackValue = null) {
  const normalizedPrimary = normalizePlannedSetsValue(primaryValue);
  if (normalizedPrimary !== null) {
    return normalizedPrimary;
  }

  return normalizePlannedSetsValue(fallbackValue);
}

function createWorkoutExercise({
  id,
  slotId = null,
  slotName = "",
  slotRole = "",
  slotMuscleSubgroups = [],
  movementPattern = "",
  selectedExerciseId = null,
  plannedSets = null,
  fallbackName = "",
  fallbackTargetMuscle = "",
  fallbackTargetMuscleLabel = "",
  fallbackRole = "",
  fallbackRepRange = "",
  fallbackRest = "",
  fallbackHint = "",
  sourceLibraryExerciseId = null,
  sets = []
}) {
  const workoutExercise = {
    id: getStringValue(id, `exercise-${Date.now()}`),
    slotId: typeof slotId === "string" && slotId.trim() ? slotId.trim() : null,
    slotName: getStringValue(slotName, ""),
    slotRole: getStringValue(slotRole, ""),
    slotMuscleSubgroups: toNormalizedStringArray(slotMuscleSubgroups),
    movementPattern: getStringValue(movementPattern, ""),
    selectedExerciseId:
      typeof selectedExerciseId === "string" && selectedExerciseId.trim() ? selectedExerciseId.trim() : null,
    plannedSets: normalizePlannedSetsValue(plannedSets),
    sets: Array.isArray(sets) ? sets : []
  };

  const normalizedSourceLibraryExerciseId =
    typeof sourceLibraryExerciseId === "string" && sourceLibraryExerciseId.trim() ? sourceLibraryExerciseId.trim() : "";
  if (normalizedSourceLibraryExerciseId) {
    workoutExercise.sourceLibraryExerciseId = normalizedSourceLibraryExerciseId;
  }

  const normalizedFallbackName = getStringValue(fallbackName, "");
  const normalizedFallbackTargetMuscle = getStringValue(fallbackTargetMuscle, "");
  const normalizedFallbackTargetMuscleLabel = getStringValue(fallbackTargetMuscleLabel, "");
  const normalizedFallbackRole = getStringValue(fallbackRole, "");
  const normalizedFallbackRepRange = getStringValue(fallbackRepRange, "");
  const normalizedFallbackRest = getStringValue(fallbackRest, "");
  const normalizedFallbackHint = getStringValue(fallbackHint, "");

  if (normalizedFallbackName) {
    workoutExercise.fallbackName = normalizedFallbackName;
  }
  if (normalizedFallbackTargetMuscle) {
    workoutExercise.fallbackTargetMuscle = normalizedFallbackTargetMuscle;
  }
  if (normalizedFallbackTargetMuscleLabel) {
    workoutExercise.fallbackTargetMuscleLabel = normalizedFallbackTargetMuscleLabel;
  }
  if (normalizedFallbackRole) {
    workoutExercise.fallbackRole = normalizedFallbackRole;
  }
  if (normalizedFallbackRepRange) {
    workoutExercise.fallbackRepRange = normalizedFallbackRepRange;
  }
  if (normalizedFallbackRest) {
    workoutExercise.fallbackRest = normalizedFallbackRest;
  }
  if (normalizedFallbackHint) {
    workoutExercise.fallbackHint = normalizedFallbackHint;
  }

  return workoutExercise;
}

function createTemplateWorkoutExercise(templateExercise) {
  return createWorkoutExercise({
    id: templateExercise.id,
    slotId: templateExercise.slotId,
    slotName: templateExercise.slotName,
    slotRole: templateExercise.slotRole,
    slotMuscleSubgroups: templateExercise.slotMuscleSubgroups,
    movementPattern: templateExercise.movementPattern,
    selectedExerciseId: templateExercise.selectedExerciseId,
    plannedSets: templateExercise.plannedSets,
    sets: []
  });
}

function createEmptyWorkoutState(templateId = activeWorkoutTemplateId, cycle = activeCycle) {
  const template = getCycleAwareTemplate(templateId, cycle);
  return {
    id: template.id,
    name: template.name,
    status: template.status,
    exercises: template.exercises.map((exercise) => createTemplateWorkoutExercise(exercise))
  };
}

function createPreparedBackChestTricepsTemplateState() {
  return createEmptyWorkoutState(BACK_CHEST_TRICEPS_TEMPLATE_ID, null);
}

function createStorageFallback() {
  const data = {};
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    },
    removeItem(key) {
      delete data[key];
    }
  };
}

function getStorage() {
  if (typeof localStorage !== "undefined" && localStorage) {
    return localStorage;
  }

  if (!memoryStorage) {
    memoryStorage = createStorageFallback();
  }

  return memoryStorage;
}

function isDevDemoMode() {
  if (typeof window === "undefined" || !window.location || typeof window.location.search !== "string") {
    return false;
  }

  const search = window.location.search;
  try {
    if (typeof URLSearchParams === "function") {
      return new URLSearchParams(search).get("dev") === "1";
    }
  } catch {
    // Fall through to the tiny parser below for restricted test contexts.
  }

  return search
    .replace(/^\?/, "")
    .split("&")
    .some((part) => {
      const [key, value] = part.split("=");
      return decodeURIComponent(key || "") === "dev" && decodeURIComponent(value || "") === "1";
    });
}

function isWorkoutDevApiEnabled() {
  if (isDevDemoMode()) {
    return true;
  }

  if (typeof window !== "undefined" && window && window.__WORKOUT_TEST_MODE__ === true) {
    return true;
  }

  if (typeof globalThis !== "undefined" && globalThis && globalThis.__WORKOUT_TEST_MODE__ === true) {
    return true;
  }

  return false;
}

function confirmDevDemoAction(message) {
  if (typeof window !== "undefined" && typeof window.confirm === "function") {
    return window.confirm(message);
  }

  return true;
}

function hasDevDemoBackup() {
  const storage = getStorage();
  return Boolean(storage.getItem(STORAGE_KEY_DEV_DEMO_BACKUP));
}

function createDevDemoBackupSnapshot() {
  const storage = getStorage();
  return createUserStorageBackupSnapshot(storage);
}

function showDataTransferAlert(message) {
  if (typeof window !== "undefined" && typeof window.alert === "function") {
    window.alert(message);
  }
}

function getTemplateNameForDataTransfer(values) {
  const templateId = getImportedRawStorageValue(values, STORAGE_KEY_ACTIVE_WORKOUT_TEMPLATE);
  if (!templateId) {
    return "не выбран";
  }

  const template = getWorkoutTemplateById(templateId);
  return template ? template.name : templateId;
}

function createDataImportPreviewMessage(payload) {
  const currentWorkout = getImportedJsonStorageValue(payload.values, STORAGE_KEY_WORKOUT);
  const completedWorkouts = getImportedJsonStorageValue(payload.values, STORAGE_KEY_COMPLETED_WORKOUTS);
  const activeCycle = getImportedJsonStorageValue(payload.values, STORAGE_KEY_ACTIVE_CYCLE);
  const completedCount = Array.isArray(completedWorkouts) ? completedWorkouts.length : 0;

  return [
    "Импорт данных",
    "",
    `Экспорт: ${payload.exportedAt}`,
    `Текущая тренировка: ${currentWorkout ? "есть" : "нет"}`,
    `Выбранный шаблон: ${getTemplateNameForDataTransfer(payload.values)}`,
    `История тренировок: ${completedCount}`,
    `Активный цикл: ${activeCycle ? "есть" : "нет"}`,
    "",
    "Импорт полностью заменит текущие пользовательские данные приложения.",
    "Перед импортом рекомендуется сделать экспорт текущих данных.",
    "",
    "Продолжить?"
  ].join("\n");
}

function shouldImportDataPayload(payload, options = {}) {
  const message = createDataImportPreviewMessage(payload);
  if (options.skipConfirm) {
    return { confirmed: true, message };
  }

  if (typeof window === "undefined" || typeof window.confirm !== "function") {
    return { confirmed: true, message };
  }

  return { confirmed: window.confirm(message), message };
}

function writeImportedStorageValue(storage, key, value) {
  if (value === null || typeof value === "undefined") {
    storage.removeItem(key);
    return;
  }

  storage.setItem(key, String(value));
}

function resetStateBeforeImportRender() {
  activeExerciseId = null;
  modalExerciseId = activeExerciseId;
  replacingExerciseId = null;
  editingSetContext = null;
  workoutActionFeedbackMessage = "";
  workoutActionFeedbackType = "info";
}

function applyImportedDataPayload(payload, storage = getStorage()) {
  USER_STORAGE_KEYS.forEach((key) => {
    if (!Object.prototype.hasOwnProperty.call(payload.values, key)) {
      storage.removeItem(key);
      return;
    }

    writeImportedStorageValue(storage, key, payload.values[key]);
  });

  resetStateBeforeImportRender();
  reloadApplicationStateFromStorage();
  saveActiveWorkoutTemplateId();
  saveWorkoutState();
  saveCompletedWorkouts();
  saveActiveCycle();

  return { ok: true, reason: "imported" };
}

function importUserDataFromText(text, options = {}) {
  const parsed = safeJsonParse(text);
  if (!parsed) {
    if (!options.silent) {
      showDataTransferAlert(DATA_IMPORT_INVALID_JSON_MESSAGE);
    }
    return { ok: false, reason: "invalid_json" };
  }

  const validation = validateDataImportPayload(parsed);
  if (!validation.ok) {
    if (!options.silent) {
      showDataTransferAlert(validation.message);
    }
    return { ok: false, reason: validation.reason };
  }

  const confirmation = shouldImportDataPayload(validation.payload, options);
  if (!confirmation.confirmed) {
    return { ok: false, reason: "cancelled", message: confirmation.message };
  }

  const result = applyImportedDataPayload(validation.payload);
  if (result.ok && !options.silentSuccess) {
    showDataTransferAlert(DATA_IMPORT_SUCCESS_MESSAGE);
  }

  return {
    ok: true,
    reason: "imported",
    message: confirmation.message,
    payload: validation.payload
  };
}

async function readTextFile(file) {
  if (!file) {
    throw new Error("missing_file");
  }

  if (typeof file.text === "function") {
    return file.text();
  }

  if (typeof FileReader === "function") {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.onerror = () => reject(reader.error || new Error("file_read_failed"));
      reader.readAsText(file);
    });
  }

  throw new Error("file_read_unsupported");
}

async function importUserDataFromFile(file, options = {}) {
  try {
    const text = await readTextFile(file);
    return importUserDataFromText(text, options);
  } catch {
    if (!options.silent) {
      showDataTransferAlert(DATA_IMPORT_READ_ERROR_MESSAGE);
    }
    return { ok: false, reason: "read_failed" };
  }
}

function createAiProgramImportIdSeed(date = new Date()) {
  return [
    "user-ai-program",
    `${date.getFullYear()}${formatDataExportFilePart(date.getMonth() + 1)}${formatDataExportFilePart(date.getDate())}`,
    `${formatDataExportFilePart(date.getHours())}${formatDataExportFilePart(date.getMinutes())}${formatDataExportFilePart(date.getSeconds())}`
  ].join("-");
}

function createAiProgramImportOptions(options = {}) {
  return {
    idSeed: getUserTrainingProgramString(options.idSeed, createAiProgramImportIdSeed()),
    existingPrograms: getTrainingPrograms()
  };
}

function writeUserTrainingProgramsToStorage(programs, storage = getStorage()) {
  storage.setItem(STORAGE_KEY_USER_TRAINING_PROGRAMS, stringifyUserTrainingPrograms(programs));
}

function renderAfterAiProgramImport() {
  renderToday();
  renderProgress();
}

function importAiProgramFromText(text, options = {}) {
  const storage = options.storage || getStorage();
  const validation = validateAiProgramImportJson(text, createAiProgramImportOptions(options));

  if (!validation.ok) {
    if (!options.silent) {
      showDataTransferAlert(validation.message);
    }
    return validation;
  }

  const nextPrograms = sanitizeStoredUserTrainingPrograms([...userTrainingPrograms, validation.program]);
  writeUserTrainingProgramsToStorage(nextPrograms, storage);
  loadUserTrainingProgramsFromStorage(storage);
  renderAfterAiProgramImport();

  if (!options.silentSuccess) {
    showDataTransferAlert(AI_PROGRAM_IMPORT_SUCCESS_MESSAGE);
  }

  return {
    ok: true,
    reason: "imported",
    program: validation.program
  };
}

async function importAiProgramFromFile(file, options = {}) {
  try {
    const text = await readTextFile(file);
    return importAiProgramFromText(text, options);
  } catch {
    if (!options.silent) {
      showDataTransferAlert(AI_PROGRAM_IMPORT_READ_ERROR_MESSAGE);
    }
    return { ok: false, reason: "read_failed" };
  }
}

function formatDataExportFilePart(value) {
  return String(value).padStart(2, "0");
}

function createDataExportFileName(date = new Date()) {
  return [
    DATA_EXPORT_FILE_PREFIX,
    `${date.getFullYear()}-${formatDataExportFilePart(date.getMonth() + 1)}-${formatDataExportFilePart(date.getDate())}`,
    `${formatDataExportFilePart(date.getHours())}-${formatDataExportFilePart(date.getMinutes())}-${formatDataExportFilePart(date.getSeconds())}`
  ].join("-") + ".json";
}

function createAiPlanningExportFileName(date = new Date()) {
  return [
    AI_PLANNING_EXPORT_FILE_PREFIX,
    `${date.getFullYear()}-${formatDataExportFilePart(date.getMonth() + 1)}-${formatDataExportFilePart(date.getDate())}`,
    `${formatDataExportFilePart(date.getHours())}-${formatDataExportFilePart(date.getMinutes())}-${formatDataExportFilePart(date.getSeconds())}`
  ].join("-") + ".json";
}

function downloadJsonPayloadFile(payload, fileName) {
  const urlApi =
    typeof window !== "undefined" && window.URL && typeof window.URL.createObjectURL === "function"
      ? window.URL
      : typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
        ? URL
        : null;
  const BlobCtor =
    typeof Blob === "function"
      ? Blob
      : typeof window !== "undefined" && typeof window.Blob === "function"
        ? window.Blob
        : null;

  if (!urlApi || !BlobCtor || typeof document === "undefined" || typeof document.createElement !== "function") {
    return false;
  }

  const blob = new BlobCtor([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8"
  });
  const objectUrl = urlApi.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  link.rel = "noopener";

  if (document.body && typeof document.body.appendChild === "function") {
    document.body.appendChild(link);
  }

  if (typeof link.click === "function") {
    link.click();
  }

  if (link.parentNode && typeof link.parentNode.removeChild === "function") {
    link.parentNode.removeChild(link);
  }

  urlApi.revokeObjectURL(objectUrl);
  return true;
}

function exportUserData() {
  const payload = createDataExportPayload(getStorage());
  const fileName = createDataExportFileName();
  const ok = downloadJsonPayloadFile(payload, fileName);

  if (!ok) {
    showDataTransferAlert("Не удалось экспортировать данные.");
  }

  return { ok, fileName, payload };
}

function exportAiPlanningData() {
  const payload = createAiPlanningExportPayload();
  const fileName = createAiPlanningExportFileName();
  const ok = downloadJsonPayloadFile(payload, fileName);

  if (!ok) {
    showDataTransferAlert(AI_PLANNING_EXPORT_ERROR_MESSAGE);
  }

  return { ok, fileName, payload };
}

function exportAiCycleAnalysisData() {
  if (!activeCycle) {
    showDataTransferAlert(AI_ANALYSIS_EXPORT_NO_CYCLE_MESSAGE);
    return { ok: false, reason: "no_active_cycle" };
  }

  const payload = createAiCycleAnalysisExportPayload();
  const fileName = createAiAnalysisExportFileName();
  const ok = downloadJsonPayloadFile(payload, fileName);

  if (!ok) {
    showDataTransferAlert("Не удалось экспортировать отчёт для ИИ-анализа.");
  }

  return { ok, fileName, payload };
}

function saveDevDemoBackup(options = {}) {
  const storage = getStorage();
  const backupExists = hasDevDemoBackup();
  if (backupExists && !options.skipExistingBackupConfirm) {
    const confirmed = confirmDevDemoAction(
      "Dev-бэкап уже существует. Если продолжить, старый dev-бэкап будет перезаписан текущими данными. Продолжить?"
    );
    if (!confirmed) {
      return { ok: false, reason: "backup_overwrite_cancelled" };
    }
  }

  storage.setItem(STORAGE_KEY_DEV_DEMO_BACKUP, JSON.stringify(createDevDemoBackupSnapshot()));
  return { ok: true, reason: backupExists ? "backup_overwritten" : "backup_created" };
}

function getDevDemoBackupSnapshot() {
  const storage = getStorage();
  const parsed = safeJsonParse(storage.getItem(STORAGE_KEY_DEV_DEMO_BACKUP));
  if (!parsed || typeof parsed !== "object" || !parsed.values || typeof parsed.values !== "object") {
    return null;
  }

  return parsed;
}

function setDevDemoFeedback(message, type = "info") {
  devDemoFeedbackMessage = getStringValue(message, "");
  devDemoFeedbackType = type === "success" || type === "warning" || type === "error" ? type : "info";
  renderDevDemoControls();
}

function reloadApplicationStateFromStorage() {
  loadUserTrainingProgramsFromStorage();
  activeCycle = loadActiveCycle();
  resetPendingActiveCycleSetup();
  activeWorkoutTemplateId = loadActiveWorkoutTemplateId();
  workoutState = loadWorkoutState(activeWorkoutTemplateId);
  completedWorkouts = loadCompletedWorkouts();
  ensureActiveExercise();
  renderTodayTemplateSection();
  renderWorkout();
  renderHistory();
  renderProgress();
  renderLibrary();
  renderDevDemoControls();
}

function applyDevDemoState(demoState) {
  activeCycle = demoState.activeCycle;
  completedWorkouts = demoState.completedWorkouts;
  activeWorkoutTemplateId = demoState.activeWorkoutTemplateId;
  workoutState = createEmptyWorkoutState(activeWorkoutTemplateId);
  activeExerciseId = null;
  modalExerciseId = activeExerciseId;
  replacingExerciseId = null;
  editingSetContext = null;
  saveActiveCycle();
  saveCompletedWorkouts();
  saveActiveWorkoutTemplateId();
  saveWorkoutState();
  reloadApplicationStateFromStorage();
}

function loadDevDemoCycle(options = {}) {
  if (!isDevDemoMode() && !options.allowNonDevForTest) {
    return { ok: false, reason: "not_dev_mode" };
  }

  if (!options.skipConfirm) {
    const confirmed = confirmDevDemoAction(
      "Загрузить демо-цикл? Текущие данные будут сохранены в dev-бэкап, а затем заменены демо-историей."
    );
    if (!confirmed) {
      return { ok: false, reason: "cancelled" };
    }
  }

  const backupResult = saveDevDemoBackup({
    skipExistingBackupConfirm: Boolean(options.skipExistingBackupConfirm)
  });
  if (!backupResult.ok) {
    return backupResult;
  }

  applyDevDemoState(createDevDemoState());
  setDevDemoFeedback("Демо-цикл загружен: 20 из 24 тренировок.", "success");
  return { ok: true, reason: "loaded", backupReason: backupResult.reason };
}

function restoreDevDemoBackup(options = {}) {
  if (!isDevDemoMode() && !options.allowNonDevForTest) {
    return { ok: false, reason: "not_dev_mode" };
  }

  const backup = getDevDemoBackupSnapshot();
  if (!backup) {
    setDevDemoFeedback("Dev-бэкап не найден.", "warning");
    return { ok: false, reason: "backup_missing" };
  }

  if (!options.skipConfirm) {
    const confirmed = confirmDevDemoAction("Восстановить данные до демо из dev-бэкапа?");
    if (!confirmed) {
      return { ok: false, reason: "cancelled" };
    }
  }

  const storage = getStorage();
  APP_STORAGE_KEYS.forEach((key) => {
    const value = Object.prototype.hasOwnProperty.call(backup.values, key) ? backup.values[key] : null;
    if (value === null || typeof value === "undefined") {
      storage.removeItem(key);
      return;
    }

    storage.setItem(key, value);
  });
  storage.removeItem(STORAGE_KEY_DEV_DEMO_BACKUP);
  reloadApplicationStateFromStorage();
  setDevDemoFeedback("Данные до демо восстановлены. Dev-бэкап удалён.", "success");
  return { ok: true, reason: "restored" };
}

function loadActiveWorkoutTemplateId() {
  const storage = getStorage();
  const rawTemplateId = storage.getItem(STORAGE_KEY_ACTIVE_WORKOUT_TEMPLATE);
  return normalizeActiveWorkoutTemplateId(rawTemplateId);
}

function saveActiveWorkoutTemplateId() {
  const storage = getStorage();
  storage.setItem(STORAGE_KEY_ACTIVE_WORKOUT_TEMPLATE, activeWorkoutTemplateId);
}

function createActiveCycleId() {
  return `cycle-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function getActiveCycleTemplates(cycle = activeCycle) {
  return getTrainingProgramTemplates(getActiveCycleProgramId(cycle)).filter((template) => isSelectableWorkoutTemplate(template));
}

function createActiveCycleSnapshotTemplateForSource(template, orderIndex, sourceExercises = null) {
  const sourceBySlotId = new Map();
  if (Array.isArray(sourceExercises)) {
    sourceExercises.forEach((exercise) => {
      if (!exercise || typeof exercise !== "object") {
        return;
      }

      const slotId = getStringValue(exercise.slotId, "");
      if (!slotId || sourceBySlotId.has(slotId)) {
        return;
      }

      sourceBySlotId.set(slotId, exercise);
    });
  }

  const exercises = Array.isArray(template.exercises)
    ? template.exercises.map((exercise, exerciseIndex) => {
        const sourceExercise = sourceBySlotId.get(exercise.slotId) || null;
        return {
          slotId: getStringValue(exercise.slotId, `slot-${exerciseIndex + 1}`),
          slotName: getStringValue(sourceExercise && sourceExercise.slotName, getStringValue(exercise.slotName, "")),
          selectedExerciseId: getStringValue(
            sourceExercise && sourceExercise.selectedExerciseId,
            getStringValue(exercise.selectedExerciseId, "")
          ),
          plannedSets: pickPlannedSetsValue(
            sourceExercise ? sourceExercise.plannedSets : null,
            normalizePlannedSetsValue(exercise.plannedSets)
          )
        };
      })
    : [];

  return {
    templateId: getStringValue(template.id, `template-${orderIndex + 1}`),
    templateName: getStringValue(template.name, "Тренировка"),
    orderIndex,
    exercises
  };
}

function createActiveCycleTemplateSnapshot(programId = DEFAULT_TRAINING_PROGRAM_ID) {
  return getTrainingProgramTemplates(programId)
    .filter((template) => isSelectableWorkoutTemplate(template))
    .map((template, orderIndex) => createActiveCycleSnapshotTemplateForSource(template, orderIndex));
}

function createActiveCycleState(options = {}) {
  const programId = normalizeTrainingProgramId(options.programId);
  const templates = getActiveCycleTemplates({ programId });
  const totalRotations = normalizeActiveCycleRotationCount(options.totalRotations);
  const workoutsPerRotation = getDefaultActiveCycleWorkoutsPerRotation({ programId });
  const totalTargetWorkouts = getActiveCycleTotalTargetWorkouts(totalRotations, workoutsPerRotation);

  return {
    id: createActiveCycleId(),
    programId,
    programName: getTrainingProgramName(programId),
    name: getActiveCycleName(totalRotations),
    status: "active",
    startedAt: new Date().toISOString(),
    totalRotations,
    workoutsPerRotation,
    totalTargetWorkouts,
    templateIds: templates.map((template) => template.id),
    templateSnapshot: createActiveCycleTemplateSnapshot(programId)
  };
}

function sanitizeActiveCycleSnapshotExercise(raw, index) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  return {
    slotId: getStringValue(raw.slotId, `slot-${index + 1}`),
    slotName: getStringValue(raw.slotName, ""),
    selectedExerciseId: getStringValue(raw.selectedExerciseId, ""),
    plannedSets: normalizePlannedSetsValue(raw.plannedSets)
  };
}

function sanitizeActiveCycleSnapshotTemplate(raw, index) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const exercises = Array.isArray(raw.exercises)
    ? raw.exercises
        .map((item, itemIndex) => sanitizeActiveCycleSnapshotExercise(item, itemIndex))
        .filter((item) => item !== null)
    : [];

  return {
    templateId: getStringValue(raw.templateId, `template-${index + 1}`),
    templateName: getStringValue(raw.templateName, "Тренировка"),
    orderIndex: Number.isInteger(raw.orderIndex) && raw.orderIndex >= 0 ? raw.orderIndex : index,
    exercises
  };
}

function sanitizeActiveCycle(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const rawProgramId = getStringValue(raw.programId, "");
  const programId = normalizeTrainingProgramId(raw.programId);
  const fallbackProgramName = getTrainingProgramName(programId);
  const shouldTrustStoredProgramData = !rawProgramId || rawProgramId === programId;
  const templates = getActiveCycleTemplates({ programId });
  const fallbackTemplateIds = templates.map((template) => template.id);
  const templateIds = shouldTrustStoredProgramData && Array.isArray(raw.templateIds)
    ? raw.templateIds.map((item) => getStringValue(item, "")).filter(Boolean)
    : fallbackTemplateIds;
  const templateSnapshot = shouldTrustStoredProgramData && Array.isArray(raw.templateSnapshot)
    ? raw.templateSnapshot
        .map((item, index) => sanitizeActiveCycleSnapshotTemplate(item, index))
        .filter((item) => item !== null)
    : createActiveCycleTemplateSnapshot(programId);
  const metrics = getSanitizedActiveCycleMetrics(raw, getDefaultActiveCycleWorkoutsPerRotation({ programId }));

  return {
    id: getStringValue(raw.id, createActiveCycleId()),
    programId,
    programName: shouldTrustStoredProgramData ? getTrustedTrainingProgramName(programId, raw.programName) : fallbackProgramName,
    name: metrics.name,
    status: raw.status === "active" ? "active" : "active",
    startedAt: getStringValue(raw.startedAt, new Date().toISOString()),
    totalRotations: metrics.totalRotations,
    workoutsPerRotation: metrics.workoutsPerRotation,
    totalTargetWorkouts: metrics.totalTargetWorkouts,
    templateIds: templateIds.length > 0 ? templateIds : fallbackTemplateIds,
    templateSnapshot
  };
}

function getNormalizedActiveCycleTemplateSnapshot(cycle = activeCycle) {
  const templates = getActiveCycleTemplates(cycle);
  const fallbackSnapshot = templates.map((template, orderIndex) =>
    createActiveCycleSnapshotTemplateForSource(template, orderIndex)
  );

  if (!cycle || !Array.isArray(cycle.templateSnapshot) || cycle.templateSnapshot.length === 0) {
    return fallbackSnapshot;
  }

  const snapshotByTemplateId = new Map();
  cycle.templateSnapshot.forEach((item, index) => {
    const normalizedItem = sanitizeActiveCycleSnapshotTemplate(item, index);
    if (!normalizedItem) {
      return;
    }

    snapshotByTemplateId.set(normalizedItem.templateId, normalizedItem);
  });

  return templates.map((template, orderIndex) => {
    const existing = snapshotByTemplateId.get(template.id);
    if (!existing) {
        return createActiveCycleSnapshotTemplateForSource(template, orderIndex);
    }

    const snapshotBySlotId = new Map();
    existing.exercises.forEach((exercise) => {
      snapshotBySlotId.set(exercise.slotId, exercise);
    });

    return createActiveCycleSnapshotTemplateForSource(
      {
        ...template,
        name: getStringValue(existing.templateName, template.name),
        exercises: template.exercises.map((templateExercise) => {
          const snapshotExercise = snapshotBySlotId.get(templateExercise.slotId) || null;
          if (!snapshotExercise) {
            return templateExercise;
          }

          const selectedExerciseId = getStringValue(snapshotExercise.selectedExerciseId, templateExercise.selectedExerciseId);
          const isAllowedSelectedExercise = isLibraryExerciseAllowedForSlot(
            selectedExerciseId,
            templateExercise.slotId,
            templateExercise.slotRole
          );

          return {
            ...templateExercise,
            slotName: getStringValue(snapshotExercise.slotName, templateExercise.slotName),
            selectedExerciseId: isAllowedSelectedExercise ? selectedExerciseId : templateExercise.selectedExerciseId,
            plannedSets: pickPlannedSetsValue(snapshotExercise.plannedSets, templateExercise.plannedSets)
          };
        })
      },
      orderIndex
    );
  });
}

function getActiveCycleSnapshotTemplate(templateId, cycle = activeCycle) {
  const normalizedTemplateId = getStringValue(templateId, "");
  if (!normalizedTemplateId || !cycle) {
    return null;
  }

  return getNormalizedActiveCycleTemplateSnapshot(cycle).find((item) => item.templateId === normalizedTemplateId) || null;
}

function getCycleAwareTemplate(templateId, cycle = activeCycle) {
  const template = getCurrentWorkoutTemplateById(templateId, cycle);
  if (!template) {
    return null;
  }

  const snapshotTemplate = getActiveCycleSnapshotTemplate(template.id, cycle);
  if (!snapshotTemplate) {
    return template;
  }

  const snapshotBySlotId = new Map();
  snapshotTemplate.exercises.forEach((exercise) => {
    snapshotBySlotId.set(exercise.slotId, exercise);
  });

  return {
    ...template,
    exercises: template.exercises.map((templateExercise) => {
      const snapshotExercise = snapshotBySlotId.get(templateExercise.slotId) || null;
      if (!snapshotExercise) {
        return templateExercise;
      }

      const selectedExerciseId = getStringValue(snapshotExercise.selectedExerciseId, templateExercise.selectedExerciseId);
      const isAllowedSelectedExercise = isLibraryExerciseAllowedForSlot(
        selectedExerciseId,
        templateExercise.slotId,
        templateExercise.slotRole
      );

      return {
        ...templateExercise,
        slotName: getStringValue(snapshotExercise.slotName, templateExercise.slotName),
        selectedExerciseId: isAllowedSelectedExercise ? selectedExerciseId : templateExercise.selectedExerciseId,
        plannedSets: pickPlannedSetsValue(snapshotExercise.plannedSets, templateExercise.plannedSets)
      };
    })
  };
}

function updateActiveCycleTemplateSnapshot(templateId, sourceExercises, cycle = activeCycle) {
  if (!cycle) {
    return false;
  }

  const template = getCurrentWorkoutTemplateById(templateId, cycle);
  if (!template) {
    return false;
  }

  const normalizedSnapshot = getNormalizedActiveCycleTemplateSnapshot(cycle);
  activeCycle.templateSnapshot = normalizedSnapshot.map((item) => {
    if (item.templateId !== template.id) {
      return item;
    }

    return createActiveCycleSnapshotTemplateForSource(template, item.orderIndex, sourceExercises);
  });
  saveActiveCycle();
  return true;
}

function loadActiveCycle() {
  const storage = getStorage();
  const raw = storage.getItem(STORAGE_KEY_ACTIVE_CYCLE);
  return sanitizeActiveCycle(safeJsonParse(raw));
}

function saveActiveCycle() {
  const storage = getStorage();
  if (!activeCycle) {
    storage.removeItem(STORAGE_KEY_ACTIVE_CYCLE);
    return;
  }

  storage.setItem(STORAGE_KEY_ACTIVE_CYCLE, JSON.stringify(activeCycle));
}

function safeJsonParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function toNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function sanitizeTechniqueQuality(value, fallback = "normal") {
  if (value === "normal" || value === "unstable" || value === "bad") {
    return value;
  }
  return fallback;
}

function createSetId() {
  return `set-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function sanitizeSet(raw, index) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const weight = toNumber(raw.weight);
  const reps = toNumber(raw.reps);

  if (weight === null || weight < 0 || reps === null || reps < 1) {
    return null;
  }

  return {
    id: typeof raw.id === "string" && raw.id ? raw.id : createSetId(),
    setNumber: Number.isInteger(raw.setNumber) && raw.setNumber > 0 ? raw.setNumber : index + 1,
    weight,
    reps: Math.round(reps),
    createdAt: typeof raw.createdAt === "string" && raw.createdAt ? raw.createdAt : new Date().toISOString()
  };
}

function normalizeSetNumbers(sets) {
  return sets.map((set, index) => {
    return {
      ...set,
      setNumber: index + 1
    };
  });
}

function sanitizeWorkoutState(raw, templateId = activeWorkoutTemplateId) {
  const template = getCycleAwareTemplate(templateId);
  const state = createEmptyWorkoutState(template.id);

  if (!raw || typeof raw !== "object") {
    return state;
  }

  if (Array.isArray(raw.exercises)) {
    const hasSlotData = raw.exercises.some(
      (rawExercise) => rawExercise && typeof rawExercise === "object" && typeof rawExercise.slotId === "string"
    );

    if (!hasSlotData && raw.exercises.length > 0) {
      const migratedState = createEmptyWorkoutState(template.id);
      migratedState.exercises = migratedState.exercises.map((templateExercise) => {
        const legacyExercise = raw.exercises.find((item) => {
          if (!item || typeof item !== "object") {
            return false;
          }

          return item.id === templateExercise.selectedExerciseId || item.sourceLibraryExerciseId === templateExercise.selectedExerciseId;
        });

        if (!legacyExercise || !Array.isArray(legacyExercise.sets)) {
          return templateExercise;
        }

        return {
          ...templateExercise,
          sets: normalizeSetNumbers(
            legacyExercise.sets
              .map((item, index) => sanitizeSet(item, index))
              .filter((item) => item !== null)
          )
        };
      });
      migratedState.exercises = createSlotWorkoutExercises(migratedState.exercises, template);
      return migratedState;
    }

    const seenIds = new Set();
    const sanitizedExercises = raw.exercises
      .map((rawExercise) => {
        if (!rawExercise || typeof rawExercise !== "object") {
          return null;
        }

        const id = getStringValue(rawExercise.id, "");
        if (!id || seenIds.has(id)) {
          return null;
        }

        seenIds.add(id);

        const sourceLibraryExerciseId =
          typeof rawExercise.sourceLibraryExerciseId === "string" && rawExercise.sourceLibraryExerciseId.trim()
            ? rawExercise.sourceLibraryExerciseId.trim()
            : null;

        const librarySource = getLibraryExerciseById(sourceLibraryExerciseId || id);
        const templateSource = getTemplateExerciseById(id, template);
        const fallbackSource = librarySource || templateSource || {};
        const selectedExerciseId =
          typeof rawExercise.selectedExerciseId === "string" && rawExercise.selectedExerciseId.trim()
            ? rawExercise.selectedExerciseId.trim()
            : sourceLibraryExerciseId || (librarySource ? librarySource.id : templateSource && templateSource.selectedExerciseId);

        const rawSets = Array.isArray(rawExercise.sets) ? rawExercise.sets : [];
        const sets = normalizeSetNumbers(
          rawSets
            .map((item, index) => sanitizeSet(item, index))
            .filter((item) => item !== null)
        );

        return createWorkoutExercise({
          id,
          slotId: getStringValue(rawExercise.slotId, templateSource ? templateSource.slotId || "" : ""),
          slotName: getStringValue(rawExercise.slotName, templateSource ? templateSource.slotName || "" : ""),
          slotRole: getStringValue(rawExercise.slotRole, templateSource ? templateSource.slotRole || "" : ""),
          slotMuscleSubgroups:
            Array.isArray(rawExercise.slotMuscleSubgroups) && rawExercise.slotMuscleSubgroups.length > 0
              ? rawExercise.slotMuscleSubgroups
              : templateSource && Array.isArray(templateSource.slotMuscleSubgroups)
                ? templateSource.slotMuscleSubgroups
                : [],
          movementPattern: getStringValue(rawExercise.movementPattern, templateSource ? templateSource.movementPattern || "" : ""),
          selectedExerciseId,
          plannedSets: pickPlannedSetsValue(rawExercise.plannedSets, templateSource ? templateSource.plannedSets : null),
          fallbackName: getStringValue(rawExercise.name, fallbackSource.name || ""),
          fallbackTargetMuscle: getStringValue(rawExercise.targetMuscle, fallbackSource.targetMuscle || ""),
          fallbackTargetMuscleLabel: getStringValue(rawExercise.targetMuscleLabel, fallbackSource.targetMuscleLabel || ""),
          fallbackRole: getStringValue(rawExercise.role, getExerciseRoleValue(fallbackSource, "")),
          fallbackRepRange: getStringValue(rawExercise.repRange, fallbackSource.repRange || ""),
          fallbackRest: getStringValue(rawExercise.rest, fallbackSource.rest || ""),
          fallbackHint: getStringValue(rawExercise.hint, fallbackSource.hint || ""),
          sourceLibraryExerciseId: sourceLibraryExerciseId || (librarySource ? librarySource.id : null),
          sets
        });
      })
      .filter((exercise) => exercise !== null);

    state.exercises = createSlotWorkoutExercises(sanitizedExercises, template);
    return state;
  }

  // Migration from previous single-exercise shape.
  if (Array.isArray(raw.sets) && state.exercises.length > 0) {
    const migratedSets = normalizeSetNumbers(
      raw.sets
        .map((item, index) => sanitizeSet(item, index))
        .filter((item) => item !== null)
    );

    state.exercises[0].sets = migratedSets;
  }

  return state;
}

function loadWorkoutState(templateId = activeWorkoutTemplateId) {
  const normalizedTemplateId = normalizeActiveWorkoutTemplateId(templateId);
  const storage = getStorage();
  const raw = storage.getItem(STORAGE_KEY_WORKOUT);

  if (!raw) {
    return createEmptyWorkoutState(normalizedTemplateId);
  }

  return sanitizeWorkoutState(safeJsonParse(raw), normalizedTemplateId);
}

function saveWorkoutState() {
  const storage = getStorage();
  storage.setItem(STORAGE_KEY_WORKOUT, JSON.stringify(workoutState));
}

function createCompletedWorkoutId() {
  return `completed-workout-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function getRecordedSetCount(workout = workoutState) {
  if (!workout || !Array.isArray(workout.exercises)) {
    return 0;
  }

  return workout.exercises.reduce((total, exercise) => {
    return total + (Array.isArray(exercise.sets) ? exercise.sets.length : 0);
  }, 0);
}

function sanitizeCompletedSetSnapshot(raw, index) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const weight = toNumber(raw.weight);
  const reps = toNumber(raw.reps);

  if (reps === null || reps < 1) {
    return null;
  }

  return {
    setNumber: Number.isInteger(raw.setNumber) && raw.setNumber > 0 ? raw.setNumber : index + 1,
    weight: weight !== null && weight >= 0 ? weight : null,
    reps: Math.round(reps)
  };
}

function sanitizeCompletedExerciseSnapshot(raw, index) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const sets = Array.isArray(raw.sets)
    ? raw.sets
        .map((item, itemIndex) => sanitizeCompletedSetSnapshot(item, itemIndex))
        .filter((item) => item !== null)
    : [];

  return {
    id: getStringValue(raw.id, `completed-exercise-${index + 1}`),
    cycleId: getStringValue(raw.cycleId, ""),
    templateId: getStringValue(raw.templateId, ""),
    slotId: getStringValue(raw.slotId, ""),
    slotName: getStringValue(raw.slotName, ""),
    slotRole: getStringValue(raw.slotRole, ""),
    selectedExerciseId: getStringValue(raw.selectedExerciseId, ""),
    exerciseName: getStringValue(raw.exerciseName, getStringValue(raw.name, "Упражнение")),
    targetMuscle: getStringValue(raw.targetMuscle, "unknown"),
    targetMuscleLabel: getStringValue(raw.targetMuscleLabel, "Мышца"),
    muscleSubgroups: toNormalizedStringArray(raw.muscleSubgroups),
    plannedSets: normalizePlannedSetsValue(raw.plannedSets),
    sets
  };
}

function sanitizeCompletedWorkoutSummary(raw, fallbackExerciseCount, fallbackRecordedSetCount) {
  const exerciseCount = toNumber(raw && raw.exerciseCount);
  const recordedSetCount = toNumber(raw && raw.recordedSetCount);

  return {
    exerciseCount: Number.isInteger(exerciseCount) && exerciseCount >= 0 ? exerciseCount : fallbackExerciseCount,
    recordedSetCount:
      Number.isInteger(recordedSetCount) && recordedSetCount >= 0 ? recordedSetCount : fallbackRecordedSetCount
  };
}

function sanitizeCompletedWorkoutSnapshot(raw, index) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const templateId = getStringValue(raw.templateId, "");
  const rawProgramId = getStringValue(raw.programId, "");
  const fallbackProgramContext = getTrainingProgramContextForTemplateId(templateId);
  const programId = rawProgramId ? normalizeTrainingProgramId(rawProgramId) : fallbackProgramContext.programId;
  const shouldTrustStoredProgramData = Boolean(rawProgramId) && rawProgramId === programId;
  const exercises = Array.isArray(raw.exercises)
    ? raw.exercises
        .map((item, itemIndex) => sanitizeCompletedExerciseSnapshot(item, itemIndex))
        .filter((item) => item !== null)
    : [];
  const fallbackExerciseCount = exercises.length;
  const fallbackRecordedSetCount = exercises.reduce((total, exercise) => total + exercise.sets.length, 0);

  return {
    id: getStringValue(raw.id, `completed-workout-${index + 1}`),
    completedAt:
      typeof raw.completedAt === "string" && raw.completedAt.trim() ? raw.completedAt.trim() : new Date().toISOString(),
    programId,
    programName: shouldTrustStoredProgramData
      ? getTrustedTrainingProgramName(programId, raw.programName)
      : fallbackProgramContext.programName,
    cycleId: getStringValue(raw.cycleId, ""),
    cycleName: getStringValue(raw.cycleName, ""),
    cycleWorkoutIndex: Number.isInteger(raw.cycleWorkoutIndex) && raw.cycleWorkoutIndex > 0 ? raw.cycleWorkoutIndex : null,
    rotationNumber: Number.isInteger(raw.rotationNumber) && raw.rotationNumber > 0 ? raw.rotationNumber : null,
    workoutNumberInRotation:
      Number.isInteger(raw.workoutNumberInRotation) && raw.workoutNumberInRotation > 0 ? raw.workoutNumberInRotation : null,
    templateId,
    templateName: getStringValue(raw.templateName, getStringValue(raw.name, "Тренировка")),
    sourceWorkoutId: getStringValue(raw.sourceWorkoutId, ""),
    exercises,
    summary: sanitizeCompletedWorkoutSummary(raw.summary, fallbackExerciseCount, fallbackRecordedSetCount)
  };
}

function loadCompletedWorkouts() {
  const storage = getStorage();
  const raw = storage.getItem(STORAGE_KEY_COMPLETED_WORKOUTS);

  if (!raw) {
    return [];
  }

  const parsed = safeJsonParse(raw);
  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed
    .map((item, index) => sanitizeCompletedWorkoutSnapshot(item, index))
    .filter((item) => item !== null);
}

function saveCompletedWorkouts() {
  const storage = getStorage();
  storage.setItem(STORAGE_KEY_COMPLETED_WORKOUTS, JSON.stringify(completedWorkouts));
}

function createCompletedWorkoutExerciseSnapshot(exercise, context = {}) {
  const exerciseData = getWorkoutExerciseDisplayData(exercise);
  const librarySource = getWorkoutExerciseLibrarySource(exercise);
  const snapshotSets = Array.isArray(exercise.sets)
    ? exercise.sets
        .map((item, index) => sanitizeCompletedSetSnapshot(item, index))
        .filter((item) => item !== null)
    : [];

  return {
    id: getStringValue(exercise.id, "completed-exercise"),
    cycleId: getStringValue(context.cycleId, ""),
    templateId: getStringValue(context.templateId, getStringValue(workoutState.id, activeWorkoutTemplateId)),
    slotId: getStringValue(exercise.slotId, ""),
    slotName: getStringValue(exercise.slotName, ""),
    slotRole: getStringValue(exercise.slotRole, ""),
    selectedExerciseId: getWorkoutExerciseSelectedId(exercise),
    exerciseName: getStringValue(exerciseData.name, "Упражнение"),
    targetMuscle: getStringValue(exerciseData.targetMuscle, "unknown"),
    targetMuscleLabel: getStringValue(exerciseData.targetMuscleLabel, "Мышца"),
    muscleSubgroups: librarySource ? toNormalizedStringArray(librarySource.muscleSubgroups) : toNormalizedStringArray(exercise.slotMuscleSubgroups),
    plannedSets: normalizePlannedSetsValue(exercise.plannedSets),
    sets: snapshotSets
  };
}

function getCompletedWorkoutCycleContext(workout = workoutState, cycle = activeCycle, source = completedWorkouts) {
  if (!cycle) {
    return null;
  }

  const decision = getActiveCycleWorkoutCreditDecision(workout, cycle, source);

  return {
    programId: getActiveCycleProgramId(cycle),
    programName: getActiveCycleProgramName(cycle),
    cycleId: cycle.id,
    cycleName: getStringValue(cycle.name, ACTIVE_CYCLE_NAME),
    cycleWorkoutIndex: decision.countsForCycle ? decision.creditedCycleWorkoutIndex : null,
    rotationNumber: decision.countsForCycle ? decision.rotationNumber : null,
    workoutNumberInRotation: decision.countsForCycle ? decision.workoutNumberInRotation : null
  };
}

function createCompletedWorkoutSnapshot(workout = workoutState, cycleContext = null) {
  const templateId = getStringValue(workout.id, activeWorkoutTemplateId);
  const templateName = getStringValue(workout.name, "Тренировка");
  const fallbackProgramContext = getTrainingProgramContextForTemplateId(templateId);
  const programId = cycleContext ? getStringValue(cycleContext.programId, fallbackProgramContext.programId) : fallbackProgramContext.programId;
  const programName = cycleContext ? getStringValue(cycleContext.programName, fallbackProgramContext.programName) : fallbackProgramContext.programName;
  const exercises = Array.isArray(workout.exercises)
    ? workout.exercises.map((exercise) =>
        createCompletedWorkoutExerciseSnapshot(exercise, {
          cycleId: cycleContext ? cycleContext.cycleId : "",
          templateId
        })
      )
    : [];

  return {
    id: createCompletedWorkoutId(),
    completedAt: new Date().toISOString(),
    programId,
    programName,
    cycleId: cycleContext ? cycleContext.cycleId : "",
    cycleName: cycleContext ? cycleContext.cycleName : "",
    cycleWorkoutIndex: cycleContext ? cycleContext.cycleWorkoutIndex : null,
    rotationNumber: cycleContext ? cycleContext.rotationNumber : null,
    workoutNumberInRotation: cycleContext ? cycleContext.workoutNumberInRotation : null,
    templateId,
    templateName,
    sourceWorkoutId: getStringValue(workout.id, ""),
    exercises,
    summary: {
      exerciseCount: exercises.length,
      recordedSetCount: getRecordedSetCount(workout)
    }
  };
}

function hasRecordedSets(workout = workoutState) {
  return workout.exercises.some((exercise) => Array.isArray(exercise.sets) && exercise.sets.length > 0);
}

function shouldSwitchWorkoutTemplate() {
  if (!hasRecordedSets()) {
    return true;
  }

  if (typeof window === "undefined" || typeof window.confirm !== "function") {
    return true;
  }

  return window.confirm(SWITCH_TEMPLATE_CONFIRM_MESSAGE);
}

function shouldCompleteWorkout() {
  if (typeof window === "undefined" || typeof window.confirm !== "function") {
    return true;
  }

  return window.confirm(getCompleteWorkoutConfirmMessage(workoutState, activeCycle, completedWorkouts));
}

function shouldResetCurrentWorkout() {
  if (typeof window === "undefined" || typeof window.confirm !== "function") {
    return true;
  }

  return window.confirm(RESET_WORKOUT_CONFIRM_MESSAGE);
}

function applyActiveTemplateState(templateId) {
  const nextTemplateId = normalizeActiveWorkoutTemplateId(templateId);
  activeWorkoutTemplateId = nextTemplateId;
  saveActiveWorkoutTemplateId();
  workoutState = createEmptyWorkoutState(nextTemplateId);
  activeExerciseId = null;
  modalExerciseId = activeExerciseId;
  replacingExerciseId = null;
  clearWorkoutActionFeedback();
  saveWorkoutState();
  renderTodayTemplateSection();
  renderWorkout();
  renderLibrary();
  return workoutState;
}

function selectWorkoutTemplate(templateId, options = {}) {
  const template = findCurrentWorkoutProgramTemplateById(templateId);
  if (!template || !isSelectableWorkoutTemplate(template)) {
    return { ok: false, reason: "not_selectable" };
  }

  if (template.id === activeWorkoutTemplateId) {
    renderTodayTemplateSection();
    renderWorkout();
    return { ok: true, reason: "already_active", templateId: template.id };
  }

  if (!options.skipConfirm && !shouldSwitchWorkoutTemplate()) {
    return { ok: false, reason: "cancelled" };
  }

  applyActiveTemplateState(template.id);
  return { ok: true, reason: "switched", templateId: template.id };
}

function clearWorkoutState() {
  workoutState.exercises = workoutState.exercises.map((exercise) => {
    return {
      ...exercise,
      sets: []
    };
  });
}

function completeWorkout(options = {}) {
  if (!hasRecordedSets()) {
    setWorkoutActionFeedback(EMPTY_WORKOUT_COMPLETE_MESSAGE, "warning");
    return { ok: false, reason: "empty" };
  }

  if (!options.skipConfirm && !shouldCompleteWorkout()) {
    return { ok: false, reason: "cancelled" };
  }

  const cycleContext = getCompletedWorkoutCycleContext(workoutState, activeCycle, completedWorkouts);
  const snapshot = createCompletedWorkoutSnapshot(workoutState, cycleContext);
  completedWorkouts = [snapshot, ...completedWorkouts];
  saveCompletedWorkouts();
  activeHistoryFilterId = normalizeHistoryFilterId(activeHistoryFilterId);
  visibleHistoryCount = HISTORY_PAGE_SIZE;
  expandedHistoryWorkoutIds = new Set();

  workoutState = createEmptyWorkoutState(activeWorkoutTemplateId);
  activeExerciseId = null;
  modalExerciseId = activeExerciseId;
  replacingExerciseId = null;
  clearWorkoutActionFeedback();
  saveWorkoutState();
  renderWorkout();
  renderLibrary();
  renderProgress();
  renderHistory();
  renderTodayTemplateSection();
  setWorkoutActionFeedback(COMPLETE_WORKOUT_SUCCESS_MESSAGE, "success");

  return { ok: true, reason: "saved", completedWorkoutId: snapshot.id };
}

function clearTestWorkout(options = {}) {
  if (!options.skipConfirm && !shouldResetCurrentWorkout()) {
    return false;
  }

  clearWorkoutState();
  ensureActiveExercise();
  clearWorkoutActionFeedback();
  saveWorkoutState();
  renderWorkout();
  setLibraryFeedback("Подходы текущей тренировки удалены. История тренировок сохранена.", "info");
  renderLibrary();
  return true;
}

function getExerciseById(exerciseId) {
  return workoutState.exercises.find((exercise) => exercise.id === exerciseId) || null;
}

function getExerciseReferenceState(exercise) {
  const context = createExerciseReferenceContext(exercise, {
    cycle: activeCycle,
    templateId: getStringValue(workoutState.id, activeWorkoutTemplateId),
    templateName: getStringValue(workoutState.name, "Тренировка")
  });
  const analytics = getExerciseReferenceAnalytics(context, activeCycle, completedWorkouts);

  if (analytics.status === "no_cycle") {
    return { status: "no_cycle", message: analytics.message };
  }

  if (analytics.status === "empty") {
    return {
      status: "empty",
      message: analytics.message,
      task: {
        label: "Текущая задача",
        text: analytics.taskText
      }
    };
  }

  return {
    status: "ready",
    previous: {
      label: `Предыдущий раз · ${formatCompletedWorkoutShortDate(analytics.previousEntry.workout.completedAt)}`,
      profile: analytics.previousText
    },
    best: {
      label: "Лучший рабочий профиль",
      profile: analytics.bestText
    },
    task: {
      label: "Текущая задача",
      text: analytics.taskText
    }
  };
}

function renderExerciseReferenceHtml(exercise) {
  const state = getExerciseReferenceState(exercise);

  if (state.status === "no_cycle") {
    return `
      <div class="exercise-reference-block">
        <h4>Ориентир</h4>
        <p class="small">${escapeHtml(state.message)}</p>
      </div>
    `;
  }

  if (state.status === "empty") {
    return `
      <div class="exercise-reference-block">
        <h4>Ориентир</h4>
        <p class="small">${escapeHtml(state.message)}</p>
        <div class="exercise-reference-row">
          <span>${escapeHtml(state.task.label)}</span>
          <strong>${escapeHtml(state.task.text)}</strong>
        </div>
      </div>
    `;
  }

  return `
    <div class="exercise-reference-block">
      <h4>Ориентир</h4>
      <div class="exercise-reference-row">
        <span>${escapeHtml(state.previous.label)}</span>
        <strong>${escapeHtml(state.previous.profile)}</strong>
      </div>
      <div class="exercise-reference-row">
        <span>${escapeHtml(state.best.label)}</span>
        <strong>${escapeHtml(state.best.profile)}</strong>
      </div>
      <div class="exercise-reference-row">
        <span>${escapeHtml(state.task.label)}</span>
        <strong>${escapeHtml(state.task.text)}</strong>
      </div>
    </div>
  `;
}

function ensureActiveExercise() {
  const hasExercises = workoutState.exercises.length > 0;
  const activeExists = activeExerciseId
    ? workoutState.exercises.some((exercise) => exercise.id === activeExerciseId)
    : false;

  if (activeExerciseId && !activeExists) {
    activeExerciseId = null;
  }

  const modalExists = modalExerciseId
    ? workoutState.exercises.some((exercise) => exercise.id === modalExerciseId)
    : false;

  if (!modalExists) {
    modalExerciseId = activeExerciseId || (hasExercises ? workoutState.exercises[0].id : null);
  }

  const replacingExists = replacingExerciseId
    ? workoutState.exercises.some((exercise) => exercise.id === replacingExerciseId)
    : false;

  if (!replacingExists) {
    replacingExerciseId = null;
  }
}

function renderWorkoutStaticInfo() {
  const workoutName = document.querySelector("#workout-name");
  const workoutStatus = document.querySelector("#workout-status");
  const workoutTemplateNote = document.querySelector("#workout-template-note");
  const statusPresentation = getWorkoutStatusPresentation(workoutState.status);

  if (workoutName) workoutName.textContent = workoutState.name;
  if (workoutStatus) {
    workoutStatus.textContent = statusPresentation.label;
    workoutStatus.className = `status-pill ${statusPresentation.className} workout-status`;
  }
  if (workoutTemplateNote) {
    workoutTemplateNote.textContent = getWorkoutPlanText(workoutState);
  }
}

function renderExerciseCards() {
  const container = document.querySelector("#exercise-cards");
  if (!container) {
    return;
  }

  if (workoutState.exercises.length === 0) {
    container.innerHTML = `
      <article class="card workout-empty-card">
        <h3>Слотная тренировка не найдена</h3>
        <p>В этой версии тренировка собирается только по слотам. Нажмите кнопку ниже, чтобы восстановить стандартные слоты.</p>
        <button class="secondary-action-btn workout-restore-slots-btn" data-restore-slot-workout="true" type="button">Восстановить слотную тренировку</button>
      </article>
    `;
    return;
  }

  container.innerHTML = workoutState.exercises
    .map((exercise, index) => {
      const exerciseData = getWorkoutExerciseDisplayData(exercise);
      const isSlot = isSlotExercise(exercise);
      const replacementState = getExerciseReplacementState(
        exercise,
        activeWorkoutTemplateId,
        activeCycle,
        completedWorkouts
      );
      const canReplaceExercise = isSlot;
      const canUseReplacementInUi = canReplaceExercise && replacementState.canReplace;
      const canDeleteExercise = !isSlot;
      const isActive = exercise.id === activeExerciseId;
      const setCounterText = getSetCounterText(exercise.sets.length);
      const plannedSetsText = getPlannedSetsText(exercise.plannedSets);
      const exerciseReferenceHtml = renderExerciseReferenceHtml(exercise);
      const isReplacing = replacingExerciseId === exercise.id;
      const replacementCandidates = canReplaceExercise ? getReplacementCandidatesForExercise(exercise) : [];
      const replacementPanelHtml = canUseReplacementInUi && isReplacing
        ? `
          <div class="replacement-panel">
            <h4>Подходящие аналоги для этого слота</h4>
            ${
              replacementCandidates.length === 0
                ? '<p class="small">Пока нет подходящих замен в библиотеке.</p>'
                : `<div class="replacement-list">
                    ${replacementCandidates
                      .map((candidate) => {
                        return `
                          <button class="replacement-option-btn" data-replace-workout-exercise-id="${
                            escapeAttr(exercise.id)
                          }" data-replacement-library-exercise-id="${escapeAttr(candidate.id)}" type="button">
                            <strong>${escapeHtml(candidate.name)}</strong>
                            <span>${escapeHtml(candidate.repRange)} · ${escapeHtml(candidate.rest)}</span>
                          </button>
                        `;
                      })
                      .join("")}
                  </div>`
            }
          </div>
        `
        : "";

      const setsHtml = exercise.sets
        .map((set) => {
          const rowParts = [`${formatWeight(set.weight)} \u043a\u0433 \u00d7 ${set.reps}`];
          const rowText = `\u041f\u043e\u0434\u0445\u043e\u0434 ${set.setNumber} \u2014 ${rowParts.join(" \u2014 ")}`;

          return `
            <li class="set-row" data-set-id="${escapeAttr(set.id)}">
              <div class="set-row-head">
                <p class="set-row-text">${escapeHtml(rowText)}</p>
                <div class="set-row-actions">
                  <button class="set-action-btn set-edit-btn" data-edit-set-id="${escapeAttr(set.id)}" data-edit-exercise-id="${escapeAttr(exercise.id)}" type="button">Изменить</button>
                  <button class="set-action-btn set-delete-btn" data-delete-set-id="${escapeAttr(set.id)}" data-delete-exercise-id="${escapeAttr(exercise.id)}" type="button">Удалить</button>
                </div>
              </div>
            </li>
          `;
        })
        .join("");

      return `
        <article class="card workout-exercise-card ${isActive ? "is-active" : ""}" data-exercise-card-id="${escapeAttr(exercise.id)}">
          <button class="exercise-select-btn" data-select-exercise-id="${escapeAttr(exercise.id)}" type="button">
            <p class="eyebrow accent-orange">Упражнение ${index + 1}</p>
            <div class="exercise-head">
              <h3>${escapeHtml(exerciseData.name)}</h3>
              <span class="status-pill ${isActive ? "ok" : "low"}">${escapeHtml(exerciseData.targetMuscleLabel)}</span>
            </div>
            <span class="exercise-toggle-btn">${isActive ? "Свернуть" : "Подробнее"}</span>
          </button>

          <div class="exercise-details">
            <div class="workout-info-list">
              <div class="line-item">
                <span>Целевая мышца</span>
                <strong>${escapeHtml(exerciseData.targetMuscleLabel)}</strong>
              </div>
              <div class="line-item">
                <span>Тип / акцент</span>
                <strong>${escapeHtml(exerciseData.typeAccent)}</strong>
              </div>
              ${
                plannedSetsText
                  ? `<div class="line-item">
                      <span>План</span>
                      <strong>${escapeHtml(plannedSetsText)}</strong>
                    </div>`
                  : ""
              }
              <div class="line-item">
                <span>Диапазон повторений</span>
                <strong>${escapeHtml(exerciseData.repRange)}</strong>
              </div>
              ${exerciseReferenceHtml}
            </div>

            ${
              canReplaceExercise
                ? `${replacementState.message ? `<p class="small slot-lock-note">${escapeHtml(replacementState.message)}</p>` : ""}
            <button class="secondary-action-btn workout-replace-toggle-btn" data-toggle-replacement-exercise-id="${escapeAttr(exercise.id)}" type="button" ${
                    canUseReplacementInUi && replacementCandidates.length > 0 ? "" : "disabled"
                  }>${isReplacing ? "Скрыть замены" : "Заменить упражнение"}</button>
            ${replacementPanelHtml}`
                : ""
            }

            <div class="workout-sets-block">
              <div class="card-title-row">
                <h3>Добавленные подходы</h3>
                <span class="badge badge-blue">${escapeHtml(setCounterText)}</span>
              </div>
              ${exercise.sets.length === 0 ? '<p class="small set-empty-state">Пока нет добавленных подходов.</p>' : ""}
              ${exercise.sets.length > 0 ? `<ul class="set-list">${setsHtml}</ul>` : ""}
            </div>

            <div class="exercise-action-row">
              <button class="cta-button cta-button-blue workout-add-set-btn" data-add-set-exercise-id="${escapeAttr(exercise.id)}" type="button">Добавить подход</button>
              ${
                canDeleteExercise
                  ? `<button class="secondary-action-btn workout-delete-exercise-btn" data-delete-workout-exercise-id="${escapeAttr(exercise.id)}" type="button">Удалить упражнение</button>`
                  : ""
              }
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderWorkoutSummary() {
  renderWorkoutSummaryV2();
}

function renderWorkoutSummaryV2() {
  const totalSetsEl = document.querySelector("#summary-total-sets");
  const remainingEl = document.querySelector("#summary-remaining-sets");
  const muscleSummaryListEl = document.querySelector("#summary-muscle-direct-list");

  if (!totalSetsEl || !remainingEl || !muscleSummaryListEl) {
    return;
  }

  const summary = calculateWorkoutSummaryV2(workoutState);
  const directMuscles = Object.values(summary.directSetsByMuscle);

  if (directMuscles.length === 0) {
    muscleSummaryListEl.innerHTML = `
      <li>
        <span>\u041f\u0440\u044f\u043c\u044b\u0435 \u0440\u0430\u0431\u043e\u0447\u0438\u0435 \u043f\u043e\u0434\u0445\u043e\u0434\u044b \u043f\u043e \u043c\u044b\u0448\u0446\u0430\u043c</span>
        <strong>0 / 0</strong>
      </li>
    `;
  } else {
    muscleSummaryListEl.innerHTML = directMuscles
      .map((item) => {
        return `
          <li>
            <span>${escapeHtml(item.label)}</span>
            <strong>${item.directSets} / ${item.plannedSets}</strong>
          </li>
        `;
      })
      .join("");
  }

  totalSetsEl.textContent = `${summary.recordedSetsTotal} / ${summary.plannedSetsTotal}`;
  remainingEl.textContent = String(summary.remainingSets);
}

function renderWorkoutActionFeedback() {
  const feedback = document.querySelector("#workout-action-feedback");
  if (!feedback) {
    return;
  }

  if (!workoutActionFeedbackMessage) {
    feedback.textContent = "";
    feedback.classList.remove("is-visible");
    feedback.classList.remove("is-success");
    feedback.classList.remove("is-warning");
    return;
  }

  feedback.textContent = workoutActionFeedbackMessage;
  feedback.classList.add("is-visible");
  feedback.classList.toggle("is-success", workoutActionFeedbackType === "success");
  feedback.classList.toggle("is-warning", workoutActionFeedbackType === "warning");
}

function setWorkoutActionFeedback(message, type = "info") {
  workoutActionFeedbackMessage = typeof message === "string" ? message : "";
  workoutActionFeedbackType = type === "success" || type === "warning" ? type : "info";
  renderWorkoutActionFeedback();
}

function clearWorkoutActionFeedback() {
  workoutActionFeedbackMessage = "";
  workoutActionFeedbackType = "info";
}

function renderWorkout() {
  ensureActiveExercise();
  renderWorkoutStaticInfo();
  renderExerciseCards();
  renderWorkoutSummaryV2();
  renderWorkoutActionFeedback();
}

function getExerciseCounterText(count) {
  if (count % 10 === 1 && count % 100 !== 11) {
    return `${count} упражнение`;
  }

  if ([2, 3, 4].includes(count % 10) && ![12, 13, 14].includes(count % 100)) {
    return `${count} упражнения`;
  }

  return `${count} упражнений`;
}

function renderProgressMonitor(overview) {
  const gaugeContainer = document.querySelector("#progress-monitor-gauge-container");
  const cycleButton = document.querySelector("#progress-monitor-view-cycle-btn");
  const blockButton = document.querySelector("#progress-monitor-view-block-btn");
  const completedEl = document.querySelector("#progress-cycle-completed");
  const nextEl = document.querySelector("#progress-cycle-next");

  if (!completedEl || !nextEl) {
    return;
  }

  const view = normalizeProgressMonitorView(activeProgressMonitorView);
  activeProgressMonitorView = view;
  if (cycleButton) {
    cycleButton.classList.toggle("is-active", view === "cycle");
    cycleButton.setAttribute("aria-pressed", view === "cycle" ? "true" : "false");
  }
  if (blockButton) {
    blockButton.classList.toggle("is-active", view === "block");
    blockButton.setAttribute("aria-pressed", view === "block" ? "true" : "false");
  }

  const progress = getActiveCycleProgress(activeCycle, completedWorkouts);
  if (!overview.cycle.isActive || !progress) {
    completedEl.textContent = overview.cycle.completedText;
    nextEl.textContent = overview.cycle.nextText;
    if (gaugeContainer) {
      gaugeContainer.innerHTML = "";
      const gauge = createTodayCycleGaugeSvg(getProgressCurrentBlockWorkoutCount(activeCycle), 0, 1);
      gaugeContainer.appendChild(gauge.svg);
      gaugeContainer.appendChild(gauge.centerDiv);
    }
    return;
  }

  const block = overview.currentBlock;
  const isBlockView = view === "block";
  const totalCount = isBlockView ? block.totalCount : progress.totalTargetWorkouts;
  const completedCount = isBlockView ? block.completedCount : progress.completedCount;
  const majorEvery = isBlockView ? 1 : progress.workoutsPerRotation;
  const completedText = isBlockView
    ? `Выполнено: ${block.completedCount} / ${block.totalCount} тренировок`
    : `Выполнено: ${progress.completedCount} / ${progress.totalTargetWorkouts} тренировок`;
  const nextText = progress.isCompleted ? "Цикл завершён" : getStringValue(progress.nextTemplateName, "Тренировка");

  completedEl.textContent = completedText;
  nextEl.textContent = nextText;

  if (gaugeContainer) {
    gaugeContainer.innerHTML = "";
    const gauge = createTodayCycleGaugeSvg(totalCount, completedCount, majorEvery);
    gaugeContainer.appendChild(gauge.svg);
    gaugeContainer.appendChild(gauge.centerDiv);
  }
}

function renderProgressCurrentBlock(overview) {
  const noteEl = document.querySelector("#progress-cycle-execution-note");
  const listEl = document.querySelector("#progress-cycle-execution-list");
  const toggleButton = document.querySelector("#progress-cycle-execution-toggle-btn");
  const toggleLabel = document.querySelector("#progress-cycle-execution-toggle-label");
  const contentEl = document.querySelector("#progress-cycle-execution-content");
  if (!noteEl || !listEl) {
    return;
  }

  if (toggleButton) {
    toggleButton.setAttribute("aria-expanded", isProgressCurrentBlockExpanded ? "true" : "false");
  }
  if (toggleLabel) {
    toggleLabel.textContent = isProgressCurrentBlockExpanded ? "Свернуть ▲" : "Развернуть ▼";
  }
  if (contentEl) {
    contentEl.hidden = !isProgressCurrentBlockExpanded;
  }

  const execution = overview.cycleExecution;
  const progress = getActiveCycleProgress(activeCycle, completedWorkouts);
  if (!execution || !execution.hasCycle || !progress) {
    noteEl.hidden = false;
    noteEl.textContent = "Начните активный цикл, чтобы видеть выполнение цикла.";
    listEl.innerHTML = "";
    return;
  }

  const completedCount = Number.isInteger(progress.completedCount) ? progress.completedCount : 0;
  const totalTargetWorkouts = Number.isInteger(progress.totalTargetWorkouts) && progress.totalTargetWorkouts > 0
    ? progress.totalTargetWorkouts
    : 0;
  noteEl.hidden = true;
  noteEl.textContent = "";

  const items = Array.isArray(execution.items) ? execution.items : [];
  listEl.innerHTML = items
    .map((item) => {
      const expectedCount = Number.isInteger(item.expectedCount) && item.expectedCount > 0 ? item.expectedCount : 0;
      const completedTemplateCount = Number.isInteger(item.completedCount) && item.completedCount >= 0 ? item.completedCount : 0;
      const progressPercent = expectedCount > 0 ? Math.min((completedTemplateCount / expectedCount) * 100, 100) : 0;
      const isDone = expectedCount > 0 && completedTemplateCount >= expectedCount;
      const isActive = !isDone && completedTemplateCount > 0;
      return `
        <li class="progress-cycle-execution-row ${isActive ? "is-next" : ""} ${isDone ? "is-done" : ""}">
          <div class="progress-cycle-execution-head">
            <span>${escapeHtml(item.templateName)}</span>
            <strong>${escapeHtml(`${completedTemplateCount} / ${expectedCount}`)}</strong>
          </div>
          <div class="progress-cycle-execution-bar" aria-hidden="true"><span style="width:${progressPercent.toFixed(2)}%"></span></div>
        </li>
      `;
    })
    .join("");
}

function renderProgressStrengthMetricSummary(overview) {
  const badgeEl = document.querySelector("#progress-strength-summary-badge");
  const noteEl = document.querySelector("#progress-strength-summary-note");
  const listEl = document.querySelector("#progress-strength-metric-list");
  const titleEl = document.querySelector("#progress-monitor-strength-title");
  const detailsEl = document.querySelector("#progress-strength-metric-details");
  const detailsListEl = document.querySelector("#progress-strength-metric-details-list");
  if (!badgeEl || !noteEl || !listEl) {
    return;
  }

  if (detailsEl) {
    detailsEl.hidden = true;
  }
  if (detailsListEl) {
    detailsListEl.innerHTML = "";
  }

  const summary = calculateProgressStrengthMetricSummary(
    overview.strengthProgress,
    getProgressMonitorStrengthSummaryOptions(overview)
  );
  const progressMetricDefinitions = getProgressMonitorStrengthMetricDefinitions(summary);
  const progressMetricIds = progressMetricDefinitions.map((metric) => metric.id);
  const progressMetricCount = progressMetricDefinitions.reduce((total, metric) => total + (metric.count || 0), 0);

  badgeEl.textContent = `${summary.progressCount} / ${summary.totalExercises}`;
  if (titleEl) {
    titleEl.textContent = "Силовой прогресс";
  }

  if (!overview.strengthProgress.hasCycle) {
    noteEl.hidden = false;
    noteEl.textContent = "Начните цикл, чтобы видеть силовой прогресс.";
    listEl.innerHTML = "";
    return;
  }

  if (progressMetricCount === 0) {
    noteEl.hidden = false;
    noteEl.textContent = "Динамика появится после повторного касания упражнений.";
  } else {
    noteEl.hidden = true;
    noteEl.textContent = "";
  }

  listEl.innerHTML = progressMetricDefinitions
    .map((metric) => {
      const isActive = activeProgressStrengthMetricId === metric.id;
      const isDisabled = !(metric.count > 0);
      return `
        <button class="progress-strength-metric-row ${isActive ? "is-active" : ""}" data-progress-strength-metric-id="${escapeAttr(metric.id)}" type="button" aria-pressed="${isActive ? "true" : "false"}" ${isDisabled ? "disabled" : ""}>
          <span>${escapeHtml(metric.label)}</span>
          <strong>${escapeHtml(String(metric.count))}</strong>
          <small>${escapeHtml(metric.helper)}</small>
        </button>
      `;
    })
    .join("");

  if (activeProgressStrengthMetricId && !progressMetricIds.includes(activeProgressStrengthMetricId)) {
    activeProgressStrengthMetricId = "";
    resetProgressStrengthMetricQuickDetailState();
  }
}

function stripStrengthProgressPrefix(text, prefixPattern) {
  return getStringValue(text, "").replace(prefixPattern, "");
}

function getProgressStrengthQuickDetailRows(exercise, metricId) {
  const cycleDynamicText = getStringValue(exercise && exercise.categoryLabel, "Без прогресса");
  const currentDynamicText = exercise && exercise.hasNoNewProgress ? "Без нового прогресса" : "";
  const weightProgressText = stripStrengthProgressPrefix(
    exercise && exercise.weightProgressText,
    /^Прогресс веса:\s*/
  );
  const repsProgressText = stripStrengthProgressPrefix(
    exercise && exercise.repsProgressText,
    /^Прогресс по повторам:\s*/
  );

  const rows = [];
  const pushRow = (label, value, options = {}) => {
    const normalizedLabel = getStringValue(label, "");
    const normalizedValue = getStringValue(value, "");
    if (!normalizedLabel || !normalizedValue) {
      return;
    }

    rows.push({ label: normalizedLabel, value: normalizedValue, variant: getStringValue(options.variant, "") });
  };

  if (metricId === "weight_up") {
    pushRow(cycleDynamicText, weightProgressText, { variant: "summary" });
    pushRow("Лучший", exercise && exercise.bestText);
    pushRow("Задача", exercise && exercise.taskText);
    return rows;
  }

  if (metricId === "reps_up") {
    pushRow(cycleDynamicText, repsProgressText, { variant: "summary" });
    pushRow("Лучший", exercise && exercise.bestText);
    pushRow("Задача", exercise && exercise.taskText);
    return rows;
  }

  if (metricId === "no_clear_progress") {
    pushRow(cycleDynamicText, "вес и повторы не выросли", { variant: "summary" });
    pushRow("Лучший", exercise && exercise.bestText);
    pushRow("Задача", exercise && exercise.taskText);
    return rows;
  }

  if (metricId === "no_new_progress") {
    const categoryId = getStringValue(exercise && exercise.categoryId, "");
    if (categoryId === "weight_up") {
      pushRow("Прогресс", `${cycleDynamicText} · ${weightProgressText}`, { variant: "summary" });
    } else if (categoryId === "reps_up") {
      pushRow("Прогресс", `${cycleDynamicText} · ${repsProgressText}`, { variant: "summary" });
    } else {
      pushRow("Прогресс", cycleDynamicText, { variant: "summary" });
    }
    pushRow("Лучший", exercise && exercise.bestText);
    pushRow("Сейчас", "лучший профиль не обновлён");
    pushRow("Задача", exercise && exercise.taskText);
    return rows;
  }

  if (metricId === "failed_weight_attempt") {
    pushRow("Динамика цикла", cycleDynamicText);
    pushRow("Лучший рабочий профиль", exercise && exercise.bestText);
    pushRow("Последняя попытка", exercise && exercise.failedAttemptText);
    pushRow("Текущая задача", exercise && exercise.taskText);
    return rows;
  }

  if (metricId === "insufficient_data") {
    pushRow("Динамика цикла", cycleDynamicText);
    pushRow("Старт цикла", exercise && exercise.startText);
    pushRow("Предыдущий раз", exercise && exercise.previousText);
    pushRow("Текущая задача", exercise && exercise.taskText);
    return rows;
  }

  pushRow("Динамика цикла", cycleDynamicText);
  pushRow("Текущая задача", exercise && exercise.taskText);
  return rows;
}

function toggleProgressStrengthMetricTemplate(templateId) {
  const normalizedTemplateId = getStringValue(templateId, "");
  if (!normalizedTemplateId) {
    resetProgressStrengthMetricQuickDetailState();
    renderProgress();
    return false;
  }

  expandedProgressStrengthMetricTemplateId =
    expandedProgressStrengthMetricTemplateId === normalizedTemplateId ? "" : normalizedTemplateId;
  const willExpand = Boolean(expandedProgressStrengthMetricTemplateId);
  const didUpdateDom = syncProgressStrengthMetricGroupDomState();
  if (!didUpdateDom) {
    renderProgress();
  }
  if (willExpand) {
    scrollElementIntoView(`[data-progress-strength-metric-group-id="${escapeCssIdent(normalizedTemplateId)}"]`);
  }
  return true;
}

function syncProgressStrengthMetricGroupDomState() {
  if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") {
    return false;
  }

  const groups = Array.from(document.querySelectorAll(".progress-strength-metric-group"));
  if (groups.length === 0) {
    return false;
  }

  let foundExpandedGroup = !expandedProgressStrengthMetricTemplateId;
  let canSyncDom = true;

  groups.forEach((group) => {
    if (!group || typeof group.getAttribute !== "function" || typeof group.querySelector !== "function") {
      canSyncDom = false;
      return;
    }

    const templateId = getStringValue(group.getAttribute("data-progress-strength-metric-group-id"), "");
    const isExpanded = Boolean(templateId && templateId === expandedProgressStrengthMetricTemplateId);
    if (isExpanded) {
      foundExpandedGroup = true;
    }

    group.classList.toggle("is-expanded", isExpanded);

    const toggleButton = group.querySelector(".progress-strength-metric-group-toggle");
    if (toggleButton) {
      toggleButton.setAttribute("aria-expanded", isExpanded ? "true" : "false");
      toggleButton.classList.toggle("is-active", isExpanded);
    }

    const details = group.querySelector(".progress-strength-metric-group-details");
    if (!details) {
      canSyncDom = false;
      return;
    }

    details.hidden = !isExpanded;
  });

  return canSyncDom && foundExpandedGroup;
}

function renderProgressStrengthMetricQuickDetails(overview) {
  const detailsEl = document.querySelector("#progress-strength-metric-details");
  const titleEl = document.querySelector("#progress-strength-metric-details-title");
  const noteEl = document.querySelector("#progress-strength-metric-details-note");
  const listEl = document.querySelector("#progress-strength-metric-details-list");
  if (!detailsEl || !titleEl || !noteEl || !listEl) {
    return;
  }

  const metricId = getStringValue(activeProgressStrengthMetricId, "");
  if (!metricId || !overview || !overview.strengthProgress || !overview.strengthProgress.hasCycle) {
    resetProgressStrengthMetricQuickDetailState();
    detailsEl.hidden = true;
    titleEl.textContent = "Быстрая расшифровка";
    noteEl.hidden = true;
    noteEl.textContent = "";
    listEl.innerHTML = "";
    return;
  }

  const definition = getProgressStrengthMetricDefinition(metricId);
  const summary = calculateProgressStrengthMetricSummary(
    overview.strengthProgress,
    getProgressMonitorStrengthSummaryOptions(overview)
  );
  const exercises = getProgressStrengthMetricExercises(summary, metricId);
  const groups = [];
  const groupsByTemplateId = new Map();

  exercises.forEach((exercise) => {
    const templateId = getStringValue(exercise && exercise.templateId, "");
    if (!groupsByTemplateId.has(templateId)) {
      const group = {
        templateId,
        templateName: getStringValue(exercise && exercise.templateName, "Тренировка"),
        exercises: []
      };
      groupsByTemplateId.set(templateId, group);
      groups.push(group);
    }

    groupsByTemplateId.get(templateId).exercises.push(exercise);
  });

  groups.length = 0;
  getProgressStrengthMetricDetailGroups(overview, exercises).forEach((group) => {
    groups.push(group);
  });
  const hasExpandedGroup = groups.some((group) => group.templateId === expandedProgressStrengthMetricTemplateId);
  if (!hasExpandedGroup) {
    resetProgressStrengthMetricQuickDetailState();
  }

  detailsEl.hidden = false;
  titleEl.textContent = definition.label;
  noteEl.hidden = true;
  noteEl.textContent = "";

  listEl.innerHTML = groups.length
    ? groups
        .map((group) => {
          const isExpanded = expandedProgressStrengthMetricTemplateId === group.templateId;
          const exerciseCountText = getExerciseCounterText(group.exercises.length);
          return `
            <section class="progress-strength-metric-group ${isExpanded ? "is-expanded" : ""}" data-progress-strength-metric-group-id="${escapeAttr(
              group.templateId
            )}">
              <button class="progress-strength-metric-row progress-strength-metric-group-toggle ${isExpanded ? "is-active" : ""}" data-progress-strength-metric-template-id="${escapeAttr(
                group.templateId
              )}" type="button" aria-expanded="${isExpanded ? "true" : "false"}">
                <span>${escapeHtml(group.templateName)}</span>
                <strong>${escapeHtml(String(group.exercises.length))}</strong>
                <small>${escapeHtml(exerciseCountText)}</small>
              </button>
              <div class="progress-strength-metric-group-details" ${isExpanded ? "" : "hidden"}>
                ${group.exercises
                  .map((exercise) => {
                    const rows = getProgressStrengthQuickDetailRows(exercise, metricId);
                    return `
                      <article class="progress-strength-metric-exercise" data-progress-strength-metric-exercise-key="${escapeAttr(
                        getProgressStrengthExerciseKey(group.templateId, exercise)
                      )}">
                        <h5>${escapeHtml(exercise.exerciseName)}</h5>
                        <div class="progress-strength-metric-exercise-grid">
                          ${rows
                            .map((row) => {
                              const variantClass = row.variant ? ` is-${escapeAttr(row.variant)}` : "";
                              return `
                                <p class="progress-strength-metric-exercise-row${variantClass}">
                                  <span>${escapeHtml(row.label)}:</span>
                                  <strong>${escapeHtml(row.value)}</strong>
                                </p>
                              `;
                            })
                            .join("")}
                        </div>
                      </article>
                    `;
                  })
                  .join("")}
              </div>
            </section>
          `;
        })
        .join("")
    : '<div class="progress-strength-metric-empty">По выбранной метрике пока нечего показывать.</div>';
}

function renderProgressStrengthDetailsToggle() {
  const toggleButton = document.querySelector("#progress-strength-details-toggle-btn");
  const toggleLabel = document.querySelector("#progress-strength-details-toggle-label");
  const content = document.querySelector("#progress-strength-details-content");
  if (!toggleButton || !toggleLabel || !content) {
    return;
  }

  toggleButton.setAttribute("aria-expanded", isProgressStrengthDetailsExpanded ? "true" : "false");
  toggleLabel.textContent = isProgressStrengthDetailsExpanded ? "Свернуть ▲" : "Развернуть ▼";
  const titleSpan = toggleButton.querySelector("span");
  if (titleSpan) {
    titleSpan.textContent = "Силовая динамика";
  }
  content.hidden = !isProgressStrengthDetailsExpanded;
}

function renderProgress() {
  const cycleStatusEl = document.querySelector("#progress-cycle-status");
  const cycleCompletedEl = document.querySelector("#progress-cycle-completed");
  const cycleNextEl = document.querySelector("#progress-cycle-next");
  const strengthNoteEl = document.querySelector("#progress-strength-note");
  const strengthListEl = document.querySelector("#progress-strength-list");
  const muscleControlCardEl = document.querySelector("#progress-muscle-control-card");
  const muscleControlStatusEl = document.querySelector("#progress-muscle-control-status");
  const muscleControlListEl = document.querySelector("#progress-muscle-control-list");
  const windowToggleButton = document.querySelector("#progress-window-toggle-btn");
  const windowToggleLabel = document.querySelector("#progress-window-toggle-label");
  const windowContentEl = document.querySelector("#progress-window-content");
  const muscleListEl = document.querySelector("#progress-muscle-list");
  if (
    !cycleStatusEl ||
    !cycleCompletedEl ||
    !cycleNextEl ||
    !strengthNoteEl ||
    !strengthListEl ||
    !muscleControlCardEl ||
    !muscleControlStatusEl ||
    !muscleControlListEl ||
    !windowToggleButton ||
    !windowToggleLabel ||
    !windowContentEl ||
    !muscleListEl
  ) {
    return;
  }

  const overview = calculateProgressOverview();
  cycleStatusEl.textContent = overview.cycle.statusLabel;
  cycleStatusEl.className = `status-pill ${overview.cycle.statusClassName}`;
  cycleCompletedEl.textContent = overview.cycle.completedText;
  cycleNextEl.textContent = overview.cycle.nextText;

  renderProgressMonitor(overview);
  renderProgressCurrentBlock(overview);
  renderProgressStrengthMetricSummary(overview);
  renderProgressStrengthMetricQuickDetails(overview);
  renderProgressStrengthDetailsToggle();
  muscleControlCardEl.hidden = true;

  const progressWindowCard = windowToggleButton.parentElement;
  if (progressWindowCard && typeof progressWindowCard.setAttribute === "function") {
    progressWindowCard.setAttribute("data-progress-window-card", "true");
  }
  windowToggleButton.setAttribute("aria-expanded", isProgressWindowExpanded ? "true" : "false");
  windowToggleLabel.textContent = isProgressWindowExpanded ? "Свернуть ▲" : "Развернуть ▼";
  windowContentEl.hidden = !isProgressWindowExpanded;

  if (!overview.strengthProgress.hasCycle) {
    strengthNoteEl.hidden = false;
    strengthNoteEl.textContent = "Начните активный цикл, чтобы видеть динамику по упражнениям текущего цикла.";
    strengthListEl.innerHTML = "";
  } else {
    const archiveTemplates = getProgressStrengthArchiveTemplates(overview);
    strengthNoteEl.hidden = true;
    strengthNoteEl.textContent = "";
    strengthListEl.innerHTML = archiveTemplates.length
      ? archiveTemplates
          .map((template) => {
        const isExpanded = expandedProgressStrengthTemplateId === template.templateId;
        const detailsHtml = `
            <div class="progress-strength-details" ${isExpanded ? "" : "hidden"}>
              ${template.exercises
                .map((exercise, index) => {
                  const exerciseKey = getProgressStrengthExerciseKey(template.templateId, exercise);
                  const isExerciseExpanded = expandedProgressStrengthExerciseKey === exerciseKey;
                  return `
                    <section class="progress-strength-exercise-block ${isExerciseExpanded ? "is-expanded" : ""}" data-progress-strength-card-id="${escapeAttr(exerciseKey)}">
                      <div class="progress-strength-exercise-header">
                        <h4>${escapeHtml(`${index + 1}. ${exercise.exerciseName}`)}</h4>
                        <button class="secondary-action-btn progress-strength-exercise-toggle-btn" data-progress-strength-exercise-key="${escapeAttr(exerciseKey)}" type="button" aria-expanded="${isExerciseExpanded ? "true" : "false"}">
                          ${isExerciseExpanded ? "Скрыть подробности" : "Подробнее"}
                        </button>
                      </div>
                      <div class="progress-strength-exercise-details" ${isExerciseExpanded ? "" : "hidden"}>
                        <div class="exercise-reference-row">
                          <span data-legacy-label="Категория">Динамика цикла</span>
                          <strong class="progress-strength-category">${escapeHtml(exercise.categoryLabel)}</strong>
                        </div>
                        ${
                          exercise.hasNoNewProgress
                            ? `
                        <div class="exercise-reference-row">
                          <span>Текущая динамика</span>
                          <strong>Без нового прогресса</strong>
                        </div>
                        `
                            : ""
                        }
                        <div class="exercise-reference-row">
                          <span>Старт цикла</span>
                          <strong>${escapeHtml(exercise.startText)}</strong>
                        </div>
                        <div class="exercise-reference-row">
                          <span>Предыдущий раз</span>
                          <strong>${escapeHtml(exercise.previousText)}</strong>
                        </div>
                        <div class="exercise-reference-row">
                          <span>Лучший рабочий профиль</span>
                          <strong>${escapeHtml(exercise.bestText)}</strong>
                        </div>
                        <div class="exercise-reference-row">
                          <span>Прогресс веса</span>
                          <strong>${escapeHtml(exercise.weightProgressText.replace(/^Прогресс веса:\s*/, ""))}</strong>
                        </div>
                        ${
                          exercise.failedAttemptText
                            ? `
                        <div class="exercise-reference-row">
                          <span>Последняя попытка</span>
                          <strong>${escapeHtml(exercise.failedAttemptText)}</strong>
                        </div>
                        `
                            : ""
                        }
                        <div class="exercise-reference-row">
                          <span>Прогресс по повторам</span>
                          <strong>${escapeHtml(exercise.repsProgressText.replace(/^Прогресс по повторам:\s*/, ""))}</strong>
                        </div>
                        <div class="exercise-reference-row">
                          <span>Текущая задача</span>
                          <strong>${escapeHtml(exercise.taskText)}</strong>
                        </div>
                      </div>
                    </section>
                  `;
                })
                .join("")}
            </div>
          `;

        return `
          <article class="muscle-row progress-strength-template-card ${isExpanded ? "is-expanded" : ""}" data-progress-strength-card-id="${escapeAttr(
            template.templateId
          )}">
            <p class="progress-strength-template-title">${escapeHtml(template.templateName)}</p>
            <ul class="progress-strength-summary-list">
              ${(() => {
                const visibleSummaryItems = getVisibleStrengthProgressSummaryItems(template.summaryItems);
                if (!visibleSummaryItems.length) {
                  return `
                    <li class="progress-strength-summary-empty">
                      <span>Нет данных для отображения</span>
                    </li>
                  `;
                }

                return visibleSummaryItems
                  .map((item) => {
                    return `
                      <li class="progress-strength-summary-row">
                        <span>${escapeHtml(item.label)}</span>
                        <strong>${escapeHtml(String(item.count))}</strong>
                      </li>
                    `;
                  })
                  .join("");
              })()}
            </ul>
            <div class="progress-strength-card-actions">
              <button class="secondary-action-btn progress-strength-toggle-btn" data-progress-strength-template-id="${escapeAttr(
                template.templateId
              )}" type="button" aria-expanded="${isExpanded ? "true" : "false"}">
                ${isExpanded ? "Свернуть ▲" : "Развернуть ▼"}
              </button>
            </div>
            ${detailsHtml}
          </article>
        `;
      })
          .join("")
      : '<div class="progress-strength-metric-empty">По выбранному фильтру пока нечего показывать.</div>';
  }

  muscleControlStatusEl.textContent = overview.muscleControl.title;
  muscleControlStatusEl.className =
    overview.muscleControl.status === "attention" ? "progress-control-status is-attention" : "progress-control-status";
  muscleControlListEl.innerHTML =
    overview.muscleControl.status === "attention"
      ? overview.muscleControl.items.map((item) => `<li>${escapeHtml(item.text)}</li>`).join("")
      : "";
  muscleControlListEl.hidden = overview.muscleControl.status !== "attention";

  muscleListEl.innerHTML = overview.muscles
    .map((muscle) => {
      return `
        <li class="muscle-row progress-muscle-row">
          <p class="progress-muscle-detail-text">${escapeHtml(getProgressMuscleDetailText(muscle))}</p>
        </li>
      `;
    })
    .join("");
}

function toggleProgressWindow() {
  isProgressWindowExpanded = !isProgressWindowExpanded;
  renderProgress();

  if (isProgressWindowExpanded) {
    const scrollToProgressWindow = () => {
      scrollElementIntoView('[data-progress-window-card="true"]');
    };

    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        requestAnimationFrame(scrollToProgressWindow);
      });
    } else {
      scrollToProgressWindow();
    }
  }
}

function toggleProgressStrengthTemplate(templateId) {
  const normalizedTemplateId = getStringValue(templateId, "");
  if (!normalizedTemplateId) {
    return false;
  }

  const willExpand = expandedProgressStrengthTemplateId !== normalizedTemplateId;

  if (!willExpand) {
    expandedProgressStrengthTemplateId = "";
    expandedProgressStrengthExerciseKey = "";
  } else {
    expandedProgressStrengthTemplateId = normalizedTemplateId;
    expandedProgressStrengthExerciseKey = "";
  }

  const didUpdateDom = syncProgressStrengthTemplateDomState();
  const didUpdateExerciseDom = syncProgressStrengthExerciseDomState();
  if (!didUpdateDom || !didUpdateExerciseDom) {
    renderProgress();
  }

  if (willExpand) {
    scrollElementIntoView(`[data-progress-strength-card-id="${escapeCssIdent(normalizedTemplateId)}"]`);
  }

  return true;
}

function getProgressStrengthExerciseKey(templateId, exercise) {
  const normalizedTemplateId = getStringValue(templateId, "");
  const normalizedSlotId = getStringValue(exercise && exercise.slotId, "");
  const normalizedSelectedExerciseId = getStringValue(exercise && exercise.selectedExerciseId, "");
  const normalizedOrderIndex = Number.isInteger(exercise && exercise.orderIndex) ? exercise.orderIndex : 0;

  return [normalizedTemplateId, normalizedSlotId, normalizedSelectedExerciseId, String(normalizedOrderIndex)].join("::");
}

function syncProgressStrengthTemplateDomState() {
  if (typeof document === "undefined") {
    return false;
  }

  const templateCards = Array.from(document.querySelectorAll(".progress-strength-template-card"));
  if (templateCards.length === 0) {
    return false;
  }

  let foundExpandedTemplate = !expandedProgressStrengthTemplateId;
  let canSyncDom = true;

  templateCards.forEach((card) => {
    if (!card || typeof card.querySelector !== "function") {
      canSyncDom = false;
      return;
    }

    const templateId = getStringValue(card.getAttribute("data-progress-strength-card-id"), "");
    const isExpanded = Boolean(templateId && templateId === expandedProgressStrengthTemplateId);
    if (isExpanded) {
      foundExpandedTemplate = true;
    }

    card.classList.toggle("is-expanded", isExpanded);

    const toggleButton = card.querySelector(".progress-strength-toggle-btn");
    if (toggleButton) {
      toggleButton.setAttribute("aria-expanded", isExpanded ? "true" : "false");
      toggleButton.textContent = isExpanded ? "Свернуть ▲" : "Развернуть ▼";
    }

    const details = card.querySelector(".progress-strength-details");
    if (!details) {
      canSyncDom = false;
      return;
    }

    details.hidden = !isExpanded;
  });

  return canSyncDom && foundExpandedTemplate;
}

function syncProgressStrengthExerciseDomState() {
  const exerciseBlocks = Array.from(document.querySelectorAll(".progress-strength-exercise-block"));
  if (exerciseBlocks.length === 0) {
    return false;
  }

  let foundExpandedExercise = !expandedProgressStrengthExerciseKey;

  exerciseBlocks.forEach((block) => {
    const exerciseKey = getStringValue(block.getAttribute("data-progress-strength-card-id"), "");
    const isExpanded = Boolean(exerciseKey && exerciseKey === expandedProgressStrengthExerciseKey);
    if (isExpanded) {
      foundExpandedExercise = true;
    }

    block.classList.toggle("is-expanded", isExpanded);

    const toggleButton = block.querySelector(".progress-strength-exercise-toggle-btn");
    if (toggleButton) {
      toggleButton.setAttribute("aria-expanded", isExpanded ? "true" : "false");
      toggleButton.textContent = isExpanded ? "\u0421\u043a\u0440\u044b\u0442\u044c \u043f\u043e\u0434\u0440\u043e\u0431\u043d\u043e\u0441\u0442\u0438" : "\u041f\u043e\u0434\u0440\u043e\u0431\u043d\u0435\u0435";
    }

    const details = block.querySelector(".progress-strength-exercise-details");
    if (details) {
      details.hidden = !isExpanded;
    }
  });

  return foundExpandedExercise;
}

function toggleProgressStrengthExercise(exerciseKey) {
  const normalizedExerciseKey = getStringValue(exerciseKey, "");
  if (!normalizedExerciseKey || !expandedProgressStrengthTemplateId) {
    return false;
  }

  const willExpand = expandedProgressStrengthExerciseKey !== normalizedExerciseKey;
  expandedProgressStrengthExerciseKey = willExpand ? normalizedExerciseKey : "";

  const didUpdateDom = syncProgressStrengthExerciseDomState();
  if (!didUpdateDom) {
    renderProgress();
  }

  if (willExpand) {
    scrollElementIntoView(`[data-progress-strength-card-id="${escapeCssIdent(normalizedExerciseKey)}"]`);
  }

  return true;
}

function toggleProgressStrengthDetails() {
  const willExpand = !isProgressStrengthDetailsExpanded;
  isProgressStrengthDetailsExpanded = willExpand;
  if (!willExpand) {
    expandedProgressStrengthTemplateId = "";
    expandedProgressStrengthExerciseKey = "";
  }
  renderProgress();
}

function toggleProgressCurrentBlock() {
  isProgressCurrentBlockExpanded = !isProgressCurrentBlockExpanded;
  renderProgress();
}


function setupProgressEvents() {
  const windowToggleButton = document.querySelector("#progress-window-toggle-btn");
  const strengthDetailsToggleButton = document.querySelector("#progress-strength-details-toggle-btn");
  const currentBlockToggleButton = document.querySelector("#progress-cycle-execution-toggle-btn");
  const strengthMetricList = document.querySelector("#progress-strength-metric-list");
  const strengthMetricCloseButton = document.querySelector("#progress-strength-metric-close-btn");
  const strengthMetricDetailsList = document.querySelector("#progress-strength-metric-details-list");
  const strengthList = document.querySelector("#progress-strength-list");
  const monitorViewButtons = Array.from(document.querySelectorAll("[data-progress-monitor-view]"));

  if (windowToggleButton) {
    windowToggleButton.addEventListener("click", () => {
      toggleProgressWindow();
    });
  }

  if (strengthDetailsToggleButton) {
    strengthDetailsToggleButton.addEventListener("click", () => {
      toggleProgressStrengthDetails();
    });
  }

  if (currentBlockToggleButton) {
    currentBlockToggleButton.addEventListener("click", () => {
      toggleProgressCurrentBlock();
    });
  }

  monitorViewButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const nextView = normalizeProgressMonitorView(button.getAttribute("data-progress-monitor-view"));
      if (nextView === activeProgressMonitorView) {
        return;
      }
      activeProgressMonitorView = nextView;
      activeProgressStrengthMetricId = "";
      resetProgressStrengthMetricQuickDetailState();
      renderProgress();
    });
  });

  if (strengthMetricList) {
    strengthMetricList.addEventListener("click", (event) => {
      const target = event.target;
      if (!target) {
        return;
      }
      const metricId = getDataAttrFromEventTarget(target, "data-progress-strength-metric-id");
      if (!metricId) {
        return;
      }
      const nextMetricId = activeProgressStrengthMetricId === metricId ? "" : metricId;
      activeProgressStrengthMetricId = nextMetricId;
      resetProgressStrengthMetricQuickDetailState();
      renderProgress();
      if (nextMetricId) {
        scrollToProgressStrengthMetricDetails();
      }
    });
  }

  if (strengthMetricCloseButton) {
    strengthMetricCloseButton.addEventListener("click", () => {
      activeProgressStrengthMetricId = "";
      resetProgressStrengthMetricQuickDetailState();
      renderProgress();
    });
  }

  if (strengthMetricDetailsList) {
    strengthMetricDetailsList.addEventListener("click", (event) => {
      const target = event.target;
      if (!target) {
        return;
      }

      const templateId = getDataAttrFromEventTarget(target, "data-progress-strength-metric-template-id");
      if (!templateId) {
        return;
      }

      toggleProgressStrengthMetricTemplate(templateId);
    });
  }

  if (strengthList) {
    strengthList.addEventListener("click", (event) => {
      const target = event.target;
      if (!target) {
        return;
      }

      const templateId = getDataAttrFromEventTarget(target, "data-progress-strength-template-id");
      if (templateId) {
        toggleProgressStrengthTemplate(templateId);
        return;
      }

      const exerciseKey = getDataAttrFromEventTarget(target, "data-progress-strength-exercise-key");
      if (exerciseKey) {
        toggleProgressStrengthExercise(exerciseKey);
      }
    });
  }
}

function renderHistoryFilterButtons() {
  const container = document.querySelector("#history-filter-row");
  if (!container) {
    return;
  }

  container.innerHTML = getHistoryFilterOptions()
    .map((workout) => {
      const isActive = workout.id === activeHistoryFilterId;
      return `
        <button class="library-filter-btn ${isActive ? "is-active" : ""}" data-history-filter-id="${escapeAttr(workout.id)}" type="button">
          ${escapeHtml(workout.label)}
        </button>
      `;
    })
    .join("");
}

function renderHistory() {
  const historyCountEl = document.querySelector("#history-count");
  const historyNoteEl = document.querySelector("#history-note");
  const historyListEl = document.querySelector("#history-list");
  const loadMoreButton = document.querySelector("#history-load-more-btn");

  if (!historyCountEl || !historyNoteEl || !historyListEl || !loadMoreButton) {
    return;
  }

  renderHistoryFilterButtons();

  const { filteredWorkouts, visibleWorkouts, hasMore } = getVisibleHistoryState();
  historyCountEl.textContent = String(filteredWorkouts.length);

  if (filteredWorkouts.length === 0) {
    const emptyMessage = getHistoryEmptyStateMessage(filteredWorkouts);
    historyNoteEl.textContent = emptyMessage;
    historyListEl.innerHTML = `<p class="small history-empty-state">${escapeHtml(emptyMessage)}</p>`;
    loadMoreButton.hidden = true;
    return;
  }

  historyNoteEl.textContent = "Завершённые тренировки сохраняются локально в этом браузере.";
  historyListEl.innerHTML = visibleWorkouts
    .map((workout) => {
      const summary = getHistoryWorkoutSummary(workout);
      const isExpanded = expandedHistoryWorkoutIds.has(workout.id);
      const detailsHtml = isExpanded
        ? `
          <div class="history-details is-open">
            ${summary.muscleBlocks
              .map((block) => {
                return `
                  <section class="history-muscle-block">
                    <p class="small history-muscle-summary">${escapeHtml(getHistoryMuscleBlockSummaryText(block))}</p>
                  </section>
                `;
              })
              .join("")}
            ${summary.orderedExercises
              .map((exercise) => {
                const sets = Array.isArray(exercise.sets) ? exercise.sets : [];
                const isCompleted = sets.length > 0;
                const setsHtml = isCompleted
                  ? `<ol class="history-set-list">
                      ${sets
                        .map((set) => {
                          return `<li>${escapeHtml(getHistorySetText(set))}</li>`;
                        })
                        .join("")}
                    </ol>`
                  : '<p class="small history-empty-sets-text">Подходы не записаны</p>';

                return `
                  <section class="history-exercise-block">
                    <h4>${isCompleted ? "✓" : "○"} ${escapeHtml(getStringValue(exercise.exerciseName, "Упражнение"))}</h4>
                    ${setsHtml}
                  </section>
                `;
              })
              .join("")}
            <button class="secondary-action-btn history-delete-btn history-delete-btn-compact" data-delete-history-workout-id="${escapeAttr(workout.id)}" type="button">Удалить запись</button>
          </div>
        `
        : "";

      return `
        <article class="muscle-row progress-history-item history-card ${isExpanded ? "is-expanded" : ""}" data-history-workout-id="${escapeAttr(workout.id)}">
          <p class="history-card-title">${escapeHtml(summary.titleText)}</p>
          <p class="small progress-history-meta">${escapeHtml(summary.cardMetaText)}</p>
          <div class="history-card-actions">
            <button class="secondary-action-btn history-toggle-btn" data-history-details-id="${escapeAttr(workout.id)}" type="button">${isExpanded ? "Скрыть подробности" : "Подробнее ›"}</button>
          </div>
          ${detailsHtml}
        </article>
      `;
    })
    .join("");

  loadMoreButton.hidden = !hasMore;
}

function setHistoryFilter(filterId) {
  activeHistoryFilterId = normalizeHistoryFilterId(filterId);
  visibleHistoryCount = HISTORY_PAGE_SIZE;
  expandedHistoryWorkoutIds = new Set();
  renderHistory();
  return activeHistoryFilterId;
}

function showMoreHistory() {
  visibleHistoryCount += HISTORY_PAGE_SIZE;
  renderHistory();
  return visibleHistoryCount;
}

const HISTORY_ACCORDION_HIDE_DELAY_MS = 500;

function syncHistoryWorkoutDomState() {
  if (typeof document === "undefined") {
    return false;
  }

  const historyCards = Array.from(document.querySelectorAll(".history-card"));
  if (historyCards.length === 0) {
    return false;
  }

  let foundExpandedCard = expandedHistoryWorkoutIds.size === 0;

  historyCards.forEach((card) => {
    const workoutId = getStringValue(card.getAttribute("data-history-workout-id"), "");
    if (!workoutId) {
      return;
    }

    const isExpanded = expandedHistoryWorkoutIds.has(workoutId);
    if (isExpanded) {
      foundExpandedCard = true;
    }

    card.classList.toggle("is-expanded", isExpanded);

    const toggleButton = card.querySelector(".history-toggle-btn");
    if (toggleButton) {
      toggleButton.setAttribute("aria-expanded", isExpanded ? "true" : "false");
      toggleButton.textContent = isExpanded ? "Скрыть подробности" : "Подробнее ›";
    }

    let details = card.querySelector(".history-details");
    if (!details && isExpanded) {
      const workout = completedWorkouts.find((item) => item.id === workoutId) || null;
      if (!workout) {
        return;
      }

      const summary = getHistoryWorkoutSummary(workout);
      const detailsHtml = `
        <div class="history-details" hidden>
          ${summary.muscleBlocks
            .map((block) => {
              return `
                <section class="history-muscle-block">
                  <p class="small history-muscle-summary">${escapeHtml(getHistoryMuscleBlockSummaryText(block))}</p>
                </section>
              `;
            })
            .join("")}
          ${summary.orderedExercises
            .map((exercise) => {
              const sets = Array.isArray(exercise.sets) ? exercise.sets : [];
              const isCompleted = sets.length > 0;
              const setsHtml = isCompleted
                ? `<ol class="history-set-list">
                    ${sets
                      .map((set) => {
                        return `<li>${escapeHtml(getHistorySetText(set))}</li>`;
                      })
                      .join("")}
                  </ol>`
                : '<p class="small history-empty-sets-text">Подходы не записаны</p>';

              return `
                <section class="history-exercise-block">
                  <h4>${isCompleted ? "✓" : "○"} ${escapeHtml(getStringValue(exercise.exerciseName, "Упражнение"))}</h4>
                  ${setsHtml}
                </section>
              `;
            })
            .join("")}
          <button class="secondary-action-btn history-delete-btn history-delete-btn-compact" data-delete-history-workout-id="${escapeAttr(workout.id)}" type="button">Удалить запись</button>
        </div>
      `;

      card.insertAdjacentHTML("beforeend", detailsHtml);
      details = card.querySelector(".history-details");
    }

    if (!details) {
      return;
    }

    if (details._historyHideTimerId) {
      clearTimeout(details._historyHideTimerId);
      details._historyHideTimerId = 0;
    }

    if (isExpanded) {
      details.hidden = false;
      requestAnimationFrame(() => {
        details.classList.add("is-open");
      });
      return;
    }

    details.classList.remove("is-open");
    details._historyHideTimerId = setTimeout(() => {
      details.hidden = true;
      details._historyHideTimerId = 0;
    }, HISTORY_ACCORDION_HIDE_DELAY_MS);
  });

  return foundExpandedCard;
}

function toggleHistoryWorkoutDetails(workoutId) {
  if (!completedWorkouts.some((workout) => workout.id === workoutId)) {
    return false;
  }

  if (expandedHistoryWorkoutIds.has(workoutId)) {
    expandedHistoryWorkoutIds = new Set();
  } else {
    expandedHistoryWorkoutIds = new Set([workoutId]);
  }

  const didUpdateDom = syncHistoryWorkoutDomState();
  if (!didUpdateDom) {
    renderHistory();
    syncHistoryWorkoutDomState();
  }

  if (expandedHistoryWorkoutIds.has(workoutId)) {
    scrollElementIntoView(`[data-history-workout-id="${escapeCssIdent(workoutId)}"]`);
  }

  return true;
}

function shouldDeleteCompletedWorkout(workout) {
  if (!workout) {
    return false;
  }

  if (typeof window === "undefined" || typeof window.confirm !== "function") {
    return true;
  }

  return window.confirm(DELETE_HISTORY_WORKOUT_CONFIRM_MESSAGE);
}

function deleteCompletedWorkoutById(workoutId, options = {}) {
  const exists = completedWorkouts.some((workout) => workout.id === workoutId);
  if (!exists) {
    return false;
  }

  const workout = completedWorkouts.find((item) => item.id === workoutId) || null;
  if (!options.skipConfirm && !shouldDeleteCompletedWorkout(workout)) {
    return false;
  }

  completedWorkouts = completedWorkouts.filter((item) => item.id !== workoutId);
  expandedHistoryWorkoutIds.delete(workoutId);
  saveCompletedWorkouts();
  renderWorkout();
  renderHistory();
  renderProgress();
  renderTodayTemplateSection();
  return true;
}

function getDataAttrFromEventTarget(target, attr) {
  let node = target;
  while (node) {
    if (typeof node.getAttribute === "function") {
      const value = node.getAttribute(attr);
      if (value) {
        return value;
      }
    }

    node = node.parentElement || node.parentNode || null;
  }

  return null;
}

function getGlobalScrollTopButton() {
  if (typeof document === "undefined" || typeof document.querySelector !== "function") {
    return null;
  }

  return document.querySelector(`#${GLOBAL_SCROLL_TOP_BUTTON_ID}`);
}

function ensureGlobalScrollTopButton() {
  const existingButton = getGlobalScrollTopButton();
  if (existingButton) {
    existingButton.className = "scroll-top-btn";
    existingButton.textContent = "↑";
    existingButton.setAttribute("type", "button");
    existingButton.setAttribute("aria-label", "Наверх");
    existingButton.setAttribute("aria-hidden", "true");
    return existingButton;
  }

  if (
    typeof document === "undefined" ||
    typeof document.querySelector !== "function" ||
    typeof document.createElement !== "function"
  ) {
    return null;
  }

  const appShell = document.querySelector(".app-shell");
  if (!appShell || typeof appShell.appendChild !== "function") {
    return null;
  }

  const button = document.createElement("button");
  button.id = GLOBAL_SCROLL_TOP_BUTTON_ID;
  button.className = "scroll-top-btn";
  button.textContent = "↑";
  button.type = "button";
  button.setAttribute("aria-label", "Наверх");
  button.setAttribute("aria-hidden", "true");
  appShell.appendChild(button);
  return button;
}

function getCurrentScrollOffset() {
  if (typeof window !== "undefined") {
    if (typeof window.scrollY === "number") {
      return window.scrollY;
    }

    if (typeof window.pageYOffset === "number") {
      return window.pageYOffset;
    }
  }

  if (typeof document !== "undefined") {
    const docEl = document.documentElement;
    if (docEl && typeof docEl.scrollTop === "number") {
      return docEl.scrollTop;
    }

    const body = document.body;
    if (body && typeof body.scrollTop === "number") {
      return body.scrollTop;
    }
  }

  return 0;
}

function syncGlobalScrollTopButtonVisibility() {
  const button = getGlobalScrollTopButton();
  if (!button) {
    return false;
  }

  const isVisible = getCurrentScrollOffset() >= GLOBAL_SCROLL_TOP_SHOW_OFFSET;
  button.classList.toggle("is-visible", isVisible);
  button.setAttribute("aria-hidden", isVisible ? "false" : "true");
  return isVisible;
}

function scrollCurrentViewToTop() {
  if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
    return true;
  }

  if (typeof document !== "undefined") {
    if (document.documentElement && typeof document.documentElement.scrollTop === "number") {
      document.documentElement.scrollTop = 0;
    }

    if (document.body && typeof document.body.scrollTop === "number") {
      document.body.scrollTop = 0;
    }

    return true;
  }

  return false;
}

function setupGlobalScrollTopButton() {
  const button = ensureGlobalScrollTopButton();
  if (!button) {
    return;
  }

  if (button.getAttribute("data-scroll-top-ready") === "true") {
    syncGlobalScrollTopButtonVisibility();
    return;
  }

  button.addEventListener("click", () => {
    scrollCurrentViewToTop();
  });

  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("scroll", () => {
      syncGlobalScrollTopButtonVisibility();
    });
  }

  button.setAttribute("data-scroll-top-ready", "true");
  syncGlobalScrollTopButtonVisibility();
}

function scrollElementIntoView(selector) {
  const normalizedSelector = getStringValue(selector, "");
  if (!normalizedSelector || typeof document === "undefined" || typeof document.querySelector !== "function") {
    return false;
  }

  let element = null;
  try {
    element = document.querySelector(normalizedSelector);
  } catch {
    return false;
  }
  if (!element || typeof element.scrollIntoView !== "function") {
    return false;
  }

  element.scrollIntoView({
    block: "start",
    inline: "nearest"
  });
  return true;
}

function setActiveExercise(exerciseId) {
  if (!getExerciseById(exerciseId)) {
    return;
  }

  if (activeExerciseId === exerciseId) {
    activeExerciseId = null;
    replacingExerciseId = null;
    if (!syncWorkoutExerciseCardDomState()) {
      renderWorkout();
    }
    return;
  }

  activeExerciseId = exerciseId;
  modalExerciseId = exerciseId;
  replacingExerciseId = null;
  if (!syncWorkoutExerciseCardDomState()) {
    renderWorkout();
  }
  scrollElementIntoView(`[data-exercise-card-id="${escapeCssIdent(exerciseId)}"]`);
}

function syncWorkoutExerciseCardDomState() {
  if (typeof document === "undefined") {
    return false;
  }

  const cards = Array.from(document.querySelectorAll(".workout-exercise-card"));
  if (cards.length === 0) {
    return false;
  }

  if (cards.some((card) => card && typeof card.querySelector === "function" && card.querySelector(".replacement-panel"))) {
    return false;
  }

  let foundActiveCard = !activeExerciseId;
  let canSyncDom = true;

  cards.forEach((card) => {
    if (!card || typeof card.querySelector !== "function") {
      canSyncDom = false;
      return;
    }

    const exerciseId = getStringValue(card.getAttribute("data-exercise-card-id"), "");
    const isActive = Boolean(exerciseId && exerciseId === activeExerciseId);
    if (isActive) {
      foundActiveCard = true;
    }

    card.classList.toggle("is-active", isActive);

    const selectButton = card.querySelector(".exercise-select-btn");
    if (selectButton) {
      selectButton.setAttribute("aria-expanded", isActive ? "true" : "false");
    }

    const statusPill = card.querySelector(".exercise-head .status-pill");
    if (statusPill && statusPill.classList) {
      statusPill.classList.toggle("ok", isActive);
      statusPill.classList.toggle("low", !isActive);
    }

    const toggleLabel = card.querySelector(".exercise-toggle-btn");
    if (toggleLabel) {
      toggleLabel.textContent = isActive ? "Свернуть" : "Подробнее";
    }

    const details = card.querySelector(".exercise-details");
    if (!details) {
      canSyncDom = false;
    }
  });

  return canSyncDom && foundActiveCard;
}

function resetSetModalFields() {
  const weightField = document.querySelector("#set-weight");
  const repsField = document.querySelector("#set-reps");

  if (weightField) {
    weightField.value = "";
  }

  if (repsField) {
    repsField.value = "";
  }
}

function syncSetModalPresentation(exercise, editingSet = null) {
  const modalTitle = document.querySelector("#set-modal-title");
  const submitButton = document.querySelector("#set-submit-btn");
  const exerciseData = exercise ? getWorkoutExerciseDisplayData(exercise) : null;

  if (modalTitle) {
    if (exerciseData) {
      modalTitle.textContent = editingSet ? `Изменить подход: ${exerciseData.name}` : `Новый подход: ${exerciseData.name}`;
    } else {
      modalTitle.textContent = editingSet ? "Изменить подход" : "Новый подход";
    }
  }

  if (submitButton) {
    submitButton.textContent = editingSet ? "Сохранить изменения" : "Сохранить подход";
  }
}

function openSetModal(exerciseId, options = {}) {
  const modal = document.querySelector("#set-modal");
  const firstField = document.querySelector("#set-weight");
  const repsField = document.querySelector("#set-reps");

  if (!modal) {
    return;
  }

  if (exerciseId && getExerciseById(exerciseId)) {
    modalExerciseId = exerciseId;
    activeExerciseId = exerciseId;
    renderWorkout();
  }

  const exercise = getExerciseById(modalExerciseId);
  const editingSet = exercise ? getSetById(exercise, getStringValue(options.setId, "")) : null;

  if (editingSet) {
    editingSetContext = {
      exerciseId: exercise.id,
      setId: editingSet.id
    };
  } else {
    editingSetContext = null;
  }

  syncSetModalPresentation(exercise, editingSet);

  if (editingSet) {
    if (firstField) {
      firstField.value = String(editingSet.weight);
    }

    if (repsField) {
      repsField.value = String(editingSet.reps);
    }
  } else {
    resetSetModalFields();
  }

  modal.classList.remove("is-hidden");
  modal.setAttribute("aria-hidden", "false");

  if (firstField && typeof firstField.focus === "function") {
    firstField.focus();
  }
}

function closeSetModal() {
  const modal = document.querySelector("#set-modal");
  const form = document.querySelector("#set-form");

  if (!modal) {
    return;
  }

  modal.classList.add("is-hidden");
  modal.setAttribute("aria-hidden", "true");

  if (form && typeof form.reset === "function") {
    form.reset();
  }

  editingSetContext = null;
  resetSetModalFields();
  syncSetModalPresentation(getExerciseById(modalExerciseId), null);
}

function buildSetFromForm(formData, sourceSet = null) {
  const weight = toNumber(formData.get("weight"));
  const reps = toNumber(formData.get("reps"));

  if (weight === null || weight < 0 || reps === null || reps < 1) {
    return null;
  }

  return {
    id: sourceSet && typeof sourceSet.id === "string" && sourceSet.id ? sourceSet.id : createSetId(),
    setNumber: sourceSet && Number.isInteger(sourceSet.setNumber) && sourceSet.setNumber > 0 ? sourceSet.setNumber : 0,
    weight,
    reps: Math.round(reps),
    createdAt:
      sourceSet && typeof sourceSet.createdAt === "string" && sourceSet.createdAt
        ? sourceSet.createdAt
        : new Date().toISOString()
  };
}

function addSetToExercise(exerciseId, set) {
  workoutState.exercises = workoutState.exercises.map((exercise) => {
    if (exercise.id !== exerciseId) {
      return exercise;
    }

    const nextSets = normalizeSetNumbers([...exercise.sets, set]);
    return {
      ...exercise,
      sets: nextSets
    };
  });
}

function updateSetInExercise(exerciseId, setId, nextSet) {
  let updated = false;

  workoutState.exercises = workoutState.exercises.map((exercise) => {
    if (exercise.id !== exerciseId) {
      return exercise;
    }

    const nextSets = normalizeSetNumbers(
      exercise.sets.map((set) => {
        if (set.id !== setId) {
          return set;
        }

        updated = true;
        return {
          ...set,
          ...nextSet,
          id: set.id,
          createdAt: set.createdAt
        };
      })
    );

    return {
      ...exercise,
      sets: nextSets
    };
  });

  return updated;
}

function addSetFromForm(event) {
  event.preventDefault();

  const targetExercise = getExerciseById(modalExerciseId || activeExerciseId);
  if (!targetExercise) {
    return;
  }

  const form = event.currentTarget;
  const formData = new FormData(form);
  const editingSet =
    editingSetContext && editingSetContext.exerciseId === targetExercise.id
      ? getSetById(targetExercise, editingSetContext.setId)
      : null;
  const nextSet = buildSetFromForm(formData, editingSet);

  if (!nextSet) {
    return;
  }

  if (editingSet) {
    updateSetInExercise(targetExercise.id, editingSet.id, nextSet);
  } else {
    addSetToExercise(targetExercise.id, nextSet);
  }

  clearWorkoutActionFeedback();
  saveWorkoutState();
  renderWorkout();
  closeSetModal();
}

function shouldDeleteSet(exercise, set) {
  if (!exercise || !set) {
    return false;
  }

  if (typeof window === "undefined" || typeof window.confirm !== "function") {
    return true;
  }

  return window.confirm("Удалить этот подход?");
}

function deleteSetById(exerciseId, setId, options = {}) {
  const exercise = getExerciseById(exerciseId);
  const set = getSetById(exercise, setId);

  if (!exercise || !set) {
    return false;
  }

  if (!options.skipConfirm && !shouldDeleteSet(exercise, set)) {
    return false;
  }

  workoutState.exercises = workoutState.exercises.map((exercise) => {
    if (exercise.id !== exerciseId) {
      return exercise;
    }

    const nextSets = normalizeSetNumbers(exercise.sets.filter((set) => set.id !== setId));
    return {
      ...exercise,
      sets: nextSets
    };
  });

  if (editingSetContext && editingSetContext.exerciseId === exerciseId && editingSetContext.setId === setId) {
    closeSetModal();
  }

  clearWorkoutActionFeedback();
  saveWorkoutState();
  renderWorkout();
  return true;
}

function shouldDeleteWorkoutExercise(exercise) {
  if (typeof window === "undefined" || typeof window.confirm !== "function") {
    return true;
  }

  const exerciseData = getWorkoutExerciseDisplayData(exercise);
  const setText = exercise.sets.length > 0 ? ` Вместе с ним удалятся подходы: ${exercise.sets.length}.` : "";
  return window.confirm(`Удалить упражнение “${exerciseData.name}” из текущей тренировки?${setText}`);
}

function deleteWorkoutExerciseById(exerciseId, options = {}) {
  const exerciseIndex = workoutState.exercises.findIndex((exercise) => exercise.id === exerciseId);
  if (exerciseIndex === -1) {
    return false;
  }

  const exercise = workoutState.exercises[exerciseIndex];
  if (isSlotExercise(exercise) && !options.allowSlotDelete) {
    setLibraryFeedback("Слотные упражнения не удаляются. Используйте замену внутри слота.", "warning");
    renderWorkout();
    return false;
  }

  if (!options.skipConfirm && !shouldDeleteWorkoutExercise(exercise)) {
    return false;
  }

  const nextExercises = workoutState.exercises.filter((item) => item.id !== exerciseId);
  const nextActiveExercise = nextExercises[exerciseIndex] || nextExercises[exerciseIndex - 1] || null;

  workoutState.exercises = nextExercises;

  if (activeExerciseId === exerciseId) {
    activeExerciseId = nextActiveExercise ? nextActiveExercise.id : null;
  }

  if (modalExerciseId === exerciseId) {
    modalExerciseId = activeExerciseId;
  }

  saveWorkoutState();
  renderWorkout();
  renderLibrary();
  setLibraryFeedback("Упражнение удалено из тренировки.", "info");
  return true;
}

function getTemplateExerciseBySlotId(slotId, template = getActiveWorkoutTemplate()) {
  if (typeof slotId !== "string" || !slotId.trim()) {
    return null;
  }

  const normalizedSlotId = slotId.trim();
  const sourceTemplate = template || getActiveWorkoutTemplate();
  return sourceTemplate.exercises.find((exercise) => exercise.slotId === normalizedSlotId) || null;
}

function getSlotTargetMuscleForReplacement(exercise) {
  if (!exercise || typeof exercise !== "object") {
    return "";
  }

  const exerciseData = getWorkoutExerciseDisplayData(exercise);
  const ownTargetMuscle = getStringValue(exerciseData.targetMuscle, "");
  if (ownTargetMuscle && ownTargetMuscle !== "unknown") {
    return ownTargetMuscle;
  }

  const selectedExerciseId = getWorkoutExerciseSelectedId(exercise);
  const selectedExercise = getLibraryExerciseById(selectedExerciseId);
  if (selectedExercise) {
    return getStringValue(selectedExercise.targetMuscle, "");
  }

  const templateExercise = getTemplateExerciseBySlotId(exercise.slotId);
  if (templateExercise && getStringValue(templateExercise.selectedExerciseId, "")) {
    const templateSelectedExercise = getLibraryExerciseById(templateExercise.selectedExerciseId);
    if (templateSelectedExercise) {
      return getStringValue(templateSelectedExercise.targetMuscle, "");
    }
  }

  return "";
}

function getSlotSubgroupsForReplacement(exercise) {
  if (!exercise || typeof exercise !== "object") {
    return [];
  }

  const ownSubgroups = toNormalizedStringArray(exercise.slotMuscleSubgroups);
  if (ownSubgroups.length > 0) {
    return ownSubgroups;
  }

  const templateExercise = getTemplateExerciseBySlotId(exercise.slotId);
  if (templateExercise) {
    const templateSubgroups = toNormalizedStringArray(templateExercise.slotMuscleSubgroups);
    if (templateSubgroups.length > 0) {
      return templateSubgroups;
    }
  }

  const selectedExerciseId = getWorkoutExerciseSelectedId(exercise);
  const selectedExercise = getLibraryExerciseById(selectedExerciseId);
  if (selectedExercise) {
    return toNormalizedStringArray(selectedExercise.muscleSubgroups);
  }

  return [];
}

function getReplacementCandidatesForExercise(exercise) {
  if (!exercise || !exercise.slotId) {
    return [];
  }

  const selectedExerciseId = getWorkoutExerciseSelectedId(exercise);
  const slotTargetMuscle = getSlotTargetMuscleForReplacement(exercise);
  const slotSubgroups = getSlotSubgroupsForReplacement(exercise);
  const slotMovementPattern = getStringValue(exercise.movementPattern, "");
  const normalizedSlotRole = getStringValue(exercise.slotRole, "");
  const candidates = exerciseLibrary.filter((libraryExercise) => {
    if (!libraryExercise.availableInGym || libraryExercise.id === selectedExerciseId) {
      return false;
    }

    if (!isLibraryExerciseAllowedForSlot(libraryExercise.id, exercise.slotId, normalizedSlotRole)) {
      return false;
    }

    if (slotTargetMuscle && libraryExercise.targetMuscle !== slotTargetMuscle) {
      return false;
    }

    if (slotSubgroups.length > 0 && !hasStringIntersection(slotSubgroups, libraryExercise.muscleSubgroups)) {
      return false;
    }

    if (!isMovementPatternCompatible(slotMovementPattern, libraryExercise.movementPattern)) {
      return false;
    }

    return true;
  });

  return sortReplacementCandidatesByPriority(candidates);
}

function toggleReplacementPanel(exerciseId) {
  const exercise = getExerciseById(exerciseId);
  if (!exercise) {
    return false;
  }

  const replacementState = getExerciseReplacementState(exercise, activeWorkoutTemplateId, activeCycle, completedWorkouts);
  if (!replacementState.canReplace) {
    return false;
  }

  activeExerciseId = exerciseId;
  replacingExerciseId = replacingExerciseId === exerciseId ? null : exerciseId;
  renderWorkout();
  return true;
}

function shouldReplaceWorkoutExercise(exercise, replacementExercise) {
  if (exercise.sets.length === 0 || typeof window === "undefined" || typeof window.confirm !== "function") {
    return true;
  }

  const currentExerciseData = getWorkoutExerciseDisplayData(exercise);
  return window.confirm(
    `Заменить “${currentExerciseData.name}” на “${replacementExercise.name}”? Уже добавленные подходы в этом слоте будут очищены.`
  );
}

function replaceWorkoutExerciseById(exerciseId, libraryExerciseId, options = {}) {
  const exercise = getExerciseById(exerciseId);
  const replacementExercise = getLibraryExerciseById(libraryExerciseId);

  if (!exercise || !replacementExercise) {
    return { ok: false, reason: "not_found" };
  }

  const replacementState = getExerciseReplacementState(exercise, activeWorkoutTemplateId, activeCycle, completedWorkouts);
  if (!replacementState.canReplace) {
    return { ok: false, reason: replacementState.reason };
  }

  const isAllowed = getReplacementCandidatesForExercise(exercise).some((candidate) => candidate.id === replacementExercise.id);
  if (!isAllowed) {
    return { ok: false, reason: "not_allowed" };
  }

  if (!options.skipConfirm && !shouldReplaceWorkoutExercise(exercise, replacementExercise)) {
    return { ok: false, reason: "cancelled" };
  }

  workoutState.exercises = workoutState.exercises.map((item) => {
    if (item.id !== exerciseId) {
      return item;
    }

    return createWorkoutExercise({
      ...item,
      movementPattern: item.movementPattern,
      selectedExerciseId: replacementExercise.id,
      sets: []
    });
  });

  activeExerciseId = exerciseId;
  modalExerciseId = exerciseId;
  replacingExerciseId = null;
  clearWorkoutActionFeedback();
  if (activeCycle) {
    updateActiveCycleTemplateSnapshot(activeWorkoutTemplateId, workoutState.exercises);
  }
  saveWorkoutState();
  renderWorkout();
  renderLibrary();
  setLibraryFeedback("Упражнение заменено внутри слота.", "success");
  return { ok: true, reason: "replaced" };
}

function restoreSlotWorkout() {
  workoutState = createEmptyWorkoutState(activeWorkoutTemplateId);
  activeExerciseId = null;
  modalExerciseId = activeExerciseId;
  replacingExerciseId = null;
  clearWorkoutActionFeedback();
  saveWorkoutState();
  renderWorkout();
  renderLibrary();
  setLibraryFeedback("Слотная тренировка восстановлена из шаблона.", "success");
}

function addSetForTest(exerciseIdOrInput, maybeInput) {
  const hasExerciseId = typeof exerciseIdOrInput === "string";
  const exerciseId = hasExerciseId ? exerciseIdOrInput : activeExerciseId;
  const rawInput = hasExerciseId ? maybeInput : exerciseIdOrInput;

  const exercise = getExerciseById(exerciseId);
  if (!exercise) {
    return false;
  }

  const candidate = sanitizeSet(
    {
      ...rawInput,
      id: createSetId(),
      setNumber: exercise.sets.length + 1,
      createdAt: new Date().toISOString()
    },
    exercise.sets.length
  );

  if (!candidate) {
    return false;
  }

  addSetToExercise(exerciseId, candidate);
  clearWorkoutActionFeedback();
  saveWorkoutState();
  renderWorkout();
  return true;
}

function createFormDataLike(input = {}) {
  return {
    get(name) {
      return Object.prototype.hasOwnProperty.call(input, name) ? input[name] : null;
    }
  };
}

function addSetFromFormForTest(exerciseIdOrInput, maybeInput) {
  const hasExerciseId = typeof exerciseIdOrInput === "string";
  const exerciseId = hasExerciseId ? exerciseIdOrInput : activeExerciseId;
  const rawInput = hasExerciseId ? maybeInput : exerciseIdOrInput;
  const exercise = getExerciseById(exerciseId);

  if (!exercise) {
    return false;
  }

  const candidate = buildSetFromForm(createFormDataLike(rawInput || {}));
  if (!candidate) {
    return false;
  }

  addSetToExercise(exerciseId, candidate);
  clearWorkoutActionFeedback();
  saveWorkoutState();
  renderWorkout();
  return true;
}

function editSetFromFormForTest(exerciseId, setId, input) {
  const exercise = getExerciseById(exerciseId);
  const sourceSet = getSetById(exercise, setId);

  if (!exercise || !sourceSet) {
    return false;
  }

  const candidate = buildSetFromForm(createFormDataLike(input || {}), sourceSet);
  if (!candidate) {
    return false;
  }

  const updated = updateSetInExercise(exerciseId, setId, candidate);
  if (!updated) {
    return false;
  }

  clearWorkoutActionFeedback();
  saveWorkoutState();
  renderWorkout();
  return true;
}

function deleteSetForTest(exerciseIdOrSetId, maybeSetId) {
  if (typeof maybeSetId === "string") {
    return deleteSetById(exerciseIdOrSetId, maybeSetId, { skipConfirm: true });
  }

  const setId = exerciseIdOrSetId;
  for (const exercise of workoutState.exercises) {
    if (exercise.sets.some((set) => set.id === setId)) {
      return deleteSetById(exercise.id, setId, { skipConfirm: true });
    }
  }

  return false;
}

function reloadWorkoutFromStorage() {
  workoutState = loadWorkoutState(activeWorkoutTemplateId);
  ensureActiveExercise();
  clearWorkoutActionFeedback();
  renderWorkout();
  return workoutState;
}

function setupWorkoutEvents() {
  const exerciseCardsContainer = document.querySelector("#exercise-cards");
  const closeButton = document.querySelector("#close-set-modal-btn");
  const modal = document.querySelector("#set-modal");
  const form = document.querySelector("#set-form");
  const completeButton = document.querySelector("#complete-workout-btn");
  const clearButton = document.querySelector("#clear-workout-btn");
  const historyFilterRow = document.querySelector("#history-filter-row");
  const historyList = document.querySelector("#history-list");
  const historyLoadMoreButton = document.querySelector("#history-load-more-btn");

  if (exerciseCardsContainer) {
    exerciseCardsContainer.addEventListener("click", (event) => {
      const target = event.target;
      if (!target) {
        return;
      }

      const selectExerciseId = getDataAttrFromEventTarget(target, "data-select-exercise-id");
      if (selectExerciseId) {
        setActiveExercise(selectExerciseId);
        return;
      }

      const restoreSlotWorkoutFlag = getDataAttrFromEventTarget(target, "data-restore-slot-workout");
      if (restoreSlotWorkoutFlag) {
        restoreSlotWorkout();
        return;
      }

      const addSetExerciseId = getDataAttrFromEventTarget(target, "data-add-set-exercise-id");
      if (addSetExerciseId) {
        openSetModal(addSetExerciseId);
        return;
      }

      const editSetId = getDataAttrFromEventTarget(target, "data-edit-set-id");
      const editExerciseId = getDataAttrFromEventTarget(target, "data-edit-exercise-id");
      if (editSetId && editExerciseId) {
        openSetModal(editExerciseId, { setId: editSetId });
        return;
      }

      const deleteWorkoutExerciseId = getDataAttrFromEventTarget(target, "data-delete-workout-exercise-id");
      if (deleteWorkoutExerciseId) {
        deleteWorkoutExerciseById(deleteWorkoutExerciseId);
        return;
      }

      const toggleReplacementExerciseId = getDataAttrFromEventTarget(target, "data-toggle-replacement-exercise-id");
      if (toggleReplacementExerciseId) {
        toggleReplacementPanel(toggleReplacementExerciseId);
        return;
      }

      const replaceWorkoutExerciseId = getDataAttrFromEventTarget(target, "data-replace-workout-exercise-id");
      const replacementLibraryExerciseId = getDataAttrFromEventTarget(target, "data-replacement-library-exercise-id");
      if (replaceWorkoutExerciseId && replacementLibraryExerciseId) {
        replaceWorkoutExerciseById(replaceWorkoutExerciseId, replacementLibraryExerciseId);
        return;
      }

      const deleteSetId = getDataAttrFromEventTarget(target, "data-delete-set-id");
      const deleteExerciseId = getDataAttrFromEventTarget(target, "data-delete-exercise-id");
      if (deleteSetId && deleteExerciseId) {
        deleteSetById(deleteExerciseId, deleteSetId);
        return;
      }
    });
  }

  if (closeButton) {
    closeButton.addEventListener("click", closeSetModal);
  }

  if (modal) {
    modal.addEventListener("click", (event) => {
      if (event.target === modal) {
        closeSetModal();
      }
    });
  }

  if (typeof document.addEventListener === "function") {
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        closeSetModal();
      }
    });
  }

  if (form) {
    form.addEventListener("submit", addSetFromForm);
  }

  if (completeButton) {
    completeButton.addEventListener("click", () => {
      completeWorkout();
    });
  }

  if (clearButton) {
    clearButton.addEventListener("click", clearTestWorkout);
  }

  if (historyFilterRow) {
    historyFilterRow.addEventListener("click", (event) => {
      const target = event.target;
      if (!target) {
        return;
      }

      const filterId = getDataAttrFromEventTarget(target, "data-history-filter-id");
      if (filterId) {
        setHistoryFilter(filterId);
      }
    });
  }

  if (historyList) {
    historyList.addEventListener("click", (event) => {
      const target = event.target;
      if (!target) {
        return;
      }

      const detailsId = getDataAttrFromEventTarget(target, "data-history-details-id");
      if (detailsId) {
        toggleHistoryWorkoutDetails(detailsId);
        return;
      }

      const deleteHistoryWorkoutId = getDataAttrFromEventTarget(target, "data-delete-history-workout-id");
      if (deleteHistoryWorkoutId) {
        deleteCompletedWorkoutById(deleteHistoryWorkoutId);
      }
    });
  }

  if (historyLoadMoreButton) {
    historyLoadMoreButton.addEventListener("click", () => {
      showMoreHistory();
    });
  }
}

function initWorkout() {
  activeWorkoutTemplateId = loadActiveWorkoutTemplateId();
  saveActiveWorkoutTemplateId();
  workoutState = loadWorkoutState(activeWorkoutTemplateId);
  ensureActiveExercise();
  renderWorkout();
  renderTodayTemplateSection();
  setupWorkoutEvents();
}

function initProgress() {
  completedWorkouts = loadCompletedWorkouts();
  renderProgress();
  renderHistory();
  renderTodayTemplateSection();
  setupProgressEvents();
}

loadUserTrainingProgramsFromStorage();
activeCycle = loadActiveCycle();
renderToday();
setupGlobalScrollTopButton();
setupTabs();
initWorkout();
setupTodayTemplateEvents();
initProgress();
initLibrary();
registerServiceWorker();

if (typeof window !== "undefined" && isWorkoutDevApiEnabled()) {
  window.__workoutDev = {
    getState: () => workoutState,
    getActiveWorkoutTemplateId: () => activeWorkoutTemplateId,
    getActiveWorkoutTemplate: () => ({ ...getActiveWorkoutTemplate() }),
    getGlobalScrollTopButtonState: () => {
      const button = getGlobalScrollTopButton();
      return {
        exists: Boolean(button),
        ariaLabel: button ? button.getAttribute("aria-label") : "",
        isVisible: button ? button.classList.contains("is-visible") : false
      };
    },
    getWorkoutTemplates: () =>
      getCurrentWorkoutProgramTemplates().map((template) => ({
        id: template.id,
        name: template.name,
        status: template.status,
        description: template.description,
        selectable: Boolean(template.selectable),
        exerciseCount: Array.isArray(template.exercises) ? template.exercises.length : 0
      })),
    getTrainingProgramsForTest: () =>
      JSON.parse(
        JSON.stringify(
          getTrainingPrograms().map((program) => ({
            id: program.id,
            name: program.name,
            description: program.description,
            workoutsPerRotation: getTrainingProgramWorkoutsPerRotation(program.id),
            templateIds: getTrainingProgramTemplateIds(program.id)
          }))
        )
      ),
    getTrainingProgramByIdForTest: (programId) => {
      const program = getTrainingProgramById(programId);
      return program
        ? JSON.parse(
            JSON.stringify({
              id: program.id,
              name: program.name,
              description: program.description,
              workoutsPerRotation: getTrainingProgramWorkoutsPerRotation(program.id),
              templateIds: getTrainingProgramTemplateIds(program.id)
            })
          )
        : null;
    },
    getTrainingProgramTemplatesForTest: (programId) =>
      JSON.parse(
        JSON.stringify(
          getTrainingProgramTemplates(programId).map((template) => ({
            id: template.id,
            name: template.name,
            status: template.status,
            description: template.description,
            selectable: Boolean(template.selectable),
            exerciseCount: Array.isArray(template.exercises) ? template.exercises.length : 0
          }))
        )
      ),
    getTrainingProgramWorkoutsPerRotationForTest: (programId) => getTrainingProgramWorkoutsPerRotation(programId),
    getTrainingProgramTemplateIdsForTest: (programId) => JSON.parse(JSON.stringify(getTrainingProgramTemplateIds(programId))),
    getUserTrainingProgramsForTest: () => JSON.parse(JSON.stringify(userTrainingPrograms)),
    loadUserTrainingProgramsFromStorageForTest: () =>
      JSON.parse(JSON.stringify(loadUserTrainingProgramsFromStorage())),
    getPendingTrainingProgramIdForTest: () => getPendingTrainingProgramId(),
    selectPendingTrainingProgramForTest: (programId) => selectPendingTrainingProgram(programId),
    toggleTodayCycleProgramPickerForTest: (forceExpanded) => toggleTodayCycleProgramPicker(forceExpanded),
    renderTodayTemplateSectionForTest: () => renderTodayTemplateSection(),
    setAdditionalTrainingProgramsForTest: (programs = []) =>
      JSON.parse(JSON.stringify(setAdditionalTrainingProgramsForTest(programs))),
    resetAdditionalTrainingProgramsForTest: () => JSON.parse(JSON.stringify(resetAdditionalTrainingProgramsForTest())),
    getActiveExerciseId: () => activeExerciseId,
    getSummary: () => calculateWorkoutSummaryV2(workoutState),
    getWarnings: () => getWorkoutWarningsV2(calculateWorkoutSummaryV2(workoutState)),
    getCompletedWorkouts: () => JSON.parse(JSON.stringify(completedWorkouts)),
    getDataExportPayloadForTest: (storageOverride = null) =>
      JSON.parse(JSON.stringify(createDataExportPayload(storageOverride || getStorage()))),
    exportUserDataForTest: () => exportUserData(),
    getAiPlanningExportPayloadForTest: () => JSON.parse(JSON.stringify(createAiPlanningExportPayload())),
    exportAiPlanningForTest: () => exportAiPlanningData(),
    getAiCycleAnalysisExportPayloadForTest: () => JSON.parse(JSON.stringify(createAiCycleAnalysisExportPayload())),
    exportAiCycleAnalysisForTest: () => exportAiCycleAnalysisData(),
    validateAiProgramImportPayloadForTest: (payload, options = {}) =>
      JSON.parse(JSON.stringify(validateAiProgramImportPayload(payload, createAiProgramImportOptions(options)))),
    validateAiProgramImportJsonForTest: (text, options = {}) =>
      JSON.parse(JSON.stringify(validateAiProgramImportJson(text, createAiProgramImportOptions(options)))),
    importAiProgramFromTextForTest: (text, options = {}) =>
      JSON.parse(
        JSON.stringify(
          importAiProgramFromText(text, {
            idSeed: options.idSeed,
            silent: Boolean(options.silent),
            silentSuccess: Boolean(options.silentSuccess)
          })
        )
      ),
    validateDataImportPayloadForTest: (payload) => JSON.parse(JSON.stringify(validateDataImportPayload(payload))),
    getDataImportPreviewMessageForTest: (payload) => createDataImportPreviewMessage(payload),
    importUserDataFromTextForTest: (text, options = {}) =>
      JSON.parse(
        JSON.stringify(
          importUserDataFromText(text, {
            skipConfirm: Boolean(options.skipConfirm),
            silent: Boolean(options.silent),
            silentSuccess: Boolean(options.silentSuccess)
          })
        )
      ),
    getWorkoutActionFeedback: () => ({
      message: workoutActionFeedbackMessage,
      type: workoutActionFeedbackType
    }),
    getSetModalState: () => {
      const modal = document.querySelector("#set-modal");
      const title = document.querySelector("#set-modal-title");
      const weightField = document.querySelector("#set-weight");
      const repsField = document.querySelector("#set-reps");
      const submitButton = document.querySelector("#set-submit-btn");

      return {
        isHidden: modal ? modal.classList.contains("is-hidden") : true,
        title: title ? title.textContent : "",
        weight: weightField && typeof weightField.value !== "undefined" ? String(weightField.value) : "",
        reps: repsField && typeof repsField.value !== "undefined" ? String(repsField.value) : "",
        submitLabel: submitButton ? submitButton.textContent : "",
        editingSetId: editingSetContext ? editingSetContext.setId : null,
        editingExerciseId: editingSetContext ? editingSetContext.exerciseId : null
      };
    },
    selectWorkoutTemplate: (templateId, options = {}) => selectWorkoutTemplate(templateId, { skipConfirm: Boolean(options.skipConfirm) }),
    selectTodayWorkoutTemplateForTest: (templateId, options = {}) =>
      selectTodayWorkoutTemplate(templateId, {
        skipConfirm: Boolean(options.skipConfirm),
        skipPlanConfirm: Boolean(options.skipPlanConfirm)
      }),
    setActiveExercise,
    openSetModalForTest: (exerciseId, options = {}) => openSetModal(exerciseId, options),
    closeSetModalForTest: closeSetModal,
    addSetForTest,
    addSetFromFormForTest,
    editSetFromFormForTest,
    completeWorkoutForTest: (options = {}) => completeWorkout({ skipConfirm: Boolean(options.skipConfirm) }),
    deleteSetById: deleteSetForTest,
    deleteSetWithConfirmForTest: (exerciseId, setId) => deleteSetById(exerciseId, setId),
    deleteExerciseById: (exerciseId, options = {}) =>
      deleteWorkoutExerciseById(exerciseId, { skipConfirm: true, allowSlotDelete: Boolean(options.allowSlotDelete) }),
    getReplacementCandidates: (exerciseId) => {
      const exercise = getExerciseById(exerciseId);
      return getReplacementCandidatesForExercise(exercise).map(cloneLibraryExercise);
    },
    getReplacementCandidatesBySlot: (slotSpec = {}) => {
      const selectedExerciseId = getStringValue(slotSpec.selectedExerciseId, "");
      const selectedLibraryExercise = getLibraryExerciseById(selectedExerciseId);

      const slotExercise = createWorkoutExercise({
        id: getStringValue(slotSpec.id, "dev-slot-preview"),
        slotId: getStringValue(slotSpec.slotId, ""),
        slotName: getStringValue(slotSpec.slotName, "Тестовый слот"),
        slotRole: getStringValue(slotSpec.slotRole, ""),
        slotMuscleSubgroups: toNormalizedStringArray(slotSpec.slotMuscleSubgroups),
        movementPattern: getStringValue(
          slotSpec.movementPattern,
          selectedLibraryExercise ? selectedLibraryExercise.movementPattern : ""
        ),
        selectedExerciseId,
        fallbackName: getStringValue(slotSpec.name, selectedLibraryExercise ? selectedLibraryExercise.name : "Тестовый слот"),
        fallbackTargetMuscle: getStringValue(
          slotSpec.targetMuscle,
          selectedLibraryExercise ? selectedLibraryExercise.targetMuscle : ""
        ),
        fallbackTargetMuscleLabel: getStringValue(
          slotSpec.targetMuscleLabel,
          selectedLibraryExercise ? selectedLibraryExercise.targetMuscleLabel : ""
        ),
        fallbackRole: getStringValue(
          slotSpec.role,
          selectedLibraryExercise ? getExerciseRoleValue(selectedLibraryExercise) : "Рабочее упражнение"
        ),
        fallbackRepRange: getStringValue(
          slotSpec.repRange,
          selectedLibraryExercise ? selectedLibraryExercise.repRange : "8-12"
        ),
        fallbackRest: getStringValue(slotSpec.rest, selectedLibraryExercise ? selectedLibraryExercise.rest : "60-120 секунд"),
        fallbackHint: getStringValue(
          slotSpec.hint,
          selectedLibraryExercise ? selectedLibraryExercise.hint : "Тестовый слот для проверки замен."
        ),
        sourceLibraryExerciseId: selectedLibraryExercise ? selectedLibraryExercise.id : null,
        sets: []
      });

      return getReplacementCandidatesForExercise(slotExercise).map(cloneLibraryExercise);
    },
    toggleReplacementPanel,
    replaceExerciseById: (exerciseId, libraryExerciseId) =>
      replaceWorkoutExerciseById(exerciseId, libraryExerciseId, { skipConfirm: true }),
    restoreSlots: restoreSlotWorkout,
    getPreparedBackChestTricepsTemplate: () => createPreparedBackChestTricepsTemplateState(),
    clear: clearTestWorkout,
    load: loadWorkoutState,
    reload: reloadWorkoutFromStorage,
    reloadCompletedWorkouts: () => {
      completedWorkouts = loadCompletedWorkouts();
      renderProgress();
      renderHistory();
      renderTodayTemplateSection();
      return completedWorkouts;
    },
    getActiveCycle: () => (activeCycle ? JSON.parse(JSON.stringify(activeCycle)) : null),
    getActiveCycleProgress: () => {
      const progress = getActiveCycleProgress(activeCycle, completedWorkouts);
      return progress ? JSON.parse(JSON.stringify(progress)) : null;
    },
    createActiveCycleStateForTest: (options = {}) =>
      JSON.parse(
        JSON.stringify(
          createActiveCycleState({
            totalRotations: options.totalRotations,
            programId: options.programId
          })
        )
      ),
    getActiveCycleTemplateProgressItems: () =>
      JSON.parse(JSON.stringify(getActiveCycleTemplateProgressItems(activeCycle, completedWorkouts))),
    getActiveCycleWorkoutCreditDecision: () =>
      JSON.parse(JSON.stringify(getActiveCycleWorkoutCreditDecision(workoutState, activeCycle, completedWorkouts))),
    getCompleteWorkoutConfirmMessageForTest: () => getCompleteWorkoutConfirmMessage(workoutState, activeCycle, completedWorkouts),
    startActiveCycleForTest: (options = {}) =>
      startActiveCycle({
        totalRotations: options.totalRotations,
        programId: options.programId
      }),
    openNextPlannedWorkoutForTest: () => openNextPlannedWorkout(),
    resetActiveCycleForTest: (options = {}) => resetActiveCycle({ skipConfirm: Boolean(options.skipConfirm) }),
    reloadActiveCycle: () => {
      activeCycle = loadActiveCycle();
      renderTodayTemplateSection();
      renderProgress();
      return activeCycle ? JSON.parse(JSON.stringify(activeCycle)) : null;
    },
    getProgressOverview: (options = {}) => {
      const now = typeof options.now === "string" ? getValidCompletedWorkoutDate(options.now) : null;
      const overview = calculateProgressOverview({
        now: now || new Date(),
        completedWorkouts,
        activeCycle
      });
      return JSON.parse(JSON.stringify(overview));
    },
    getExerciseReferenceAnalyticsForTest: (exerciseId, options = {}) => {
      const templateId = getStringValue(options.templateId, getStringValue(workoutState.id, activeWorkoutTemplateId));
      const template = getCycleAwareTemplate(templateId, activeCycle);
      const exercise = Array.isArray(template && template.exercises)
        ? template.exercises.find((item) => item.id === exerciseId || item.slotId === exerciseId)
        : null;
      const context = createExerciseReferenceContext(exercise, {
        cycle: activeCycle,
        templateId,
        templateName: getStringValue(template && template.name, "Тренировка")
      });
      return JSON.parse(JSON.stringify(getExerciseReferenceAnalytics(context, activeCycle, completedWorkouts)));
    },
    toggleProgressStrengthTemplateForTest: (templateId) => toggleProgressStrengthTemplate(templateId),
    toggleProgressStrengthExerciseForTest: (exerciseKey) => toggleProgressStrengthExercise(exerciseKey),
    getProgressStrengthExerciseKeyForTest: (templateId, exercise) => getProgressStrengthExerciseKey(templateId, exercise),
    getProgressUiState: () => ({
      isWindowExpanded: isProgressWindowExpanded,
      expandedStrengthTemplateIds: expandedProgressStrengthTemplateId ? [expandedProgressStrengthTemplateId] : [],
      expandedStrengthExerciseKeys: expandedProgressStrengthExerciseKey ? [expandedProgressStrengthExerciseKey] : [],
      expandedStrengthMetricTemplateIds: expandedProgressStrengthMetricTemplateId ? [expandedProgressStrengthMetricTemplateId] : []
    }),
    toggleProgressWindow,
    isDevDemoMode,
    hasDevDemoBackup,
    loadDevDemoCycleForTest: (options = {}) =>
      loadDevDemoCycle({
        skipConfirm: Boolean(options.skipConfirm),
        skipExistingBackupConfirm: Boolean(options.skipExistingBackupConfirm),
        allowNonDevForTest: Boolean(options.allowNonDevForTest)
      }),
    restoreDevDemoBackupForTest: (options = {}) =>
      restoreDevDemoBackup({
        skipConfirm: Boolean(options.skipConfirm),
        allowNonDevForTest: Boolean(options.allowNonDevForTest)
      }),
    createDevDemoStateForTest: () => JSON.parse(JSON.stringify(createDevDemoState())),
    getDevDemoRepsProfileForTest: (options = {}) =>
      getDevDemoRepsProfile(
        Number.isInteger(options.occurrenceIndex) ? options.occurrenceIndex : 0,
        normalizePlannedSetsValue(options.plannedSets) || 3,
        getStringValue(options.selectedExerciseId, ""),
        getStringValue(options.repRange, "8-12")
      ),
    getDevDemoBackupForTest: () => {
      const backup = getDevDemoBackupSnapshot();
      return backup ? JSON.parse(JSON.stringify(backup)) : null;
    },
    getCompletedWorkoutCountForCycleTemplate: (cycleId, templateId) =>
      getCompletedWorkoutCountForCycleTemplate(cycleId, templateId, completedWorkouts),
    getTemplateReplacementState: (templateId = activeWorkoutTemplateId) => ({
      ...getTemplateReplacementState(templateId, activeCycle, completedWorkouts)
    }),
    getExerciseReplacementState: (exerciseId, templateId = activeWorkoutTemplateId) => {
      const exercise = getExerciseById(exerciseId);
      return { ...getExerciseReplacementState(exercise, templateId, activeCycle, completedWorkouts) };
    },
    getActiveCycleSnapshotTemplate: (templateId) => {
      const template = getActiveCycleSnapshotTemplate(templateId, activeCycle);
      return template ? JSON.parse(JSON.stringify(template)) : null;
    },
    getHistoryUiState: () => ({
      activeFilterId: activeHistoryFilterId,
      visibleCount: visibleHistoryCount,
      expandedWorkoutIds: Array.from(expandedHistoryWorkoutIds)
    }),
    setHistoryFilter,
    showMoreHistory,
    toggleHistoryWorkoutDetails,
    deleteCompletedWorkoutById: (workoutId, options = {}) => deleteCompletedWorkoutById(workoutId, { skipConfirm: Boolean(options.skipConfirm) }),
    getLibraryFilters: () => libraryFilterOptions.map((option) => ({ ...option })),
    getLibraryItems: () => exerciseLibrary.map(cloneLibraryExercise),
    getFilteredLibraryItems: () =>
      getFilteredLibraryExercises(
        exerciseLibrary,
        activeLibraryFilterId,
        librarySearchQuery,
        activeLibrarySubgroupFilterId
      ).map(cloneLibraryExercise),
    getLibraryDisplayTags: (libraryExerciseId) => {
      const exercise = getLibraryExerciseById(libraryExerciseId);
      return exercise ? getLibraryDisplayTags(exercise) : [];
    },
    getLibraryValidationReport: () => getLibraryValidationReport(exerciseLibrary),
    getLibraryUiState: () => ({
      activeFilterId: activeLibraryFilterId,
      activeSubgroupFilterId: activeLibrarySubgroupFilterId,
      searchQuery: librarySearchQuery
    }),
    setLibraryFilter,
    setLibrarySubgroupFilter,
    setLibrarySearchQuery,
    isLibraryExerciseInWorkout,
    addLibraryExerciseToWorkout
  };
}

