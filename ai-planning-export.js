const AI_PLANNING_EXPORT_TYPE = "hypertrophy-ai-planning-context";
const AI_PLANNING_EXPORT_SCHEMA_VERSION = 1;

function getAiPlanningExportArray(value) {
  return Array.isArray(value) ? value : [];
}

function getAiPlanningExportString(value, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function cloneAiPlanningExportArray(value) {
  return getAiPlanningExportArray(value)
    .map((item) => getAiPlanningExportString(item, ""))
    .filter(Boolean);
}

function createAiPlanningExerciseLibraryItem(exercise) {
  return {
    id: exercise.id,
    name: exercise.name,
    targetMuscle: getAiPlanningExportString(exercise.targetMuscle, ""),
    targetMuscleLabel: getAiPlanningExportString(exercise.targetMuscleLabel, ""),
    muscleGroup: getAiPlanningExportString(exercise.muscleGroup, ""),
    muscleSubgroups: cloneAiPlanningExportArray(exercise.muscleSubgroups),
    roleTags: cloneAiPlanningExportArray(exercise.roleTags),
    suitableRoles: cloneAiPlanningExportArray(exercise.suitableRoles),
    movementPattern: getAiPlanningExportString(exercise.movementPattern, ""),
    repRange: getAiPlanningExportString(exercise.repRange, ""),
    rest: getAiPlanningExportString(exercise.rest, "")
  };
}

function createAiPlanningTemplateSlot(slot) {
  return {
    slotId: getAiPlanningExportString(slot.slotId, getAiPlanningExportString(slot.id, "")),
    slotName: getAiPlanningExportString(slot.slotName, ""),
    slotRole: getAiPlanningExportString(slot.slotRole, ""),
    slotMuscleSubgroups: cloneAiPlanningExportArray(slot.slotMuscleSubgroups),
    movementPattern: getAiPlanningExportString(slot.movementPattern, ""),
    selectedExerciseId: getAiPlanningExportString(slot.selectedExerciseId, ""),
    plannedSets: slot.plannedSets
  };
}

function createAiPlanningProgramItem(program) {
  const templates = getAiPlanningExportArray(program && program.templates).map((template) => ({
    id: template.id,
    name: template.name,
    description: getAiPlanningExportString(template.description, ""),
    exercises: getAiPlanningExportArray(template.exercises).map((slot) => createAiPlanningTemplateSlot(slot))
  }));

  return {
    id: program.id,
    name: program.name,
    description: getAiPlanningExportString(program.description, ""),
    workoutsPerRotation: templates.length,
    templates
  };
}

function createAiPlanningImportContract() {
  return {
    type: AI_PROGRAM_IMPORT_TYPE,
    schemaVersion: AI_PROGRAM_IMPORT_SCHEMA_VERSION,
    rootShape: {
      type: AI_PROGRAM_IMPORT_TYPE,
      schemaVersion: AI_PROGRAM_IMPORT_SCHEMA_VERSION,
      program: {
        name: "string",
        description: "string optional"
      },
      templates: [
        {
          name: "string",
          description: "string optional",
          slots: [
            {
              selectedExerciseId: "exerciseLibrary[].id",
              plannedSets: "positive integer"
            }
          ]
        }
      ]
    },
    rules: [
      "Use only selectedExerciseId values from exerciseLibrary.",
      "Do not create new exercises or send exercise descriptions.",
      "Runtime ids from AI files are ignored by the app.",
      "Each template must contain non-empty slots or exercises.",
      "plannedSets must be a positive integer."
    ]
  };
}

function createAiPlanningExportPayload(options = {}) {
  const exportedAt =
    typeof options.exportedAt === "string" && options.exportedAt.trim()
      ? options.exportedAt
      : new Date().toISOString();
  const programs = getAiPlanningExportArray(
    options.programs || (typeof getTrainingPrograms === "function" ? getTrainingPrograms() : builtInTrainingPrograms)
  );

  return {
    context: {
      type: AI_PLANNING_EXPORT_TYPE,
      schemaVersion: AI_PLANNING_EXPORT_SCHEMA_VERSION,
      exportedAt,
      readOnly: true,
      importable: false
    },
    app: {
      name: "Hypertrophy PWA",
      storageModel: "browser local storage",
      currentWorkoutSetModel: ["weight", "reps"]
    },
    exerciseLibrary: exerciseLibrary.map((exercise) => createAiPlanningExerciseLibraryItem(exercise)),
    existingPrograms: programs.map((program) => createAiPlanningProgramItem(program)),
    cycleRules: {
      allowedRotations: ACTIVE_CYCLE_ALLOWED_ROTATION_COUNTS.slice(),
      totalTargetWorkouts: "rotations * selectedProgram.templates.length"
    },
    importContract: createAiPlanningImportContract()
  };
}
