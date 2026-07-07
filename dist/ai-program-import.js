const AI_PROGRAM_IMPORT_TYPE = "hypertrophy-ai-training-program";
const AI_PROGRAM_IMPORT_SCHEMA_VERSION = 1;

function parseAiProgramImportJson(text) {
  if (typeof text !== "string" || !text.trim()) {
    return { ok: false, reason: "invalid_json", message: "Не удалось прочитать JSON AI-программы." };
  }

  try {
    return { ok: true, payload: JSON.parse(text) };
  } catch {
    return { ok: false, reason: "invalid_json", message: "Не удалось прочитать JSON AI-программы." };
  }
}

function getAiProgramImportString(value, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function getAiProgramImportArray(value) {
  return Array.isArray(value) ? value : [];
}

function getAiProgramImportLibraryExercise(exerciseId) {
  const normalizedExerciseId = getAiProgramImportString(exerciseId, "");
  return normalizedExerciseId
    ? exerciseLibrary.find((exercise) => exercise.id === normalizedExerciseId) || null
    : null;
}

function getAiProgramImportExistingProgramIds(options = {}) {
  const ids = new Set(builtInTrainingPrograms.map((program) => program.id));
  getAiProgramImportArray(options.existingPrograms).forEach((program) => {
    const id = getAiProgramImportString(program && program.id, "");
    if (id) {
      ids.add(id);
    }
  });
  return ids;
}

function getAiProgramImportExistingTemplateIds(options = {}) {
  const ids = new Set();
  builtInTrainingPrograms.forEach((program) => {
    program.templates.forEach((template) => {
      ids.add(template.id);
    });
  });
  getAiProgramImportArray(options.existingPrograms).forEach((program) => {
    getAiProgramImportArray(program && program.templates).forEach((template) => {
      const id = getAiProgramImportString(template && template.id, "");
      if (id) {
        ids.add(id);
      }
    });
  });
  return ids;
}

function slugifyAiProgramImportIdPart(value, fallback) {
  const normalizedValue = getAiProgramImportString(value, fallback)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return normalizedValue || fallback;
}

function createAiProgramImportBaseId(payload, options = {}) {
  return slugifyAiProgramImportIdPart(options.idSeed, "user-ai-program");
}

function createUniqueAiProgramImportId(baseId, usedIds) {
  let id = baseId;
  let index = 2;

  while (usedIds.has(id)) {
    id = `${baseId}-${index}`;
    index += 1;
  }

  usedIds.add(id);
  return id;
}

function hasAiProgramImportNewExerciseAttempt(slot) {
  if (!slot || typeof slot !== "object") {
    return false;
  }

  return Boolean(
    Object.prototype.hasOwnProperty.call(slot, "exercise") ||
      Object.prototype.hasOwnProperty.call(slot, "newExercise") ||
      Object.prototype.hasOwnProperty.call(slot, "exerciseLibrary") ||
      Object.prototype.hasOwnProperty.call(slot, "exerciseData") ||
      Object.prototype.hasOwnProperty.call(slot, "exerciseName")
  );
}

function getAiProgramImportSlots(template) {
  if (!template || typeof template !== "object") {
    return [];
  }

  if (Array.isArray(template.slots)) {
    return template.slots;
  }

  if (Array.isArray(template.exercises)) {
    return template.exercises;
  }

  return [];
}

function createAiProgramImportValidationError(reason, message, path = "") {
  return { ok: false, reason, message, path };
}

function normalizeAiProgramImportSlot(slot, context) {
  const path = `templates[${context.templateIndex}].slots[${context.slotIndex}]`;
  if (!slot || typeof slot !== "object" || Array.isArray(slot)) {
    return createAiProgramImportValidationError("invalid_slot", "Слот AI-программы должен быть объектом.", path);
  }

  if (hasAiProgramImportNewExerciseAttempt(slot)) {
    return createAiProgramImportValidationError(
      "new_exercise_not_allowed",
      "AI-программа не должна создавать новые упражнения.",
      path
    );
  }

  const selectedExerciseId = getAiProgramImportString(slot.selectedExerciseId, "");
  if (!selectedExerciseId) {
    return createAiProgramImportValidationError("missing_selected_exercise_id", "В слоте нет selectedExerciseId.", path);
  }

  if (context.usedSelectedExerciseKeys.has(`${context.templateId}:${selectedExerciseId}`)) {
    return createAiProgramImportValidationError(
      "duplicate_selected_exercise",
      "В одной тренировке найден повтор selectedExerciseId.",
      path
    );
  }

  const libraryExercise = getAiProgramImportLibraryExercise(selectedExerciseId);
  if (!libraryExercise) {
    return createAiProgramImportValidationError(
      "unknown_selected_exercise_id",
      "selectedExerciseId не найден в exerciseLibrary.",
      `${path}.selectedExerciseId`
    );
  }

  const plannedSets = Number.isInteger(slot.plannedSets) && slot.plannedSets > 0 ? slot.plannedSets : null;
  if (plannedSets === null) {
    return createAiProgramImportValidationError("invalid_planned_sets", "plannedSets должен быть положительным целым числом.", path);
  }

  const slotId = `${context.templateId}-slot-${context.slotIndex + 1}`;
  context.usedSelectedExerciseKeys.add(`${context.templateId}:${selectedExerciseId}`);

  return {
    ok: true,
    slot: {
      id: slotId,
      slotId,
      slotName: getAiProgramImportString(slot.slotName, `Слот ${context.slotIndex + 1}`),
      slotRole: getAiProgramImportString(
        getAiProgramImportArray(libraryExercise.suitableRoles)[0],
        getAiProgramImportString(slot.slotRole, "")
      ),
      slotMuscleSubgroups: getAiProgramImportArray(libraryExercise.muscleSubgroups)
        .map((value) => getAiProgramImportString(value, ""))
        .filter(Boolean),
      movementPattern: getAiProgramImportString(libraryExercise.movementPattern, ""),
      selectedExerciseId,
      plannedSets
    }
  };
}

function normalizeAiProgramImportTemplate(template, context) {
  const path = `templates[${context.templateIndex}]`;
  if (!template || typeof template !== "object" || Array.isArray(template)) {
    return createAiProgramImportValidationError("invalid_template", "Шаблон тренировки должен быть объектом.", path);
  }

  const name = getAiProgramImportString(template.name, "");
  if (!name) {
    return createAiProgramImportValidationError("missing_template_name", "У шаблона тренировки нет name.", `${path}.name`);
  }

  const rawSlots = getAiProgramImportSlots(template);
  if (rawSlots.length === 0) {
    return createAiProgramImportValidationError("missing_slots", "В шаблоне тренировки нет slots/exercises.", path);
  }

  const templateId = createUniqueAiProgramImportId(
    `${context.programId}-template-${context.templateIndex + 1}`,
    context.usedTemplateIds
  );
  const usedSelectedExerciseKeys = new Set();
  const exercises = [];

  for (let slotIndex = 0; slotIndex < rawSlots.length; slotIndex += 1) {
    const result = normalizeAiProgramImportSlot(rawSlots[slotIndex], {
      templateIndex: context.templateIndex,
      slotIndex,
      templateId,
      usedSelectedExerciseKeys
    });
    if (!result.ok) {
      return result;
    }
    exercises.push(result.slot);
  }

  return {
    ok: true,
    template: {
      id: templateId,
      name,
      status: "in_progress",
      description: getAiProgramImportString(template.description, ""),
      todayStatusLabel: "Доступен",
      todayStatusClass: "ok",
      recommendationNote: "",
      workoutNote: "",
      selectable: true,
      exercises
    }
  };
}

function validateAiProgramImportPayload(payload, options = {}) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return createAiProgramImportValidationError("invalid_payload", "AI-программа должна быть JSON-объектом.");
  }

  if (payload.type !== AI_PROGRAM_IMPORT_TYPE) {
    return createAiProgramImportValidationError("invalid_type", "Неверный type AI-программы.", "type");
  }

  if (payload.schemaVersion !== AI_PROGRAM_IMPORT_SCHEMA_VERSION) {
    return createAiProgramImportValidationError(
      "unsupported_schema_version",
      "Неподдерживаемая schemaVersion AI-программы.",
      "schemaVersion"
    );
  }

  const program = payload.program;
  if (!program || typeof program !== "object" || Array.isArray(program)) {
    return createAiProgramImportValidationError("invalid_program", "Поле program должно быть объектом.", "program");
  }

  const programName = getAiProgramImportString(program.name, "");
  if (!programName) {
    return createAiProgramImportValidationError("missing_program_name", "У AI-программы нет program.name.", "program.name");
  }

  const rawTemplates = getAiProgramImportArray(payload.templates);
  if (rawTemplates.length === 0) {
    return createAiProgramImportValidationError("missing_templates", "В AI-программе нет templates[].", "templates");
  }

  const usedProgramIds = getAiProgramImportExistingProgramIds(options);
  const usedTemplateIds = getAiProgramImportExistingTemplateIds(options);
  const programId = createUniqueAiProgramImportId(
    `${createAiProgramImportBaseId(payload, options)}-program`,
    usedProgramIds
  );
  const templates = [];

  for (let templateIndex = 0; templateIndex < rawTemplates.length; templateIndex += 1) {
    const result = normalizeAiProgramImportTemplate(rawTemplates[templateIndex], {
      templateIndex,
      programId,
      usedTemplateIds
    });
    if (!result.ok) {
      return result;
    }
    templates.push(result.template);
  }

  return {
    ok: true,
    program: {
      id: programId,
      name: programName,
      description: getAiProgramImportString(program.description, ""),
      templates
    }
  };
}

function validateAiProgramImportJson(text, options = {}) {
  const parsed = parseAiProgramImportJson(text);
  if (!parsed.ok) {
    return parsed;
  }

  return validateAiProgramImportPayload(parsed.payload, options);
}
