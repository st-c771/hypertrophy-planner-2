function parseUserTrainingProgramsJson(value) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function getUserTrainingProgramString(value, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function getUserTrainingProgramStringArray(values) {
  if (!Array.isArray(values)) {
    return [];
  }

  return values
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter(Boolean);
}

function getUserTrainingProgramPositiveInteger(value) {
  return Number.isInteger(value) && value > 0 ? value : null;
}

function getUserTrainingProgramBuiltInProgramIds() {
  return new Set(builtInTrainingPrograms.map((program) => program.id));
}

function getUserTrainingProgramBuiltInTemplateIds() {
  const templateIds = new Set();
  builtInTrainingPrograms.forEach((program) => {
    program.templates.forEach((template) => {
      templateIds.add(template.id);
    });
  });
  return templateIds;
}

function hasUserTrainingProgramLibraryExercise(exerciseId) {
  const normalizedExerciseId = getUserTrainingProgramString(exerciseId, "");
  return Boolean(normalizedExerciseId && exerciseLibrary.some((exercise) => exercise.id === normalizedExerciseId));
}

function sanitizeStoredUserTrainingProgramExercise(raw, exerciseIndex, templateId, usedExerciseIds) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const selectedExerciseId = getUserTrainingProgramString(raw.selectedExerciseId, "");
  if (!hasUserTrainingProgramLibraryExercise(selectedExerciseId)) {
    return null;
  }

  const id = getUserTrainingProgramString(raw.id, `${templateId}-slot-${exerciseIndex + 1}`);
  if (usedExerciseIds.has(id)) {
    return null;
  }

  usedExerciseIds.add(id);

  return {
    id,
    slotId: getUserTrainingProgramString(raw.slotId, id),
    slotName: getUserTrainingProgramString(raw.slotName, `Слот ${exerciseIndex + 1}`),
    slotRole: getUserTrainingProgramString(raw.slotRole, ""),
    slotMuscleSubgroups: getUserTrainingProgramStringArray(raw.slotMuscleSubgroups),
    movementPattern: getUserTrainingProgramString(raw.movementPattern, ""),
    selectedExerciseId,
    plannedSets: getUserTrainingProgramPositiveInteger(raw.plannedSets)
  };
}

function sanitizeStoredUserTrainingProgramTemplate(raw, templateIndex, usedTemplateIds) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const id = getUserTrainingProgramString(raw.id, "");
  if (!id || usedTemplateIds.has(id)) {
    return null;
  }

  const usedExerciseIds = new Set();
  const exercises = Array.isArray(raw.exercises)
    ? raw.exercises
        .map((exercise, exerciseIndex) =>
          sanitizeStoredUserTrainingProgramExercise(exercise, exerciseIndex, id, usedExerciseIds)
        )
        .filter((exercise) => exercise !== null && exercise.plannedSets !== null)
    : [];

  if (exercises.length === 0) {
    return null;
  }

  usedTemplateIds.add(id);

  return {
    id,
    name: getUserTrainingProgramString(raw.name, `Тренировка ${templateIndex + 1}`),
    status: getUserTrainingProgramString(raw.status, "in_progress"),
    description: getUserTrainingProgramString(raw.description, ""),
    todayStatusLabel: getUserTrainingProgramString(raw.todayStatusLabel, "Доступен"),
    todayStatusClass: getUserTrainingProgramString(raw.todayStatusClass, "ok"),
    recommendationNote: getUserTrainingProgramString(raw.recommendationNote, ""),
    workoutNote: getUserTrainingProgramString(raw.workoutNote, ""),
    selectable: true,
    exercises
  };
}

function sanitizeStoredUserTrainingProgram(raw, programIndex, context) {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const id = getUserTrainingProgramString(raw.id, "");
  if (!id || context.usedProgramIds.has(id) || context.builtInProgramIds.has(id)) {
    return null;
  }

  const templates = Array.isArray(raw.templates)
    ? raw.templates
        .map((template, templateIndex) =>
          sanitizeStoredUserTrainingProgramTemplate(template, templateIndex, context.usedTemplateIds)
        )
        .filter((template) => template !== null)
    : [];

  if (templates.length === 0) {
    return null;
  }

  context.usedProgramIds.add(id);

  return {
    id,
    name: getUserTrainingProgramString(raw.name, getTrainingProgramCatalogFallbackName(builtInTrainingPrograms.length + programIndex)),
    description: getUserTrainingProgramString(raw.description, ""),
    templates
  };
}

function sanitizeStoredUserTrainingPrograms(rawPrograms) {
  const context = {
    builtInProgramIds: getUserTrainingProgramBuiltInProgramIds(),
    usedProgramIds: new Set(),
    usedTemplateIds: getUserTrainingProgramBuiltInTemplateIds()
  };

  if (!Array.isArray(rawPrograms)) {
    return [];
  }

  return rawPrograms
    .map((program, programIndex) => sanitizeStoredUserTrainingProgram(program, programIndex, context))
    .filter((program) => program !== null);
}

function readStoredUserTrainingPrograms(storage) {
  if (!storage || typeof storage.getItem !== "function") {
    return [];
  }

  return sanitizeStoredUserTrainingPrograms(parseUserTrainingProgramsJson(storage.getItem(STORAGE_KEY_USER_TRAINING_PROGRAMS)));
}

function stringifyUserTrainingPrograms(programs = []) {
  return JSON.stringify(sanitizeStoredUserTrainingPrograms(programs));
}
