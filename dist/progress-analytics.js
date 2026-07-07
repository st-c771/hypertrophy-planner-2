const PROGRESS_WINDOW_DAYS = 10;
const PROGRESS_MUSCLE_ATTENTION_DAYS = 9;
const PROGRESS_MUSCLE_GROUPS = [
  { key: "chest", label: "Грудь" },
  { key: "back", label: "Спина" },
  { key: "shoulders", label: "Плечи" },
  { key: "legs", label: "Ноги" },
  { key: "biceps", label: "Бицепс" },
  { key: "triceps", label: "Трицепс" }
];
const STRENGTH_PROGRESS_CATEGORY_ORDER = [
  "insufficient_data",
  "failed_weight_attempt",
  "weight_up",
  "reps_up",
  "no_clear_progress"
];
const STRENGTH_PROGRESS_SUMMARY_DISPLAY_ORDER = [
  "weight_up",
  "reps_up",
  "failed_weight_attempt",
  "no_clear_progress",
  "insufficient_data"
];

function getValidCompletedWorkoutDate(value) {
  const normalizedValue = getStringValue(value, "");
  if (!normalizedValue) {
    return null;
  }

  const date = new Date(normalizedValue);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getCalendarDayStart(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return null;
  }

  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function getCalendarDayDiff(laterDate, earlierDate) {
  const laterStart = getCalendarDayStart(laterDate);
  const earlierStart = getCalendarDayStart(earlierDate);
  if (!laterStart || !earlierStart) {
    return null;
  }

  return Math.round((laterStart.getTime() - earlierStart.getTime()) / 86400000);
}

function isDateInsideProgressWindow(date, now = new Date()) {
  const targetStart = getCalendarDayStart(date);
  const todayStart = getCalendarDayStart(now);
  if (!targetStart || !todayStart) {
    return false;
  }

  const windowStart = new Date(todayStart);
  windowStart.setDate(todayStart.getDate() - (PROGRESS_WINDOW_DAYS - 1));

  return targetStart.getTime() >= windowStart.getTime() && targetStart.getTime() <= todayStart.getTime();
}

function formatProgressLastText(completedAt, now = new Date()) {
  if (!completedAt) {
    return "нет данных";
  }

  const date = getValidCompletedWorkoutDate(completedAt);
  const diff = getCalendarDayDiff(now, date);
  if (diff === null) {
    return "нет данных";
  }

  if (diff <= 0) {
    return "сегодня";
  }

  if (diff === 1) {
    return "1 день назад";
  }

  return `${diff} ${getDayWord(diff)} назад`;
}

function getDayWord(value) {
  const absValue = Math.abs(value);
  const lastTwo = absValue % 100;
  const lastOne = absValue % 10;
  if (lastTwo >= 11 && lastTwo <= 14) {
    return "дней";
  }
  if (lastOne === 1) {
    return "день";
  }
  if (lastOne >= 2 && lastOne <= 4) {
    return "дня";
  }
  return "дней";
}

function getTouchCounterText(count) {
  const normalizedCount = Number.isInteger(count) && count >= 0 ? count : 0;
  const lastTwo = normalizedCount % 100;
  const lastOne = normalizedCount % 10;
  if (lastTwo >= 11 && lastTwo <= 14) {
    return `${normalizedCount} касаний`;
  }
  if (lastOne === 1) {
    return `${normalizedCount} касание`;
  }
  if (lastOne >= 2 && lastOne <= 4) {
    return `${normalizedCount} касания`;
  }
  return `${normalizedCount} касаний`;
}

function normalizeProgressMonitorView(view) {
  return view === "block" ? "block" : "cycle";
}

function getProgressStrengthMetricDefinitions() {
  return [
    {
      id: "all_progress",
      label: "С прогрессом",
      helper: "Рост веса или повторов в текущем цикле",
      categoryIds: ["weight_up", "reps_up"]
    },
    {
      id: "weight_up",
      label: "Вес вырос",
      helper: "Лучший рабочий профиль стал тяжелее",
      categoryIds: ["weight_up"]
    },
    {
      id: "reps_up",
      label: "Повторы выросли",
      helper: "Больше повторов на том же весе",
      categoryIds: ["reps_up"]
    },
    {
      id: "no_clear_progress",
      label: "Без прогресса",
      helper: "Есть сравнимые касания, но явного роста пока нет",
      categoryIds: ["no_clear_progress"]
    },
    {
      id: "no_new_progress",
      label: "Без нового прогресса",
      helper: "Прогресс в цикле уже был, но последние рабочие касания его не обновляют",
      categoryIds: []
    },
    {
      id: "failed_weight_attempt",
      label: "Попытка веса не закрепилась",
      helper: "Повышение веса пока не удержалось",
      categoryIds: ["failed_weight_attempt"]
    },
    {
      id: "insufficient_data",
      label: "Недостаточно данных",
      helper: "Нужно минимум два сравнимых касания",
      categoryIds: ["insufficient_data"]
    }
  ];
}

function getProgressMonitorStrengthMetricDefinitions(summary = null) {
  const definitionsById = getProgressStrengthMetricDefinitions().reduce((map, definition) => {
    map[definition.id] = definition;
    return map;
  }, {});
  const countsById = summary && Array.isArray(summary.metrics)
    ? summary.metrics.reduce((map, metric) => {
        const id = getStringValue(metric && metric.id, "");
        if (id) {
          map[id] = Number.isInteger(metric.count) && metric.count >= 0 ? metric.count : 0;
        }
        return map;
      }, {})
    : {};
  const noNewProgressCount = countsById.no_new_progress || 0;
  const failedCount = countsById.failed_weight_attempt || 0;
  const ids = ["weight_up", "reps_up", "no_clear_progress"];
  if (noNewProgressCount > 0) {
    ids.push("no_new_progress");
  }
  if (failedCount > 0) {
    ids.push("failed_weight_attempt");
  }

  return ids
    .map((id) => definitionsById[id] ? { ...definitionsById[id], count: countsById[id] || 0 } : null)
    .filter(Boolean);
}

function getProgressStrengthMetricDefinition(metricId) {
  return (
    getProgressStrengthMetricDefinitions().find((definition) => definition.id === metricId) ||
    getProgressStrengthMetricDefinitions()[0]
  );
}

function getFlattenedStrengthProgressExercises(strengthProgress) {
  if (!strengthProgress || !Array.isArray(strengthProgress.items)) {
    return [];
  }

  return strengthProgress.items.reduce((result, template) => {
    const exercises = Array.isArray(template.exercises) ? template.exercises : [];
    exercises.forEach((exercise) => {
      result.push({
        templateId: template.templateId,
        templateName: template.templateName,
        exerciseKey: getProgressStrengthExerciseKey(template.templateId, exercise),
        exerciseName: exercise.exerciseName,
        categoryId: exercise.categoryId,
        categoryLabel: exercise.categoryLabel,
        startText: exercise.startText,
        previousText: exercise.previousText,
        bestText: exercise.bestText,
        weightProgressText: exercise.weightProgressText,
        repsProgressText: exercise.repsProgressText,
        failedAttemptText: exercise.failedAttemptText,
        taskText: exercise.taskText,
        hasNoNewProgress: Boolean(exercise.hasNoNewProgress)
      });
    });
    return result;
  }, []);
}

function doesProgressStrengthExerciseMatchMetric(exercise, definition) {
  if (!exercise || !definition) {
    return false;
  }

  if (definition.id === "no_new_progress") {
    return Boolean(exercise.hasNoNewProgress);
  }

  const categoryIds = Array.isArray(definition.categoryIds) ? definition.categoryIds : [];
  return categoryIds.includes(exercise.categoryId);
}

function calculateProgressStrengthMetricSummary(strengthProgress, options = {}) {
  const allowedTemplateIds = Array.isArray(options.allowedTemplateIds)
    ? new Set(options.allowedTemplateIds.map((templateId) => getStringValue(templateId, "")).filter(Boolean))
    : null;
  const exercises = getFlattenedStrengthProgressExercises(strengthProgress).filter((exercise) => {
    return !allowedTemplateIds || allowedTemplateIds.has(getStringValue(exercise.templateId, ""));
  });
  const countsByCategoryId = exercises.reduce((map, exercise) => {
    const categoryId = getStringValue(exercise.categoryId, "insufficient_data");
    map[categoryId] = (map[categoryId] || 0) + 1;
    return map;
  }, {});
  const metrics = getProgressStrengthMetricDefinitions().map((definition) => {
    if (definition.id === "no_new_progress") {
      return {
        ...definition,
        count: exercises.filter((exercise) => Boolean(exercise.hasNoNewProgress)).length
      };
    }

    return {
      ...definition,
      count: definition.categoryIds.reduce((total, categoryId) => total + (countsByCategoryId[categoryId] || 0), 0)
    };
  });
  const progressMetric = metrics.find((metric) => metric.id === "all_progress");
  const weightMetric = metrics.find((metric) => metric.id === "weight_up");
  const repsMetric = metrics.find((metric) => metric.id === "reps_up");

  return {
    exercises,
    totalExercises: exercises.length,
    progressCount: progressMetric ? progressMetric.count : 0,
    weightUpCount: weightMetric ? weightMetric.count : 0,
    repsUpCount: repsMetric ? repsMetric.count : 0,
    metrics
  };
}

function getProgressStrengthMetricExercises(summary, metricId) {
  const definition = getProgressStrengthMetricDefinition(metricId);
  return summary.exercises.filter((exercise) => doesProgressStrengthExerciseMatchMetric(exercise, definition));
}

function getCompletedWorkoutExercises(workout) {
  return workout && Array.isArray(workout.exercises) ? workout.exercises : [];
}

function getCompletedWorkoutExerciseTotal(workout) {
  return getCompletedWorkoutExercises(workout).length;
}

function getCompletedWorkoutRecordedExerciseCount(workout) {
  return getCompletedWorkoutExercises(workout).filter((exercise) => Array.isArray(exercise.sets) && exercise.sets.length > 0).length;
}

function getCompletedWorkoutRecordedSetCount(workout) {
  return getCompletedWorkoutExercises(workout).reduce((total, exercise) => {
    return total + (Array.isArray(exercise.sets) ? exercise.sets.length : 0);
  }, 0);
}

function getCompletedWorkoutPlannedSetCount(workout) {
  return getCompletedWorkoutExercises(workout).reduce((total, exercise) => {
    const plannedSets = normalizePlannedSetsValue(exercise.plannedSets);
    return total + (Number.isInteger(plannedSets) && plannedSets > 0 ? plannedSets : 0);
  }, 0);
}

function getCompletedWorkoutMuscleBlocks(workout) {
  const blocks = [];
  const blockIndexByLabel = new Map();

  getCompletedWorkoutExercises(workout).forEach((exercise) => {
    const label = getStringValue(exercise.targetMuscleLabel, "Блок");
    const sets = Array.isArray(exercise.sets) ? exercise.sets : [];
    const plannedSets = normalizePlannedSetsValue(exercise.plannedSets);
    const normalizedPlannedSets = Number.isInteger(plannedSets) && plannedSets > 0 ? plannedSets : 0;
    const isCompleted = sets.length > 0;

    if (!blockIndexByLabel.has(label)) {
      blockIndexByLabel.set(label, blocks.length);
      blocks.push({
        label,
        exercises: [],
        completedExerciseCount: 0,
        totalExerciseCount: 0,
        recordedSetCount: 0,
        plannedSetCount: 0
      });
    }

    const block = blocks[blockIndexByLabel.get(label)];
    block.totalExerciseCount += 1;
    block.recordedSetCount += sets.length;
    block.plannedSetCount += normalizedPlannedSets;
    if (isCompleted) {
      block.completedExerciseCount += 1;
    }

    block.exercises.push({
      name: getStringValue(exercise.exerciseName, "Упражнение"),
      isCompleted,
      sets
    });
  });

  return blocks;
}
