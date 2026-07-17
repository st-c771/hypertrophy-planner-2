const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const root = path.resolve(__dirname, "..");
const { getDistCheckIssues, runDistCheck } = require(path.join(root, "scripts", "check-dist.js"));
const utilsFormatSource = fs.readFileSync(path.join(root, "utils-format.js"), "utf8");
const storageUtilsSource = fs.readFileSync(path.join(root, "storage-utils.js"), "utf8");
const appConfigSource = fs.readFileSync(path.join(root, "app-config.js"), "utf8");
const exerciseLibrarySource = fs.readFileSync(path.join(root, "exercise-library.js"), "utf8");
const trainingProgramsSource = fs.readFileSync(path.join(root, "training-programs.js"), "utf8");
const todayUtilsSource = fs.readFileSync(path.join(root, "today-utils.js"), "utf8");
const userTrainingProgramsSource = fs.readFileSync(path.join(root, "user-training-programs.js"), "utf8");
const aiProgramImportSource = fs.readFileSync(path.join(root, "ai-program-import.js"), "utf8");
const aiPlanningExportSource = fs.readFileSync(path.join(root, "ai-planning-export.js"), "utf8");
const activeCycleUtilsSource = fs.readFileSync(path.join(root, "active-cycle-utils.js"), "utf8");
const libraryUtilsSource = fs.readFileSync(path.join(root, "library-utils.js"), "utf8");
const progressAnalyticsSource = fs.readFileSync(path.join(root, "progress-analytics.js"), "utf8");
const historyUtilsSource = fs.readFileSync(path.join(root, "history-utils.js"), "utf8");
const workoutStateUtilsSource = fs.readFileSync(path.join(root, "workout-state-utils.js"), "utf8");
const referenceAnalyticsSource = fs.readFileSync(path.join(root, "reference-analytics.js"), "utf8");
const activeCycleAnalyticsSource = fs.readFileSync(path.join(root, "active-cycle-analytics.js"), "utf8");
const aiExportSource = fs.readFileSync(path.join(root, "ai-export.js"), "utf8");
const devDemoSource = fs.readFileSync(path.join(root, "dev-demo.js"), "utf8");
const appSource = fs.readFileSync(path.join(root, "app.js"), "utf8");
const runtimeSource = `${utilsFormatSource}\n${storageUtilsSource}\n${appConfigSource}\n${exerciseLibrarySource}\n${trainingProgramsSource}\n${todayUtilsSource}\n${userTrainingProgramsSource}\n${aiProgramImportSource}\n${aiPlanningExportSource}\n${activeCycleUtilsSource}\n${libraryUtilsSource}\n${progressAnalyticsSource}\n${historyUtilsSource}\n${workoutStateUtilsSource}\n${referenceAnalyticsSource}\n${activeCycleAnalyticsSource}\n${aiExportSource}\n${devDemoSource}\n${appSource}`;

function read(file) {
  return fs.readFileSync(path.join(root, file), "utf8");
}

function getTrainingProgramDataSnapshot() {
  const source = `${exerciseLibrarySource}\n${trainingProgramsSource}\n({
    exerciseLibrary,
    workoutTemplates,
    programTwoWorkoutTemplates,
    builtInTrainingPrograms
  })`;
  const data = JSON.parse(JSON.stringify(vm.runInNewContext(source, {})));
  const templates = [...data.workoutTemplates, ...data.programTwoWorkoutTemplates];

  return {
    ...data,
    templates,
    selectedExerciseIds: templates.flatMap((template) =>
      template.exercises.map((exercise) => exercise.selectedExerciseId)
    ),
    plannedSetsByTemplate: Object.fromEntries(
      templates.map((template) => [
        template.id,
        template.exercises.reduce((sum, exercise) => sum + exercise.plannedSets, 0)
      ])
    )
  };
}

function getActiveCycleUtilsSnapshot() {
  const source = `${activeCycleUtilsSource}\n({
    allowed: ACTIVE_CYCLE_ALLOWED_ROTATION_COUNTS,
    defaultTotalRotations: ACTIVE_CYCLE_TOTAL_ROTATIONS,
    workoutsPerRotation: ACTIVE_CYCLE_WORKOUTS_PER_ROTATION,
    totalTargetWorkouts: ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS,
    activeCycleName: ACTIVE_CYCLE_NAME,
    activeCycleUiTitle: ACTIVE_CYCLE_UI_TITLE,
    scenarios: [6, 7, 8].map((rotations) => {
      const total = getActiveCycleTotalTargetWorkouts(rotations, ACTIVE_CYCLE_WORKOUTS_PER_ROTATION);
      return {
        rotations,
        normalized: normalizeActiveCycleRotationCount(rotations),
        total,
        name: getActiveCycleName(rotations),
        weekLabel: getActiveCycleWeekCountLabel(rotations),
        workoutLabel: getActiveCycleWorkoutCountLabel(total),
        templateLabel: getWorkoutTemplateCountLabel(ACTIVE_CYCLE_WORKOUTS_PER_ROTATION),
        uiTitle: getActiveCycleUiTitle(total),
        todayTitle: getActiveCycleTodayTitle(rotations, total),
        paramsTitle: getActiveCycleParametersTitle(rotations, total)
      };
    }),
    invalid: {
      normalizeNull: normalizeActiveCycleRotationCount(null),
      normalizeFive: normalizeActiveCycleRotationCount(5),
      totalBadRotations: getActiveCycleTotalTargetWorkouts(5, ACTIVE_CYCLE_WORKOUTS_PER_ROTATION),
      totalBadWorkoutsPerRotation: getActiveCycleTotalTargetWorkouts(7, 0),
      nameBadRotations: getActiveCycleName(5),
      weekLabelBadRotations: getActiveCycleWeekCountLabel(5),
      workoutLabelBadTotal: getActiveCycleWorkoutCountLabel(0),
      templateLabelBadCount: getWorkoutTemplateCountLabel(0)
    }
  })`;
  return JSON.parse(JSON.stringify(vm.runInNewContext(source, {})));
}

function getAiProgramImportHelpers() {
  const source = `${exerciseLibrarySource}\n${trainingProgramsSource}\n${aiProgramImportSource}\n({
    parseAiProgramImportJson,
    validateAiProgramImportJson,
    validateAiProgramImportPayload,
    AI_PROGRAM_IMPORT_TYPE,
    AI_PROGRAM_IMPORT_SCHEMA_VERSION
  })`;
  return vm.runInNewContext(source, {});
}

function getAiPlanningExportHelpers() {
  const source = `${exerciseLibrarySource}\n${trainingProgramsSource}\n${todayUtilsSource}\n${activeCycleUtilsSource}\n${aiProgramImportSource}\n${aiPlanningExportSource}\n({
    createAiPlanningExportPayload,
    AI_PLANNING_EXPORT_TYPE,
    AI_PLANNING_EXPORT_SCHEMA_VERSION
  })`;
  return vm.runInNewContext(source, {});
}

function getTestCycleName(totalRotations = 6) {
  return `Гипертрофия · ${totalRotations} ротаций`;
}

function getTestCycleTotalTargetWorkouts(totalRotations = 6, workoutsPerRotation = 4) {
  return totalRotations * workoutsPerRotation;
}

function getTestRussianCountLabel(count, singular, paucal, plural) {
  const normalizedCount = Math.abs(Number.isInteger(count) ? count : 0);
  const lastTwoDigits = normalizedCount % 100;
  const lastDigit = normalizedCount % 10;

  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
    return `${normalizedCount} ${plural}`;
  }

  if (lastDigit === 1) {
    return `${normalizedCount} ${singular}`;
  }

  if (lastDigit >= 2 && lastDigit <= 4) {
    return `${normalizedCount} ${paucal}`;
  }

  return `${normalizedCount} ${plural}`;
}

function getTestTodayCycleParamsTitle(totalRotations = 6, totalTargetWorkouts = getTestCycleTotalTargetWorkouts(totalRotations, 4)) {
  return `${getTestRussianCountLabel(totalRotations, "неделя", "недели", "недель")} · ${getTestRussianCountLabel(totalTargetWorkouts, "тренировка", "тренировки", "тренировок")}`;
}

function createMockTrainingProgramTemplate(programId, templateIndex) {
  const templateNumber = templateIndex + 1;
  return {
    id: `${programId}-template-${templateNumber}`,
    name: `Test template ${templateNumber}`,
    status: "active",
    description: `Template ${templateNumber}`,
    selectable: true,
    exercises: [
      {
        id: `${programId}-slot-${templateNumber}`,
        slotId: `${programId}-slot-${templateNumber}`,
        slotName: `Test slot ${templateNumber}`,
        slotRole: "main",
        slotMuscleSubgroups: ["chest"],
        movementPattern: "bench_press",
        selectedExerciseId: "barbell-bench-press",
        plannedSets: 3
      }
    ]
  };
}

function createMockTrainingProgram(programId, templateCount) {
  return {
    id: programId,
    name: `Test program ${templateCount}`,
    description: `${templateCount} templates`,
    templates: Array.from({ length: templateCount }, (_, index) => createMockTrainingProgramTemplate(programId, index))
  };
}

function createStoredUserTrainingProgram(programId = "user-ai-program-test") {
  return {
    id: programId,
    name: "Программа 3",
    description: "Пользовательская программа из localStorage",
    templates: [
      {
        id: `${programId}-template-1`,
        name: "Пользовательская грудь",
        status: "in_progress",
        description: "",
        todayStatusLabel: "Доступен",
        todayStatusClass: "ok",
        recommendationNote: "",
        workoutNote: "",
        selectable: true,
        exercises: [
          {
            id: `${programId}-slot-1`,
            slotId: "user-chest-main-press",
            slotName: "Грудь: пользовательский жим",
            slotRole: "main",
            slotMuscleSubgroups: ["mid_chest"],
            movementPattern: "horizontal_press",
            selectedExerciseId: "barbell-bench-press",
            plannedSets: 4
          }
        ]
      },
      {
        id: `${programId}-template-2`,
        name: "Пользовательская спина",
        status: "in_progress",
        description: "",
        todayStatusLabel: "Доступен",
        todayStatusClass: "ok",
        recommendationNote: "",
        workoutNote: "",
        selectable: true,
        exercises: [
          {
            id: `${programId}-slot-2`,
            slotId: "user-back-main-pull",
            slotName: "Спина: пользовательская тяга",
            slotRole: "main",
            slotMuscleSubgroups: ["lat_width"],
            movementPattern: "lat_pulldown",
            selectedExerciseId: "lat-pulldown-close-neutral-grip",
            plannedSets: 4
          }
        ]
      }
    ]
  };
}

function createValidAiProgramImportPayload(overrides = {}) {
  return {
    type: "hypertrophy-ai-training-program",
    schemaVersion: 1,
    metadata: {
      createdBy: "test-ai",
      createdAt: "2026-07-02T10:00:00.000Z"
    },
    program: {
      id: "hypertrophy-default",
      name: "AI Программа",
      description: "Тестовая AI-программа",
      ...(overrides.program || {})
    },
    templates: overrides.templates || [
      {
        id: "chest-back-biceps",
        name: "AI Грудь",
        description: "Описание не является упражнением",
        slots: [
          {
            id: "slot-from-ai",
            slotId: "slot-from-ai",
            slotName: "AI слот груди",
            slotRole: "main",
            movementPattern: "fake_ai_pattern",
            selectedExerciseId: "barbell-bench-press",
            plannedSets: 4
          },
          {
            selectedExerciseId: "incline-dumbbell-press",
            plannedSets: 3
          }
        ]
      },
      {
        name: "AI Спина",
        exercises: [
          {
            selectedExerciseId: "lat-pulldown-close-neutral-grip",
            plannedSets: 4
          }
        ]
      }
    ],
    ...overrides.root
  };
}

function createTestActiveCycle(overrides = {}) {
  const programId = Object.prototype.hasOwnProperty.call(overrides, "programId")
    ? overrides.programId
    : "hypertrophy-default";
  const programName = Object.prototype.hasOwnProperty.call(overrides, "programName")
    ? overrides.programName
    : "Программа 1";
  const totalRotations = Object.prototype.hasOwnProperty.call(overrides, "totalRotations") ? overrides.totalRotations : 6;
  const workoutsPerRotation =
    Object.prototype.hasOwnProperty.call(overrides, "workoutsPerRotation") ? overrides.workoutsPerRotation : 4;
  const totalTargetWorkouts = Object.prototype.hasOwnProperty.call(overrides, "totalTargetWorkouts")
    ? overrides.totalTargetWorkouts
    : getTestCycleTotalTargetWorkouts(totalRotations, workoutsPerRotation);
  const name = Object.prototype.hasOwnProperty.call(overrides, "name")
    ? overrides.name
    : getTestCycleName(totalRotations);
  const {
    programId: _ignoredProgramId,
    programName: _ignoredProgramName,
    totalRotations: _ignoredTotalRotations,
    workoutsPerRotation: _ignoredWorkoutsPerRotation,
    totalTargetWorkouts: _ignoredTotalTargetWorkouts,
    name: _ignoredName,
    ...restOverrides
  } = overrides;

  return {
    id: "cycle-test-1",
    programId,
    programName,
    name,
    status: "active",
    startedAt: "2026-06-06T10:00:00.000Z",
    totalRotations,
    workoutsPerRotation,
    totalTargetWorkouts,
    templateIds: ["chest-back-biceps", "legs-shoulders", "back-chest-triceps", "arms-side-rear-delt"],
    templateSnapshot: [
      {
        templateId: "chest-back-biceps",
        templateName: "Грудь основная + Спина дополнительная + Бицепс",
        orderIndex: 0,
        exercises: [
          {
            slotId: "chest-upper-press",
            slotName: "Грудь: основное жимовое на верх груди",
            selectedExerciseId: "incline-dumbbell-press",
            plannedSets: 4
          }
        ]
      }
    ],
    ...restOverrides
  };
}

function getCycleTemplateTestMeta(templateId) {
  const metaById = {
    "chest-back-biceps": {
      templateName: "Грудь основная + Спина дополнительная + Бицепс",
      targetMuscle: "chest",
      targetMuscleLabel: "Грудь",
      selectedExerciseId: "barbell-bench-press",
      exerciseName: "Жим штанги лёжа на горизонтальной скамье"
    },
    "legs-shoulders": {
      templateName: "Ноги + Плечи",
      targetMuscle: "legs",
      targetMuscleLabel: "Ноги",
      selectedExerciseId: "leg-press",
      exerciseName: "Жим ногами в грузоблочном тренажёре"
    },
    "back-chest-triceps": {
      templateName: "Спина основная + Грудь дополнительная + Трицепс",
      targetMuscle: "back",
      targetMuscleLabel: "Спина",
      selectedExerciseId: "wide-grip-lat-pulldown",
      exerciseName: "Тяга верхнего блока к груди"
    },
    "arms-side-rear-delt": {
      templateName: "Руки + Средняя / Задняя дельта",
      targetMuscle: "biceps",
      targetMuscleLabel: "Бицепс",
      selectedExerciseId: "machine-preacher-curl",
      exerciseName: "Сгибание рук на бицепс в тренажёре Скотта"
    }
  };

  return metaById[templateId] || metaById["chest-back-biceps"];
}

function createCycleTemplateCompletedWorkout(templateId, occurrenceIndex, options = {}) {
  const cycle = options.cycle || createTestActiveCycle();
  const meta = getCycleTemplateTestMeta(templateId);
  const day = String(options.day || occurrenceIndex + 1).padStart(2, "0");

  return createCompletedWorkoutRecord({
    id: options.id || `${templateId}-${occurrenceIndex}`,
    cycleId: Object.prototype.hasOwnProperty.call(options, "cycleId") ? options.cycleId : cycle.id,
    cycleWorkoutIndex: Object.prototype.hasOwnProperty.call(options, "cycleWorkoutIndex") ? options.cycleWorkoutIndex : occurrenceIndex,
    rotationNumber: Object.prototype.hasOwnProperty.call(options, "rotationNumber") ? options.rotationNumber : null,
    workoutNumberInRotation:
      Object.prototype.hasOwnProperty.call(options, "workoutNumberInRotation") ? options.workoutNumberInRotation : null,
    templateId,
    templateName: meta.templateName,
    completedAt: options.completedAt || `2026-06-${day}T10:00:00.000Z`,
    selectedExerciseId: meta.selectedExerciseId,
    exerciseName: meta.exerciseName,
    targetMuscle: meta.targetMuscle,
    targetMuscleLabel: meta.targetMuscleLabel,
    sets: options.sets || [{ setNumber: 1, weight: 20 + occurrenceIndex, reps: 10 }],
    summary: options.summary
  });
}

function getOrderedCycleWorkoutIndex(templateId, occurrenceIndex, cycle = createTestActiveCycle()) {
  const templateOrder = Array.isArray(cycle.templateIds) && cycle.templateIds.length
    ? cycle.templateIds
    : (cycle.templateSnapshot || [])
        .slice()
        .sort((left, right) => left.orderIndex - right.orderIndex)
        .map((template) => template.templateId);
  const templateIndex = templateOrder.indexOf(templateId);

  if (templateIndex === -1) {
    throw new Error(`Unknown cycle template: ${templateId}`);
  }

  return (occurrenceIndex - 1) * templateOrder.length + templateIndex + 1;
}

function createOrderedCycleTemplateCompletedWorkout(templateId, occurrenceIndex, options = {}) {
  const cycle = options.cycle || createTestActiveCycle();
  const cycleWorkoutIndex = Object.prototype.hasOwnProperty.call(options, "cycleWorkoutIndex")
    ? options.cycleWorkoutIndex
    : getOrderedCycleWorkoutIndex(templateId, occurrenceIndex, cycle);
  const workoutsPerRotation =
    Number.isInteger(cycle.workoutsPerRotation) && cycle.workoutsPerRotation > 0 ? cycle.workoutsPerRotation : 4;
  const rotationNumber = Object.prototype.hasOwnProperty.call(options, "rotationNumber")
    ? options.rotationNumber
    : Math.floor((cycleWorkoutIndex - 1) / workoutsPerRotation) + 1;
  const workoutNumberInRotation = Object.prototype.hasOwnProperty.call(options, "workoutNumberInRotation")
    ? options.workoutNumberInRotation
    : ((cycleWorkoutIndex - 1) % workoutsPerRotation) + 1;

  return createCycleTemplateCompletedWorkout(templateId, occurrenceIndex, {
    ...options,
    cycle,
    cycleWorkoutIndex,
    rotationNumber,
    workoutNumberInRotation
  });
}

function createCompletedWorkoutRecord(overrides = {}) {
  const templateId = overrides.templateId || "chest-back-biceps";
  const cycleId = Object.prototype.hasOwnProperty.call(overrides, "cycleId") ? overrides.cycleId : "cycle-test-1";
  const slotId = overrides.slotId || "chest-main-press";
  const selectedExerciseId = overrides.selectedExerciseId || "barbell-bench-press";
  const plannedSets = Object.prototype.hasOwnProperty.call(overrides, "plannedSets") ? overrides.plannedSets : 3;
  const exercises = Array.isArray(overrides.exercises)
    ? overrides.exercises
    : [
        {
          id: overrides.exerciseId || "slot-chest-main-press",
          cycleId,
          templateId: overrides.exerciseTemplateId || templateId,
          slotId,
          slotName: overrides.slotName || "Грудь: основное жимовое движение",
          slotRole: overrides.slotRole || "main",
          selectedExerciseId,
          exerciseName: overrides.exerciseName || "Жим штанги лёжа на горизонтальной скамье",
          targetMuscle: overrides.targetMuscle || "chest",
          targetMuscleLabel: overrides.targetMuscleLabel || "Грудь",
          plannedSets,
          sets: overrides.sets || [
            { setNumber: 1, weight: 20, reps: 10 },
            { setNumber: 2, weight: 20, reps: 9 }
          ]
        }
      ];

  return {
    id: overrides.id || "history-record",
    completedAt: overrides.completedAt || "2026-06-01T10:00:00.000Z",
    programId: Object.prototype.hasOwnProperty.call(overrides, "programId") ? overrides.programId : "hypertrophy-default",
    programName: Object.prototype.hasOwnProperty.call(overrides, "programName") ? overrides.programName : "Программа 1",
    cycleId,
    cycleName: cycleId ? "Гипертрофия · 6 ротаций" : "",
    cycleWorkoutIndex: overrides.cycleWorkoutIndex || 1,
    rotationNumber: overrides.rotationNumber || 1,
    workoutNumberInRotation: overrides.workoutNumberInRotation || 1,
    templateId,
    templateName: overrides.templateName || "Грудь основная + Спина дополнительная + Бицепс",
    sourceWorkoutId: overrides.sourceWorkoutId || templateId,
    exercises,
    summary:
      overrides.summary ||
      { exerciseCount: 6, recordedSetCount: exercises.reduce((total, exercise) => total + (exercise.sets || []).length, 0) }
  };
}

function getTodayTemplateButtonStates(sourceHtml = "") {
  return Array.from(
    sourceHtml.matchAll(/<button[\s\S]*?data-select-template-id="([^"]+)"[\s\S]*?>([^<]*)<\/button>/g),
    (match) => ({
      templateId: match[1],
      label: match[2].replace(/\s+/g, " ").trim()
    })
  );
}

function getHighlightedTodayTemplateId(sourceHtml = "") {
  const highlightedButtons = getTodayTemplateButtonStates(sourceHtml).filter((item) => item.label === "Выбран");
  return highlightedButtons.length === 1 ? highlightedButtons[0].templateId : "";
}

function assertTodayCycleLegacyFieldsHidden(run) {
  [
    "#today-cycle-title",
    "#today-cycle-program-name",
    "#today-cycle-primary",
    "#today-cycle-secondary",
    "#today-cycle-tertiary"
  ].forEach((selector) => {
    assert.equal(run.byId[selector].hidden, true, `${selector} should stay hidden in the visual Today card`);
  });
}

function assertTodayCycleVisualHidden(run) {
  assert.equal(run.byId["#today-cycle-visual"].hidden, true);
}

function assertTodayCycleVisualState(
  run,
  { programName, meta, completed, plannedLabel = "Тренировка по плану:", plannedName }
) {
  assert.equal(run.byId["#today-cycle-visual"].hidden, false);
  assert.equal(run.byId["#today-cycle-visual-program-name"].textContent, programName);
  assert.equal(run.byId["#today-cycle-visual-meta"].textContent, meta);
  assert.equal(run.byId["#today-cycle-visual-completed"].textContent, completed);
  assert.equal(run.byId["#today-cycle-visual-planned-label"].textContent, plannedLabel);
  assert.equal(run.byId["#today-cycle-visual-planned-name"].textContent, plannedName);
  assert.equal(run.byId["#today-cycle-gauge-container"].children.length, 2);
  assert.equal(run.byId["#today-cycle-gauge-container"].children[0].tagName, "SVG");
  assert.equal(run.byId["#today-cycle-gauge-container"].children[1].tagName, "DIV");
}

function createProgressExerciseCompletedWorkout(options = {}) {
  const templateId = options.templateId || "chest-back-biceps";
  const templateMeta = getCycleTemplateTestMeta(templateId);
  const cycle = options.cycle || createTestActiveCycle();

  return createCompletedWorkoutRecord({
    id: options.id || `${templateId}-${options.slotId || "slot"}-${options.completedAt || "record"}`,
    cycleId: Object.prototype.hasOwnProperty.call(options, "cycleId") ? options.cycleId : cycle.id,
    templateId,
    templateName: options.templateName || templateMeta.templateName,
    completedAt: options.completedAt || "2026-06-01T10:00:00.000Z",
    slotId: options.slotId || "chest-main-press",
    slotName: options.slotName || "Тестовый слот",
    selectedExerciseId: options.selectedExerciseId || "barbell-bench-press",
    exerciseName: options.exerciseName || "Жим штанги лёжа на горизонтальной скамье",
    plannedSets: Object.prototype.hasOwnProperty.call(options, "plannedSets") ? options.plannedSets : 3,
    sets: options.sets || [{ setNumber: 1, weight: 20, reps: 10 }],
    targetMuscle: options.targetMuscle || templateMeta.targetMuscle,
    targetMuscleLabel: options.targetMuscleLabel || templateMeta.targetMuscleLabel
  });
}

function getStrengthExerciseFromOverview(run, templateId, predicate) {
  const template = run.context.window.__workoutDev
    .getProgressOverview()
    .strengthProgress.items.find((item) => item.templateId === templateId);
  return template && template.exercises.find(predicate);
}

class MockClassList {
  constructor(initial = "") {
    this.classes = new Set(initial.split(/\s+/).filter(Boolean));
  }

  add(name) {
    this.classes.add(name);
  }

  remove(name) {
    this.classes.delete(name);
  }

  toggle(name, force) {
    if (force === true) {
      this.add(name);
      return true;
    }
    if (force === false) {
      this.remove(name);
      return false;
    }
    if (this.contains(name)) {
      this.remove(name);
      return false;
    }
    this.add(name);
    return true;
  }

  contains(name) {
    return this.classes.has(name);
  }
}

class MockElement {
  constructor({
    id = "",
    dataTab = "",
    dataTabTarget = "",
    dataTitle = "",
    className = "",
    textContent = "",
    hidden = false,
    tagName = "div"
  } = {}) {
    this.id = id;
    this.attrs = {
      id,
      "data-tab": dataTab,
      "data-tab-target": dataTabTarget,
      "data-title": dataTitle
    };
    this.classList = new MockClassList(className);
    this.listeners = {};
    this._textContent = String(textContent);
    this._innerHTML = "";
    this.value = "";
    this.style = {};
    this.files = [];
    this.children = [];
    this.parentElement = null;
    this.parentNode = null;
    this.scrollIntoViewCalls = [];
    this.wasClicked = false;
    this.hidden = hidden;
    this.tagName = String(tagName || "div").toUpperCase();
  }

  get textContent() {
    return this._textContent;
  }

  set textContent(value) {
    this._textContent = String(value ?? "");
  }

  get innerHTML() {
    return this._innerHTML;
  }

  set innerHTML(value) {
    this._innerHTML = String(value ?? "");
    this.children.forEach((child) => {
      child.parentElement = null;
      child.parentNode = null;
    });
    this.children = [];
  }

  get className() {
    return Array.from(this.classList.classes).join(" ");
  }

  set className(value) {
    this.classList = new MockClassList(String(value || ""));
  }

  getAttribute(name) {
    return this.attrs[name] || null;
  }

  setAttribute(name, value) {
    if (name === "class") {
      this.className = value;
    }
    this.attrs[name] = String(value);
  }

  addEventListener(type, cb) {
    this.listeners[type] = this.listeners[type] || [];
    this.listeners[type].push(cb);
  }

  click() {
    this.wasClicked = true;
    const handlers = this.listeners.click || [];
    for (const cb of handlers) {
      cb({ target: this, currentTarget: this, preventDefault() {} });
    }
  }

  appendChild(child) {
    this.children.push(child);
    child.parentElement = this;
    child.parentNode = this;
    return child;
  }

  removeChild(child) {
    this.children = this.children.filter((item) => item !== child);
    child.parentElement = null;
    child.parentNode = null;
    return child;
  }

  scrollIntoView(options) {
    this.scrollIntoViewCalls.push(options);
  }

  focus() {}

  reset() {}
}

function createStorage() {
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

function parseTestRepRange(repRange) {
  const match = String(repRange || "").match(/(\d+)\s*[-–]\s*(\d+)/);
  assert.ok(match, `Expected parseable repRange, got ${repRange}`);
  const minReps = Number.parseInt(match[1], 10);
  const maxReps = Number.parseInt(match[2], 10);
  return {
    minReps,
    maxReps,
    softFloor: Math.max(minReps - 1, 1)
  };
}

function assertWorkingDemoReps(reps, repRange) {
  const bounds = parseTestRepRange(repRange);
  assert.ok(reps.length > 0);
  assert.ok(reps[0] >= bounds.minReps && reps[0] <= bounds.maxReps);
  assert.ok(reps.every((rep) => rep >= bounds.softFloor && rep <= bounds.maxReps));
  assert.ok(reps.filter((rep) => rep < bounds.minReps).length <= 1);
}

function createFixedDate(nowValue) {
  if (!nowValue) {
    return Date;
  }

  const fixedNow = new Date(nowValue);
  assert.ok(!Number.isNaN(fixedNow.getTime()), `Expected valid fixed test date, got ${nowValue}`);

  class FixedDate extends Date {
    constructor(...args) {
      if (args.length === 0) {
        super(fixedNow.getTime());
        return;
      }
      super(...args);
    }

    static now() {
      return fixedNow.getTime();
    }

    static parse(value) {
      return Date.parse(value);
    }

    static UTC(...args) {
      return Date.UTC(...args);
    }
  }

  return FixedDate;
}

function bootApp(storage = createStorage(), options = {}) {
  const enableDevApi = options.enableDevApi !== false;
  const tabButtons = [
    new MockElement({ id: "tab-today", dataTabTarget: "today", dataTitle: "Сегодня", className: "tab-btn is-active", textContent: "Сегодня" }),
    new MockElement({ id: "tab-workout", dataTabTarget: "workout", dataTitle: "Тренировка", className: "tab-btn", textContent: "Тренировка" }),
    new MockElement({ id: "tab-progress", dataTabTarget: "progress", dataTitle: "Прогресс", className: "tab-btn", textContent: "Прогресс" }),
    new MockElement({ id: "tab-menu", dataTabTarget: "menu", dataTitle: "Меню", className: "tab-btn", textContent: "Меню" })
  ];

  const menuButtons = [
    new MockElement({ id: "menu-history-btn", textContent: "История" }),
    new MockElement({ id: "menu-library-btn", textContent: "Библиотека" })
  ];
  menuButtons[0].setAttribute("data-menu-open-target", "history");
  menuButtons[1].setAttribute("data-menu-open-target", "library");
  const exportButton = new MockElement({ id: "menu-export-btn", textContent: "Экспорт данных" });
  const importButton = new MockElement({ id: "menu-import-btn", textContent: "Импорт данных" });
  const aiPlanningExportButton = new MockElement({ id: "menu-ai-planning-export-btn", textContent: "Экспорт AI-планирования" });
  const aiProgramImportButton = new MockElement({ id: "menu-ai-program-import-btn", textContent: "Импорт AI-программы" });
  const aiAnalysisExportButton = new MockElement({ id: "menu-ai-analysis-export-btn", textContent: "Экспорт для ИИ-анализа" });
  const importInput = new MockElement({ id: "menu-import-input" });
  const aiProgramImportInput = new MockElement({ id: "menu-ai-program-import-input" });
  const progressMonitorCycleButton = new MockElement({
    id: "progress-monitor-view-cycle-btn",
    tagName: "button",
    className: "secondary-action-btn progress-monitor-switch-btn is-active",
    textContent: "За цикл"
  });
  const progressMonitorBlockButton = new MockElement({
    id: "progress-monitor-view-block-btn",
    tagName: "button",
    className: "secondary-action-btn progress-monitor-switch-btn",
    textContent: "Текущий блок"
  });
  progressMonitorCycleButton.setAttribute("data-progress-monitor-view", "cycle");
  progressMonitorCycleButton.setAttribute("aria-pressed", "true");
  progressMonitorBlockButton.setAttribute("data-progress-monitor-view", "block");
  progressMonitorBlockButton.setAttribute("aria-pressed", "false");

  const tabScreens = [
    new MockElement({ dataTab: "today", className: "screen is-active" }),
    new MockElement({ dataTab: "workout", className: "screen" }),
    new MockElement({ dataTab: "progress", className: "screen" }),
    new MockElement({ dataTab: "menu", className: "screen", dataTitle: "Меню" }),
    new MockElement({ dataTab: "history", className: "screen", dataTitle: "История" }),
    new MockElement({ dataTab: "library", className: "screen", dataTitle: "Библиотека" })
  ];

  const byId = {
    "#page-title": new MockElement({ id: "page-title", textContent: "Сегодня" }),
    "#today-template-list": new MockElement({ id: "today-template-list" }),
    "#today-current-workout-card": new MockElement({ id: "today-current-workout-card" }),
    "#today-current-workout": new MockElement({ id: "today-current-workout" }),
    "#today-current-workout-note": new MockElement({ id: "today-current-workout-note" }),
    "#today-cycle-heading": new MockElement({ id: "today-cycle-heading", textContent: "Активный цикл" }),
    "#today-cycle-status": new MockElement({ id: "today-cycle-status", textContent: "Цикл не начат" }),
    "#today-cycle-visual": new MockElement({ id: "today-cycle-visual", hidden: true }),
    "#today-cycle-gauge-container": new MockElement({ id: "today-cycle-gauge-container" }),
    "#today-cycle-visual-program-name": new MockElement({ id: "today-cycle-visual-program-name" }),
    "#today-cycle-visual-meta": new MockElement({ id: "today-cycle-visual-meta" }),
    "#today-cycle-visual-completed": new MockElement({ id: "today-cycle-visual-completed" }),
    "#today-cycle-visual-planned": new MockElement({ id: "today-cycle-visual-planned" }),
    "#today-cycle-visual-planned-label": new MockElement({
      id: "today-cycle-visual-planned-label",
      textContent: "Тренировка по плану:"
    }),
    "#today-cycle-visual-planned-name": new MockElement({ id: "today-cycle-visual-planned-name" }),
    "#today-cycle-title": new MockElement({ id: "today-cycle-title", hidden: true }),
    "#today-cycle-program-name": new MockElement({ id: "today-cycle-program-name" }),
    "#today-cycle-primary": new MockElement({ id: "today-cycle-primary" }),
    "#today-cycle-secondary": new MockElement({ id: "today-cycle-secondary" }),
    "#today-cycle-tertiary": new MockElement({ id: "today-cycle-tertiary" }),
    "#today-cycle-program-picker": new MockElement({ id: "today-cycle-program-picker" }),
    "#today-cycle-program-toggle-btn": new MockElement({ id: "today-cycle-program-toggle-btn", textContent: "Программа 1" }),
    "#today-cycle-program-current": new MockElement({ id: "today-cycle-program-current", textContent: "Программа 1" }),
    "#today-cycle-program-options": new MockElement({ id: "today-cycle-program-options" }),
    "#today-cycle-length-picker": new MockElement({ id: "today-cycle-length-picker" }),
    "#today-cycle-length-label": new MockElement({ id: "today-cycle-length-label", textContent: "Выбрать цикл" }),
    "#today-cycle-length-6-btn": new MockElement({ id: "today-cycle-length-6-btn", textContent: "6 недель" }),
    "#today-cycle-length-7-btn": new MockElement({ id: "today-cycle-length-7-btn", textContent: "7 недель" }),
    "#today-cycle-length-8-btn": new MockElement({ id: "today-cycle-length-8-btn", textContent: "8 недель" }),
    "#today-cycle-start-btn": new MockElement({ id: "today-cycle-start-btn", textContent: "Начать цикл" }),
    "#today-cycle-open-next-btn": new MockElement({ id: "today-cycle-open-next-btn", textContent: "Открыть тренировку" }),
    "#today-cycle-reset-btn": new MockElement({ id: "today-cycle-reset-btn", textContent: "Сбросить цикл" }),
    "#today-template-count-badge": new MockElement({ id: "today-template-count-badge", textContent: "4 шаблона" }),
    "#today-go-workout-btn": new MockElement({ id: "today-go-workout-btn" }),
    "#menu-history-btn": menuButtons[0],
    "#menu-library-btn": menuButtons[1],
    "#menu-export-btn": exportButton,
    "#menu-import-btn": importButton,
    "#menu-ai-planning-export-btn": aiPlanningExportButton,
    "#menu-ai-program-import-btn": aiProgramImportButton,
    "#menu-ai-analysis-export-btn": aiAnalysisExportButton,
    "#menu-import-input": importInput,
    "#menu-ai-program-import-input": aiProgramImportInput,
    "#dev-demo-root": new MockElement({ id: "dev-demo-root" }),

    "#exercise-cards": new MockElement({ id: "exercise-cards" }),
    "#workout-name": new MockElement({ id: "workout-name" }),
    "#workout-status": new MockElement({ id: "workout-status" }),
    "#workout-template-note": new MockElement({ id: "workout-template-note" }),
    "#complete-workout-btn": new MockElement({ id: "complete-workout-btn" }),
    "#workout-action-feedback": new MockElement({ id: "workout-action-feedback" }),

    "#summary-muscle-direct-list": new MockElement({ id: "summary-muscle-direct-list" }),
    "#summary-total-sets": new MockElement({ id: "summary-total-sets" }),
    "#summary-remaining-sets": new MockElement({ id: "summary-remaining-sets" }),

    "#progress-monitor-gauge-container": new MockElement({ id: "progress-monitor-gauge-container" }),
    "#progress-monitor-view-cycle-btn": progressMonitorCycleButton,
    "#progress-monitor-view-block-btn": progressMonitorBlockButton,
    "#progress-cycle-status": new MockElement({ id: "progress-cycle-status" }),
    "#progress-cycle-completed": new MockElement({ id: "progress-cycle-completed" }),
    "#progress-cycle-next": new MockElement({ id: "progress-cycle-next" }),
    "#progress-cycle-execution-note": new MockElement({ id: "progress-cycle-execution-note" }),
    "#progress-cycle-execution-list": new MockElement({ id: "progress-cycle-execution-list" }),
    "#progress-monitor-strength-title": new MockElement({ id: "progress-monitor-strength-title" }),
    "#progress-strength-summary-badge": new MockElement({ id: "progress-strength-summary-badge" }),
    "#progress-strength-summary-note": new MockElement({ id: "progress-strength-summary-note" }),
    "#progress-strength-metric-list": new MockElement({ id: "progress-strength-metric-list" }),
    "#progress-strength-metric-details": new MockElement({ id: "progress-strength-metric-details", hidden: true }),
    "#progress-strength-metric-details-title": new MockElement({ id: "progress-strength-metric-details-title" }),
    "#progress-strength-metric-details-note": new MockElement({ id: "progress-strength-metric-details-note" }),
    "#progress-strength-metric-details-list": new MockElement({ id: "progress-strength-metric-details-list" }),
    "#progress-strength-metric-close-btn": new MockElement({ id: "progress-strength-metric-close-btn", textContent: "Скрыть" }),
    "#progress-strength-details-toggle-btn": new MockElement({ id: "progress-strength-details-toggle-btn", tagName: "button" }),
    "#progress-strength-details-toggle-label": new MockElement({ id: "progress-strength-details-toggle-label", textContent: "Развернуть ▼" }),
    "#progress-strength-details-content": new MockElement({ id: "progress-strength-details-content", hidden: true }),
    "#progress-strength-note": new MockElement({ id: "progress-strength-note" }),
    "#progress-strength-list": new MockElement({ id: "progress-strength-list" }),
    "#progress-muscle-control-card": new MockElement({ id: "progress-muscle-control-card", hidden: true }),
    "#progress-muscle-control-status": new MockElement({ id: "progress-muscle-control-status" }),
    "#progress-muscle-control-list": new MockElement({ id: "progress-muscle-control-list" }),
    "#progress-window-card": new MockElement(),
    "#progress-window-toggle-btn": new MockElement({ id: "progress-window-toggle-btn" }),
    "#progress-window-toggle-label": new MockElement({ id: "progress-window-toggle-label" }),
    "#progress-window-content": new MockElement({ id: "progress-window-content" }),
    "#progress-muscle-list": new MockElement({ id: "progress-muscle-list" }),
    "#history-count": new MockElement({ id: "history-count" }),
    "#history-note": new MockElement({ id: "history-note" }),
    "#history-filter-row": new MockElement({ id: "history-filter-row" }),
    "#history-list": new MockElement({ id: "history-list" }),
    "#history-load-more-btn": new MockElement({ id: "history-load-more-btn" }),

    "#library-search-input": new MockElement({ id: "library-search-input" }),
    "#library-filter-row": new MockElement({ id: "library-filter-row" }),
    "#library-result-count": new MockElement({ id: "library-result-count" }),
    "#library-feedback": new MockElement({ id: "library-feedback" }),
    "#library-list": new MockElement({ id: "library-list" }),
    "#global-scroll-top-btn": new MockElement({ id: "global-scroll-top-btn" }),

    "#set-modal": new MockElement({ id: "set-modal", className: "modal-backdrop is-hidden" }),
    "#set-modal-title": new MockElement({ id: "set-modal-title" }),
    "#close-set-modal-btn": new MockElement({ id: "close-set-modal-btn" }),
    "#set-form": new MockElement({ id: "set-form" }),
    "#set-weight": new MockElement({ id: "set-weight" }),
    "#set-reps": new MockElement({ id: "set-reps" }),
    "#set-submit-btn": new MockElement({ id: "set-submit-btn", textContent: "Сохранить подход" }),
    "#clear-workout-btn": new MockElement({ id: "clear-workout-btn" })
  };

  byId["#progress-window-toggle-btn"].parentElement = byId["#progress-window-card"];
  byId["#progress-window-toggle-btn"].parentNode = byId["#progress-window-card"];

  const progressStrengthDetailsTitleSpan = new MockElement({ tagName: "span", textContent: "Силовая динамика" });
  byId["#progress-strength-details-toggle-btn"].querySelector = (selector) => {
    return selector === "span" ? progressStrengthDetailsTitleSpan : null;
  };

  const selectorElements = {};
  const getSelectorElement = (selector) => {
    if (!selectorElements[selector]) {
      selectorElements[selector] = new MockElement();
    }
    return selectorElements[selector];
  };

  const downloads = [];
  const createdElements = [];
  const body = new MockElement({ id: "body" });
  const unsafeSelectorNeedles = Array.isArray(options.unsafeSelectorNeedles) ? options.unsafeSelectorNeedles : [];
  const urlApi = {
    createObjectURL(blob) {
      const ref = `mock://download/${downloads.length + 1}`;
      downloads.push({ ref, blob });
      return ref;
    },
    revokeObjectURL(ref) {
      const download = downloads.find((item) => item.ref === ref);
      if (download) {
        download.revoked = true;
      }
    }
  };

  const doc = {
    querySelector(selector) {
      if (unsafeSelectorNeedles.some((needle) => String(selector).includes(needle))) {
        throw new Error(`Unsafe selector used in test: ${selector}`);
      }
      if (selector in byId) {
        return byId[selector];
      }
      if (selector.startsWith('[data-exercise-card-id="')) {
        return getSelectorElement(selector);
      }
      if (selector.startsWith('[data-progress-strength-card-id="')) {
        return getSelectorElement(selector);
      }
      if (selector.startsWith('[data-progress-strength-metric-group-id="')) {
        return getSelectorElement(selector);
      }
      if (selector.startsWith('[data-history-workout-id="')) {
        return getSelectorElement(selector);
      }
      if (selector === '[data-progress-window-card="true"]') {
        return byId["#progress-window-card"].getAttribute("data-progress-window-card") === "true"
          ? byId["#progress-window-card"]
          : null;
      }
      if (selector.startsWith('[data-tab-target="')) {
        const name = selector.split('"')[1];
        return tabButtons.find((x) => x.getAttribute("data-tab-target") === name) || null;
      }
      if (selector.startsWith('[data-menu-open-target="')) {
        const name = selector.split('"')[1];
        return menuButtons.find((x) => x.getAttribute("data-menu-open-target") === name) || null;
      }
      return null;
    },
    querySelectorAll(selector) {
      if (selector === "[data-tab-target]") return tabButtons;
      if (selector === "[data-tab]") return tabScreens;
      if (selector === "[data-menu-open-target]") return menuButtons;
      if (selector === "[data-progress-monitor-view]") return [progressMonitorCycleButton, progressMonitorBlockButton];
      return [];
    },
    createElement(tagName) {
      const element = new MockElement({ tagName });
      createdElements.push(element);
      return element;
    },
    createElementNS(namespace, tagName) {
      const element = new MockElement({ tagName });
      element.namespaceURI = namespace;
      element.tagName = String(tagName || "").toUpperCase();
      createdElements.push(element);
      return element;
    },
    body,
    addEventListener() {}
  };

  const context = {
    document: doc,
    window: {
      __WORKOUT_TEST_MODE__: enableDevApi,
      addEventListener() {},
      confirm: typeof options.confirm === "function" ? options.confirm : undefined,
      alert: typeof options.alert === "function" ? options.alert : undefined,
      URL: urlApi,
      location: {
        search: typeof options.search === "string" ? options.search : ""
      }
    },
    navigator: {
      serviceWorker: {
        register() {
          return Promise.resolve();
        }
      }
    },
    localStorage: storage,
    console,
    FormData,
    Blob,
    URL: urlApi,
    Date: createFixedDate(options.now),
    __WORKOUT_TEST_MODE__: enableDevApi
  };

  context.window.Date = context.Date;
  context.global = context;
  context.globalThis = context;

  vm.runInNewContext(runtimeSource, context);

  return { context, tabButtons, tabScreens, byId, storage, selectorElements, downloads, createdElements, body };
}

test("bottom navigation contains only 4 main tabs", () => {
  const html = read("index.html");
  const tabs = ["today", "workout", "progress", "menu"];

  for (const tab of tabs) {
    assert.match(html, new RegExp(`data-tab-target=\"${tab}\"`, "i"));
  }

  assert.doesNotMatch(html, /data-tab-target=\"history\"/i);
  assert.doesNotMatch(html, /data-tab-target=\"library\"/i);
  assert.match(html, /data-tab=\"history\"/i);
  assert.match(html, /data-tab=\"library\"/i);
});

test("bottom tabs keep the required visual order", () => {
  const html = read("index.html");
  const todayIndex = html.indexOf('data-tab-target="today"');
  const workoutIndex = html.indexOf('data-tab-target="workout"');
  const progressIndex = html.indexOf('data-tab-target="progress"');
  const menuIndex = html.indexOf('data-tab-target="menu"');

  assert.ok(todayIndex < workoutIndex);
  assert.ok(workoutIndex < progressIndex);
  assert.ok(progressIndex < menuIndex);
});

test("global scroll top button is initialized with aria-label and does not break main tabs", () => {
  const run = bootApp();
  const dev = run.context.window.__workoutDev;
  const state = dev.getGlobalScrollTopButtonState();

  assert.equal(state.exists, true);
  assert.equal(state.ariaLabel, "Наверх");
  assert.equal(run.byId["#page-title"].textContent, "Сегодня");
  assert.equal(run.tabScreens.find((screen) => screen.classList.contains("is-active")).getAttribute("data-tab"), "today");
});

test("old static streak card is removed from the app header", () => {
  const html = read("index.html");

  assert.doesNotMatch(html, /streak-pill/i);
  assert.doesNotMatch(html, /streak-icon/i);
  assert.doesNotMatch(html, /дней серии/i);
});

test("today screen is simplified to workout selection without demo KPI blocks", () => {
  const html = read("index.html");
  assert.doesNotMatch(html, /Главный индикатор/i);
  assert.doesNotMatch(html, /Прямые подходы 42/i);
  assert.doesNotMatch(html, /Косвенная нагрузка/i);
  assert.doesNotMatch(html, /Касания мышцы/i);
  assert.doesNotMatch(html, /Сводка по мышцам/i);
  assert.doesNotMatch(html, /Тренировочная ротация/i);
  assert.match(html, /Текущая тренировка/i);
  assert.match(html, /Активный цикл/i);
  assert.match(html, /id=\"today-cycle-heading\"/i);
  assert.match(html, /id=\"today-cycle-status\"/i);
  assert.match(html, /id=\"today-cycle-visual\"/i);
  assert.match(html, /id=\"today-cycle-gauge-container\"/i);
  assert.match(html, /id=\"today-cycle-visual-program-name\"/i);
  assert.match(html, /id=\"today-cycle-visual-meta\"/i);
  assert.match(html, /id=\"today-cycle-visual-completed\"/i);
  assert.match(html, /id=\"today-cycle-visual-planned-label\"/i);
  assert.match(html, /id=\"today-cycle-visual-planned-name\"/i);
  assert.match(html, /id=\"today-cycle-title\"/i);
  assert.match(html, /id=\"today-cycle-program-name\"/i);
  assert.match(html, /id=\"today-cycle-primary\"/i);
  assert.match(html, /id=\"today-cycle-secondary\"/i);
  assert.match(html, /id=\"today-cycle-tertiary\"/i);
  assert.match(html, /id=\"today-cycle-program-picker\"/i);
  assert.match(html, /id=\"today-cycle-program-toggle-btn\"/i);
  assert.match(html, /id=\"today-cycle-program-current\"/i);
  assert.match(html, /id=\"today-cycle-program-options\"/i);
  assert.match(html, /Выбрать программу/i);
  assert.match(html, /Выбрать программу[\s\S]*id=\"today-cycle-program-toggle-btn\"/i);
  assert.match(html, /Программа 1/i);
  assert.match(html, /id=\"today-cycle-length-picker\"/i);
  assert.match(html, /id=\"today-cycle-length-label\"/i);
  assert.match(html, /id=\"today-cycle-program-picker\"[\s\S]*id=\"today-cycle-length-picker\"/i);
  assert.match(html, /Выбрать цикл[\s\S]*id=\"today-cycle-length-6-btn\"/i);
  assert.match(html, /id=\"today-cycle-length-6-btn\"/i);
  assert.match(html, /id=\"today-cycle-length-7-btn\"/i);
  assert.match(html, /id=\"today-cycle-length-8-btn\"/i);
  assert.match(html, /6 недель/i);
  assert.match(html, /7 недель/i);
  assert.match(html, /8 недель/i);
  assert.match(html, /id=\"today-cycle-start-btn\"/i);
  assert.match(html, /id=\"today-cycle-open-next-btn\"/i);
  assert.match(html, /id=\"today-cycle-reset-btn\"/i);
  assert.match(html, /Начать цикл/i);
  assert.match(html, /Открыть тренировку/i);
  assert.match(html, /Выбор тренировки/i);
  assert.match(html, /id=\"today-template-count-badge\"/i);
  assert.match(html, /Грудь основная \+ Спина дополнительная \+ Бицепс/i);
  assert.match(html, /Ноги \+ Плечи/i);
  assert.match(html, /Спина основная \+ Грудь дополнительная \+ Трицепс/i);
  assert.match(html, /Руки \+ Средняя \/ Задняя дельта/i);
  assert.match(html, /id=\"today-current-workout-card\"/i);
  assert.match(html, /id=\"today-current-workout\"/i);
  assert.match(html, /id=\"today-template-list\"/i);
  assert.match(html, /data-select-template-id=\"chest-back-biceps\"/i);
  assert.match(html, /data-select-template-id=\"back-chest-triceps\"/i);
  assert.match(html, /today-template-select-btn is-active-template\" data-select-template-id=\"chest-back-biceps\"/i);
  assert.match(html, /data-select-template-id=\"chest-back-biceps\"[\s\S]*Выбран/i);
  assert.match(html, /id=\"today-go-workout-btn\"/i);
  assert.doesNotMatch(html, /Основной грудной блок/i);
  assert.doesNotMatch(html, /Плечи и ноги в текущей/i);
  assert.doesNotMatch(html, /Основной блок спины/i);
  assert.doesNotMatch(html, /Блок рук/i);
});

test("workout screen contains multi-exercise controls", () => {
  const html = read("index.html");
  assert.match(html, /id=\"exercise-cards\"/i);
  assert.match(html, /id=\"set-form\"/i);
  assert.match(html, /id=\"complete-workout-btn\"/i);
  assert.match(html, /id=\"clear-workout-btn\"/i);
  assert.match(html, /Сбросить текущую тренировку/i);
  assert.match(html, /id=\"summary-total-sets\"/i);
  assert.match(html, /id=\"summary-remaining-sets\"/i);
  assert.match(html, /id=\"summary-muscle-direct-list\"/i);
});

test("workout summary markup keeps only fact plan and muscle rows", () => {
  const html = read("index.html");

  assert.match(html, /Выполнено подходов/i);
  assert.match(html, /Осталось по плану/i);
  assert.match(html, /По мышцам/i);
  assert.doesNotMatch(html, /Качественных подходов/i);
  assert.doesNotMatch(html, /Подходов с техникой “поплыла”/i);
  assert.doesNotMatch(html, /Подходов с техникой “плохо”/i);
  assert.doesNotMatch(html, /Отказные подходы/i);
});

test("shared add-set modal keeps only weight and reps fields", () => {
  const html = read("index.html");

  assert.match(html, /id=\"set-weight\"/i);
  assert.match(html, /id=\"set-reps\"/i);
  assert.match(html, /Сохранить подход/i);
  assert.doesNotMatch(html, /id=\"set-failure\"/i);
  assert.doesNotMatch(html, /Отказ/i);
  assert.doesNotMatch(html, /id=\"set-rir\"/i);
  assert.doesNotMatch(html, /id=\"set-technique\"/i);
});

test("library screen contains search and filter controls", () => {
  const html = read("index.html");
  assert.match(html, /id=\"library-search-input\"/i);
  assert.match(html, /id=\"library-filter-row\"/i);
  assert.match(html, /id=\"library-result-count\"/i);
  assert.match(html, /id=\"library-feedback\"/i);
  assert.match(html, /id=\"library-list\"/i);
});

test("progress screen contains cycle dashboard quick metric details hidden muscle control and collapsed details", () => {
  const html = read("index.html");
  const progressDetailsIndex = html.indexOf('id="progress-window-toggle-btn"');
  const strengthArchiveIndex = html.indexOf('id="progress-strength-details-toggle-btn"');
  assert.match(html, /Текущий цикл/i);
  assert.match(html, /id=\"progress-cycle-status\"/i);
  assert.match(html, /id=\"progress-cycle-completed\"/i);
  assert.match(html, /id=\"progress-cycle-next\"/i);
  assert.match(html, /Выполнение цикла/i);
  assert.match(html, /id=\"progress-cycle-execution-list\"/i);
  assert.doesNotMatch(html, /id=\"progress-cycle-execution-title\"/i);
  assert.doesNotMatch(html, /id=\"progress-cycle-execution-badge\"/i);
  assert.match(html, /Силовой прогресс/i);
  assert.match(html, /id=\"progress-strength-metric-details\" hidden/i);
  assert.match(html, /id=\"progress-strength-metric-details-list\"/i);
  assert.match(html, /id=\"progress-strength-note\"/i);
  assert.match(html, /id=\"progress-strength-list\"/i);
  assert.match(html, /id=\"progress-muscle-control-card\" hidden/i);
  assert.match(html, /id=\"progress-muscle-control-status\"/i);
  assert.match(html, /Детали по мышцам/i);
  assert.match(html, /id=\"progress-window-toggle-btn\"/i);
  assert.notEqual(progressDetailsIndex, -1);
  assert.notEqual(strengthArchiveIndex, -1);
  assert(progressDetailsIndex < strengthArchiveIndex);
  assert.match(html, /id=\"progress-window-content\" hidden/i);
  assert.match(html, /id=\"progress-muscle-list\"/i);
  assert.doesNotMatch(html, /Справка за последние 10 календарных дней/i);
  assert.doesNotMatch(html, />Последние 10 дней</i);
  assert.doesNotMatch(html, /id=\"progress-placeholder-note\"/i);
  assert.doesNotMatch(html, /Здесь позже появится аналитика прогресса/i);
  assert.doesNotMatch(html, /id=\"progress-history-count\"/i);
  assert.doesNotMatch(html, /id=\"progress-history-list\"/i);
  assert.doesNotMatch(html, /Осталось:/i);
});

test("dev demo block is not rendered in ordinary mode", () => {
  const run = bootApp();

  assert.equal(run.context.window.__workoutDev.isDevDemoMode(), false);
  assert.equal(run.byId["#dev-demo-root"].hidden, true);
  assert.equal(run.byId["#dev-demo-root"].innerHTML, "");
  assert.equal(run.context.window.__workoutDev.loadDevDemoCycleForTest({ skipConfirm: true }).reason, "not_dev_mode");
});

test("dev api stays available in test harness without dev query", () => {
  const run = bootApp();

  assert.ok(run.context.window.__workoutDev);
  assert.equal(typeof run.context.window.__workoutDev.getState, "function");
  assert.equal(run.context.window.__workoutDev.isDevDemoMode(), false);
});

test("dev api is hidden in ordinary runtime without dev or test guard", () => {
  const run = bootApp(createStorage(), { enableDevApi: false });

  assert.equal(run.context.window.__workoutDev, undefined);
  assert.equal(run.byId["#page-title"].textContent, "Сегодня");
  assert.equal(run.byId["#dev-demo-root"].hidden, true);
});

test("dev api is exposed with explicit dev query even without test guard", () => {
  const run = bootApp(createStorage(), { search: "?dev=1", enableDevApi: false });

  assert.ok(run.context.window.__workoutDev);
  assert.equal(run.context.window.__workoutDev.isDevDemoMode(), true);
});

test("dev demo block is rendered only with dev query parameter", () => {
  const run = bootApp(createStorage(), { search: "?dev=1" });

  assert.equal(run.context.window.__workoutDev.isDevDemoMode(), true);
  assert.equal(run.byId["#dev-demo-root"].hidden, false);
  assert.match(run.byId["#dev-demo-root"].innerHTML, /Демо-данные/);
  assert.match(run.byId["#dev-demo-root"].innerHTML, /Загрузить демо-цикл/);
  assert.match(run.byId["#dev-demo-root"].innerHTML, /Восстановить данные до демо/);
  assert.match(run.byId["#dev-demo-root"].innerHTML, /hidden disabled/);
});

test("dev demo cycle creates active cycle progress 20 of 24 from completed workout history", () => {
  const run = bootApp(createStorage(), { search: "?dev=1" });
  const dev = run.context.window.__workoutDev;
  const result = dev.loadDevDemoCycleForTest({ skipConfirm: true });
  const progress = dev.getActiveCycleProgress();
  const completedWorkouts = dev.getCompletedWorkouts();

  assert.equal(result.ok, true);
  assert.equal(progress.completedCount, 20);
  assert.equal(progress.totalTargetWorkouts, 24);
  assert.equal(progress.isCompleted, false);
  assert.equal(progress.nextTemplateId, "chest-back-biceps");
  assert.equal(completedWorkouts.length, 20);
  assert.equal(run.storage.getItem("progress"), null);
  assert.equal(run.storage.getItem("demoProgress"), null);
  assert.ok(run.storage.getItem("hypertrophy_pwa_completed_workouts_v1"));
});

test("dev demo progress uses last 10 day completed workouts for sets touches and last date", () => {
  const run = bootApp(createStorage(), { search: "?dev=1" });
  const dev = run.context.window.__workoutDev;
  dev.loadDevDemoCycleForTest({ skipConfirm: true });
  const overview = dev.getProgressOverview();

  assert.ok(overview.muscles.some((muscle) => muscle.actualSets > 0));
  assert.ok(overview.muscles.some((muscle) => muscle.actualTouches > 0));
  assert.ok(overview.muscles.some((muscle) => muscle.lastText !== "нет данных"));
  assert.match(run.byId["#progress-cycle-completed"].textContent, /20 \/ 24/);
  assert.match(run.byId["#progress-cycle-execution-list"].innerHTML, /5 \/ 6/);
  assert.doesNotMatch(run.byId["#progress-muscle-list"].innerHTML, /Справка за последние 10 календарных дней/i);
  assert.doesNotMatch(run.byId["#progress-muscle-list"].innerHTML, /подход/i);
  assert.doesNotMatch(run.byId["#progress-muscle-list"].innerHTML, /\d+\s+касани[еяй]/i);
  assert.match(run.byId["#progress-muscle-list"].innerHTML, /Грудь[\s\S]*последнее касание/i);
});

test("dev demo load creates backup before replacing current app data", () => {
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_workout_template_v1", "legs-shoulders");
  storage.setItem("hypertrophy_pwa_completed_workouts_v1", JSON.stringify([createCompletedWorkoutRecord({ id: "before-demo" })]));
  const run = bootApp(storage, { search: "?dev=1" });
  const dev = run.context.window.__workoutDev;
  const result = dev.loadDevDemoCycleForTest({ skipConfirm: true });
  const backup = dev.getDevDemoBackupForTest();

  assert.equal(result.ok, true);
  assert.equal(dev.hasDevDemoBackup(), true);
  assert.equal(backup.values.hypertrophy_pwa_active_workout_template_v1, "legs-shoulders");
  assert.match(backup.values.hypertrophy_pwa_completed_workouts_v1, /before-demo/);
});

test("dev demo backup is not overwritten without confirmation", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophyPwaDevDemoBackup",
    JSON.stringify({
      version: 1,
      createdAt: "2026-06-01T10:00:00.000Z",
      values: {
        hypertrophy_pwa_completed_workouts_v1: "old-backup"
      }
    })
  );
  const run = bootApp(storage, {
    search: "?dev=1",
    confirm(message) {
      return !/перезаписан/i.test(message);
    }
  });
  const result = run.context.window.__workoutDev.loadDevDemoCycleForTest({ skipConfirm: true });

  assert.equal(result.ok, false);
  assert.equal(result.reason, "backup_overwrite_cancelled");
  assert.match(storage.getItem("hypertrophyPwaDevDemoBackup"), /old-backup/);
});

test("dev demo restore returns data from backup and removes backup key", () => {
  const storage = createStorage();
  const originalHistory = [createCompletedWorkoutRecord({ id: "original-history" })];
  storage.setItem("hypertrophy_pwa_active_workout_template_v1", "arms-side-rear-delt");
  storage.setItem("hypertrophy_pwa_completed_workouts_v1", JSON.stringify(originalHistory));
  const run = bootApp(storage, { search: "?dev=1" });
  const dev = run.context.window.__workoutDev;

  dev.loadDevDemoCycleForTest({ skipConfirm: true });
  assert.equal(dev.getCompletedWorkouts().length, 20);

  const result = dev.restoreDevDemoBackupForTest({ skipConfirm: true });
  assert.equal(result.ok, true);
  assert.equal(dev.getActiveWorkoutTemplateId(), "arms-side-rear-delt");
  assert.equal(dev.getCompletedWorkouts().length, 1);
  assert.equal(dev.getCompletedWorkouts()[0].id, "original-history");
  assert.equal(dev.hasDevDemoBackup(), false);
});

test("dev demo sets use the current set model fields and do not lower weight inside exercise", () => {
  const run = bootApp(createStorage(), { search: "?dev=1" });
  const dev = run.context.window.__workoutDev;
  dev.loadDevDemoCycleForTest({ skipConfirm: true });
  const completedWorkouts = dev.getCompletedWorkouts();
  const allSets = completedWorkouts.flatMap((workout) => workout.exercises.flatMap((exercise) => exercise.sets));

  assert.ok(allSets.length > 0);
  allSets.forEach((set) => {
    assert.deepEqual(Object.keys(set).sort(), ["reps", "setNumber", "weight"]);
  });

  completedWorkouts.forEach((workout) => {
    workout.exercises.forEach((exercise) => {
      for (let index = 1; index < exercise.sets.length; index += 1) {
        assert.ok(exercise.sets[index].weight >= exercise.sets[index - 1].weight);
      }
    });
  });
});

test("dev demo reps helper builds working profiles from repRange and plannedSets", () => {
  const run = bootApp(createStorage(), { search: "?dev=1" });
  const dev = run.context.window.__workoutDev;
  const getProfile = (options) => Array.from(dev.getDevDemoRepsProfileForTest(options));

  assert.deepEqual(getProfile({ repRange: "8-12", plannedSets: 4, occurrenceIndex: 0 }), [10, 9, 8, 7]);
  assert.deepEqual(getProfile({ repRange: "10-15", plannedSets: 4, occurrenceIndex: 0 }), [13, 12, 11, 10]);
  assert.deepEqual(getProfile({ repRange: "12-20", plannedSets: 4, occurrenceIndex: 0 }), [16, 15, 14, 13]);
  assert.deepEqual(getProfile({ repRange: "15-20", plannedSets: 4, occurrenceIndex: 0 }), [18, 17, 16, 15]);
  assert.deepEqual(getProfile({ repRange: "10-15", plannedSets: 3, occurrenceIndex: 1 }), [14, 13, 12]);
});

test("dev demo completed workouts use each exercise repRange and plannedSets", () => {
  const run = bootApp(createStorage(), { search: "?dev=1" });
  const dev = run.context.window.__workoutDev;
  const demoState = dev.createDevDemoStateForTest();
  const libraryById = new Map(dev.getLibraryItems().map((exercise) => [exercise.id, exercise]));
  const rangeExamples = new Set();
  const setCounts = new Set();
  let fullProfileCount = 0;

  demoState.completedWorkouts.forEach((workout) => {
    workout.exercises.forEach((exercise) => {
      const libraryExercise = libraryById.get(exercise.selectedExerciseId);
      assert.ok(libraryExercise, `Missing library exercise ${exercise.selectedExerciseId}`);
      const reps = exercise.sets.map((set) => set.reps);

      assert.ok(exercise.sets.length > 0);
      assert.ok(exercise.sets.length <= exercise.plannedSets);
      assertWorkingDemoReps(reps, libraryExercise.repRange);
      setCounts.add(exercise.sets.length);

      if (exercise.sets.length === exercise.plannedSets) {
        fullProfileCount += 1;
      }

      if (["8-12", "10-15", "15-20"].includes(libraryExercise.repRange)) {
        rangeExamples.add(libraryExercise.repRange);
      }
    });
  });

  assert.deepEqual([...rangeExamples].sort(), ["10-15", "15-20", "8-12"]);
  assert.ok(setCounts.has(3));
  assert.ok(setCounts.has(4));
  assert.ok(setCounts.has(5));
  assert.ok(fullProfileCount > demoState.completedWorkouts.length);
});

test("dev demo exercise reference shows best working profile for non 8-12 exercise history", () => {
  const run = bootApp(createStorage(), { search: "?dev=1" });
  const dev = run.context.window.__workoutDev;
  dev.loadDevDemoCycleForTest({ skipConfirm: true });

  dev.setActiveExercise("slot-biceps-main-curl");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Сгибание рук на бицепс в тренажёре Скотта/);
  assert.match(html, /Диапазон повторений[\s\S]*10-15/);
  assert.match(html, /Лучший рабочий профиль/);
  assert.doesNotMatch(html, /Недостаточно рабочего профиля для сравнения/);
});

test("history screen contains filter list and load more controls", () => {
  const html = read("index.html");
  assert.match(html, /data-tab=\"history\"/i);
  assert.match(html, /id=\"history-count\"/i);
  assert.match(html, /id=\"history-note\"/i);
  assert.match(html, /id=\"history-filter-row\"/i);
  assert.match(html, /id=\"history-list\"/i);
  assert.match(html, /id=\"history-load-more-btn\"/i);
});

test("menu screen contains shortcuts to history, library, data transfer and AI tools", () => {
  const html = read("index.html");
  assert.match(html, /data-tab=\"menu\"/i);
  assert.match(html, /id=\"menu-history-btn\"/i);
  assert.match(html, /id=\"menu-library-btn\"/i);
  assert.match(html, /id=\"menu-export-btn\"/i);
  assert.match(html, /id=\"menu-import-btn\"/i);
  assert.match(html, /id=\"menu-ai-planning-export-btn\"/i);
  assert.match(html, /id=\"menu-ai-program-import-btn\"/i);
  assert.match(html, /id=\"menu-ai-analysis-export-btn\"/i);
  assert.match(html, /id=\"menu-import-input\"/i);
  assert.match(html, /id=\"menu-ai-program-import-input\"/i);
  assert.doesNotMatch(html, /<h2>\s*Меню\s*<\/h2>/i);
  assert.match(html, />История</i);
  assert.match(html, />Библиотека</i);
  assert.match(html, />Экспорт данных</i);
  assert.match(html, />Импорт данных</i);
  assert.match(html, />Экспорт AI-планирования</i);
  assert.match(html, />Импорт AI-программы</i);
  assert.match(html, />Экспорт для ИИ-анализа</i);
  assert.match(
    html,
    /class=\"secondary-action-btn menu-nav-btn\" id=\"menu-ai-analysis-export-btn\" type=\"button\">Экспорт для ИИ-анализа<\/button>/i
  );
  assert.ok(html.indexOf('id="menu-history-btn"') < html.indexOf('id="menu-library-btn"'));
  assert.ok(html.indexOf('id="menu-library-btn"') < html.indexOf('id="menu-export-btn"'));
  assert.ok(html.indexOf('id="menu-export-btn"') < html.indexOf('id="menu-import-btn"'));
  assert.ok(html.indexOf('id="menu-import-btn"') < html.indexOf('id="menu-ai-analysis-export-btn"'));
  assert.ok(html.indexOf('id="menu-ai-analysis-export-btn"') < html.indexOf('id="menu-ai-planning-export-btn"'));
  assert.ok(html.indexOf('id="menu-ai-planning-export-btn"') < html.indexOf('id="menu-ai-program-import-btn"'));
  assert.ok(html.indexOf('id="menu-ai-program-import-btn"') < html.indexOf('id="menu-import-input"'));
  assert.ok(html.indexOf('id="menu-import-input"') < html.indexOf('id="menu-ai-program-import-input"'));
});

test("app.js initializes rendering and tabs", () => {
  const appJs = read("app.js");
  const indexHtml = read("index.html");

  assert.match(
    indexHtml,
    /<script src="utils-format\.js" defer><\/script>\s*<script src="storage-utils\.js" defer><\/script>\s*<script src="app-config\.js" defer><\/script>\s*<script src="exercise-library\.js" defer><\/script>\s*<script src="training-programs\.js" defer><\/script>\s*<script src="today-utils\.js" defer><\/script>\s*<script src="user-training-programs\.js" defer><\/script>\s*<script src="ai-program-import\.js" defer><\/script>\s*<script src="ai-planning-export\.js" defer><\/script>\s*<script src="active-cycle-utils\.js" defer><\/script>\s*<script src="library-utils\.js" defer><\/script>\s*<script src="progress-analytics\.js" defer><\/script>\s*<script src="history-utils\.js" defer><\/script>\s*<script src="workout-state-utils\.js" defer><\/script>\s*<script src="reference-analytics\.js" defer><\/script>\s*<script src="active-cycle-analytics\.js" defer><\/script>\s*<script src="ai-export\.js" defer><\/script>\s*<script src="dev-demo\.js" defer><\/script>\s*<script src="app\.js" defer><\/script>/
  );
  assert.match(appJs, /renderToday\(\)/);
  assert.match(appJs, /setupTabs\(\)/);
  assert.match(appJs, /initWorkout\(\)/);
  assert.match(appJs, /initLibrary\(\)/);
});

test("storage import export helpers live in dedicated runtime file while UI and mutation flow stay in app", () => {
  const storageUtilsJs = read("storage-utils.js");
  const appJs = read("app.js");

  assert.match(storageUtilsJs, /const USER_STORAGE_KEY_DEFINITIONS = \[/);
  assert.match(storageUtilsJs, /function createUserStorageSnapshot/);
  assert.match(storageUtilsJs, /function createUserStorageBackupSnapshot/);
  assert.match(storageUtilsJs, /function createDataExportPayload/);
  assert.match(storageUtilsJs, /function validateDataImportPayload/);
  assert.match(storageUtilsJs, /function getImportedJsonStorageValue/);
  assert.doesNotMatch(storageUtilsJs, /window\./);
  assert.doesNotMatch(storageUtilsJs, /document\./);
  assert.doesNotMatch(storageUtilsJs, /\.setItem\(/);
  assert.doesNotMatch(storageUtilsJs, /\.removeItem\(/);
  assert.doesNotMatch(storageUtilsJs, /downloadJsonPayloadFile/);
  assert.doesNotMatch(storageUtilsJs, /applyImportedDataPayload/);
  assert.doesNotMatch(storageUtilsJs, /reloadApplicationStateFromStorage/);

  assert.doesNotMatch(appJs, /const USER_STORAGE_KEY_DEFINITIONS = \[/);
  assert.doesNotMatch(appJs, /function validateCurrentDataImportPayload/);
  assert.match(appJs, /function showDataTransferAlert/);
  assert.match(appJs, /function shouldImportDataPayload/);
  assert.match(appJs, /function applyImportedDataPayload/);
  assert.match(appJs, /function importUserDataFromFile/);
  assert.match(appJs, /function downloadJsonPayloadFile/);
  assert.match(appJs, /function exportUserData/);
});

test("today program and template selection helpers live in dedicated runtime file while render and mutation stay in app", () => {
  const todayUtilsJs = read("today-utils.js");
  const appJs = read("app.js");

  assert.match(todayUtilsJs, /function buildTrainingProgramsCatalog/);
  assert.match(todayUtilsJs, /function normalizeTrainingProgramId/);
  assert.match(todayUtilsJs, /function getCurrentWorkoutProgramTemplates/);
  assert.match(todayUtilsJs, /function getCurrentWorkoutTemplateFallbackId/);
  assert.match(todayUtilsJs, /function getCurrentWorkoutTemplateById/);
  assert.match(todayUtilsJs, /function normalizeActiveWorkoutTemplateId/);
  assert.match(todayUtilsJs, /function isSelectableWorkoutTemplate/);
  assert.match(todayUtilsJs, /function getTodayCycleLengthButtonStates/);
  assert.match(todayUtilsJs, /function getTodayCycleProgramOptionItems/);
  assert.match(todayUtilsJs, /function getTodayCycleCardViewModel/);
  assert.match(todayUtilsJs, /function getTodayTemplateListItemViewModels/);
  assert.doesNotMatch(todayUtilsJs, /document\./);
  assert.doesNotMatch(todayUtilsJs, /window\./);
  assert.doesNotMatch(todayUtilsJs, /localStorage/);
  assert.doesNotMatch(todayUtilsJs, /\.setItem\(/);
  assert.doesNotMatch(todayUtilsJs, /\.removeItem\(/);
  assert.doesNotMatch(todayUtilsJs, /renderToday/);
  assert.doesNotMatch(todayUtilsJs, /selectPendingTrainingProgram/);
  assert.doesNotMatch(todayUtilsJs, /startActiveCycle/);
  assert.doesNotMatch(todayUtilsJs, /resetActiveCycle/);

  assert.doesNotMatch(appJs, /function buildTrainingProgramsCatalog/);
  assert.doesNotMatch(appJs, /function normalizeActiveWorkoutTemplateId/);
  assert.doesNotMatch(appJs, /function getTodayCycleCardViewModel/);
  assert.doesNotMatch(appJs, /function getTodayTemplateListItemViewModels/);
  assert.match(appJs, /function rebuildTrainingProgramsCatalog/);
  assert.match(appJs, /function renderToday/);
  assert.match(appJs, /function renderTodayCycleCard/);
  assert.match(appJs, /function selectPendingTrainingProgram/);
  assert.match(appJs, /function selectTodayWorkoutTemplate/);
  assert.match(appJs, /function setupTodayTemplateEvents/);
});

test("user training programs helpers live in dedicated runtime file while storage application stays in app", () => {
  const userTrainingProgramsJs = read("user-training-programs.js");
  const appJs = read("app.js");

  assert.match(userTrainingProgramsJs, /function readStoredUserTrainingPrograms/);
  assert.match(userTrainingProgramsJs, /function sanitizeStoredUserTrainingPrograms/);
  assert.match(userTrainingProgramsJs, /STORAGE_KEY_USER_TRAINING_PROGRAMS/);
  assert.doesNotMatch(userTrainingProgramsJs, /window\./);
  assert.doesNotMatch(userTrainingProgramsJs, /document\./);
  assert.doesNotMatch(userTrainingProgramsJs, /\.setItem\(/);
  assert.doesNotMatch(userTrainingProgramsJs, /\.removeItem\(/);

  assert.match(appJs, /function loadUserTrainingProgramsFromStorage/);
  assert.match(appJs, /loadUserTrainingProgramsFromStorage\(\);\s*activeCycle = loadActiveCycle\(\)/);
  assert.doesNotMatch(appJs, /function sanitizeStoredUserTrainingPrograms/);
});

test("AI program import validator lives in a pure runtime helper without storage or DOM effects", () => {
  const aiProgramImportJs = read("ai-program-import.js");
  const appJs = read("app.js");

  assert.match(aiProgramImportJs, /function validateAiProgramImportPayload/);
  assert.match(aiProgramImportJs, /function validateAiProgramImportJson/);
  assert.match(aiProgramImportJs, /const AI_PROGRAM_IMPORT_TYPE = "hypertrophy-ai-training-program"/);
  assert.doesNotMatch(aiProgramImportJs, /window\./);
  assert.doesNotMatch(aiProgramImportJs, /document\./);
  assert.doesNotMatch(aiProgramImportJs, /localStorage/);
  assert.doesNotMatch(aiProgramImportJs, /\.setItem\(/);
  assert.doesNotMatch(aiProgramImportJs, /\.removeItem\(/);
  assert.doesNotMatch(aiProgramImportJs, /alert|confirm|downloadJsonPayloadFile/);
  assert.doesNotMatch(appJs, /function validateAiProgramImportPayload/);
});

test("AI planning export builder lives in a pure runtime helper and returns read-only planning context", () => {
  const aiPlanningExportJs = read("ai-planning-export.js");
  const helpers = getAiPlanningExportHelpers();
  const payload = helpers.createAiPlanningExportPayload({
    exportedAt: "2026-07-02T10:00:00.000Z",
    programs: [createStoredUserTrainingProgram("user-planning-context")]
  });

  assert.match(aiPlanningExportJs, /function createAiPlanningExportPayload/);
  assert.doesNotMatch(aiPlanningExportJs, /window\./);
  assert.doesNotMatch(aiPlanningExportJs, /document\./);
  assert.doesNotMatch(aiPlanningExportJs, /localStorage/);
  assert.doesNotMatch(aiPlanningExportJs, /\.setItem\(/);
  assert.doesNotMatch(aiPlanningExportJs, /\.removeItem\(/);
  assert.doesNotMatch(aiPlanningExportJs, /alert|confirm|downloadJsonPayloadFile/);

  assert.equal(payload.context.type, "hypertrophy-ai-planning-context");
  assert.equal(payload.context.schemaVersion, 1);
  assert.equal(payload.context.readOnly, true);
  assert.equal(payload.context.importable, false);
  assert.equal(payload.context.exportedAt, "2026-07-02T10:00:00.000Z");
  assert.ok(payload.exerciseLibrary.length > 0);
  assert.equal(payload.exerciseLibrary[0].id, "barbell-bench-press");
  assert.equal(payload.existingPrograms[0].id, "user-planning-context");
  assert.equal(payload.importContract.type, "hypertrophy-ai-training-program");
  assert.equal(payload.importContract.schemaVersion, 1);
  assert.equal(Object.prototype.hasOwnProperty.call(payload, "storageKeys"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(payload, "values"), false);
});

test("valid AI program payload normalizes into a user training program without trusting AI ids", () => {
  const helpers = getAiProgramImportHelpers();
  const result = helpers.validateAiProgramImportPayload(createValidAiProgramImportPayload(), {
    idSeed: "ai-import-test"
  });

  assert.equal(result.ok, true);
  assert.equal(result.program.id, "ai-import-test-program");
  assert.equal(result.program.name, "AI Программа");
  assert.equal(result.program.description, "Тестовая AI-программа");
  assert.deepEqual(JSON.parse(JSON.stringify(result.program.templates.map((template) => template.id))), [
    "ai-import-test-program-template-1",
    "ai-import-test-program-template-2"
  ]);
  assert.equal(result.program.templates[0].id === "chest-back-biceps", false);
  assert.equal(result.program.templates[0].exercises[0].id, "ai-import-test-program-template-1-slot-1");
  assert.equal(result.program.templates[0].exercises[0].slotId, "ai-import-test-program-template-1-slot-1");
  assert.equal(result.program.templates[0].exercises[0].selectedExerciseId, "barbell-bench-press");
  assert.equal(result.program.templates[0].exercises[0].plannedSets, 4);
  assert.equal(result.program.templates[0].exercises[0].movementPattern, "horizontal_press");
  assert.deepEqual(JSON.parse(JSON.stringify(result.program.templates[0].exercises[0].slotMuscleSubgroups)), ["mid_chest"]);
  assert.equal(Object.prototype.hasOwnProperty.call(result.program.templates[0].exercises[0], "exerciseName"), false);
});

test("AI program import validator rejects invalid json and invalid root payload", () => {
  const helpers = getAiProgramImportHelpers();

  assert.deepEqual(JSON.parse(JSON.stringify(helpers.validateAiProgramImportJson("{bad-json"))), {
    ok: false,
    reason: "invalid_json",
    message: "Не удалось прочитать JSON AI-программы."
  });
  assert.equal(helpers.validateAiProgramImportPayload(null).reason, "invalid_payload");
});

test("AI program import validator rejects wrong type and unsupported schemaVersion", () => {
  const helpers = getAiProgramImportHelpers();

  assert.equal(
    helpers.validateAiProgramImportPayload(
      createValidAiProgramImportPayload({
        root: { type: "hypertrophy-cycle-ai-analysis" }
      })
    ).reason,
    "invalid_type"
  );
  assert.equal(
    helpers.validateAiProgramImportPayload(
      createValidAiProgramImportPayload({
        root: { schemaVersion: 2 }
      })
    ).reason,
    "unsupported_schema_version"
  );
});

test("AI program import validator rejects missing required program template and slot fields", () => {
  const helpers = getAiProgramImportHelpers();

  assert.equal(
    helpers.validateAiProgramImportPayload(
      createValidAiProgramImportPayload({
        program: { name: "" }
      })
    ).reason,
    "missing_program_name"
  );
  assert.equal(
    helpers.validateAiProgramImportPayload(
      createValidAiProgramImportPayload({
        templates: [{ name: "", slots: [{ selectedExerciseId: "barbell-bench-press", plannedSets: 4 }] }]
      })
    ).reason,
    "missing_template_name"
  );
  assert.equal(
    helpers.validateAiProgramImportPayload(
      createValidAiProgramImportPayload({
        templates: [{ name: "Без слотов" }]
      })
    ).reason,
    "missing_slots"
  );
});

test("AI program import validator rejects unknown selectedExerciseId invalid plannedSets and duplicate slots", () => {
  const helpers = getAiProgramImportHelpers();

  assert.equal(
    helpers.validateAiProgramImportPayload(
      createValidAiProgramImportPayload({
        templates: [{ name: "Unknown", slots: [{ selectedExerciseId: "missing-exercise", plannedSets: 4 }] }]
      })
    ).reason,
    "unknown_selected_exercise_id"
  );
  assert.equal(
    helpers.validateAiProgramImportPayload(
      createValidAiProgramImportPayload({
        templates: [{ name: "Bad sets", slots: [{ selectedExerciseId: "barbell-bench-press", plannedSets: "4" }] }]
      })
    ).reason,
    "invalid_planned_sets"
  );
  assert.equal(
    helpers.validateAiProgramImportPayload(
      createValidAiProgramImportPayload({
        templates: [
          {
            name: "Duplicate",
            slots: [
              { selectedExerciseId: "barbell-bench-press", plannedSets: 4 },
              { selectedExerciseId: "barbell-bench-press", plannedSets: 3 }
            ]
          }
        ]
      })
    ).reason,
    "duplicate_selected_exercise"
  );
});

test("AI program import validator rejects attempts to create exercises", () => {
  const helpers = getAiProgramImportHelpers();
  const result = helpers.validateAiProgramImportPayload(
    createValidAiProgramImportPayload({
      templates: [
        {
          name: "New exercise",
          slots: [
            {
              selectedExerciseId: "barbell-bench-press",
              plannedSets: 4,
              exerciseName: "Новое упражнение от AI"
            }
          ]
        }
      ]
    })
  );

  assert.equal(result.ok, false);
  assert.equal(result.reason, "new_exercise_not_allowed");
});

test("AI program import runtime ids avoid built-in and existing user program conflicts", () => {
  const helpers = getAiProgramImportHelpers();
  const existingProgram = createStoredUserTrainingProgram("hypertrophy-default-program");
  const result = helpers.validateAiProgramImportPayload(createValidAiProgramImportPayload(), {
    idSeed: "hypertrophy-default",
    existingPrograms: [existingProgram]
  });

  assert.equal(result.ok, true);
  assert.equal(result.program.id, "hypertrophy-default-program-2");
  assert.equal(result.program.id === "hypertrophy-default", false);
  assert.equal(result.program.id === "hypertrophy-program-2", false);
  assert.equal(result.program.templates[0].id === "chest-back-biceps", false);
  assert.equal(result.program.templates[0].id === existingProgram.templates[0].id, false);
});

test("project exposes a read-only dist check command that passes on synchronized files", () => {
  const packageJson = JSON.parse(read("package.json"));
  const checkDistSource = read("scripts/check-dist.js");
  const messages = [];
  const originalConsoleLog = console.log;
  const originalConsoleError = console.error;

  console.log = (...args) => {
    messages.push(args.join(" "));
  };
  console.error = (...args) => {
    messages.push(args.join(" "));
  };

  try {
    assert.equal(packageJson.scripts["check:dist"], "node scripts/check-dist.js");
    assert.equal(runDistCheck(), true);
  } finally {
    console.log = originalConsoleLog;
    console.error = originalConsoleError;
  }

  assert.match(checkDistSource, /process\.exit\(runDistCheck\(\) \? 0 : 1\)/);
  assert.doesNotMatch(checkDistSource, /fs\.rmSync|fs\.mkdirSync|fs\.copyFileSync|fs\.writeFileSync|fs\.appendFileSync/u);
  assert.ok(messages.some((message) => /Dist check passed/i.test(message)));
});

test("read-only dist check reports missing mismatched and extra dist files", () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "dist-check-root-"));
  const tempDist = path.join(tempRoot, "dist");
  fs.mkdirSync(tempDist, { recursive: true });

  const copiedFiles = ["index.html", "alpha.js", "beta.js"];
  fs.writeFileSync(
    path.join(tempRoot, "index.html"),
    '<script src="alpha.js" defer></script>\n<script src="beta.js" defer></script>\n',
    "utf8"
  );
  fs.writeFileSync(path.join(tempRoot, "alpha.js"), 'console.log("alpha-source");\n', "utf8");
  fs.writeFileSync(path.join(tempRoot, "beta.js"), 'console.log("beta-source");\n', "utf8");

  fs.writeFileSync(
    path.join(tempDist, "index.html"),
    '<script src="beta.js" defer></script>\n<script src="alpha.js" defer></script>\n',
    "utf8"
  );
  fs.writeFileSync(path.join(tempDist, "alpha.js"), 'console.log("alpha-dist");\n', "utf8");
  fs.writeFileSync(path.join(tempDist, "stale.js"), 'console.log("stale");\n', "utf8");

  const issues = getDistCheckIssues({
    rootDir: tempRoot,
    distDir: tempDist,
    copiedFiles
  });

  assert.ok(issues.some((issue) => issue.includes("Отсутствует файл в dist: beta.js")));
  assert.ok(issues.some((issue) => issue.includes("Не совпадает содержимое: alpha.js")));
  assert.ok(issues.some((issue) => issue.includes("Не совпадает runtime script order")));
  assert.ok(issues.some((issue) => issue.includes("Найдены лишние JS-файлы в dist: stale.js")));
});

test("AI export helpers live in dedicated runtime file while handler stays in app", () => {
  const aiExportJs = read("ai-export.js");
  const appJs = read("app.js");

  assert.match(aiExportJs, /function createAiAnalysisExportFileName/);
  assert.match(aiExportJs, /function createAiCycleAnalysisExportPayload/);
  assert.doesNotMatch(appJs, /function createAiCycleAnalysisExportPayload/);
  assert.match(appJs, /function exportAiCycleAnalysisData/);
});

test("dev demo state helpers live in dedicated runtime file while side-effect handlers stay in app", () => {
  const devDemoJs = read("dev-demo.js");
  const appJs = read("app.js");

  assert.match(devDemoJs, /function createDevDemoState/);
  assert.match(devDemoJs, /function createDevDemoCompletedWorkout/);
  assert.doesNotMatch(appJs, /function createDevDemoState/);
  assert.match(appJs, /function loadDevDemoCycle/);
  assert.match(appJs, /function restoreDevDemoBackup/);
  assert.match(appJs, /function saveDevDemoBackup/);
});

test("progress analytics helpers live in dedicated runtime file while render and mutation stay in app", () => {
  const progressAnalyticsJs = read("progress-analytics.js");
  const appJs = read("app.js");

  assert.match(progressAnalyticsJs, /const PROGRESS_MUSCLE_GROUPS = \[/);
  assert.match(progressAnalyticsJs, /function getValidCompletedWorkoutDate/);
  assert.match(progressAnalyticsJs, /function calculateProgressStrengthMetricSummary/);
  assert.match(progressAnalyticsJs, /function getCompletedWorkoutMuscleBlocks/);
  assert.doesNotMatch(appJs, /const PROGRESS_MUSCLE_GROUPS = \[/);
  assert.doesNotMatch(appJs, /function getValidCompletedWorkoutDate/);
  assert.doesNotMatch(appJs, /function calculateProgressStrengthMetricSummary/);
  assert.doesNotMatch(appJs, /function getCompletedWorkoutMuscleBlocks/);
  assert.match(appJs, /function calculateProgressOverview/);
  assert.match(appJs, /function calculateProgressTenDayMuscles/);
  assert.match(appJs, /function renderProgress/);
  assert.match(appJs, /function renderHistory/);
  assert.match(appJs, /function deleteCompletedWorkoutById/);
  assert.match(appJs, /function resetProgressStrengthMetricQuickDetailState/);
});

test("progress analytics extraction preserves pure helper invariants", () => {
  const context = {};
  const source = `
    function getStringValue(value, fallback) {
      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
      return fallback;
    }

    function normalizePlannedSetsValue(value) {
      if (Number.isInteger(value) && value > 0) {
        return value;
      }
      return null;
    }

    function getProgressStrengthExerciseKey(templateId, exercise) {
      const normalizedTemplateId = getStringValue(templateId, "");
      const normalizedSlotId = getStringValue(exercise && exercise.slotId, "");
      const normalizedSelectedExerciseId = getStringValue(exercise && exercise.selectedExerciseId, "");
      const normalizedOrderIndex = Number.isInteger(exercise && exercise.orderIndex) ? exercise.orderIndex : 0;
      return [normalizedTemplateId, normalizedSlotId, normalizedSelectedExerciseId, String(normalizedOrderIndex)].join("::");
    }

    ${progressAnalyticsSource}

    ({
      progressWindowDays: PROGRESS_WINDOW_DAYS,
      muscleAttentionDays: PROGRESS_MUSCLE_ATTENTION_DAYS,
      muscleGroups: PROGRESS_MUSCLE_GROUPS,
      strengthCategoryOrder: STRENGTH_PROGRESS_CATEGORY_ORDER,
      strengthDisplayOrder: STRENGTH_PROGRESS_SUMMARY_DISPLAY_ORDER,
      getValidCompletedWorkoutDate,
      getCalendarDayStart,
      getCalendarDayDiff,
      isDateInsideProgressWindow,
      formatProgressLastText,
      getDayWord,
      getTouchCounterText,
      normalizeProgressMonitorView,
      getProgressStrengthMetricDefinitions,
      getProgressMonitorStrengthMetricDefinitions,
      getProgressStrengthMetricDefinition,
      calculateProgressStrengthMetricSummary,
      getProgressStrengthMetricExercises,
      getCompletedWorkoutExerciseTotal,
      getCompletedWorkoutRecordedExerciseCount,
      getCompletedWorkoutRecordedSetCount,
      getCompletedWorkoutPlannedSetCount,
      getCompletedWorkoutMuscleBlocks
    })
  `;
  const helpers = vm.runInNewContext(source, context);
  const cloneVmValue = (value) => JSON.parse(JSON.stringify(value));
  const now = helpers.getValidCompletedWorkoutDate("2026-06-08T12:00:00.000Z");
  const strengthProgress = {
    items: [
      {
        templateId: "template-a",
        templateName: "Template A",
        exercises: [
          {
            slotId: "slot-1",
            selectedExerciseId: "bench",
            orderIndex: 0,
            exerciseName: "Bench",
            categoryId: "weight_up",
            hasNoNewProgress: false
          },
          {
            slotId: "slot-2",
            selectedExerciseId: "row",
            orderIndex: 1,
            exerciseName: "Row",
            categoryId: "reps_up",
            hasNoNewProgress: true
          }
        ]
      },
      {
        templateId: "template-b",
        templateName: "Template B",
        exercises: [
          {
            slotId: "slot-3",
            selectedExerciseId: "press",
            orderIndex: 0,
            exerciseName: "Press",
            categoryId: "failed_weight_attempt",
            hasNoNewProgress: false
          }
        ]
      }
    ]
  };
  const workout = {
    exercises: [
      {
        exerciseName: "Bench",
        targetMuscleLabel: "Грудь",
        plannedSets: 4,
        sets: [{ setNumber: 1 }, { setNumber: 2 }]
      },
      {
        exerciseName: "Fly",
        targetMuscleLabel: "Грудь",
        plannedSets: 3,
        sets: []
      },
      {
        exerciseName: "Row",
        targetMuscleLabel: "Спина",
        plannedSets: 4,
        sets: [{ setNumber: 1 }]
      }
    ]
  };

  assert.equal(helpers.progressWindowDays, 10);
  assert.equal(helpers.muscleAttentionDays, 9);
  assert.deepEqual(cloneVmValue(helpers.muscleGroups.map((muscle) => muscle.key)), [
    "chest",
    "back",
    "shoulders",
    "legs",
    "biceps",
    "triceps"
  ]);
  assert.deepEqual(cloneVmValue(helpers.strengthCategoryOrder), [
    "insufficient_data",
    "failed_weight_attempt",
    "weight_up",
    "reps_up",
    "no_clear_progress"
  ]);
  assert.deepEqual(cloneVmValue(helpers.strengthDisplayOrder), [
    "weight_up",
    "reps_up",
    "failed_weight_attempt",
    "no_clear_progress",
    "insufficient_data"
  ]);
  assert.equal(helpers.getValidCompletedWorkoutDate("2026-06-08T10:00:00.000Z").toISOString(), "2026-06-08T10:00:00.000Z");
  assert.equal(helpers.getValidCompletedWorkoutDate("bad-date"), null);
  assert.equal(helpers.getCalendarDayDiff(now, helpers.getValidCompletedWorkoutDate("2026-06-07T10:00:00.000Z")), 1);
  assert.equal(helpers.isDateInsideProgressWindow(helpers.getValidCompletedWorkoutDate("2026-05-30T10:00:00.000Z"), now), true);
  assert.equal(helpers.isDateInsideProgressWindow(helpers.getValidCompletedWorkoutDate("2026-05-29T10:00:00.000Z"), now), false);
  assert.equal(helpers.formatProgressLastText("2026-06-08T08:00:00.000Z", now), "сегодня");
  assert.equal(helpers.formatProgressLastText("2026-06-07T08:00:00.000Z", now), "1 день назад");
  assert.equal(helpers.formatProgressLastText("2026-06-05T08:00:00.000Z", now), "3 дня назад");
  assert.equal(helpers.getDayWord(11), "дней");
  assert.equal(helpers.getTouchCounterText(1), "1 касание");
  assert.equal(helpers.getTouchCounterText(2), "2 касания");
  assert.equal(helpers.getTouchCounterText(5), "5 касаний");
  assert.equal(helpers.normalizeProgressMonitorView("block"), "block");
  assert.equal(helpers.normalizeProgressMonitorView("unknown"), "cycle");

  const summary = helpers.calculateProgressStrengthMetricSummary(strengthProgress);
  assert.equal(summary.totalExercises, 3);
  assert.equal(summary.progressCount, 2);
  assert.equal(summary.weightUpCount, 1);
  assert.equal(summary.repsUpCount, 1);
  assert.equal(summary.metrics.find((metric) => metric.id === "no_new_progress").count, 1);
  assert.deepEqual(
    cloneVmValue(
      helpers.getProgressMonitorStrengthMetricDefinitions(summary).map((definition) => definition.id)
    ),
    ["weight_up", "reps_up", "no_clear_progress", "no_new_progress", "failed_weight_attempt"]
  );
  assert.equal(helpers.getProgressStrengthMetricDefinition("missing").id, "all_progress");
  assert.deepEqual(
    cloneVmValue(helpers.getProgressStrengthMetricExercises(summary, "weight_up").map((exercise) => exercise.exerciseName)),
    ["Bench"]
  );
  assert.equal(helpers.calculateProgressStrengthMetricSummary(strengthProgress, { allowedTemplateIds: ["template-a"] }).totalExercises, 2);

  assert.equal(helpers.getCompletedWorkoutExerciseTotal(workout), 3);
  assert.equal(helpers.getCompletedWorkoutRecordedExerciseCount(workout), 2);
  assert.equal(helpers.getCompletedWorkoutRecordedSetCount(workout), 3);
  assert.equal(helpers.getCompletedWorkoutPlannedSetCount(workout), 11);
  assert.deepEqual(
    cloneVmValue(
      helpers.getCompletedWorkoutMuscleBlocks(workout).map((block) => ({
        label: block.label,
        completedExerciseCount: block.completedExerciseCount,
        totalExerciseCount: block.totalExerciseCount,
        recordedSetCount: block.recordedSetCount,
        plannedSetCount: block.plannedSetCount
      }))
    ),
    [
      {
        label: "Грудь",
        completedExerciseCount: 1,
        totalExerciseCount: 2,
        recordedSetCount: 2,
        plannedSetCount: 7
      },
      {
        label: "Спина",
        completedExerciseCount: 1,
        totalExerciseCount: 1,
        recordedSetCount: 1,
        plannedSetCount: 4
      }
    ]
  );
});

test("history helpers live in dedicated runtime file while render delete and dom state stay in app", () => {
  const historyUtilsJs = read("history-utils.js");
  const appJs = read("app.js");

  assert.match(historyUtilsJs, /function getHistoryFilterOptions/);
  assert.match(historyUtilsJs, /function getFilteredCompletedWorkouts/);
  assert.match(historyUtilsJs, /function getVisibleHistoryState/);
  assert.match(historyUtilsJs, /function getHistoryWorkoutSummary/);
  assert.doesNotMatch(appJs, /function getHistoryFilterOptions/);
  assert.doesNotMatch(appJs, /function getFilteredCompletedWorkouts/);
  assert.doesNotMatch(appJs, /function getHistoryWorkoutSummary/);
  assert.match(appJs, /function renderHistory/);
  assert.match(appJs, /function syncHistoryWorkoutDomState/);
  assert.match(appJs, /function toggleHistoryWorkoutDetails/);
  assert.match(appJs, /function deleteCompletedWorkoutById/);
});

test("workout state helpers live in dedicated runtime file while mutation render replacement and completion stay in app", () => {
  const workoutStateUtilsJs = read("workout-state-utils.js");
  const appJs = read("app.js");

  assert.match(workoutStateUtilsJs, /function getWorkoutExerciseDisplayData/);
  assert.match(workoutStateUtilsJs, /function calculateWorkoutSummaryV2/);
  assert.match(workoutStateUtilsJs, /function formatSetProfile/);
  assert.match(workoutStateUtilsJs, /function getSetById/);
  assert.doesNotMatch(appJs, /function getWorkoutExerciseDisplayData/);
  assert.doesNotMatch(appJs, /function calculateWorkoutSummaryV2/);
  assert.doesNotMatch(appJs, /function formatSetProfile/);
  assert.doesNotMatch(appJs, /function getSetById/);
  assert.match(appJs, /function renderWorkoutSummaryV2/);
  assert.match(appJs, /function completeWorkout/);
  assert.match(appJs, /function replaceWorkoutExerciseById/);
  assert.match(appJs, /function saveWorkoutState/);
});

test("reference analytics helpers live in dedicated runtime file while render and mutation stay in app", () => {
  const referenceAnalyticsJs = read("reference-analytics.js");
  const appJs = read("app.js");

  assert.match(referenceAnalyticsJs, /function analyzeSetProfile/);
  assert.match(referenceAnalyticsJs, /function createExerciseReferenceContext/);
  assert.match(referenceAnalyticsJs, /function getExerciseReferenceAnalytics/);
  assert.doesNotMatch(appJs, /function analyzeSetProfile/);
  assert.doesNotMatch(appJs, /function createExerciseReferenceContext/);
  assert.doesNotMatch(appJs, /function getExerciseReferenceAnalytics/);
  assert.match(appJs, /function getExerciseReferenceState/);
  assert.match(appJs, /function renderExerciseReferenceHtml/);
  assert.match(appJs, /function completeWorkout/);
  assert.match(appJs, /function replaceWorkoutExerciseById/);
});

test("active cycle analytics helpers live in dedicated runtime file while mutation render and storage stay in app", () => {
  const activeCycleAnalyticsJs = read("active-cycle-analytics.js");
  const appJs = read("app.js");

  assert.match(activeCycleAnalyticsJs, /function getActiveCycleTemplateOrder/);
  assert.match(activeCycleAnalyticsJs, /function getActiveCyclePlannedSlots/);
  assert.match(activeCycleAnalyticsJs, /function getActiveCycleProgress/);
  assert.match(activeCycleAnalyticsJs, /function getProgressCycleSummary/);
  assert.doesNotMatch(appJs, /function getActiveCycleTemplateOrder\(/);
  assert.doesNotMatch(appJs, /function getActiveCyclePlannedSlots\(/);
  assert.doesNotMatch(appJs, /function getActiveCycleProgress\(/);
  assert.doesNotMatch(appJs, /function getProgressCycleSummary\(/);
  assert.match(appJs, /function getActiveCycleWorkoutCreditDecision/);
  assert.match(appJs, /function startActiveCycle/);
  assert.match(appJs, /function saveActiveCycle/);
  assert.match(appJs, /function renderProgress/);
});

test("history utils preserve filter sort paging and summary invariants", () => {
  const context = {};
  const source = `
    var completedWorkouts = [
      {
        id: "w1",
        templateId: "template-a",
        templateName: "Грудь",
        completedAt: "2026-06-06T10:00:00.000Z",
        exercises: [
          { exerciseName: "Bench", targetMuscleLabel: "Грудь", plannedSets: 4, sets: [{ reps: 10, weight: 40 }, { reps: 9, weight: 40 }] },
          { exerciseName: "Fly", targetMuscleLabel: "Грудь", plannedSets: 3, sets: [] }
        ]
      },
      {
        id: "w2",
        templateId: "template-b",
        templateName: "Спина",
        completedAt: "2026-06-08T10:00:00.000Z",
        exercises: [
          { exerciseName: "Row", targetMuscleLabel: "Спина", plannedSets: 4, sets: [{ reps: 12, weight: 50 }] }
        ]
      },
      {
        id: "w3",
        templateId: "template-a",
        templateName: "Грудь",
        completedAt: "2026-06-07T10:00:00.000Z",
        exercises: [
          { exerciseName: "Incline", targetMuscleLabel: "Грудь", plannedSets: 4, sets: [{ reps: 8, weight: 42 }] }
        ]
      }
    ];
    var activeHistoryFilterId = "all";
    var visibleHistoryCount = 2;

    function getStringValue(value, fallback) {
      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
      return fallback;
    }

    function normalizePlannedSetsValue(value) {
      if (Number.isInteger(value) && value > 0) {
        return value;
      }
      return null;
    }

    function getProgressStrengthExerciseKey() {
      return "";
    }

    function toNumber(value) {
      const normalized = Number(value);
      return Number.isFinite(normalized) ? normalized : null;
    }

    function formatWeight(value) {
      return String(Number(value));
    }

    function getRepCounterText(count) {
      return count === 1 ? "1 повтор" : count + " повторов";
    }

    function formatCompletedWorkoutShortDate(value) {
      return "DATE(" + String(value) + ")";
    }

    function getTrainingProgramTemplates() {
      return [
        { id: "template-a", name: "Грудь" },
        { id: "template-b", name: "Спина" }
      ];
    }

    ${progressAnalyticsSource}
    ${historyUtilsSource}

    ({
      setCompletedWorkoutsForTest(value) {
        completedWorkouts = value;
      },
      setActiveHistoryFilterIdForTest(value) {
        activeHistoryFilterId = value;
      },
      setVisibleHistoryCountForTest(value) {
        visibleHistoryCount = value;
      },
      getHistoryFilterOptions,
      normalizeHistoryFilterId,
      getSortedCompletedWorkouts,
      getFilteredCompletedWorkouts,
      getVisibleHistoryState,
      getHistoryEmptyStateMessage,
      getHistorySetText,
      getHistoryMuscleBlockSummaryText,
      getHistoryWorkoutSummary
    })
  `;
  const helpers = vm.runInNewContext(source, context);
  const cloneVmValue = (value) => JSON.parse(JSON.stringify(value));

  assert.deepEqual(
    cloneVmValue(helpers.getHistoryFilterOptions()),
    [
      { id: "all", label: "Все" },
      { id: "template-a", label: "Грудь" },
      { id: "template-b", label: "Спина" }
    ]
  );
  assert.equal(helpers.normalizeHistoryFilterId("template-a"), "template-a");
  assert.equal(helpers.normalizeHistoryFilterId("missing"), "all");
  assert.deepEqual(cloneVmValue(helpers.getSortedCompletedWorkouts().map((workout) => workout.id)), ["w2", "w3", "w1"]);

  helpers.setActiveHistoryFilterIdForTest("template-a");
  assert.deepEqual(cloneVmValue(helpers.getFilteredCompletedWorkouts().map((workout) => workout.id)), ["w3", "w1"]);
  helpers.setVisibleHistoryCountForTest(1);
  assert.deepEqual(cloneVmValue(helpers.getVisibleHistoryState()), {
    filteredWorkouts: [
      {
        id: "w3",
        templateId: "template-a",
        templateName: "Грудь",
        completedAt: "2026-06-07T10:00:00.000Z",
        exercises: [
          {
            exerciseName: "Incline",
            targetMuscleLabel: "Грудь",
            plannedSets: 4,
            sets: [{ reps: 8, weight: 42 }]
          }
        ]
      },
      {
        id: "w1",
        templateId: "template-a",
        templateName: "Грудь",
        completedAt: "2026-06-06T10:00:00.000Z",
        exercises: [
          {
            exerciseName: "Bench",
            targetMuscleLabel: "Грудь",
            plannedSets: 4,
            sets: [{ reps: 10, weight: 40 }, { reps: 9, weight: 40 }]
          },
          {
            exerciseName: "Fly",
            targetMuscleLabel: "Грудь",
            plannedSets: 3,
            sets: []
          }
        ]
      }
    ],
    visibleWorkouts: [
      {
        id: "w3",
        templateId: "template-a",
        templateName: "Грудь",
        completedAt: "2026-06-07T10:00:00.000Z",
        exercises: [
          {
            exerciseName: "Incline",
            targetMuscleLabel: "Грудь",
            plannedSets: 4,
            sets: [{ reps: 8, weight: 42 }]
          }
        ]
      }
    ],
    hasMore: true
  });
  assert.equal(helpers.getHistoryEmptyStateMessage([]), "По выбранному типу тренировки пока нет завершённых записей.");
  helpers.setCompletedWorkoutsForTest([]);
  assert.equal(
    helpers.getHistoryEmptyStateMessage([]),
    "История тренировок пока пустая. Завершите первую тренировку, чтобы увидеть её здесь."
  );

  helpers.setCompletedWorkoutsForTest([
    {
      id: "w1",
      templateId: "template-a",
      templateName: "Грудь",
      completedAt: "2026-06-06T10:00:00.000Z",
      exercises: [
        { exerciseName: "Bench", targetMuscleLabel: "Грудь", plannedSets: 4, sets: [{ reps: 10, weight: 40 }, { reps: 9, weight: 40 }] },
        { exerciseName: "Fly", targetMuscleLabel: "Грудь", plannedSets: 3, sets: [] }
      ]
    }
  ]);
  assert.equal(helpers.getHistorySetText({ reps: 10, weight: 40 }), "40 кг × 10");
  assert.equal(
    helpers.getHistoryMuscleBlockSummaryText({
      label: "Грудь",
      completedExerciseCount: 1,
      totalExerciseCount: 2,
      recordedSetCount: 2,
      plannedSetCount: 7
    }),
    "Грудь · упражнения 1/2 · подходы 2/7"
  );
  assert.deepEqual(
    cloneVmValue(
      helpers.getHistoryWorkoutSummary({
        id: "w1",
        templateId: "template-a",
        templateName: "Грудь",
        completedAt: "2026-06-06T10:00:00.000Z",
        exercises: [
          { exerciseName: "Bench", targetMuscleLabel: "Грудь", plannedSets: 4, sets: [{ reps: 10, weight: 40 }, { reps: 9, weight: 40 }] },
          { exerciseName: "Fly", targetMuscleLabel: "Грудь", plannedSets: 3, sets: [] }
        ]
      })
    ),
    {
      exerciseCount: 2,
      completedExerciseCount: 1,
      recordedSetCount: 2,
      plannedSetCount: 7,
      muscleBlocks: [
        {
          label: "Грудь",
          exercises: [
            {
              name: "Bench",
              isCompleted: true,
              sets: [{ reps: 10, weight: 40 }, { reps: 9, weight: 40 }]
            },
            {
              name: "Fly",
              isCompleted: false,
              sets: []
            }
          ],
          completedExerciseCount: 1,
          totalExerciseCount: 2,
          recordedSetCount: 2,
          plannedSetCount: 7
        }
      ],
      orderedExercises: [
        { exerciseName: "Bench", targetMuscleLabel: "Грудь", plannedSets: 4, sets: [{ reps: 10, weight: 40 }, { reps: 9, weight: 40 }] },
        { exerciseName: "Fly", targetMuscleLabel: "Грудь", plannedSets: 3, sets: [] }
      ],
      titleText: "DATE(2026-06-06T10:00:00.000Z) · Грудь",
      cardMetaText: "Упражнения 1/2 · Подходы 2/7"
    }
  );
});

test("workout state utils preserve display summary and set helper invariants", () => {
  const context = {};
  const source = `
    function getStringValue(value, fallback) {
      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
      return fallback;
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

    function toNormalizedStringArray(values) {
      if (!Array.isArray(values)) {
        return [];
      }
      return values
        .map((value) => (typeof value === "string" ? value.trim() : ""))
        .filter(Boolean);
    }

    function toNumber(value) {
      if (typeof value === "number" && Number.isFinite(value)) {
        return value;
      }
      if (typeof value === "string" && value.trim()) {
        const normalized = Number(value.replace(",", "."));
        return Number.isFinite(normalized) ? normalized : null;
      }
      return null;
    }

    function formatWeight(value) {
      const normalized = toNumber(value);
      if (normalized === null) {
        return "0";
      }
      return Number.isInteger(normalized) ? String(normalized) : String(normalized).replace(/\\.0+$/, "");
    }

    const library = {
      bench: {
        id: "bench",
        name: "Жим лёжа",
        targetMuscle: "chest",
        targetMuscleLabel: "Грудь",
        typeAccent: "База / акцент",
        repRange: "8-12",
        rest: "120 секунд",
        hint: "Контроль лопаток."
      }
    };

    function getLibraryExerciseById(libraryExerciseId) {
      return library[libraryExerciseId] || null;
    }

    function getLibraryTypeAccentLabel(exercise) {
      return getStringValue(exercise && exercise.typeAccent, "База / акцент");
    }

    ${workoutStateUtilsSource}

    ({
      getSetCounterText,
      getPlannedSetsText,
      getRepCounterText,
      getWorkoutPlanText,
      getWorkoutExerciseSelectedId,
      getWorkoutExerciseLibrarySource,
      getWorkoutExerciseDisplayData,
      getSetProfileItemText,
      getReferencePlannedSets,
      formatSetProfile,
      getExerciseReferenceRepRange,
      getRepRangeBounds,
      calculateWorkoutSummary,
      calculateWorkoutSummaryV2,
      getWorkoutWarnings,
      getWorkoutWarningsV2,
      getSetById
    })
  `;
  const helpers = vm.runInNewContext(source, context);
  const cloneVmValue = (value) => JSON.parse(JSON.stringify(value));
  const workout = {
    exercises: [
      {
        id: "e1",
        selectedExerciseId: "bench",
        plannedSets: 4,
        sets: [
          { id: "s1", setNumber: 1, weight: 40, reps: 10 },
          { id: "s2", setNumber: 2, weight: 40, reps: 9 }
        ]
      },
      {
        id: "e2",
        fallbackName: "Разводка",
        fallbackTargetMuscle: "chest",
        fallbackTargetMuscleLabel: "Грудь",
        fallbackRepRange: "12-15",
        fallbackRest: "90 секунд",
        fallbackHint: "Медленный негатив.",
        slotMuscleSubgroups: ["upper-chest"],
        movementPattern: "fly",
        plannedSets: 3,
        sets: [{ id: "s3", setNumber: 1, weight: 12, reps: 15 }]
      }
    ]
  };

  assert.equal(helpers.getSetCounterText(1), "1 подход");
  assert.equal(helpers.getSetCounterText(2), "2 подхода");
  assert.equal(helpers.getSetCounterText(5), "5 подходов");
  assert.equal(helpers.getPlannedSetsText(4), "4 подхода");
  assert.equal(helpers.getRepCounterText(1), "1 повтор");
  assert.equal(helpers.getRepCounterText(5), "5 повторов");
  assert.equal(helpers.getWorkoutPlanText(workout), "План: 7 подходов");
  assert.equal(helpers.getWorkoutExerciseSelectedId(workout.exercises[0]), "bench");
  assert.equal(cloneVmValue(helpers.getWorkoutExerciseLibrarySource(workout.exercises[0])).name, "Жим лёжа");
  assert.equal(helpers.getWorkoutExerciseDisplayData(workout.exercises[0]).targetMuscleLabel, "Грудь");
  assert.equal(helpers.getWorkoutExerciseDisplayData(workout.exercises[1]).name, "Разводка");
  assert.equal(helpers.getSetProfileItemText({ reps: 10, weight: 40 }), "40×10");
  assert.equal(helpers.getReferencePlannedSets({ plannedSets: 5, sets: [{}, {}] }, { plannedSets: 3 }), 5);
  assert.equal(helpers.getReferencePlannedSets({ sets: [{}, {}] }, { plannedSets: 3 }), 3);
  assert.equal(helpers.formatSetProfile(workout.exercises[0].sets, 3), "40×10 / 40×9 · 2 из 3");
  assert.equal(helpers.getExerciseReferenceRepRange(workout.exercises[0]), "8-12");
  assert.deepEqual(cloneVmValue(helpers.getRepRangeBounds("12-15")), { minReps: 12, maxReps: 15, allowedSoftFloor: 11 });

  const summary = helpers.calculateWorkoutSummaryV2(workout);
  assert.deepEqual(cloneVmValue(summary), {
    plannedSetsTotal: 7,
    recordedSetsTotal: 3,
    remainingSets: 4,
    directSetsByMuscle: {
      chest: {
        key: "chest",
        label: "Грудь",
        directSets: 3,
        plannedSets: 7
      }
    }
  });
  assert.deepEqual(cloneVmValue(helpers.calculateWorkoutSummary(workout)), cloneVmValue(summary));
  assert.deepEqual(cloneVmValue(helpers.getWorkoutWarnings(summary)), []);
  assert.deepEqual(cloneVmValue(helpers.getWorkoutWarningsV2(summary)), []);
  assert.equal(helpers.getSetById(workout.exercises[0], "s2").setNumber, 2);
});

test("reference analytics preserve set profile and cycle-reference invariants", () => {
  const context = {};
  const source = `
    var activeWorkoutTemplateId = "template-a";
    var workoutState = {
      id: "template-a",
      name: "Грудь",
      exercises: []
    };
    var activeCycle = {
      id: "cycle-1",
      name: "Цикл 1"
    };
    var completedWorkouts = [
      {
        id: "w1",
        cycleId: "cycle-1",
        templateId: "template-a",
        templateName: "Грудь",
        completedAt: "2026-06-01T10:00:00.000Z",
        exercises: [
          {
            templateId: "template-a",
            slotId: "slot-bench",
            selectedExerciseId: "bench",
            plannedSets: 3,
            sets: [
              { reps: 10, weight: 40 },
              { reps: 9, weight: 40 },
              { reps: 8, weight: 40 }
            ]
          }
        ]
      },
      {
        id: "w2",
        cycleId: "cycle-1",
        templateId: "template-a",
        templateName: "Грудь",
        completedAt: "2026-06-05T10:00:00.000Z",
        exercises: [
          {
            templateId: "template-a",
            slotId: "slot-bench",
            selectedExerciseId: "bench",
            plannedSets: 3,
            sets: [
              { reps: 12, weight: 42.5 },
              { reps: 10, weight: 42.5 },
              { reps: 9, weight: 42.5 }
            ]
          }
        ]
      },
      {
        id: "w3",
        cycleId: "cycle-2",
        templateId: "template-a",
        templateName: "Грудь",
        completedAt: "2026-06-07T10:00:00.000Z",
        exercises: [
          {
            templateId: "template-a",
            slotId: "slot-bench",
            selectedExerciseId: "bench",
            plannedSets: 3,
            sets: [{ reps: 15, weight: 30 }]
          }
        ]
      }
    ];

    function getStringValue(value, fallback) {
      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
      return fallback;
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

    function toNormalizedStringArray(values) {
      if (!Array.isArray(values)) {
        return [];
      }
      return values
        .map((value) => (typeof value === "string" ? value.trim() : ""))
        .filter(Boolean);
    }

    function toNumber(value) {
      if (typeof value === "number" && Number.isFinite(value)) {
        return value;
      }
      if (typeof value === "string" && value.trim()) {
        const normalized = Number(value.replace(",", "."));
        return Number.isFinite(normalized) ? normalized : null;
      }
      return null;
    }

    function formatWeight(value) {
      const normalized = toNumber(value);
      if (normalized === null) {
        return "0";
      }
      return Number.isInteger(normalized) ? String(normalized) : String(normalized).replace(/\\.0+$/, "");
    }

    function getProgressStrengthExerciseKey() {
      return "";
    }

    const library = {
      bench: {
        id: "bench",
        name: "Жим лёжа",
        targetMuscle: "chest",
        targetMuscleLabel: "Грудь",
        typeAccent: "База / акцент",
        repRange: "8-12",
        rest: "120 секунд",
        hint: "Контроль лопаток."
      }
    };

    function getLibraryExerciseById(libraryExerciseId) {
      return library[libraryExerciseId] || null;
    }

    function getLibraryTypeAccentLabel(exercise) {
      return getStringValue(exercise && exercise.typeAccent, "База / акцент");
    }

    ${progressAnalyticsSource}
    ${workoutStateUtilsSource}
    ${referenceAnalyticsSource}

    ({
      getSetProfileAnalysisSets,
      hasSharpSetProfileDrop,
      analyzeSetProfile,
      isReadyForSmallWeightStep,
      getReferenceTaskText,
      compareWorkingProfileEntries,
      getWorkoutTimestamp,
      createExerciseReferenceContext,
      getExerciseReferenceEntriesForContext,
      getComparableReferenceEntries,
      isFailedReferenceWeightAttempt,
      getExerciseReferenceAnalytics,
      getExerciseReferenceEntries
    })
  `;
  const helpers = vm.runInNewContext(source, context);
  const cloneVmValue = (value) => JSON.parse(JSON.stringify(value));
  const exercise = {
    slotId: "slot-bench",
    slotName: "Жим",
    selectedExerciseId: "bench",
    plannedSets: 3,
    sets: []
  };

  assert.equal(cloneVmValue(helpers.getSetProfileAnalysisSets([{ reps: 12 }, { reps: 10 }, { reps: 8 }, { reps: 7 }], 3)).length, 3);
  assert.equal(helpers.hasSharpSetProfileDrop([12, 11, 6], { minReps: 8, maxReps: 12 }), true);
  assert.deepEqual(cloneVmValue(helpers.analyzeSetProfile([{ reps: 12, weight: 42.5 }, { reps: 10, weight: 42.5 }, { reps: 9, weight: 42.5 }], 3, "8-12")), {
    status: "working",
    bounds: { minReps: 8, maxReps: 12, allowedSoftFloor: 7 },
    anchorWeight: 42.5,
    repSum: 31,
    firstReps: 12,
    workingSetCount: 3,
    belowMinCount: 0,
    hasBelowSoftFloor: false,
    hasSharpDrop: false,
    rangeStatus: "in_range",
    isValidPerformance: true,
    isComparablePerformance: true,
    isWorking: true
  });
  assert.deepEqual(cloneVmValue(helpers.analyzeSetProfile([{ reps: 15, weight: 42.5 }, { reps: 12, weight: 42.5 }, { reps: 11, weight: 42.5 }], 3, "8-12")), {
    status: "light",
    bounds: { minReps: 8, maxReps: 12, allowedSoftFloor: 7 },
    anchorWeight: 42.5,
    repSum: 38,
    firstReps: 15,
    workingSetCount: 3,
    belowMinCount: 0,
    hasBelowSoftFloor: false,
    hasSharpDrop: false,
    rangeStatus: "above_range",
    isValidPerformance: true,
    isComparablePerformance: true,
    isWorking: false
  });
  assert.deepEqual(cloneVmValue(helpers.analyzeSetProfile([{ reps: 8, weight: 70 }, { reps: 7, weight: 70 }, { reps: 7, weight: 70 }], 3, "8-12")), {
    status: "heavy",
    bounds: { minReps: 8, maxReps: 12, allowedSoftFloor: 7 },
    anchorWeight: 70,
    repSum: 22,
    firstReps: 8,
    workingSetCount: 3,
    belowMinCount: 2,
    hasBelowSoftFloor: false,
    hasSharpDrop: false,
    rangeStatus: "below_range",
    isValidPerformance: true,
    isComparablePerformance: true,
    isWorking: false
  });
  assert.equal(helpers.analyzeSetProfile([{ reps: 16, weight: 80 }, { reps: 11, weight: 85 }, { reps: 10, weight: 85 }], 3, "8-12").anchorWeight, 80);

  const createReferenceEntry = (weight, reps, repRange, weights = []) => ({
    analysis: helpers.analyzeSetProfile(
      reps.map((repsValue, index) => ({ reps: repsValue, weight: weights[index] || weight })),
      reps.length,
      repRange
    )
  });
  const isFailedWeightAttempt = (previous, next) => helpers.isFailedReferenceWeightAttempt(next, previous);

  [
    {
      repRange: "8-12",
      baseline: [12, 11, 10],
      softFloor: [12, 10, 7],
      repeatedBelow: [12, 7, 7],
      hardBelow: [12, 10, 6]
    },
    {
      repRange: "10-15",
      baseline: [15, 14, 13],
      softFloor: [15, 12, 9],
      repeatedBelow: [15, 9, 9],
      hardBelow: [15, 12, 8]
    },
    {
      repRange: "15-20",
      baseline: [20, 19, 18],
      softFloor: [20, 17, 14],
      repeatedBelow: [20, 14, 14],
      hardBelow: [20, 17, 13]
    }
  ].forEach(({ repRange, baseline, softFloor, repeatedBelow, hardBelow }) => {
    const previous = createReferenceEntry(40, baseline, repRange);
    assert.equal(isFailedWeightAttempt(previous, createReferenceEntry(45, softFloor, repRange)), false);
    assert.equal(isFailedWeightAttempt(previous, createReferenceEntry(45, repeatedBelow, repRange)), true);
    assert.equal(isFailedWeightAttempt(previous, createReferenceEntry(45, hardBelow, repRange)), true);
  });

  assert.equal(
    isFailedWeightAttempt(
      createReferenceEntry(80, [16, 11, 10, 10], "8-12", [80, 85, 85, 85]),
      createReferenceEntry(90, [15, 10, 9, 9], "8-12", [90, 95, 95, 95])
    ),
    false
  );
  assert.equal(
    isFailedWeightAttempt(
      createReferenceEntry(20, [20, 15, 12], "10-15"),
      createReferenceEntry(22.5, [18, 12, 10], "10-15")
    ),
    false
  );
  assert.equal(
    isFailedWeightAttempt(
      createReferenceEntry(20, [25, 20, 18], "15-20"),
      createReferenceEntry(22.5, [23, 17, 15], "15-20")
    ),
    false
  );
  assert.equal(
    isFailedWeightAttempt(
      createReferenceEntry(40, [14, 12, 10], "8-12"),
      createReferenceEntry(42.5, [14, 8, 7], "8-12")
    ),
    false
  );
  assert.equal(
    isFailedWeightAttempt(
      createReferenceEntry(90, [6, 5, 5], "6-10"),
      createReferenceEntry(92.5, [6, 5, 5], "6-10")
    ),
    false
  );
  assert.equal(
    isFailedWeightAttempt(
      createReferenceEntry(40, [12, 11, 10], "8-12"),
      createReferenceEntry(45, [11, 7, 7], "8-12")
    ),
    true
  );
  assert.equal(
    isFailedWeightAttempt(
      createReferenceEntry(40, [12, 11, 10], "8-12"),
      createReferenceEntry(45, [11, 10, 6], "8-12")
    ),
    true
  );
  assert.equal(
    isFailedWeightAttempt(
      createReferenceEntry(40, [20, 6, 6], "8-12"),
      createReferenceEntry(45, [8, 4, 4], "8-12")
    ),
    true
  );
  assert.equal(
    isFailedWeightAttempt(
      createReferenceEntry(40, [30, 7, 7], "8-12"),
      createReferenceEntry(45, [8, 7, 7], "8-12")
    ),
    true
  );
  assert.equal(helpers.isReadyForSmallWeightStep({ bounds: { minReps: 8, maxReps: 12 }, firstReps: 11, repSum: 30, workingSetCount: 3 }), true);
  assert.equal(helpers.getReferenceTaskText(null, { minReps: 8, maxReps: 12 }), "подбери вес примерно под 10-11 повторов в первом подходе.");

  const referenceContext = cloneVmValue(helpers.createExerciseReferenceContext(exercise, { cycle: { id: "cycle-1", name: "Цикл 1" }, templateId: "template-a", templateName: "Грудь" }));
  assert.deepEqual(referenceContext, {
    cycleId: "cycle-1",
    cycleName: "Цикл 1",
    templateId: "template-a",
    templateName: "Грудь",
    slotId: "slot-bench",
    slotName: "Жим",
    selectedExerciseId: "bench",
    exerciseName: "Жим лёжа",
    plannedSets: 3,
    repRange: "8-12"
  });

  const analytics = helpers.getExerciseReferenceAnalytics(referenceContext, { id: "cycle-1", name: "Цикл 1" });
  assert.equal(analytics.status, "ready");
  assert.equal(analytics.entries.length, 2);
  assert.equal(analytics.previousText, "42.5×12 / 42.5×10 / 42.5×9");
  assert.equal(analytics.bestText, "42.5×12 / 42.5×10 / 42.5×9");
  assert.equal(analytics.startText, "40×10 / 40×9 / 40×8");
  assert.equal(analytics.taskText, "можно попробовать небольшой шаг вверх.");
  assert.deepEqual(cloneVmValue(helpers.getExerciseReferenceEntriesForContext(referenceContext).map((entry) => entry.workout.id)), ["w1", "w2"]);
  assert.deepEqual(cloneVmValue(helpers.getComparableReferenceEntries(analytics.entries).map((entry) => entry.workout.id)), ["w1", "w2"]);
  assert.equal(helpers.getExerciseReferenceEntries(exercise).length, 2);
  assert.equal(helpers.getWorkoutTimestamp({ completedAt: "2026-06-05T10:00:00.000Z" }), new Date("2026-06-05T10:00:00.000Z").getTime());
  assert.equal(helpers.compareWorkingProfileEntries(analytics.entries[0], analytics.entries[1]) > 0, true);
});

test("active cycle analytics preserve 6/7/8 cycle progress planned slots and template order invariants", () => {
  const context = {};
  const source = `
    var activeCycle = null;
    var completedWorkouts = [];

    const ACTIVE_CYCLE_TOTAL_ROTATIONS = 6;
    const ACTIVE_CYCLE_WORKOUTS_PER_ROTATION = 4;
    const ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS = 24;

    function getStringValue(value, fallback) {
      if (typeof value === "string" && value.trim()) {
        return value.trim();
      }
      return fallback;
    }

    function normalizeActiveCycleRotationCount(value) {
      return value === 7 || value === 8 ? value : 6;
    }

    function getNormalizedActiveCycleTemplateSnapshot(cycle) {
      return cycle && Array.isArray(cycle.templateSnapshot) ? cycle.templateSnapshot : [];
    }

    ${activeCycleAnalyticsSource}

    ({
      getCompletedWorkoutCountForCycle,
      getCompletedWorkoutCountForCycleTemplate,
      getActiveCycleExpectedTemplateCount,
      getActiveCycleTemplateOrder,
      getActiveCyclePlannedSlots,
      getSortedCompletedCycleWorkouts,
      getActiveCycleSlotAssignmentState,
      getActiveCycleTemplateProgressItems,
      getCompletedWorkoutCreditCountForCycleTemplate,
      getActiveCycleProgress,
      getProgressCycleSummary
    })
  `;
  const helpers = vm.runInNewContext(source, context);
  const cloneVmValue = (value) => JSON.parse(JSON.stringify(value));
  const cycle = {
    id: "cycle-7",
    name: "Цикл 7",
    totalRotations: 7,
    workoutsPerRotation: 4,
    totalTargetWorkouts: 28,
    templateSnapshot: [
      { templateId: "a", templateName: "Workout A", orderIndex: 0 },
      { templateId: "b", templateName: "Workout B", orderIndex: 1 },
      { templateId: "c", templateName: "Workout C", orderIndex: 2 },
      { templateId: "d", templateName: "Workout D", orderIndex: 3 }
    ]
  };
  const completed = [
    {
      id: "w1",
      cycleId: "cycle-7",
      templateId: "a",
      completedAt: "2026-06-01T10:00:00.000Z",
      cycleWorkoutIndex: 1
    },
    {
      id: "w2",
      cycleId: "cycle-7",
      templateId: "c",
      completedAt: "2026-06-03T10:00:00.000Z"
    },
    {
      id: "w3",
      cycleId: "cycle-7",
      templateId: "a",
      completedAt: "2026-06-02T10:00:00.000Z"
    },
    {
      id: "w4",
      cycleId: "other-cycle",
      templateId: "a",
      completedAt: "2026-06-04T10:00:00.000Z"
    }
  ];

  assert.equal(helpers.getCompletedWorkoutCountForCycle("cycle-7", completed), 3);
  assert.equal(helpers.getCompletedWorkoutCountForCycleTemplate("cycle-7", "a", completed), 2);
  assert.equal(helpers.getActiveCycleExpectedTemplateCount(cycle), 7);
  assert.deepEqual(
    cloneVmValue(helpers.getActiveCycleTemplateOrder(cycle)),
    [
      { templateId: "a", templateName: "Workout A", orderIndex: 0 },
      { templateId: "b", templateName: "Workout B", orderIndex: 1 },
      { templateId: "c", templateName: "Workout C", orderIndex: 2 },
      { templateId: "d", templateName: "Workout D", orderIndex: 3 }
    ]
  );

  const plannedSlots = cloneVmValue(helpers.getActiveCyclePlannedSlots(cycle));
  assert.equal(plannedSlots.length, 28);
  assert.deepEqual(plannedSlots[0], {
    cycleWorkoutIndex: 1,
    rotationNumber: 1,
    workoutNumberInRotation: 1,
    templateId: "a",
    templateName: "Workout A",
    orderIndex: 0
  });
  assert.deepEqual(plannedSlots[4], {
    cycleWorkoutIndex: 5,
    rotationNumber: 2,
    workoutNumberInRotation: 1,
    templateId: "a",
    templateName: "Workout A",
    orderIndex: 0
  });
  assert.equal(plannedSlots[27].rotationNumber, 7);
  assert.equal(plannedSlots[27].workoutNumberInRotation, 4);

  assert.deepEqual(
    cloneVmValue(helpers.getSortedCompletedCycleWorkouts(cycle, completed).map((workout) => workout.id)),
    ["w1", "w3", "w2"]
  );

  const assignmentState = helpers.getActiveCycleSlotAssignmentState(cycle, completed);
  assert.equal(assignmentState.completedCount, 3);
  assert.equal(assignmentState.nextOpenSlot.cycleWorkoutIndex, 2);
  assert.equal(assignmentState.creditedCountByTemplateId.get("a"), 2);
  assert.equal(assignmentState.creditedCountByTemplateId.get("c"), 1);

  assert.deepEqual(
    cloneVmValue(helpers.getActiveCycleTemplateProgressItems(cycle, completed)),
    [
      { templateId: "a", templateName: "Workout A", orderIndex: 0, rawCompletedCount: 2, completedCount: 2, expectedCount: 7, isClosed: false },
      { templateId: "b", templateName: "Workout B", orderIndex: 1, rawCompletedCount: 0, completedCount: 0, expectedCount: 7, isClosed: false },
      { templateId: "c", templateName: "Workout C", orderIndex: 2, rawCompletedCount: 1, completedCount: 1, expectedCount: 7, isClosed: false },
      { templateId: "d", templateName: "Workout D", orderIndex: 3, rawCompletedCount: 0, completedCount: 0, expectedCount: 7, isClosed: false }
    ]
  );
  assert.equal(helpers.getCompletedWorkoutCreditCountForCycleTemplate(cycle, "a", completed), 2);

  assert.deepEqual(cloneVmValue(helpers.getActiveCycleProgress(cycle, completed)), {
    cycleId: "cycle-7",
    completedCount: 3,
    rawCompletedCount: 3,
    totalTargetWorkouts: 28,
    workoutsPerRotation: 4,
    totalRotations: 7,
    nextTemplateId: "b",
    nextTemplateName: "Workout B",
    isCompleted: false
  });

  assert.deepEqual(cloneVmValue(helpers.getProgressCycleSummary(cycle, completed)), {
    isActive: true,
    isCompleted: false,
    statusLabel: "Активен",
    statusClassName: "ok",
    completedText: "Выполнено: 3 / 28 тренировок",
    nextText: "Workout B"
  });

  const completedCycle = {
    ...cycle,
    id: "cycle-8",
    totalRotations: 8,
    totalTargetWorkouts: 32
  };
  const completedCycleWorkouts = helpers.getActiveCyclePlannedSlots(completedCycle).map((slot) => ({
    id: "done-" + String(slot.cycleWorkoutIndex),
    cycleId: "cycle-8",
    templateId: slot.templateId,
    completedAt: new Date(Date.UTC(2026, 5, slot.cycleWorkoutIndex)).toISOString(),
    cycleWorkoutIndex: slot.cycleWorkoutIndex
  }));
  const completedProgress = cloneVmValue(helpers.getActiveCycleProgress(completedCycle, completedCycleWorkouts));
  assert.equal(completedProgress.totalRotations, 8);
  assert.equal(completedProgress.totalTargetWorkouts, 32);
  assert.equal(completedProgress.completedCount, 32);
  assert.equal(completedProgress.isCompleted, true);
  assert.equal(completedProgress.nextTemplateName, "");
});

test("exercise library data lives in dedicated runtime file", () => {
  const exerciseLibraryJs = read("exercise-library.js");
  const appJs = read("app.js");

  assert.match(exerciseLibraryJs, /const exerciseLibrary = \[/);
  assert.doesNotMatch(appJs, /const exerciseLibrary = \[/);
  assert.match(appJs, /createLibraryExerciseOrderById\(exerciseLibrary\)/);
});

test("exercise library extraction preserves catalog invariants and template links", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const items = dev.getLibraryItems();
  const ids = items.map((item) => item.id);
  const countsByMuscleGroup = items.reduce((acc, item) => {
    acc[item.muscleGroup] = (acc[item.muscleGroup] || 0) + 1;
    return acc;
  }, {});
  const requiredFields = [
    "id",
    "name",
    "muscleGroup",
    "targetMuscle",
    "targetMuscleLabel",
    "muscleSubgroups",
    "movementPattern",
    "roleLabel",
    "repRange",
    "rest",
    "priority",
    "suitableRoles",
    "suitableSlots",
    "primaryMuscles",
    "secondaryMuscles",
    "hint",
    "availableInGym"
  ];
  const selectedExerciseIds = Array.from(
    trainingProgramsSource.matchAll(/selectedExerciseId:\s*"([^"]+)"/g),
    (match) => match[1]
  );

  assert.equal(items.length, 127);
  assert.deepEqual(countsByMuscleGroup, {
    chest: 20,
    biceps: 17,
    triceps: 17,
    back: 18,
    shoulders: 30,
    legs: 25
  });
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(
    crypto.createHash("sha256").update(JSON.stringify(ids)).digest("hex"),
    "1592e6bcd9c04d87a47702939d0daac11629a7d7058bad7d69299c6c4b679b56"
  );
  assert.equal(
    crypto.createHash("sha256").update(JSON.stringify(items)).digest("hex"),
    "555883b86787cd849bc43e60379bf529355ec9e1b96d6cc217ab202ab0fa6a76"
  );
  items.forEach((item) => {
    requiredFields.forEach((field) => {
      assert.ok(Object.prototype.hasOwnProperty.call(item, field), `${item.id}:${field}`);
    });
  });
  selectedExerciseIds.forEach((id) => {
    assert.ok(ids.includes(id), `Missing template selectedExerciseId in exerciseLibrary: ${id}`);
  });
});

test("training programs data lives in dedicated runtime file", () => {
  const trainingProgramsJs = read("training-programs.js");
  const appJs = read("app.js");

  assert.match(trainingProgramsJs, /const workoutTemplates = \[/);
  assert.match(trainingProgramsJs, /const programTwoWorkoutTemplates = \[/);
  assert.match(trainingProgramsJs, /const builtInTrainingPrograms = \[defaultTrainingProgram, secondTrainingProgram\]/);
  assert.match(trainingProgramsJs, /function getTrainingProgramCatalogFallbackName/);
  assert.doesNotMatch(appJs, /const workoutTemplates = \[/);
  assert.doesNotMatch(appJs, /const builtInTrainingPrograms = \[defaultTrainingProgram, secondTrainingProgram\]/);
  assert.match(appJs, /function rebuildTrainingProgramsCatalog/);
  assert.match(appJs, /let trainingPrograms = \[\]/);
});

test("training programs extraction preserves template and program invariants", () => {
  const snapshot = getTrainingProgramDataSnapshot();
  const templateIds = snapshot.templates.map((template) => template.id);
  const programIds = snapshot.builtInTrainingPrograms.map((program) => program.id);
  const exerciseIds = new Set(snapshot.exerciseLibrary.map((exercise) => exercise.id));
  const missingSelectedExerciseIds = snapshot.selectedExerciseIds.filter((id) => !exerciseIds.has(id));
  const requiredSlotFields = [
    "id",
    "slotId",
    "slotName",
    "slotRole",
    "slotMuscleSubgroups",
    "movementPattern",
    "selectedExerciseId",
    "plannedSets"
  ];

  assert.equal(snapshot.workoutTemplates.length, 4);
  assert.equal(snapshot.programTwoWorkoutTemplates.length, 4);
  assert.equal(snapshot.templates.length, 8);
  assert.deepEqual(templateIds, [
    "chest-back-biceps",
    "legs-shoulders",
    "back-chest-triceps",
    "arms-side-rear-delt",
    "program-2-chest-biceps",
    "program-2-back-triceps",
    "program-2-legs-shoulders",
    "program-2-arms-side-delt"
  ]);
  assert.equal(new Set(templateIds).size, templateIds.length);

  assert.equal(snapshot.builtInTrainingPrograms.length, 2);
  assert.deepEqual(programIds, ["hypertrophy-default", "hypertrophy-program-2"]);
  assert.equal(new Set(programIds).size, programIds.length);
  assert.deepEqual(
    snapshot.builtInTrainingPrograms.map((program) => program.templates.map((template) => template.id)),
    [
      ["chest-back-biceps", "legs-shoulders", "back-chest-triceps", "arms-side-rear-delt"],
      [
        "program-2-chest-biceps",
        "program-2-back-triceps",
        "program-2-legs-shoulders",
        "program-2-arms-side-delt"
      ]
    ]
  );

  assert.equal(snapshot.selectedExerciseIds.length, 48);
  assert.equal(new Set(snapshot.selectedExerciseIds).size, 26);
  assert.deepEqual(missingSelectedExerciseIds, []);
  assert.deepEqual(snapshot.plannedSetsByTemplate, {
    "chest-back-biceps": 20,
    "legs-shoulders": 22,
    "back-chest-triceps": 20,
    "arms-side-rear-delt": 24,
    "program-2-chest-biceps": 24,
    "program-2-back-triceps": 24,
    "program-2-legs-shoulders": 24,
    "program-2-arms-side-delt": 24
  });

  snapshot.templates.forEach((template) => {
    template.exercises.forEach((exercise) => {
      requiredSlotFields.forEach((field) => {
        assert.ok(Object.prototype.hasOwnProperty.call(exercise, field), `${template.id}:${exercise.id}:${field}`);
      });
    });
  });
  assert.equal(
    crypto.createHash("sha256").update(JSON.stringify(snapshot.workoutTemplates)).digest("hex"),
    "fa0bfa0bf36c5a61010e5ae6713bb14975c6cef473b3cc2963e76587fc460862"
  );
  assert.equal(
    crypto.createHash("sha256").update(JSON.stringify(snapshot.programTwoWorkoutTemplates)).digest("hex"),
    "85e22e15118b3cb52682de3d300f4fb1d65b8950fe11111c286b54328a7125aa"
  );
  assert.equal(
    crypto.createHash("sha256").update(JSON.stringify(snapshot.builtInTrainingPrograms)).digest("hex"),
    "1e13a8cadc3991e670054638d3ef440882999bf85dccdc54be0420453cd2b221"
  );
});

test("active cycle pure helpers live in dedicated runtime file", () => {
  const activeCycleUtilsJs = read("active-cycle-utils.js");
  const appJs = read("app.js");

  assert.match(activeCycleUtilsJs, /const ACTIVE_CYCLE_ALLOWED_ROTATION_COUNTS = \[6, 7, 8\]/);
  assert.match(activeCycleUtilsJs, /function normalizeActiveCycleRotationCount/);
  assert.match(activeCycleUtilsJs, /function getActiveCycleTotalTargetWorkouts/);
  assert.match(activeCycleUtilsJs, /function getActiveCycleName/);
  assert.match(activeCycleUtilsJs, /function getActiveCycleTodayTitle/);
  assert.doesNotMatch(appJs, /function normalizeActiveCycleRotationCount/);
  assert.doesNotMatch(appJs, /function getActiveCycleTotalTargetWorkouts/);
  assert.doesNotMatch(appJs, /function getActiveCycleTodayTitle/);
  assert.match(appJs, /function getDefaultActiveCycleWorkoutsPerRotation/);
  assert.match(appJs, /function getSanitizedActiveCycleMetrics/);
  assert.match(appJs, /function createActiveCycleState/);
});

test("active cycle pure helpers preserve rotation totals labels and fallbacks", () => {
  const snapshot = getActiveCycleUtilsSnapshot();

  assert.deepEqual(snapshot.allowed, [6, 7, 8]);
  assert.equal(snapshot.defaultTotalRotations, 6);
  assert.equal(snapshot.workoutsPerRotation, 4);
  assert.equal(snapshot.totalTargetWorkouts, 24);
  assert.equal(snapshot.activeCycleName, "Гипертрофия · 6 ротаций");
  assert.equal(snapshot.activeCycleUiTitle, "Гипертрофия · 24 тренировки");
  assert.deepEqual(snapshot.scenarios, [
    {
      rotations: 6,
      normalized: 6,
      total: 24,
      name: "Гипертрофия · 6 ротаций",
      weekLabel: "6 недель",
      workoutLabel: "24 тренировки",
      templateLabel: "4 шаблона",
      uiTitle: "Гипертрофия · 24 тренировки",
      todayTitle: "Гипертрофия · 6 недель · 24 тренировки",
      paramsTitle: "6 недель · 24 тренировки"
    },
    {
      rotations: 7,
      normalized: 7,
      total: 28,
      name: "Гипертрофия · 7 ротаций",
      weekLabel: "7 недель",
      workoutLabel: "28 тренировок",
      templateLabel: "4 шаблона",
      uiTitle: "Гипертрофия · 28 тренировок",
      todayTitle: "Гипертрофия · 7 недель · 28 тренировок",
      paramsTitle: "7 недель · 28 тренировок"
    },
    {
      rotations: 8,
      normalized: 8,
      total: 32,
      name: "Гипертрофия · 8 ротаций",
      weekLabel: "8 недель",
      workoutLabel: "32 тренировки",
      templateLabel: "4 шаблона",
      uiTitle: "Гипертрофия · 32 тренировки",
      todayTitle: "Гипертрофия · 8 недель · 32 тренировки",
      paramsTitle: "8 недель · 32 тренировки"
    }
  ]);
  assert.deepEqual(snapshot.invalid, {
    normalizeNull: 6,
    normalizeFive: 6,
    totalBadRotations: 24,
    totalBadWorkoutsPerRotation: 28,
    nameBadRotations: "Гипертрофия · 6 ротаций",
    weekLabelBadRotations: "6 недель",
    workoutLabelBadTotal: "24 тренировки",
    templateLabelBadCount: "4 шаблона"
  });
});

test("project exposes real mobile PWA browser smoke command", () => {
  const packageJson = JSON.parse(read("package.json"));
  const smokeScript = read("scripts/mobile-pwa-smoke.js");

  assert.equal(packageJson.scripts["smoke:pwa"], "node scripts/mobile-pwa-smoke.js");
  assert.match(smokeScript, /Emulation\.setDeviceMetricsOverride/);
  assert.match(smokeScript, /Emulation\.setTouchEmulationEnabled/);
  assert.match(smokeScript, /serviceWorker/);
  assert.match(smokeScript, /manifest\.webmanifest/);
  assert.match(smokeScript, /CORE_ASSETS/);
  assert.match(smokeScript, /caches\.keys/);
  assert.match(smokeScript, /width:\s*390/);
  assert.match(smokeScript, /height:\s*844/);
});

test("tab switching logic activates each of 4 bottom tabs in the right order", () => {
  const { tabButtons, tabScreens } = bootApp();
  const expectedOrder = ["today", "workout", "progress", "menu"];

  for (const tabName of expectedOrder) {
    const button = tabButtons.find((x) => x.getAttribute("data-tab-target") === tabName);
    assert.ok(button, `button for ${tabName} exists`);
    button.click();

    const activeScreen = tabScreens.find((x) => x.classList.contains("is-active"));
    assert.ok(activeScreen, `active screen exists for ${tabName}`);
    assert.equal(activeScreen.getAttribute("data-tab"), tabName, `active tab is ${tabName}`);
  }
});

test("menu shortcuts open existing history and library screens", () => {
  const run = bootApp(createStorage());

  run.byId["#menu-history-btn"].click();
  let activeScreen = run.tabScreens.find((screen) => screen.classList.contains("is-active"));
  assert.ok(activeScreen);
  assert.equal(activeScreen.getAttribute("data-tab"), "history");
  assert.equal(run.byId["#page-title"].textContent, "История");

  run.byId["#menu-library-btn"].click();
  activeScreen = run.tabScreens.find((screen) => screen.classList.contains("is-active"));
  assert.ok(activeScreen);
  assert.equal(activeScreen.getAttribute("data-tab"), "library");
  assert.equal(run.byId["#page-title"].textContent, "Библиотека");
});

test("history data stays available after moving access into menu", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      {
        id: "menu-history-record",
        completedAt: "2026-06-03T10:00:00.000Z",
        templateId: "chest-biceps",
        templateName: "Грудь + Бицепс",
        sourceWorkoutId: "record",
        exercises: [],
        summary: { exerciseCount: 6, recordedSetCount: 8 }
      }
    ])
  );

  const run = bootApp(storage);
  run.byId["#menu-history-btn"].click();

  assert.match(run.byId["#history-list"].innerHTML, /Грудь \+ Бицепс/);
  assert.match(run.byId["#history-list"].innerHTML, /Подробнее ›/);
});

test("library still works after moving access into menu", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  run.byId["#menu-library-btn"].click();
  let activeScreen = run.tabScreens.find((screen) => screen.classList.contains("is-active"));
  assert.ok(activeScreen);
  assert.equal(activeScreen.getAttribute("data-tab"), "library");
  assert.match(run.byId["#library-list"].innerHTML, /Жим штанги лёжа/i);

  dev.setLibrarySearchQuery("бицепс");
  assert.match(run.byId["#library-list"].innerHTML, /бицепс/i);
});

test("menu import button opens hidden file input", () => {
  const run = bootApp(createStorage());

  run.byId["#menu-import-btn"].click();

  assert.equal(run.byId["#menu-import-input"].wasClicked, true);
});

test("menu AI program import button opens dedicated hidden file input", () => {
  const run = bootApp(createStorage());

  run.byId["#menu-ai-program-import-btn"].click();

  assert.equal(run.byId["#menu-ai-program-import-input"].wasClicked, true);
});

test("data export payload uses unified user storage whitelist and preserves null for missing storage", () => {
  const run = bootApp(createStorage(), { now: "2026-06-20T10:30:45.000Z" });
  const dev = run.context.window.__workoutDev;
  const emptyPayload = JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest(createStorage())));

  assert.equal(emptyPayload.version, 2);
  assert.equal(emptyPayload.exportedAt, "2026-06-20T10:30:45.000Z");
  assert.deepEqual(emptyPayload.storageKeys, [
    "hypertrophy_pwa_workout_v1",
    "hypertrophy_pwa_active_workout_template_v1",
    "hypertrophy_pwa_completed_workouts_v1",
    "hypertrophy_pwa_active_cycle_v1",
    "hypertrophy_pwa_user_training_programs_v1"
  ]);
  assert.deepEqual(emptyPayload.values, {
    hypertrophy_pwa_workout_v1: null,
    hypertrophy_pwa_active_workout_template_v1: null,
    hypertrophy_pwa_completed_workouts_v1: null,
    hypertrophy_pwa_active_cycle_v1: null,
    hypertrophy_pwa_user_training_programs_v1: null
  });

  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_workout_v1", JSON.stringify({ id: "workout-export-test", exercises: [] }));
  storage.setItem("hypertrophy_pwa_active_workout_template_v1", "legs-shoulders");
  storage.setItem("hypertrophy_pwa_completed_workouts_v1", JSON.stringify([{ id: "history-export-test" }]));
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify({ id: "cycle-export-test" }));
  storage.setItem("hypertrophy_pwa_user_training_programs_v1", JSON.stringify([createStoredUserTrainingProgram()]));
  storage.setItem("hypertrophyPwaDevDemoBackup", JSON.stringify({ hidden: true }));

  const filledPayload = JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest(storage)));

  assert.deepEqual(filledPayload.values, {
    hypertrophy_pwa_workout_v1: JSON.stringify({ id: "workout-export-test", exercises: [] }),
    hypertrophy_pwa_active_workout_template_v1: "legs-shoulders",
    hypertrophy_pwa_completed_workouts_v1: JSON.stringify([{ id: "history-export-test" }]),
    hypertrophy_pwa_active_cycle_v1: JSON.stringify({ id: "cycle-export-test" }),
    hypertrophy_pwa_user_training_programs_v1: JSON.stringify([createStoredUserTrainingProgram()])
  });
  assert.equal(Object.prototype.hasOwnProperty.call(filledPayload.values, "hypertrophyPwaDevDemoBackup"), false);
});

test("export downloads current user data as application json", async () => {
  const run = bootApp(createStorage(), { now: "2026-06-20T12:34:56.000Z" });
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.startActiveCycleForTest().ok, true);
  dev.addSetForTest(dev.getState().exercises[0].id, {
    weight: 32.5,
    reps: 10
  });

  const result = dev.exportUserDataForTest();
  const anchor = run.createdElements.find((element) => element.tagName === "A");
  assert.equal(result.ok, true);
  assert.ok(anchor);
  assert.equal(anchor.download, result.fileName);
  assert.match(anchor.download, /^hypertrophy-pwa-export-2026-06-20-\d{2}-34-56\.json$/);
  assert.equal(run.downloads.length, 1);

  const downloadedPayload = JSON.parse(await run.downloads[0].blob.text());
  assert.deepEqual(downloadedPayload.values, JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest().values)));
});

test("AI planning export downloads standalone read-only planning context without storage writes", async () => {
  const run = bootApp(createStorage(), { now: "2026-06-20T12:34:56.000Z" });
  const dev = run.context.window.__workoutDev;
  const beforeStorageValues = JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest().values));

  run.byId["#menu-ai-planning-export-btn"].click();

  const anchor = run.createdElements.find((element) => element.tagName === "A");
  assert.ok(anchor);
  assert.match(anchor.download, /^hypertrophy-ai-planning-context-2026-06-20-\d{2}-34-56\.json$/);
  assert.equal(run.downloads.length, 1);

  const downloadedPayload = JSON.parse(await run.downloads[0].blob.text());
  assert.equal(downloadedPayload.context.type, "hypertrophy-ai-planning-context");
  assert.equal(downloadedPayload.context.readOnly, true);
  assert.equal(downloadedPayload.context.importable, false);
  assert.equal(downloadedPayload.context.exportedAt, "2026-06-20T12:34:56.000Z");
  assert.ok(downloadedPayload.exerciseLibrary.some((exercise) => exercise.id === "barbell-bench-press"));
  assert.ok(downloadedPayload.existingPrograms.some((program) => program.id === "hypertrophy-default"));
  assert.equal(downloadedPayload.importContract.type, "hypertrophy-ai-training-program");
  assert.equal(downloadedPayload.importContract.schemaVersion, 1);
  assert.equal(Object.prototype.hasOwnProperty.call(downloadedPayload, "storageKeys"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(downloadedPayload, "values"), false);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest().values)), beforeStorageValues);
});

test("AI analysis export does not download without active cycle", () => {
  const alertMessages = [];
  const run = bootApp(createStorage(), {
    alert(message) {
      alertMessages.push(message);
    }
  });

  run.byId["#menu-ai-analysis-export-btn"].click();

  assert.equal(run.downloads.length, 0);
  assert.equal(alertMessages.length, 1);
  assert.match(alertMessages[0], /Активный цикл не начат/);
});

test("AI analysis export downloads standalone read-only cycle report", async () => {
  const run = bootApp(createStorage(), { now: "2026-06-20T12:34:56.000Z" });
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.startActiveCycleForTest().ok, true);
  dev.addSetForTest(dev.getState().exercises[0].id, {
    weight: 32.5,
    reps: 10
  });
  assert.equal(dev.completeWorkoutForTest({ skipConfirm: true }).ok, true);
  assert.equal(dev.openNextPlannedWorkoutForTest().ok, true);
  dev.addSetForTest(dev.getState().exercises[0].id, {
    weight: 140,
    reps: 12
  });
  assert.equal(dev.completeWorkoutForTest({ skipConfirm: true }).ok, true);

  const beforeStorageValues = JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest().values));
  run.byId["#menu-ai-analysis-export-btn"].click();

  const anchor = run.createdElements.find((element) => element.tagName === "A");
  assert.ok(anchor);
  assert.match(anchor.download, /^hypertrophy-cycle-ai-analysis-2026-06-20-\d{2}-34-56\.json$/);
  assert.equal(run.downloads.length, 1);

  const downloadedPayload = JSON.parse(await run.downloads[0].blob.text());
  assert.equal(downloadedPayload.report.type, "hypertrophy-cycle-ai-analysis");
  assert.equal(downloadedPayload.report.readOnly, true);
  assert.equal(downloadedPayload.report.importable, false);
  assert.equal(downloadedPayload.report.exportedAt, "2026-06-20T12:34:56.000Z");
  assert.equal(Object.prototype.hasOwnProperty.call(downloadedPayload, "storageKeys"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(downloadedPayload, "values"), false);

  assert.equal(downloadedPayload.cycle.totalPlannedWorkouts, 24);
  assert.equal(downloadedPayload.cycle.completedWorkouts, 2);
  assert.equal(downloadedPayload.cyclePlan.workouts.length, 4);
  assert.equal(downloadedPayload.plannedTimeline.length, 24);
  assert.equal(downloadedPayload.completedTimeline.length, 2);
  assert.equal(downloadedPayload.completedTimeline[0].cycleWorkoutIndex, 1);
  assert.equal(downloadedPayload.completedTimeline[1].cycleWorkoutIndex, 2);
  assert.match(downloadedPayload.completedTimeline[0].workoutName, /Грудь основная/);
  assert.match(downloadedPayload.completedTimeline[1].workoutName, /Ноги \+ Плечи/);
  assert.equal(downloadedPayload.completedTimeline[0].exercises[0].sets[0].weight, 32.5);
  assert.equal(downloadedPayload.completedTimeline[0].exercises[0].sets[0].reps, 10);
  assert.ok(downloadedPayload.exerciseDynamics.length > 0);
  assert.ok(downloadedPayload.muscleSummary.muscles.length > 0);
  assert.ok(downloadedPayload.limitations.some((item) => item.includes("RIR")));
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest().values)), beforeStorageValues);
});

test("AI analysis export json is not accepted by regular import", () => {
  const run = bootApp(createStorage(), { now: "2026-06-20T12:34:56.000Z" });
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.startActiveCycleForTest().ok, true);
  const payload = dev.getAiCycleAnalysisExportPayloadForTest();
  const beforeStorageValues = JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest().values));
  const validation = dev.validateDataImportPayloadForTest(payload);
  const importResult = dev.importUserDataFromTextForTest(JSON.stringify(payload), {
    silent: true,
    silentSuccess: true
  });

  assert.equal(validation.ok, false);
  assert.equal(importResult.ok, false);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest().values)), beforeStorageValues);
});

test("valid AI program import writes one normalized user program and keeps active cycle unchanged", () => {
  const storage = createStorage();
  const run = bootApp(storage, { now: "2026-06-20T12:34:56.000Z" });
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.startActiveCycleForTest().ok, true);
  const beforeCycle = dev.getActiveCycle();
  const result = dev.importAiProgramFromTextForTest(JSON.stringify(createValidAiProgramImportPayload()), {
    idSeed: "runtime-ai",
    silent: true,
    silentSuccess: true
  });

  assert.equal(result.ok, true);
  assert.equal(result.program.id, "runtime-ai-program");
  assert.deepEqual(dev.getActiveCycle(), beforeCycle);

  const storedPrograms = JSON.parse(storage.getItem("hypertrophy_pwa_user_training_programs_v1"));
  assert.equal(storedPrograms.length, 1);
  assert.equal(storedPrograms[0].id, "runtime-ai-program");
  assert.equal(storedPrograms[0].templates[0].id, "runtime-ai-program-template-1");
  assert.equal(storedPrograms[0].templates[0].exercises[0].selectedExerciseId, "barbell-bench-press");
  assert.equal(storedPrograms[0].templates[0].exercises[0].plannedSets, 4);
  assert.equal(Object.prototype.hasOwnProperty.call(storedPrograms[0].templates[0].exercises[0], "exerciseName"), false);

  const catalogProgram = dev.getTrainingProgramByIdForTest("runtime-ai-program");
  assert.ok(catalogProgram);
  assert.equal(catalogProgram.workoutsPerRotation, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(catalogProgram.templateIds)), [
    "runtime-ai-program-template-1",
    "runtime-ai-program-template-2"
  ]);
});

test("invalid AI program import does not change storage catalog or active cycle", () => {
  const storage = createStorage();
  const run = bootApp(storage, { now: "2026-06-20T12:34:56.000Z" });
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.startActiveCycleForTest().ok, true);
  const beforeCycle = dev.getActiveCycle();
  const beforePrograms = dev.getUserTrainingProgramsForTest();
  const beforeStorageValue = storage.getItem("hypertrophy_pwa_user_training_programs_v1");
  const result = dev.importAiProgramFromTextForTest(
    JSON.stringify(
      createValidAiProgramImportPayload({
        templates: [{ name: "Unknown", slots: [{ selectedExerciseId: "missing-exercise", plannedSets: 4 }] }]
      })
    ),
    {
      idSeed: "runtime-ai",
      silent: true,
      silentSuccess: true
    }
  );

  assert.equal(result.ok, false);
  assert.equal(result.reason, "unknown_selected_exercise_id");
  assert.deepEqual(dev.getActiveCycle(), beforeCycle);
  assert.deepEqual(dev.getUserTrainingProgramsForTest(), beforePrograms);
  assert.equal(storage.getItem("hypertrophy_pwa_user_training_programs_v1"), beforeStorageValue);
});

test("AI program import generates safe runtime ids on repeated imports with the same seed", () => {
  const storage = createStorage();
  const run = bootApp(storage, { now: "2026-06-20T12:34:56.000Z" });
  const dev = run.context.window.__workoutDev;
  const payload = JSON.stringify(createValidAiProgramImportPayload());

  const first = dev.importAiProgramFromTextForTest(payload, {
    idSeed: "repeat-ai",
    silent: true,
    silentSuccess: true
  });
  const second = dev.importAiProgramFromTextForTest(payload, {
    idSeed: "repeat-ai",
    silent: true,
    silentSuccess: true
  });

  assert.equal(first.ok, true);
  assert.equal(second.ok, true);
  assert.equal(first.program.id, "repeat-ai-program");
  assert.equal(second.program.id, "repeat-ai-program-2");
  assert.equal(first.program.id === "hypertrophy-default", false);
  assert.equal(second.program.id === "hypertrophy-alt", false);

  const storedPrograms = JSON.parse(storage.getItem("hypertrophy_pwa_user_training_programs_v1"));
  assert.deepEqual(
    storedPrograms.map((program) => program.id),
    ["repeat-ai-program", "repeat-ai-program-2"]
  );
});

test("import accepts exported json and restores current user data", async () => {
  const sourceRun = bootApp(createStorage(), { now: "2026-06-21T08:00:00.000Z" });
  const sourceDev = sourceRun.context.window.__workoutDev;

  assert.equal(sourceDev.startActiveCycleForTest().ok, true);
  sourceDev.addSetForTest(sourceDev.getState().exercises[0].id, {
    weight: 50,
    reps: 10
  });
  assert.equal(sourceDev.completeWorkoutForTest({ skipConfirm: true }).ok, true);
  assert.equal(sourceDev.selectWorkoutTemplate("legs-shoulders", { skipConfirm: true }).ok, true);
  sourceDev.addSetForTest(sourceDev.getState().exercises[0].id, {
    weight: 140,
    reps: 12
  });

  const exportResult = sourceDev.exportUserDataForTest();
  const exportedText = await sourceRun.downloads[0].blob.text();
  const sourceData = JSON.parse(JSON.stringify(sourceDev.getDataExportPayloadForTest().values));
  assert.equal(exportResult.ok, true);

  const confirmMessages = [];
  const alertMessages = [];
  const targetRun = bootApp(createStorage(), {
    confirm(message) {
      confirmMessages.push(message);
      return true;
    },
    alert(message) {
      alertMessages.push(message);
    }
  });
  const targetDev = targetRun.context.window.__workoutDev;

  targetDev.addSetForTest(targetDev.getState().exercises[0].id, {
    weight: 10,
    reps: 5
  });

  const importResult = targetDev.importUserDataFromTextForTest(exportedText);
  assert.equal(importResult.ok, true);
  assert.match(confirmMessages[0], /Импорт полностью заменит текущие пользовательские данные приложения\./);
  assert.match(confirmMessages[0], /Перед импортом рекомендуется сделать экспорт текущих данных\./);
  assert.equal(alertMessages[alertMessages.length - 1], "Данные импортированы.");
  assert.deepEqual(JSON.parse(JSON.stringify(targetDev.getDataExportPayloadForTest().values)), sourceData);
});

test("invalid import file does not change current user data", () => {
  const alertMessages = [];
  const run = bootApp(createStorage(), {
    confirm() {
      return true;
    },
    alert(message) {
      alertMessages.push(message);
    }
  });
  const dev = run.context.window.__workoutDev;

  dev.addSetForTest(dev.getState().exercises[0].id, {
    weight: 24,
    reps: 8
  });
  const before = dev.getDataExportPayloadForTest().data;

  const result = dev.importUserDataFromTextForTest(
    JSON.stringify({
      version: 2,
      exportedAt: "2026-06-21T10:00:00.000Z",
      storageKeys: ["wrongField"],
      values: {
        wrongField: "{}"
      }
    })
  );

  assert.equal(result.ok, false);
  assert.equal(alertMessages[alertMessages.length - 1], "Выбранный файл не похож на экспорт данных приложения.");
  assert.deepEqual(dev.getDataExportPayloadForTest().data, before);
});

test("legacy export format still imports after storage-whitelist migration", () => {
  const confirmMessages = [];
  const run = bootApp(createStorage(), {
    confirm(message) {
      confirmMessages.push(message);
      return true;
    }
  });
  const dev = run.context.window.__workoutDev;

  const legacyExport = {
    version: 1,
    exportedAt: "2026-06-22T08:15:00.000Z",
    data: {
      currentWorkout: {
        id: "legs-shoulders",
        name: "Ноги + Плечи",
        status: "in_progress",
        exercises: []
      },
      selectedTemplateId: "legs-shoulders",
      completedWorkouts: [{ id: "legacy-history-record" }],
      activeCycle: { id: "legacy-cycle" }
    }
  };

  const result = dev.importUserDataFromTextForTest(JSON.stringify(legacyExport));
  assert.equal(result.ok, true);
  assert.match(confirmMessages[0], /Импорт данных/);
  assert.equal(dev.getDataExportPayloadForTest().values.hypertrophy_pwa_active_workout_template_v1, "legs-shoulders");
});

test("import tolerates missing newer user storage key and falls back to default state", () => {
  const run = bootApp(createStorage(), {
    confirm() {
      return true;
    }
  });
  const dev = run.context.window.__workoutDev;

  const payload = {
    version: 2,
    exportedAt: "2026-06-22T09:00:00.000Z",
    storageKeys: [
      "hypertrophy_pwa_workout_v1",
      "hypertrophy_pwa_active_workout_template_v1",
      "hypertrophy_pwa_completed_workouts_v1"
    ],
    values: {
      hypertrophy_pwa_workout_v1: JSON.stringify({ id: "legs-shoulders", exercises: [] }),
      hypertrophy_pwa_active_workout_template_v1: "legs-shoulders",
      hypertrophy_pwa_completed_workouts_v1: JSON.stringify([{ id: "history-without-cycle" }])
    }
  };

  const result = dev.importUserDataFromTextForTest(JSON.stringify(payload));
  assert.equal(result.ok, true);
  assert.equal(dev.getActiveCycle(), null);
  assert.equal(dev.getDataExportPayloadForTest().values.hypertrophy_pwa_active_cycle_v1, null);
  assert.equal(dev.getDataExportPayloadForTest().values.hypertrophy_pwa_user_training_programs_v1, null);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getUserTrainingProgramsForTest())), []);
});

test("cancelling import preview keeps current user data unchanged", async () => {
  const sourceRun = bootApp(createStorage(), { now: "2026-06-21T09:00:00.000Z" });
  const sourceDev = sourceRun.context.window.__workoutDev;
  sourceDev.addSetForTest(sourceDev.getState().exercises[0].id, {
    weight: 42.5,
    reps: 9
  });
  sourceDev.exportUserDataForTest();
  const exportedText = await sourceRun.downloads[0].blob.text();

  const confirmMessages = [];
  const alertMessages = [];
  const targetRun = bootApp(createStorage(), {
    confirm(message) {
      confirmMessages.push(message);
      return false;
    },
    alert(message) {
      alertMessages.push(message);
    }
  });
  const targetDev = targetRun.context.window.__workoutDev;

  targetDev.addSetForTest(targetDev.getState().exercises[0].id, {
    weight: 18,
    reps: 11
  });
  const before = targetDev.getDataExportPayloadForTest().data;

  const result = targetDev.importUserDataFromTextForTest(exportedText);

  assert.equal(result.ok, false);
  assert.equal(result.reason, "cancelled");
  assert.match(confirmMessages[0], /Продолжить\?/);
  assert.deepEqual(targetDev.getDataExportPayloadForTest().data, before);
  assert.deepEqual(alertMessages, []);
});

test("ordinary export keeps only whitelisted user storage keys and ignores dev ai and browser extras", () => {
  const run = bootApp(createStorage(), { now: "2026-06-23T07:00:00.000Z" });
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.startActiveCycleForTest().ok, true);

  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_workout_v1", JSON.stringify({ id: "workout-whitelist-check", exercises: [] }));
  storage.setItem("hypertrophy_pwa_active_workout_template_v1", "legs-shoulders");
  storage.setItem("hypertrophy_pwa_completed_workouts_v1", JSON.stringify([{ id: "history-whitelist-check" }]));
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(dev.getActiveCycle()));
  storage.setItem("hypertrophyPwaDevDemoBackup", JSON.stringify({ shouldStayHidden: true }));
  storage.setItem("hypertrophy_pwa_ai_export_cache_v1", JSON.stringify(dev.getAiCycleAnalysisExportPayloadForTest()));
  storage.setItem("__tmp_import_probe__", "ignore-me");
  storage.setItem("workbox-precache-v2", "ignore-me-too");
  storage.setItem("service-worker-cache", "ignore-browser-cache");

  const payload = JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest(storage)));

  assert.deepEqual(payload.storageKeys, [
    "hypertrophy_pwa_workout_v1",
    "hypertrophy_pwa_active_workout_template_v1",
    "hypertrophy_pwa_completed_workouts_v1",
    "hypertrophy_pwa_active_cycle_v1",
    "hypertrophy_pwa_user_training_programs_v1"
  ]);
  assert.deepEqual(Object.keys(payload.values).sort(), [
    "hypertrophy_pwa_active_cycle_v1",
    "hypertrophy_pwa_active_workout_template_v1",
    "hypertrophy_pwa_completed_workouts_v1",
    "hypertrophy_pwa_user_training_programs_v1",
    "hypertrophy_pwa_workout_v1"
  ]);
  assert.equal(Object.prototype.hasOwnProperty.call(payload.values, "hypertrophyPwaDevDemoBackup"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(payload.values, "hypertrophy_pwa_ai_export_cache_v1"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(payload.values, "__tmp_import_probe__"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(payload.values, "workbox-precache-v2"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(payload.values, "service-worker-cache"), false);
});

test("invalid json import is rejected before confirmation and keeps current user data intact", () => {
  const confirmMessages = [];
  const alertMessages = [];
  const run = bootApp(createStorage(), {
    confirm(message) {
      confirmMessages.push(message);
      return true;
    },
    alert(message) {
      alertMessages.push(message);
    }
  });
  const dev = run.context.window.__workoutDev;

  dev.addSetForTest(dev.getState().exercises[0].id, {
    weight: 24,
    reps: 8
  });
  const beforeValues = JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest().values));

  const result = dev.importUserDataFromTextForTest('{"version":2', {
    silentSuccess: true
  });

  assert.equal(result.ok, false);
  assert.equal(result.reason, "invalid_json");
  assert.deepEqual(confirmMessages, []);
  assert.equal(alertMessages[alertMessages.length - 1], "Не удалось прочитать JSON из выбранного файла.");
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest().values)), beforeValues);
});

test("import rejects unknown extra storage keys without partial writes", () => {
  const confirmMessages = [];
  const storage = createStorage();
  const run = bootApp(storage, {
    confirm(message) {
      confirmMessages.push(message);
      return true;
    }
  });
  const dev = run.context.window.__workoutDev;
  const beforeValues = JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest().values));

  const payloadWithExtraStorageKey = {
    version: 2,
    exportedAt: "2026-06-23T08:00:00.000Z",
    storageKeys: [
      "hypertrophy_pwa_workout_v1",
      "hypertrophy_pwa_active_workout_template_v1",
      "hypertrophy_pwa_completed_workouts_v1",
      "hypertrophy_pwa_active_cycle_v1",
      "hypertrophy_pwa_user_training_programs_v1",
      "unexpected_import_key"
    ],
    values: {
      ...beforeValues,
      unexpected_import_key: '{"injected":true}'
    }
  };
  const resultWithExtraStorageKey = dev.importUserDataFromTextForTest(JSON.stringify(payloadWithExtraStorageKey), {
    silent: true,
    silentSuccess: true
  });

  assert.equal(resultWithExtraStorageKey.ok, false);
  assert.equal(resultWithExtraStorageKey.reason, "unknown_storage_key");
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest().values)), beforeValues);
  assert.equal(storage.getItem("unexpected_import_key"), null);

  const payloadWithExtraValueKey = {
    version: 2,
    exportedAt: "2026-06-23T08:05:00.000Z",
    storageKeys: [
      "hypertrophy_pwa_workout_v1",
      "hypertrophy_pwa_active_workout_template_v1",
      "hypertrophy_pwa_completed_workouts_v1",
      "hypertrophy_pwa_active_cycle_v1",
      "hypertrophy_pwa_user_training_programs_v1"
    ],
    values: {
      ...beforeValues,
      unexpected_import_key: '{"stillInjected":true}'
    }
  };
  const resultWithExtraValueKey = dev.importUserDataFromTextForTest(JSON.stringify(payloadWithExtraValueKey), {
    silent: true,
    silentSuccess: true
  });

  assert.equal(resultWithExtraValueKey.ok, false);
  assert.equal(resultWithExtraValueKey.reason, "unknown_value_key");
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getDataExportPayloadForTest().values)), beforeValues);
  assert.equal(storage.getItem("unexpected_import_key"), null);
  assert.deepEqual(confirmMessages, []);
});

test("partial backup with only completed workouts restores history and resets missing keys to safe defaults", () => {
  const importedHistory = [
    createCompletedWorkoutRecord({
      id: "partial-history-1",
      completedAt: "2026-06-23T09:00:00.000Z",
      templateId: "back-chest-triceps",
      templateName: "Спина основная + Грудь дополнительная + Трицепс",
      cycleWorkoutIndex: 3,
      rotationNumber: 1,
      workoutNumberInRotation: 3,
      sets: [
        { setNumber: 1, weight: 70, reps: 10 },
        { setNumber: 2, weight: 72.5, reps: 8 }
      ]
    })
  ];
  const targetRun = bootApp(createStorage(), {
    confirm() {
      return true;
    }
  });
  const targetDev = targetRun.context.window.__workoutDev;

  assert.equal(targetDev.startActiveCycleForTest().ok, true);
  assert.equal(targetDev.selectWorkoutTemplate("legs-shoulders", { skipConfirm: true }).ok, true);
  targetDev.addSetForTest(targetDev.getState().exercises[0].id, {
    weight: 140,
    reps: 12
  });

  const result = targetDev.importUserDataFromTextForTest(
    JSON.stringify({
      version: 2,
      exportedAt: "2026-06-23T09:30:00.000Z",
      storageKeys: ["hypertrophy_pwa_completed_workouts_v1"],
      values: {
        hypertrophy_pwa_completed_workouts_v1: JSON.stringify(importedHistory)
      }
    }),
    {
      silentSuccess: true
    }
  );
  const afterValues = JSON.parse(JSON.stringify(targetDev.getDataExportPayloadForTest().values));
  const normalizedImportedHistory = JSON.parse(afterValues.hypertrophy_pwa_completed_workouts_v1);
  const importedHistoryState = JSON.parse(JSON.stringify(targetDev.getCompletedWorkouts()));
  const importedRecord = importedHistoryState[0];
  const restoredWorkout = JSON.parse(afterValues.hypertrophy_pwa_workout_v1);

  assert.equal(result.ok, true);
  assert.equal(importedHistoryState.length, 1);
  assert.deepEqual(importedHistoryState, normalizedImportedHistory);
  assert.equal(importedRecord.id, "partial-history-1");
  assert.equal(importedRecord.completedAt, "2026-06-23T09:00:00.000Z");
  assert.equal(importedRecord.templateId, "back-chest-triceps");
  assert.equal(importedRecord.templateName, "Спина основная + Грудь дополнительная + Трицепс");
  assert.equal(importedRecord.cycleWorkoutIndex, 3);
  assert.equal(importedRecord.rotationNumber, 1);
  assert.equal(importedRecord.workoutNumberInRotation, 3);
  assert.equal(importedRecord.exercises[0].sets[0].weight, 70);
  assert.equal(importedRecord.exercises[0].sets[0].reps, 10);
  assert.equal(importedRecord.exercises[0].sets[1].weight, 72.5);
  assert.equal(importedRecord.exercises[0].sets[1].reps, 8);
  assert.ok(Array.isArray(importedRecord.exercises[0].muscleSubgroups));
  assert.equal(restoredWorkout.id, "chest-back-biceps");
  assert.equal(restoredWorkout.name, "Грудь основная + Спина дополнительная + Бицепс");
  assert.ok(Array.isArray(restoredWorkout.exercises));
  assert.ok(restoredWorkout.exercises.length > 0);
  assert.equal(restoredWorkout.exercises.every((exercise) => Array.isArray(exercise.sets) && exercise.sets.length === 0), true);
  assert.equal(afterValues.hypertrophy_pwa_active_workout_template_v1, "chest-back-biceps");
  assert.equal(afterValues.hypertrophy_pwa_active_cycle_v1, null);
});

test("ordinary export import round-trip preserves completed workouts shape and nested set data", async () => {
  const sourceRun = bootApp(createStorage(), { now: "2026-06-23T10:00:00.000Z" });
  const sourceDev = sourceRun.context.window.__workoutDev;

  assert.equal(sourceDev.startActiveCycleForTest().ok, true);
  sourceDev.addSetForTest(sourceDev.getState().exercises[0].id, {
    weight: 32.5,
    reps: 10
  });
  sourceDev.addSetForTest(sourceDev.getState().exercises[1].id, {
    weight: 55,
    reps: 8
  });
  assert.equal(sourceDev.completeWorkoutForTest({ skipConfirm: true }).ok, true);

  const sourceHistory = JSON.parse(JSON.stringify(sourceDev.getCompletedWorkouts()));
  sourceDev.exportUserDataForTest();
  const exportedText = await sourceRun.downloads[0].blob.text();

  const targetRun = bootApp(createStorage(), {
    confirm() {
      return true;
    }
  });
  const targetDev = targetRun.context.window.__workoutDev;
  const importResult = targetDev.importUserDataFromTextForTest(exportedText, {
    silentSuccess: true
  });
  const importedHistory = JSON.parse(JSON.stringify(targetDev.getCompletedWorkouts()));
  const importedRecord = importedHistory[0];

  assert.equal(importResult.ok, true);
  assert.deepEqual(importedHistory, sourceHistory);
  assert.equal(importedRecord.id, sourceHistory[0].id);
  assert.equal(importedRecord.completedAt, "2026-06-23T10:00:00.000Z");
  assert.equal(importedRecord.programId, "hypertrophy-default");
  assert.equal(importedRecord.programName, "Программа 1");
  assert.equal(importedRecord.cycleId, sourceDev.getActiveCycle().id);
  assert.equal(importedRecord.templateId, "chest-back-biceps");
  assert.equal(Array.isArray(importedRecord.exercises), true);
  assert.ok(importedRecord.exercises.length >= 2);
  assert.equal(importedRecord.exercises[0].sets[0].weight, 32.5);
  assert.equal(importedRecord.exercises[0].sets[0].reps, 10);
  assert.equal(importedRecord.exercises[1].sets[0].weight, 55);
  assert.equal(importedRecord.exercises[1].sets[0].reps, 8);
  assert.equal(importedRecord.summary.recordedSetCount, 2);
});

test("ordinary export import round-trip preserves active cycle shape and template snapshot", async () => {
  const sourceRun = bootApp(createStorage(), { now: "2026-06-23T11:00:00.000Z" });
  const sourceDev = sourceRun.context.window.__workoutDev;

  assert.equal(sourceDev.startActiveCycleForTest({ totalRotations: 7 }).ok, true);

  const sourceCycle = JSON.parse(JSON.stringify(sourceDev.getActiveCycle()));
  sourceDev.exportUserDataForTest();
  const exportedText = await sourceRun.downloads[0].blob.text();

  const targetRun = bootApp(createStorage(), {
    confirm() {
      return true;
    }
  });
  const targetDev = targetRun.context.window.__workoutDev;
  const importResult = targetDev.importUserDataFromTextForTest(exportedText, {
    silentSuccess: true
  });
  const importedCycle = JSON.parse(JSON.stringify(targetDev.getActiveCycle()));

  assert.equal(importResult.ok, true);
  assert.deepEqual(importedCycle, sourceCycle);
  assert.ok(importedCycle.id);
  assert.equal(importedCycle.status, "active");
  assert.equal(importedCycle.programId, "hypertrophy-default");
  assert.equal(importedCycle.programName, "Программа 1");
  assert.equal(importedCycle.totalRotations, 7);
  assert.equal(importedCycle.workoutsPerRotation, 4);
  assert.equal(importedCycle.totalTargetWorkouts, 28);
  assert.deepEqual(importedCycle.templateIds, [
    "chest-back-biceps",
    "legs-shoulders",
    "back-chest-triceps",
    "arms-side-rear-delt"
  ]);
  assert.equal(Array.isArray(importedCycle.templateSnapshot), true);
  assert.equal(importedCycle.templateSnapshot.length, 4);
  assert.equal(importedCycle.templateSnapshot[0].templateId, "chest-back-biceps");
  assert.equal(importedCycle.templateSnapshot[0].templateName, "Грудь основная + Спина дополнительная + Бицепс");
  assert.equal(importedCycle.templateSnapshot[0].orderIndex, 0);
  assert.equal(Array.isArray(importedCycle.templateSnapshot[0].exercises), true);
  assert.ok(importedCycle.templateSnapshot[0].exercises.length > 0);
});

test("ordinary export import round-trip preserves stored user training programs", async () => {
  const sourceStorage = createStorage();
  const userProgram = createStoredUserTrainingProgram();
  sourceStorage.setItem("hypertrophy_pwa_user_training_programs_v1", JSON.stringify([userProgram]));
  const sourceRun = bootApp(sourceStorage, { now: "2026-06-23T12:00:00.000Z" });
  const sourceDev = sourceRun.context.window.__workoutDev;

  sourceDev.exportUserDataForTest();
  const exportedText = await sourceRun.downloads[0].blob.text();

  const targetRun = bootApp(createStorage(), {
    confirm() {
      return true;
    }
  });
  const targetDev = targetRun.context.window.__workoutDev;
  const importResult = targetDev.importUserDataFromTextForTest(exportedText, {
    silentSuccess: true
  });
  const importedPrograms = JSON.parse(JSON.stringify(targetDev.getUserTrainingProgramsForTest()));
  const importedCatalog = JSON.parse(JSON.stringify(targetDev.getTrainingProgramsForTest()));

  assert.equal(importResult.ok, true);
  assert.deepEqual(importedPrograms.map((program) => program.id), [userProgram.id]);
  assert.equal(importedCatalog.length, 3);
  assert.equal(importedCatalog[2].id, userProgram.id);
});

test("imported history ids are escaped before rendering html attributes", () => {
  const maliciousId = "bad-id\" autofocus onfocus=\"alert(1)'><img src=x onerror=alert(1)>";
  const run = bootApp(createStorage(), {
    confirm() {
      return true;
    }
  });
  const dev = run.context.window.__workoutDev;
  const payload = {
    version: 2,
    exportedAt: "2026-06-22T10:00:00.000Z",
    storageKeys: ["hypertrophy_pwa_completed_workouts_v1"],
    values: {
      hypertrophy_pwa_completed_workouts_v1: JSON.stringify([
        createCompletedWorkoutRecord({
          id: maliciousId,
          completedAt: "2026-06-22T10:00:00.000Z",
          templateName: "Грудь основная + Спина дополнительная + Бицепс"
        })
      ])
    }
  };

  const result = dev.importUserDataFromTextForTest(JSON.stringify(payload), {
    silentSuccess: true
  });
  const historyHtml = run.byId["#history-list"].innerHTML;

  assert.equal(result.ok, true);
  assert.match(historyHtml, /Грудь основная \+ Спина дополнительная \+ Бицепс/);
  assert.match(historyHtml, /data-history-workout-id="bad-id&quot; autofocus onfocus=&quot;alert\(1\)&#39;&gt;&lt;img src=x onerror=alert\(1\)&gt;"/);
  assert.match(historyHtml, /data-history-details-id="bad-id&quot; autofocus onfocus=&quot;alert\(1\)&#39;&gt;&lt;img src=x onerror=alert\(1\)&gt;"/);
  assert.doesNotMatch(historyHtml, /data-history-workout-id="bad-id"\s+autofocus/i);
  assert.doesNotMatch(historyHtml, /data-history-details-id="bad-id"\s+autofocus/i);
  assert.doesNotMatch(historyHtml, /<img/i);
  assert.doesNotMatch(historyHtml, /<script/i);
  assert.doesNotMatch(historyHtml, /\sonfocus="/i);
  assert.doesNotMatch(historyHtml, /\sonerror="/i);
});

test("runtime history ids are escaped before building scroll selectors", () => {
  const maliciousId = "bad-id\"] * bad.id#x";
  const run = bootApp(createStorage(), {
    confirm() {
      return true;
    },
    unsafeSelectorNeedles: [maliciousId]
  });
  const dev = run.context.window.__workoutDev;
  const payload = {
    version: 2,
    exportedAt: "2026-06-22T11:00:00.000Z",
    storageKeys: ["hypertrophy_pwa_completed_workouts_v1"],
    values: {
      hypertrophy_pwa_completed_workouts_v1: JSON.stringify([
        createCompletedWorkoutRecord({
          id: maliciousId,
          completedAt: "2026-06-22T11:00:00.000Z",
          templateName: "Грудь основная + Спина дополнительная + Бицепс"
        })
      ])
    }
  };

  const importResult = dev.importUserDataFromTextForTest(JSON.stringify(payload), {
    silentSuccess: true
  });
  const toggleResult = dev.toggleHistoryWorkoutDetails(maliciousId);
  const historySelectors = Object.keys(run.selectorElements).filter((selector) =>
    selector.startsWith('[data-history-workout-id="')
  );

  assert.equal(importResult.ok, true);
  assert.equal(toggleResult, true);
  assert.equal(historySelectors.length, 1);
  assert.equal(historySelectors.some((selector) => selector.includes(maliciousId)), false);
  assert.match(historySelectors[0], /bad-id/);
  assert.equal(run.selectorElements[historySelectors[0]].scrollIntoViewCalls.length, 1);
});

test("today button switches to workout tab", () => {
  const run = bootApp(createStorage());
  const button = run.byId["#today-go-workout-btn"];
  assert.ok(button);

  button.click();

  const activeScreen = run.tabScreens.find((screen) => screen.classList.contains("is-active"));
  assert.ok(activeScreen);
  assert.equal(activeScreen.getAttribute("data-tab"), "workout");
  assert.equal(run.byId["#page-title"].textContent, "Тренировка");
});

test("active cycle can be started and persisted with lightweight template snapshot", () => {
  const storage = createStorage();
  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  assert.equal(run.byId["#today-cycle-heading"].textContent, "Активный цикл");
  assert.equal(run.byId["#today-cycle-status"].textContent, "Цикл не начат");
  assertTodayCycleLegacyFieldsHidden(run);
  assertTodayCycleVisualHidden(run);
  assert.equal(run.byId["#today-cycle-program-picker"].hidden, false);
  assert.equal(run.byId["#today-cycle-program-current"].textContent, "Программа 1");
  assert.equal(run.byId["#today-current-workout-card"].hidden, true);
  assert.equal(run.byId["#today-cycle-length-picker"].hidden, false);
  assert.equal(run.byId["#today-cycle-length-label"].textContent, "Выбрать цикл");
  assert.equal(run.byId["#today-cycle-length-6-btn"].classList.contains("is-active"), true);
  assert.equal(run.byId["#today-cycle-length-7-btn"].classList.contains("is-active"), false);
  assert.equal(run.byId["#today-cycle-length-8-btn"].classList.contains("is-active"), false);
  assert.equal(run.byId["#today-cycle-start-btn"].hidden, false);
  assert.equal(run.byId["#today-cycle-open-next-btn"].hidden, true);
  assert.equal(run.byId["#today-cycle-reset-btn"].hidden, true);

  const result = dev.startActiveCycleForTest();
  assert.equal(result.ok, true);

  const cycle = dev.getActiveCycle();
  assert.ok(cycle);
  assert.match(cycle.id, /^cycle-/);
  assert.equal(cycle.status, "active");
  assert.equal(cycle.totalRotations, 6);
  assert.equal(cycle.workoutsPerRotation, 4);
  assert.equal(cycle.totalTargetWorkouts, 24);
  assert.equal(Array.isArray(cycle.templateIds), true);
  assert.equal(
    cycle.templateIds.join(","),
    ["chest-back-biceps", "legs-shoulders", "back-chest-triceps", "arms-side-rear-delt"].join(",")
  );
  assert.equal(cycle.templateSnapshot.length, 4);
  assert.equal(cycle.templateSnapshot[0].templateId, "chest-back-biceps");
  assert.equal(cycle.templateSnapshot[0].templateName, "Грудь основная + Спина дополнительная + Бицепс");
  assert.equal(cycle.templateSnapshot[0].orderIndex, 0);
  assert.equal(Array.isArray(cycle.templateSnapshot[0].exercises), true);
  assert.equal(cycle.templateSnapshot[0].exercises[0].slotId, "chest-upper-press");
  assert.equal(cycle.templateSnapshot[0].exercises[0].selectedExerciseId, "incline-dumbbell-press");
  assert.equal(cycle.templateSnapshot[0].exercises[0].plannedSets, 4);

  const stored = JSON.parse(storage.getItem("hypertrophy_pwa_active_cycle_v1"));
  assert.equal(stored.name, "Гипертрофия · 6 ротаций");
  assert.equal(stored.templateIds.length, 4);
  assert.equal(stored.templateSnapshot.length, 4);

  assert.equal(run.byId["#today-cycle-heading"].textContent, "Активный цикл");
  assert.equal(run.byId["#today-cycle-status"].textContent, "Активен");
  assertTodayCycleLegacyFieldsHidden(run);
  assertTodayCycleVisualState(run, {
    programName: "Программа 1",
    meta: "6 недель · 24 тренировки",
    completed: "Выполнено: 0 из 24",
    plannedName: "Грудь основная + Спина дополнительная + Бицепс"
  });
  assert.doesNotMatch(run.byId["#today-cycle-visual-meta"].textContent, /Гипертрофия/);
  assert.equal(run.byId["#today-current-workout-card"].hidden, true);
  assert.equal(run.byId["#today-cycle-program-picker"].hidden, true);
  assert.equal(run.byId["#today-cycle-length-picker"].hidden, true);
  assert.equal(run.byId["#today-cycle-start-btn"].hidden, true);
  assert.equal(run.byId["#today-cycle-open-next-btn"].hidden, false);
  assert.equal(run.byId["#today-cycle-reset-btn"].hidden, false);
});

test("cycle length selector works only before start and resets to 6 weeks after cycle reset", () => {
  const storage = createStorage();
  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  run.byId["#today-cycle-length-7-btn"].click();
  assert.equal(run.byId["#today-cycle-length-6-btn"].classList.contains("is-active"), false);
  assert.equal(run.byId["#today-cycle-length-7-btn"].classList.contains("is-active"), true);
  assert.equal(run.byId["#today-cycle-length-8-btn"].classList.contains("is-active"), false);

  run.byId["#today-cycle-length-8-btn"].click();
  assert.equal(run.byId["#today-cycle-length-6-btn"].classList.contains("is-active"), false);
  assert.equal(run.byId["#today-cycle-length-7-btn"].classList.contains("is-active"), false);
  assert.equal(run.byId["#today-cycle-length-8-btn"].classList.contains("is-active"), true);

  run.byId["#today-cycle-start-btn"].click();

  const cycle = dev.getActiveCycle();
  assert.ok(cycle);
  assert.equal(cycle.totalRotations, 8);
  assert.equal(cycle.totalTargetWorkouts, 32);
  assert.equal(run.byId["#today-cycle-length-picker"].hidden, true);
  assertTodayCycleLegacyFieldsHidden(run);
  assertTodayCycleVisualState(run, {
    programName: "Программа 1",
    meta: "8 недель · 32 тренировки",
    completed: "Выполнено: 0 из 32",
    plannedName: "Грудь основная + Спина дополнительная + Бицепс"
  });

  const resetResult = dev.resetActiveCycleForTest({ skipConfirm: true });
  assert.equal(resetResult.ok, true);
  assert.equal(run.byId["#today-cycle-length-picker"].hidden, false);
  assertTodayCycleLegacyFieldsHidden(run);
  assertTodayCycleVisualHidden(run);
  assert.equal(run.byId["#today-cycle-length-6-btn"].classList.contains("is-active"), true);
  assert.equal(run.byId["#today-cycle-length-7-btn"].classList.contains("is-active"), false);
  assert.equal(run.byId["#today-cycle-length-8-btn"].classList.contains("is-active"), false);

  const refreshedRun = bootApp(createStorage());
  assert.equal(refreshedRun.byId["#today-cycle-length-6-btn"].classList.contains("is-active"), true);
  assert.equal(refreshedRun.byId["#today-cycle-length-7-btn"].classList.contains("is-active"), false);
  assert.equal(refreshedRun.byId["#today-cycle-length-8-btn"].classList.contains("is-active"), false);
});

test("program selector works only before start and resets to default after cycle reset", () => {
  const storage = createStorage();
  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const threeTemplateProgram = createMockTrainingProgram("test-three", 3);
  const fiveTemplateProgram = createMockTrainingProgram("test-five", 5);

  dev.setAdditionalTrainingProgramsForTest([threeTemplateProgram, fiveTemplateProgram]);
  dev.renderTodayTemplateSectionForTest();

  assert.equal(run.byId["#today-cycle-program-picker"].hidden, false);
  assert.equal(run.byId["#today-cycle-program-current"].textContent, "Программа 1");
  assert.equal(run.byId["#today-template-count-badge"].textContent, "4 шаблона");

  run.byId["#today-cycle-program-toggle-btn"].click();
  assert.equal(run.byId["#today-cycle-program-options"].hidden, false);
  assert.match(run.byId["#today-cycle-program-options"].innerHTML, /Test program 3/);
  assert.match(run.byId["#today-cycle-program-options"].innerHTML, /Test program 5/);

  run.byId["#today-cycle-length-7-btn"].click();
  const programResult = dev.selectPendingTrainingProgramForTest("test-five");
  assert.equal(programResult.ok, true);
  assert.equal(programResult.reason, "changed");
  assert.equal(dev.getPendingTrainingProgramIdForTest(), "test-five");
  assert.equal(run.byId["#today-cycle-program-options"].hidden, true);
  assert.equal(run.byId["#today-cycle-program-current"].textContent, "Test program 5");
  assert.equal(run.byId["#today-template-count-badge"].textContent, "5 шаблонов");
  assert.equal(run.byId["#today-current-workout"].textContent, "Test template 1");
  assert.match(run.byId["#today-template-list"].innerHTML, /Test template 1/);
  assert.doesNotMatch(run.byId["#today-template-list"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс/);

  run.byId["#today-cycle-start-btn"].click();

  const cycle = dev.getActiveCycle();
  assert.ok(cycle);
  assert.equal(cycle.programId, "test-five");
  assert.equal(cycle.programName, "Test program 5");
  assert.equal(cycle.totalRotations, 7);
  assert.equal(cycle.workoutsPerRotation, 5);
  assert.equal(cycle.totalTargetWorkouts, 35);
  assertTodayCycleLegacyFieldsHidden(run);
  assertTodayCycleVisualState(run, {
    programName: "Test program 5",
    meta: "7 недель · 35 тренировок",
    completed: "Выполнено: 0 из 35",
    plannedName: "Test template 1"
  });
  assert.equal(run.byId["#today-cycle-program-picker"].hidden, true);
  assert.equal(run.byId["#today-template-count-badge"].textContent, "5 шаблонов");

  const resetResult = dev.resetActiveCycleForTest({ skipConfirm: true });
  assert.equal(resetResult.ok, true);
  assert.equal(run.byId["#today-cycle-program-picker"].hidden, false);
  assertTodayCycleLegacyFieldsHidden(run);
  assertTodayCycleVisualHidden(run);
  assert.equal(run.byId["#today-cycle-program-current"].textContent, "Программа 1");
  assert.equal(run.byId["#today-template-count-badge"].textContent, "4 шаблона");
  assert.equal(dev.getPendingTrainingProgramIdForTest(), "hypertrophy-default");
  assert.match(run.byId["#today-template-list"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс/);

  dev.resetAdditionalTrainingProgramsForTest();
});

test("active cycle state supports 6 7 and 8 rotations with derived totals and title", () => {
  const scenarios = [
    { totalRotations: 6, workoutsPerRotation: 4, totalTargetWorkouts: 24 },
    { totalRotations: 7, workoutsPerRotation: 4, totalTargetWorkouts: 28 },
    { totalRotations: 8, workoutsPerRotation: 4, totalTargetWorkouts: 32 }
  ];

  for (const scenario of scenarios) {
    const storage = createStorage();
    const run = bootApp(storage);
    const dev = run.context.window.__workoutDev;
    const created = dev.createActiveCycleStateForTest({ totalRotations: scenario.totalRotations });
    const expectedName = getTestCycleName(scenario.totalRotations);
    const expectedTitle = getTestTodayCycleParamsTitle(scenario.totalRotations, scenario.totalTargetWorkouts);

    assert.equal(created.programId, "hypertrophy-default");
    assert.equal(created.programName, "Программа 1");
    assert.equal(created.name, expectedName);
    assert.equal(created.totalRotations, scenario.totalRotations);
    assert.equal(created.workoutsPerRotation, scenario.workoutsPerRotation);
    assert.equal(created.totalTargetWorkouts, scenario.totalTargetWorkouts);

    const result = dev.startActiveCycleForTest({ totalRotations: scenario.totalRotations });
    assert.equal(result.ok, true);

    const activeCycle = dev.getActiveCycle();
    assert.ok(activeCycle);
    assert.equal(activeCycle.programId, "hypertrophy-default");
    assert.equal(activeCycle.programName, "Программа 1");
    assert.equal(activeCycle.name, expectedName);
    assert.equal(activeCycle.totalRotations, scenario.totalRotations);
    assert.equal(activeCycle.workoutsPerRotation, scenario.workoutsPerRotation);
    assert.equal(activeCycle.totalTargetWorkouts, scenario.totalTargetWorkouts);
    assertTodayCycleLegacyFieldsHidden(run);
    assertTodayCycleVisualState(run, {
      programName: "Программа 1",
      meta: expectedTitle,
      completed: `Выполнено: 0 из ${scenario.totalTargetWorkouts}`,
      plannedName: "Грудь основная + Спина дополнительная + Бицепс"
    });
  }
});

test("active cycle state stores selected training program metadata for non-default test catalog", () => {
  const storage = createStorage();
  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const threeTemplateProgram = createMockTrainingProgram("test-three", 3);

  dev.setAdditionalTrainingProgramsForTest([threeTemplateProgram]);

  const created = dev.createActiveCycleStateForTest({
    totalRotations: 7,
    programId: "test-three"
  });

  assert.equal(created.programId, "test-three");
  assert.equal(created.programName, "Test program 3");
  assert.equal(created.workoutsPerRotation, 3);
  assert.equal(created.totalTargetWorkouts, 21);
  assert.deepEqual(
    JSON.parse(JSON.stringify(created.templateIds)),
    threeTemplateProgram.templates.map((template) => template.id)
  );
  assert.equal(created.templateSnapshot.length, 3);

  dev.resetAdditionalTrainingProgramsForTest();
});

test("progress totals respect parameterized active cycle length", () => {
  const scenarios = [
    { totalRotations: 6, totalTargetWorkouts: 24 },
    { totalRotations: 7, totalTargetWorkouts: 28 },
    { totalRotations: 8, totalTargetWorkouts: 32 }
  ];

  for (const scenario of scenarios) {
    const storage = createStorage();
    const cycle = createTestActiveCycle({
      totalRotations: scenario.totalRotations,
      totalTargetWorkouts: scenario.totalTargetWorkouts
    });
    storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
    storage.setItem(
      "hypertrophy_pwa_completed_workouts_v1",
      JSON.stringify([
        createCompletedWorkoutRecord({
          id: `cycle-workout-${scenario.totalRotations}`,
          cycleId: cycle.id,
          cycleName: cycle.name,
          completedAt: "2026-06-08T10:00:00.000Z"
        })
      ])
    );

    const run = bootApp(storage, { now: "2026-06-08T12:00:00.000Z" });
    const dev = run.context.window.__workoutDev;
    const progress = dev.getActiveCycleProgress();
    const progressItems = dev.getActiveCycleTemplateProgressItems();

    assert.ok(progress);
    assert.equal(progress.totalTargetWorkouts, scenario.totalTargetWorkouts);
    assert.equal(progress.completedCount, 1);
    assert.equal(run.byId["#progress-cycle-completed"].textContent, `Выполнено: 1 / ${scenario.totalTargetWorkouts} тренировок`);
    assert.equal(progressItems[0].expectedCount, scenario.totalRotations);
    assert.equal(progressItems[0].completedCount, 1);
    assert.equal(progressItems[1].expectedCount, scenario.totalRotations);
    assert.equal(progressItems[1].completedCount, 0);
  }
});

test("legacy active cycle without derived fields falls back to coherent default 6/24", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_active_cycle_v1",
    JSON.stringify({
      id: "legacy-cycle-1",
      status: "active",
      startedAt: "2026-06-06T10:00:00.000Z",
      templateIds: ["chest-back-biceps", "legs-shoulders", "back-chest-triceps", "arms-side-rear-delt"]
    })
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const cycle = dev.getActiveCycle();
  const progress = dev.getActiveCycleProgress();

  assert.ok(cycle);
  assert.equal(cycle.programId, "hypertrophy-default");
  assert.equal(cycle.programName, "Программа 1");
  assert.equal(cycle.name, "Гипертрофия · 6 ротаций");
  assert.equal(cycle.totalRotations, 6);
  assert.equal(cycle.workoutsPerRotation, 4);
  assert.equal(cycle.totalTargetWorkouts, 24);
  assert.equal(cycle.templateSnapshot.length, 4);
  assert.ok(progress);
  assert.equal(progress.totalTargetWorkouts, 24);
  assertTodayCycleLegacyFieldsHidden(run);
  assertTodayCycleVisualState(run, {
    programName: "Программа 1",
    meta: getTestTodayCycleParamsTitle(6, 24),
    completed: "Выполнено: 0 из 24",
    plannedName: "Грудь основная + Спина дополнительная + Бицепс"
  });
});

test("sanitize active cycle rebuilds coherent 7-week state from stale stored fields", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_active_cycle_v1",
    JSON.stringify({
      id: "stored-cycle-7",
      name: "Гипертрофия · 6 ротаций",
      status: "active",
      startedAt: "2026-06-06T10:00:00.000Z",
      totalRotations: 7,
      workoutsPerRotation: 99,
      totalTargetWorkouts: 24,
      templateIds: ["chest-back-biceps", "legs-shoulders", "back-chest-triceps", "arms-side-rear-delt"]
    })
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const cycle = dev.getActiveCycle();
  const progress = dev.getActiveCycleProgress();

  assert.ok(cycle);
  assert.equal(cycle.programId, "hypertrophy-default");
  assert.equal(cycle.programName, "Программа 1");
  assert.equal(cycle.name, "Гипертрофия · 7 ротаций");
  assert.equal(cycle.totalRotations, 7);
  assert.equal(cycle.workoutsPerRotation, 4);
  assert.equal(cycle.totalTargetWorkouts, 28);
  assert.ok(progress);
  assert.equal(progress.totalTargetWorkouts, 28);
  assertTodayCycleLegacyFieldsHidden(run);
  assertTodayCycleVisualState(run, {
    programName: "Программа 1",
    meta: "7 недель · 28 тренировок",
    completed: "Выполнено: 0 из 28",
    plannedName: "Грудь основная + Спина дополнительная + Бицепс"
  });
});

test("sanitize active cycle can derive 8-week state from stored total target workouts", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_active_cycle_v1",
    JSON.stringify({
      id: "stored-cycle-8",
      name: "Гипертрофия · 6 ротаций",
      status: "active",
      startedAt: "2026-06-06T10:00:00.000Z",
      totalTargetWorkouts: 32,
      templateIds: ["chest-back-biceps", "legs-shoulders", "back-chest-triceps", "arms-side-rear-delt"]
    })
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const cycle = dev.getActiveCycle();
  const progress = dev.getActiveCycleProgress();

  assert.ok(cycle);
  assert.equal(cycle.programId, "hypertrophy-default");
  assert.equal(cycle.programName, "Программа 1");
  assert.equal(cycle.name, "Гипертрофия · 8 ротаций");
  assert.equal(cycle.totalRotations, 8);
  assert.equal(cycle.workoutsPerRotation, 4);
  assert.equal(cycle.totalTargetWorkouts, 32);
  assert.ok(progress);
  assert.equal(progress.totalTargetWorkouts, 32);
  assertTodayCycleLegacyFieldsHidden(run);
  assertTodayCycleVisualState(run, {
    programName: "Программа 1",
    meta: "8 недель · 32 тренировки",
    completed: "Выполнено: 0 из 32",
    plannedName: "Грудь основная + Спина дополнительная + Бицепс"
  });
});

test("sanitize active cycle with unknown programId falls back to default program metadata", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_active_cycle_v1",
    JSON.stringify({
      id: "stored-cycle-unknown-program",
      programId: "unknown-program",
      programName: "Unknown program",
      status: "active",
      startedAt: "2026-06-06T10:00:00.000Z",
      totalRotations: 6,
      templateIds: ["unknown-template"],
      templateSnapshot: [
        {
          templateId: "unknown-template",
          templateName: "Unknown template",
          orderIndex: 0,
          exercises: []
        }
      ]
    })
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const cycle = dev.getActiveCycle();

  assert.ok(cycle);
  assert.equal(cycle.programId, "hypertrophy-default");
  assert.equal(cycle.programName, "Программа 1");
  assert.equal(cycle.workoutsPerRotation, 4);
  assert.equal(cycle.totalTargetWorkouts, 24);
  assert.deepEqual(
    JSON.parse(JSON.stringify(cycle.templateIds)),
    ["chest-back-biceps", "legs-shoulders", "back-chest-triceps", "arms-side-rear-delt"]
  );
  assert.equal(cycle.templateSnapshot.length, 4);
  assert.equal(cycle.templateSnapshot[0].templateId, "chest-back-biceps");
});

test("sanitize active cycle remaps the legacy default program name to the numbered label", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_active_cycle_v1",
    JSON.stringify({
      id: "stored-cycle-legacy-default-program-name",
      programId: "hypertrophy-default",
      programName: "Гипертрофия",
      status: "active",
      startedAt: "2026-06-06T10:00:00.000Z",
      totalRotations: 6,
      templateIds: ["chest-back-biceps", "legs-shoulders", "back-chest-triceps", "arms-side-rear-delt"]
    })
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const cycle = dev.getActiveCycle();

  assert.ok(cycle);
  assert.equal(cycle.programId, "hypertrophy-default");
  assert.equal(cycle.programName, "Программа 1");
  assert.equal(run.byId["#today-cycle-visual-program-name"].textContent, "Программа 1");
});

test("legacy completed workout with unknown programId falls back to default program metadata", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "legacy-unknown-program-history",
        programId: "unknown-program",
        programName: "Unknown program"
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const history = dev.getCompletedWorkouts();

  assert.equal(history.length, 1);
  assert.equal(history[0].programId, "hypertrophy-default");
  assert.equal(history[0].programName, "Программа 1");
  assert.equal(history[0].templateId, "chest-back-biceps");
});

test("legacy completed workout remaps the default program name to the numbered label", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "legacy-default-program-name-history",
        programId: "hypertrophy-default",
        programName: "Гипертрофия"
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const history = dev.getCompletedWorkouts();

  assert.equal(history.length, 1);
  assert.equal(history[0].programId, "hypertrophy-default");
  assert.equal(history[0].programName, "Программа 1");
});

test("active cycle progress follows the first open slot in the template order", () => {
  const scenarios = [
    {
      name: "empty cycle starts from first template",
      completed: [],
      expectedCompletedCount: 0,
      expectedNextTemplateId: "chest-back-biceps",
      expectedNextName: "Грудь основная + Спина дополнительная + Бицепс",
      expectedPrimary: "Выполнено: 0 из 24",
      isCompleted: false
    },
    {
      name: "after the first workout next planned becomes the second template",
      completed: [createOrderedCycleTemplateCompletedWorkout("chest-back-biceps", 1)],
      expectedCompletedCount: 1,
      expectedNextTemplateId: "legs-shoulders",
      expectedNextName: "Ноги + Плечи",
      expectedPrimary: "Выполнено: 1 из 24",
      isCompleted: false
    },
    {
      name: "after the second workout next planned becomes the third template",
      completed: [
        createOrderedCycleTemplateCompletedWorkout("chest-back-biceps", 1),
        createOrderedCycleTemplateCompletedWorkout("legs-shoulders", 1)
      ],
      expectedCompletedCount: 2,
      expectedNextTemplateId: "back-chest-triceps",
      expectedNextName: "Спина основная + Грудь дополнительная + Трицепс",
      expectedPrimary: "Выполнено: 2 из 24",
      isCompleted: false
    },
    {
      name: "after the third workout next planned becomes the fourth template",
      completed: [
        createOrderedCycleTemplateCompletedWorkout("chest-back-biceps", 1),
        createOrderedCycleTemplateCompletedWorkout("legs-shoulders", 1),
        createOrderedCycleTemplateCompletedWorkout("back-chest-triceps", 1)
      ],
      expectedCompletedCount: 3,
      expectedNextTemplateId: "arms-side-rear-delt",
      expectedNextName: "Руки + Средняя / Задняя дельта",
      expectedPrimary: "Выполнено: 3 из 24",
      isCompleted: false
    },
    {
      name: "after the fourth workout next planned returns to the first template",
      completed: [
        createOrderedCycleTemplateCompletedWorkout("chest-back-biceps", 1),
        createOrderedCycleTemplateCompletedWorkout("legs-shoulders", 1),
        createOrderedCycleTemplateCompletedWorkout("back-chest-triceps", 1),
        createOrderedCycleTemplateCompletedWorkout("arms-side-rear-delt", 1)
      ],
      expectedCompletedCount: 4,
      expectedNextTemplateId: "chest-back-biceps",
      expectedNextName: "Грудь основная + Спина дополнительная + Бицепс",
      expectedPrimary: "Выполнено: 4 из 24",
      isCompleted: false
    },
    {
      name: "cycle is completed only when all 24 ordered slots are closed",
      completed: [
        ...Array.from({ length: 6 }, (_, index) => createOrderedCycleTemplateCompletedWorkout("chest-back-biceps", index + 1)),
        ...Array.from({ length: 6 }, (_, index) => createOrderedCycleTemplateCompletedWorkout("legs-shoulders", index + 1)),
        ...Array.from({ length: 6 }, (_, index) => createOrderedCycleTemplateCompletedWorkout("back-chest-triceps", index + 1)),
        ...Array.from({ length: 6 }, (_, index) => createOrderedCycleTemplateCompletedWorkout("arms-side-rear-delt", index + 1))
      ],
      expectedCompletedCount: 24,
      expectedNextTemplateId: "",
      expectedNextName: "",
      expectedPrimary: "Выполнено: 24 из 24",
      isCompleted: true
    }
  ];

  for (const scenario of scenarios) {
    const storage = createStorage();
    const cycle = createTestActiveCycle();
    storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
    storage.setItem(
      "hypertrophy_pwa_completed_workouts_v1",
      JSON.stringify([
        ...scenario.completed,
        {
          id: "legacy-history",
          completedAt: "2026-05-01T10:00:00.000Z",
          templateId: "chest-biceps",
          templateName: "Грудь + Бицепс",
          sourceWorkoutId: "legacy",
          exercises: [],
          summary: { exerciseCount: 6, recordedSetCount: 1 }
        }
      ])
    );

    const run = bootApp(storage);
    const dev = run.context.window.__workoutDev;
    const progress = dev.getActiveCycleProgress();
    const legacyHistoryRecord = dev.getCompletedWorkouts().find((item) => item.id === "legacy-history");

    assert.ok(progress, scenario.name);
    assert.ok(legacyHistoryRecord, scenario.name);
    assert.equal(legacyHistoryRecord.programId, "hypertrophy-default", scenario.name);
    assert.equal(legacyHistoryRecord.programName, "Программа 1", scenario.name);
    assert.equal(progress.completedCount, scenario.expectedCompletedCount, scenario.name);
    assert.equal(progress.nextTemplateId, scenario.expectedNextTemplateId, scenario.name);
    assert.equal(progress.nextTemplateName, scenario.expectedNextName, scenario.name);
    assert.equal(progress.isCompleted, scenario.isCompleted, scenario.name);
    assertTodayCycleLegacyFieldsHidden(run);
    assertTodayCycleVisualState(run, {
      programName: "Программа 1",
      meta: "6 недель · 24 тренировки",
      completed: scenario.expectedPrimary,
      plannedLabel: scenario.isCompleted ? "Статус:" : "Тренировка по плану:",
      plannedName: scenario.isCompleted ? "Цикл завершён" : scenario.expectedNextName
    });
    assert.equal(run.byId["#today-cycle-status"].textContent, scenario.isCompleted ? "Завершён" : "Активен", scenario.name);
  }
});

test("progress tab renders active cycle status and next planned workout", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "cycle-workout-1",
        cycleId: cycle.id,
        completedAt: "2026-06-08T10:00:00.000Z"
      })
    ])
  );

  const run = bootApp(storage, { now: "2026-06-08T12:00:00.000Z" });

  assert.equal(run.byId["#progress-cycle-status"].textContent, "Активен");
  assert.equal(run.byId["#progress-cycle-completed"].textContent, "Выполнено: 1 / 24 тренировок");
  assert.equal(run.byId["#progress-cycle-next"].textContent, "Ноги + Плечи");
  assert.doesNotMatch(run.byId["#progress-cycle-completed"].textContent, /Осталось:/);
  assert.match(run.byId["#progress-cycle-execution-list"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс[\s\S]*1 \/ 6/);
  assert.match(run.byId["#progress-cycle-execution-list"].innerHTML, /Ноги \+ Плечи[\s\S]*0 \/ 6/);
  assert.equal(run.byId["#progress-strength-note"].hidden, true);
  assert.match(run.byId["#progress-strength-list"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс/);
  assert.match(run.byId["#progress-strength-list"].innerHTML, /Недостаточно данных/);
  assert.equal(run.byId["#progress-muscle-control-status"].textContent, "Покрытие по плану");
  assert.equal(run.byId["#progress-muscle-control-list"].hidden, true);
  assert.match(run.byId["#progress-muscle-list"].innerHTML, /Грудь[\s\S]*последнее касание/i);
  assert.doesNotMatch(run.byId["#progress-muscle-list"].innerHTML, /подход/i);
  assert.doesNotMatch(run.byId["#progress-muscle-list"].innerHTML, /\d+\s+касани[еяй]/i);
  assert.doesNotMatch(run.byId["#progress-muscle-list"].innerHTML, /Подходы: 2 \/ 16/);
  assert.doesNotMatch(run.byId["#progress-muscle-list"].innerHTML, /Касания: 1 \/ 2/);
});

test("progress current block monitor uses the current program template count instead of a hardcoded 4", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const fiveTemplateProgram = createMockTrainingProgram("test-five", 5);

  dev.setAdditionalTrainingProgramsForTest([fiveTemplateProgram]);

  const started = dev.startActiveCycleForTest({ totalRotations: 6, programId: "test-five" });
  assert.equal(started.ok, true);
  assert.equal(run.byId["#progress-cycle-completed"].textContent, "Выполнено: 0 / 30 тренировок");

  run.byId["#progress-monitor-view-block-btn"].click();

  assert.equal(run.byId["#progress-cycle-completed"].textContent, "Выполнено: 0 / 5 тренировок");
  assert.equal(run.byId["#progress-monitor-view-cycle-btn"].getAttribute("aria-pressed"), "false");
  assert.equal(run.byId["#progress-monitor-view-block-btn"].getAttribute("aria-pressed"), "true");
  assert.equal(run.byId["#progress-monitor-gauge-container"].children.length, 2);
  assert.match(run.byId["#progress-monitor-gauge-container"].children[1].innerHTML, /today-cycle-visual-gauge-total"> \/ 5</);

  dev.resetAdditionalTrainingProgramsForTest();
});

test("progress current block mode keeps lower strength analytics on cycle data", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "cycle-workout-1",
        cycleId: cycle.id,
        completedAt: "2026-06-08T10:00:00.000Z"
      })
    ])
  );

  const run = bootApp(storage, { now: "2026-06-08T12:00:00.000Z" });
  const cycleStrengthSummaryBadge = run.byId["#progress-strength-summary-badge"].textContent;
  const cycleStrengthSummaryNote = run.byId["#progress-strength-summary-note"].textContent;
  const cycleStrengthMetricListHtml = run.byId["#progress-strength-metric-list"].innerHTML;
  const cycleStrengthArchiveHtml = run.byId["#progress-strength-list"].innerHTML;

  run.byId["#progress-monitor-view-block-btn"].click();

  assert.equal(run.byId["#progress-cycle-completed"].textContent, "Выполнено: 1 / 4 тренировок");
  assert.equal(run.byId["#progress-strength-summary-badge"].textContent, cycleStrengthSummaryBadge);
  assert.equal(run.byId["#progress-strength-summary-note"].textContent, cycleStrengthSummaryNote);
  assert.equal(run.byId["#progress-strength-metric-list"].innerHTML, cycleStrengthMetricListHtml);
  assert.equal(run.byId["#progress-strength-list"].innerHTML, cycleStrengthArchiveHtml);
  assert.doesNotMatch(run.byId["#progress-strength-summary-note"].textContent, /текущего блока/i);
});

test("today template list highlight follows the next planned workout after completed saves", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.startActiveCycleForTest({ totalRotations: 6 }).ok, true);
  assertTodayCycleVisualState(run, {
    programName: "Программа 1",
    meta: "6 недель · 24 тренировки",
    completed: "Выполнено: 0 из 24",
    plannedName: "Грудь основная + Спина дополнительная + Бицепс"
  });
  assert.equal(getHighlightedTodayTemplateId(run.byId["#today-template-list"].innerHTML), "chest-back-biceps");

  dev.addSetForTest(dev.getState().exercises[0].id, {
    weight: 40,
    reps: 10,
    rir: 1,
    techniqueQuality: "normal",
    failure: false
  });
  assert.equal(dev.completeWorkoutForTest({ skipConfirm: true }).ok, true);

  let progress = dev.getActiveCycleProgress();
  assert.equal(dev.getActiveWorkoutTemplateId(), "chest-back-biceps");
  assert.equal(progress.nextTemplateId, "legs-shoulders");
  assert.equal(run.byId["#today-cycle-visual-planned-name"].textContent, "Ноги + Плечи");
  assert.equal(run.byId["#today-cycle-visual-completed"].textContent, "Выполнено: 1 из 24");
  assert.equal(getHighlightedTodayTemplateId(run.byId["#today-template-list"].innerHTML), progress.nextTemplateId);

  const openedNext = dev.openNextPlannedWorkoutForTest();
  assert.equal(openedNext.ok, true);
  assert.equal(openedNext.templateId, "legs-shoulders");

  dev.addSetForTest(dev.getState().exercises[0].id, {
    weight: 120,
    reps: 12,
    rir: 1,
    techniqueQuality: "normal",
    failure: false
  });
  assert.equal(dev.completeWorkoutForTest({ skipConfirm: true }).ok, true);

  progress = dev.getActiveCycleProgress();
  assert.equal(dev.getActiveWorkoutTemplateId(), "legs-shoulders");
  assert.equal(progress.nextTemplateId, "back-chest-triceps");
  assert.equal(run.byId["#today-cycle-visual-planned-name"].textContent, "Спина основная + Грудь дополнительная + Трицепс");
  assert.equal(run.byId["#today-cycle-visual-completed"].textContent, "Выполнено: 2 из 24");
  assert.equal(getHighlightedTodayTemplateId(run.byId["#today-template-list"].innerHTML), progress.nextTemplateId);
});

test("today template list highlight follows the next planned workout in Program 2", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.selectPendingTrainingProgramForTest("hypertrophy-program-2").ok, true);
  assert.equal(dev.startActiveCycleForTest({ totalRotations: 6, programId: "hypertrophy-program-2" }).ok, true);
  assertTodayCycleVisualState(run, {
    programName: "Программа 2",
    meta: "6 недель · 24 тренировки",
    completed: "Выполнено: 0 из 24",
    plannedName: "Грудь + Бицепс"
  });
  assert.equal(getHighlightedTodayTemplateId(run.byId["#today-template-list"].innerHTML), "program-2-chest-biceps");

  dev.addSetForTest(dev.getState().exercises[0].id, {
    weight: 60,
    reps: 8,
    rir: 1,
    techniqueQuality: "normal",
    failure: false
  });
  assert.equal(dev.completeWorkoutForTest({ skipConfirm: true }).ok, true);

  const progress = dev.getActiveCycleProgress();
  assert.equal(dev.getActiveWorkoutTemplateId(), "program-2-chest-biceps");
  assert.equal(progress.nextTemplateId, "program-2-back-triceps");
  assert.equal(run.byId["#today-cycle-visual-planned-name"].textContent, "Спина + Трицепс");
  assert.equal(run.byId["#today-cycle-visual-completed"].textContent, "Выполнено: 1 из 24");
  assert.equal(getHighlightedTodayTemplateId(run.byId["#today-template-list"].innerHTML), progress.nextTemplateId);
});

test("without active cycle manual template selection keeps the existing highlight behavior", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const selectResult = dev.selectWorkoutTemplate("back-chest-triceps", { skipConfirm: true });
  assert.equal(selectResult.ok, true);
  assert.equal(dev.getActiveCycle(), null);
  assertTodayCycleVisualHidden(run);
  assert.equal(run.byId["#today-current-workout"].textContent, "Спина основная + Грудь дополнительная + Трицепс");
  assert.equal(getHighlightedTodayTemplateId(run.byId["#today-template-list"].innerHTML), "back-chest-triceps");
});

test("progress tab shows calm empty cycle state without active cycle", () => {
  const run = bootApp();

  assert.equal(run.byId["#progress-cycle-status"].textContent, "Не запущен");
  assert.equal(run.byId["#progress-cycle-completed"].textContent, "Активный цикл не запущен");
  assert.equal(run.byId["#progress-cycle-next"].textContent, "—");
  assert.equal(run.byId["#progress-cycle-execution-note"].hidden, false);
  assert.equal(run.byId["#progress-strength-note"].hidden, false);
  assert.equal(
    run.byId["#progress-strength-note"].textContent,
    "Начните активный цикл, чтобы видеть динамику по упражнениям текущего цикла."
  );
  assert.equal(run.byId["#progress-strength-list"].innerHTML, "");
  assert.equal(run.byId["#progress-muscle-control-status"].textContent, "Недостаточно истории для контроля");
});

test("strength progress creates four template cards and summary counts slots instead of sets", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));

  const run = bootApp(storage);
  const overview = run.context.window.__workoutDev.getProgressOverview();
  const strength = overview.strengthProgress;

  assert.equal(strength.hasCycle, true);
  assert.equal(strength.items.length, 4);
  assert.equal(strength.items[0].templateId, "chest-back-biceps");
  assert.equal(strength.items[0].exercises.length, 6);
  assert.equal(
    strength.items[0].summaryItems.find((item) => item.categoryId === "insufficient_data").count,
    6
  );
  assert.equal(
    strength.items[1].summaryItems.reduce((total, item) => total + item.count, 0),
    strength.items[1].exercises.length
  );
  const html = run.byId["#progress-strength-list"].innerHTML;
  assert.match(html, /Грудь основная \+ Спина дополнительная \+ Бицепс/);
  assert.match(html, /Ноги \+ Плечи/);
  assert.match(html, /Спина основная \+ Грудь дополнительная \+ Трицепс/);
  assert.match(html, /Руки \+ Средняя \/ Задняя дельта/);
  assert.match(html, /Недостаточно данных[\s\S]*6/);
  assert.doesNotMatch(html, /Попытка веса не закрепилась[\s\S]*0/);
  assert.doesNotMatch(html, /Вес вырос[\s\S]*0/);
  assert.doesNotMatch(html, /Повторы выросли[\s\S]*0/);
  assert.doesNotMatch(html, /Без прогресса[\s\S]*0/);
});

test("strength progress template cards work as an accordion and do not persist ui state", () => {
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const strengthList = run.byId["#progress-strength-list"];
  const strengthClickHandlers = strengthList.listeners.click || [];
  const clickStrengthTemplate = (templateId) => {
    const target = {
      parentElement: null,
      parentNode: null,
      getAttribute(name) {
        return name === "data-progress-strength-template-id" ? templateId : null;
      }
    };
    for (const handler of strengthClickHandlers) {
      handler({ target, currentTarget: strengthList, preventDefault() {} });
    }
  };
  const getExpandedIds = () => JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthTemplateIds));
  const getRenderedCardCount = () => (strengthList.innerHTML.match(/class="progress-strength-details"/g) || []).length;
  const getHiddenCardCount = () => (strengthList.innerHTML.match(/class="progress-strength-details" hidden/g) || []).length;
  const getVisibleCardCount = () => getRenderedCardCount() - getHiddenCardCount();
  const templateCount = dev.getProgressOverview().strengthProgress.items.length;

  assert.deepEqual(getExpandedIds(), []);
  assert.equal(getRenderedCardCount(), templateCount);
  assert.equal(getHiddenCardCount(), templateCount);
  assert.equal(getVisibleCardCount(), 0);

  clickStrengthTemplate("chest-back-biceps");
  assert.deepEqual(getExpandedIds(), ["chest-back-biceps"]);
  assert.equal(getRenderedCardCount(), templateCount);
  assert.equal(getHiddenCardCount(), templateCount - 1);
  assert.equal(getVisibleCardCount(), 1);

  clickStrengthTemplate("legs-shoulders");
  assert.deepEqual(getExpandedIds(), ["legs-shoulders"]);
  assert.equal(getRenderedCardCount(), templateCount);
  assert.equal(getHiddenCardCount(), templateCount - 1);
  assert.equal(getVisibleCardCount(), 1);

  clickStrengthTemplate("legs-shoulders");
  assert.deepEqual(getExpandedIds(), []);
  assert.equal(getRenderedCardCount(), templateCount);
  assert.equal(getHiddenCardCount(), templateCount);
  assert.equal(getVisibleCardCount(), 0);

  clickStrengthTemplate("back-chest-triceps");
  assert.deepEqual(getExpandedIds(), ["back-chest-triceps"]);
  assert.equal(getRenderedCardCount(), templateCount);
  assert.equal(getHiddenCardCount(), templateCount - 1);
  assert.equal(getVisibleCardCount(), 1);
  assert.ok(getExpandedIds().length <= 1);

  const secondRun = bootApp(storage);
  const secondRunStrengthList = secondRun.byId["#progress-strength-list"];
  const secondRunRenderedCardCount = () => (secondRunStrengthList.innerHTML.match(/class="progress-strength-details"/g) || []).length;
  const secondRunHiddenCardCount = () => (secondRunStrengthList.innerHTML.match(/class="progress-strength-details" hidden/g) || []).length;
  assert.deepEqual(
    JSON.parse(JSON.stringify(secondRun.context.window.__workoutDev.getProgressUiState().expandedStrengthTemplateIds)),
    []
  );
  assert.equal(secondRunRenderedCardCount(), templateCount);
  assert.equal(secondRunHiddenCardCount(), templateCount);
});

test("strength archive resets nested state when the whole footer archive is collapsed", () => {
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const archiveToggleButton = run.byId["#progress-strength-details-toggle-btn"];
  const archiveContent = run.byId["#progress-strength-details-content"];
  const strengthList = run.byId["#progress-strength-list"];
  const metricListHtmlBeforeArchiveToggle = run.byId["#progress-strength-metric-list"].innerHTML;
  const chestTemplate = dev.getProgressOverview().strengthProgress.items.find((item) => item.templateId === "chest-back-biceps");
  assert.ok(chestTemplate);

  const firstExerciseKey = dev.getProgressStrengthExerciseKeyForTest("chest-back-biceps", chestTemplate.exercises[0]);
  const getTemplateCardHtml = (sourceHtml, templateId, nextTemplateId) => {
    const startToken = `data-progress-strength-card-id="${templateId}"`;
    const startIndex = sourceHtml.indexOf(startToken);
    assert.notEqual(startIndex, -1);
    if (!nextTemplateId) {
      return sourceHtml.slice(startIndex);
    }

    const nextStartToken = `data-progress-strength-card-id="${nextTemplateId}"`;
    const nextIndex = sourceHtml.indexOf(nextStartToken, startIndex + startToken.length);
    return sourceHtml.slice(startIndex, nextIndex === -1 ? sourceHtml.length : nextIndex);
  };
  const getExpandedExerciseButtonCount = (templateHtml) =>
    (templateHtml.match(/class="secondary-action-btn progress-strength-exercise-toggle-btn"[^>]*aria-expanded="true"/g) || []).length;
  const getExpandedTemplateButtonCount = (templateHtml) =>
    (templateHtml.match(/class="secondary-action-btn progress-strength-toggle-btn"[^>]*aria-expanded="true"/g) || []).length;
  const getHiddenExerciseDetailsCount = (templateHtml) =>
    (templateHtml.match(/class="progress-strength-exercise-details" hidden/g) || []).length;

  assert.equal(archiveContent.hidden, true);
  assert.equal(archiveToggleButton.getAttribute("aria-expanded"), "false");
  assert.equal(run.byId["#progress-strength-metric-details"].hidden, true);

  archiveToggleButton.click();

  assert.equal(archiveContent.hidden, false);
  assert.equal(archiveToggleButton.getAttribute("aria-expanded"), "true");
  assert.equal(dev.toggleProgressStrengthTemplateForTest("chest-back-biceps"), true);
  assert.equal(dev.toggleProgressStrengthExerciseForTest(firstExerciseKey), true);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthTemplateIds)), ["chest-back-biceps"]);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthExerciseKeys)), [firstExerciseKey]);

  let html = strengthList.innerHTML;
  let chestTemplateHtml = getTemplateCardHtml(html, "chest-back-biceps", "legs-shoulders");
  assert.equal(getExpandedTemplateButtonCount(chestTemplateHtml), 1);
  assert.equal(getExpandedExerciseButtonCount(chestTemplateHtml), 1);
  assert.equal(getHiddenExerciseDetailsCount(chestTemplateHtml), chestTemplate.exercises.length - 1);

  archiveToggleButton.click();

  assert.equal(archiveContent.hidden, true);
  assert.equal(archiveToggleButton.getAttribute("aria-expanded"), "false");
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthTemplateIds)), []);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthExerciseKeys)), []);
  assert.equal(run.byId["#progress-strength-metric-details"].hidden, true);
  assert.equal(run.byId["#progress-strength-metric-list"].innerHTML, metricListHtmlBeforeArchiveToggle);

  archiveToggleButton.click();

  assert.equal(archiveContent.hidden, false);
  assert.equal(archiveToggleButton.getAttribute("aria-expanded"), "true");
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthTemplateIds)), []);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthExerciseKeys)), []);
  assert.equal(run.byId["#progress-strength-metric-details"].hidden, true);
  assert.equal(run.byId["#progress-strength-metric-list"].innerHTML, metricListHtmlBeforeArchiveToggle);

  html = strengthList.innerHTML;
  chestTemplateHtml = getTemplateCardHtml(html, "chest-back-biceps", "legs-shoulders");
  assert.equal(getExpandedTemplateButtonCount(chestTemplateHtml), 0);
  assert.equal(getExpandedExerciseButtonCount(chestTemplateHtml), 0);
  assert.equal(getHiddenExerciseDetailsCount(chestTemplateHtml), chestTemplate.exercises.length);
});

test("strength progress scrolls to template card only when expanding and keeps overview data unchanged", () => {
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const beforeOverview = JSON.stringify(dev.getProgressOverview().strengthProgress);
  const firstSelector = '[data-progress-strength-card-id="chest-back-biceps"]';
  const secondSelector = '[data-progress-strength-card-id="legs-shoulders"]';

  assert.equal(dev.toggleProgressStrengthTemplateForTest("chest-back-biceps"), true);
  assert.equal(run.selectorElements[firstSelector].scrollIntoViewCalls.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(run.selectorElements[firstSelector].scrollIntoViewCalls[0])), {
    block: "start",
    inline: "nearest"
  });

  assert.equal(dev.toggleProgressStrengthTemplateForTest("chest-back-biceps"), true);
  assert.equal(run.selectorElements[firstSelector].scrollIntoViewCalls.length, 1);

  assert.equal(dev.toggleProgressStrengthTemplateForTest("legs-shoulders"), true);
  assert.equal(run.selectorElements[secondSelector].scrollIntoViewCalls.length, 1);

  const afterOverview = JSON.stringify(dev.getProgressOverview().strengthProgress);
  assert.equal(afterOverview, beforeOverview);
});

test("strength progress keeps context strict by cycle template slot and selected exercise", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        templateId: "back-chest-triceps",
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        exerciseName: "Жим штанги лёжа на горизонтальной скамье",
        completedAt: "2026-06-02T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 90, reps: 10 },
          { setNumber: 2, weight: 90, reps: 9 },
          { setNumber: 3, weight: 90, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        templateId: "chest-back-biceps",
        slotId: "chest-upper-press",
        selectedExerciseId: "barbell-bench-press",
        exerciseName: "Жим штанги лёжа на горизонтальной скамье",
        completedAt: "2026-06-03T10:00:00.000Z",
        plannedSets: 4,
        sets: [
          { setNumber: 1, weight: 80, reps: 10 },
          { setNumber: 2, weight: 80, reps: 9 },
          { setNumber: 3, weight: 80, reps: 8 },
          { setNumber: 4, weight: 80, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycleId: "cycle-other-1",
        templateId: "chest-back-biceps",
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        exerciseName: "Жим штанги лёжа на горизонтальной скамье",
        completedAt: "2026-06-04T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 95, reps: 10 },
          { setNumber: 2, weight: 95, reps: 9 },
          { setNumber: 3, weight: 95, reps: 8 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const strength = run.context.window.__workoutDev.getProgressOverview().strengthProgress;
  const chestTemplate = strength.items.find((item) => item.templateId === "chest-back-biceps");
  const benchItem = chestTemplate.exercises.find((item) => item.exerciseName === "Жим штанги лёжа на горизонтальной скамье");

  assert.equal(benchItem.categoryId, "insufficient_data");
  assert.equal(benchItem.previousText, "данных нет");
  assert.equal(benchItem.bestText, "Недостаточно рабочего профиля для сравнения");
});

test("strength progress needs two comparable profiles for weight and reps progress but keeps task from one working profile", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-03T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 30, reps: 11 },
          { setNumber: 2, weight: 30, reps: 10 },
          { setNumber: 3, weight: 30, reps: 10 },
          { setNumber: 4, weight: 30, reps: 9 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const chestTemplate = dev
    .getProgressOverview()
    .strengthProgress.items.find((item) => item.templateId === "chest-back-biceps");
  const incline = chestTemplate.exercises.find((item) => item.selectedExerciseId === "incline-dumbbell-press");

  assert.equal(incline.categoryId, "insufficient_data");
  assert.equal(incline.categoryLabel, "Недостаточно данных");
  assert.equal(incline.startText, "30×11 / 30×10 / 30×10 / 30×9");
  assert.equal(incline.previousText, "30×11 / 30×10 / 30×10 / 30×9");
  assert.equal(incline.bestText, "30×11 / 30×10 / 30×10 / 30×9");
  assert.equal(incline.weightProgressText, "Прогресс веса: недостаточно данных");
  assert.equal(incline.repsProgressText, "Прогресс по повторам: недостаточно данных");
  assert.equal(incline.taskText, "можно попробовать небольшой шаг вверх.");
});

test("first completed workout in cycle does not show no-growth weight or reps progress", () => {
  const storage = createStorage();
  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  assert.equal(dev.startActiveCycleForTest().ok, true);

  [
    { weight: "40", reps: "10" },
    { weight: "40", reps: "8" },
    { weight: "40", reps: "7" }
  ].forEach((set) => {
    assert.equal(dev.addSetFromFormForTest("slot-chest-main-press", set), true);
  });
  assert.equal(dev.completeWorkoutForTest({ skipConfirm: true }).ok, true);

  const chestTemplate = dev
    .getProgressOverview()
    .strengthProgress.items.find((item) => item.templateId === "chest-back-biceps");
  const bench = chestTemplate.exercises.find((item) => item.selectedExerciseId === "barbell-bench-press");

  assert.equal(bench.categoryId, "insufficient_data");
  assert.equal(bench.weightProgressText, "Прогресс веса: недостаточно данных");
  assert.equal(bench.repsProgressText, "Прогресс по повторам: недостаточно данных");
  assert.match(bench.taskText, /можно попробовать небольшой шаг вверх|держи вес и добирай повторы/);
  assert.doesNotMatch(`${bench.weightProgressText} ${bench.repsProgressText}`, /без роста веса|без роста повторов/);
});

test("strength progress keeps previous and task from one heavy profile but comparison rows stay insufficient", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        exerciseName: "Жим штанги лёжа на горизонтальной скамье",
        plannedSets: 3,
        completedAt: "2026-06-03T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 90, reps: 5 },
          { setNumber: 2, weight: 90, reps: 3 },
          { setNumber: 3, weight: 90, reps: 3 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const chestTemplate = dev
    .getProgressOverview()
    .strengthProgress.items.find((item) => item.templateId === "chest-back-biceps");
  const bench = chestTemplate.exercises.find((item) => item.selectedExerciseId === "barbell-bench-press");

  assert.equal(bench.categoryId, "insufficient_data");
  assert.equal(bench.previousText, "90×5 / 90×3 / 90×3");
  assert.equal(bench.startText, "90×5 / 90×3 / 90×3");
  assert.equal(bench.bestText, "90×5 / 90×3 / 90×3");
  assert.equal(bench.weightProgressText, "Прогресс веса: недостаточно данных");
  assert.equal(bench.repsProgressText, "Прогресс по повторам: недостаточно данных");
  assert.equal(bench.taskText, "закрепи или снизь вес, верни подходы в рабочий диапазон.");
});

test("strength progress counts two below-range factual profiles as weight progress", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        exerciseName: "Жим штанги лёжа на горизонтальной скамье",
        plannedSets: 3,
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 90, reps: 6 },
          { setNumber: 2, weight: 90, reps: 5 },
          { setNumber: 3, weight: 90, reps: 5 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        exerciseName: "Жим штанги лёжа на горизонтальной скамье",
        plannedSets: 3,
        completedAt: "2026-06-05T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 92.5, reps: 6 },
          { setNumber: 2, weight: 92.5, reps: 5 },
          { setNumber: 3, weight: 92.5, reps: 5 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const chestTemplate = dev
    .getProgressOverview()
    .strengthProgress.items.find((item) => item.templateId === "chest-back-biceps");
  const bench = chestTemplate.exercises.find((item) => item.selectedExerciseId === "barbell-bench-press");

  assert.equal(bench.categoryId, "weight_up");
  assert.equal(bench.startText, "90×6 / 90×5 / 90×5");
  assert.equal(bench.previousText, "92.5×6 / 92.5×5 / 92.5×5");
  assert.equal(bench.bestText, "92.5×6 / 92.5×5 / 92.5×5");
  assert.equal(bench.weightProgressText, "Прогресс веса: 1 повышение · 90 → 92.5 кг");
  assert.equal(bench.repsProgressText, "Прогресс по повторам: без отдельного роста повторов");
  assert.notEqual(bench.bestText, "Недостаточно рабочего профиля для сравнения");
});

test("strength progress counts first above-range profile and second in-range profile as weight progress", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 56, reps: 15 },
          { setNumber: 2, weight: 56, reps: 12 },
          { setNumber: 3, weight: 56, reps: 11 },
          { setNumber: 4, weight: 56, reps: 9 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-05T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 60, reps: 12 },
          { setNumber: 2, weight: 60, reps: 11 },
          { setNumber: 3, weight: 60, reps: 10 },
          { setNumber: 4, weight: 60, reps: 9 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const chestTemplate = dev
    .getProgressOverview()
    .strengthProgress.items.find((item) => item.templateId === "chest-back-biceps");
  const incline = chestTemplate.exercises.find((item) => item.selectedExerciseId === "incline-dumbbell-press");

  assert.equal(incline.categoryId, "weight_up");
  assert.equal(incline.startText, "56×15 / 56×12 / 56×11 / 56×9");
  assert.equal(incline.previousText, "60×12 / 60×11 / 60×10 / 60×9");
  assert.equal(incline.bestText, "60×12 / 60×11 / 60×10 / 60×9");
  assert.equal(incline.weightProgressText, "Прогресс веса: 1 повышение · 56 → 60 кг");
  assert.equal(incline.repsProgressText, "Прогресс по повторам: без отдельного роста повторов");
});

test("strength progress counts the exported back and chest profiles as secured weight progress", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  const completed = [
    [
      "back-main-vertical-pull",
      "lat-pulldown-close-neutral-grip",
      "Тяга верхнего блока к груди узким нейтральным хватом",
      4,
      "2026-07-07T10:00:00.000Z",
      [[80, 16], [85, 11], [85, 10], [85, 10]],
      "back",
      "Спина"
    ],
    [
      "back-main-vertical-pull",
      "lat-pulldown-close-neutral-grip",
      "Тяга верхнего блока к груди узким нейтральным хватом",
      4,
      "2026-07-12T10:00:00.000Z",
      [[90, 15], [95, 10], [95, 9], [95, 9]],
      "back",
      "Спина"
    ],
    [
      "chest-upper-press",
      "machine-chest-press-upper",
      "Рычажный жим от груди сидя, акцент на верх груди",
      3,
      "2026-07-07T10:00:00.000Z",
      [[40, 13], [40, 8], [40, 8], [40, 9]],
      "chest",
      "Грудь"
    ],
    [
      "chest-upper-press",
      "machine-chest-press-upper",
      "Рычажный жим от груди сидя, акцент на верх груди",
      3,
      "2026-07-12T10:00:00.000Z",
      [[45, 15], [45, 9], [45, 8]],
      "chest",
      "Грудь"
    ]
  ].map(([slotId, selectedExerciseId, exerciseName, plannedSets, completedAt, sets, targetMuscle, targetMuscleLabel]) =>
    createProgressExerciseCompletedWorkout({
      cycle,
      templateId: "back-chest-triceps",
      slotId,
      selectedExerciseId,
      exerciseName,
      plannedSets,
      completedAt,
      sets: sets.map(([weight, reps], index) => ({ setNumber: index + 1, weight, reps })),
      targetMuscle,
      targetMuscleLabel
    })
  );

  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem("hypertrophy_pwa_completed_workouts_v1", JSON.stringify(completed));

  const run = bootApp(storage);
  const strength = run.context.window.__workoutDev.getProgressOverview().strengthProgress;
  const template = strength.items.find((item) => item.templateId === "back-chest-triceps");
  const summary = Object.fromEntries(template.summaryItems.map((item) => [item.categoryId, item.count]));
  const pulldown = template.exercises.find((item) => item.selectedExerciseId === "lat-pulldown-close-neutral-grip");
  const chestPress = template.exercises.find((item) => item.selectedExerciseId === "machine-chest-press-upper");

  assert.equal(pulldown.categoryId, "weight_up");
  assert.equal(pulldown.startText, "80×16 / 85×11 / 85×10 / 85×10");
  assert.equal(pulldown.bestText, "90×15 / 95×10 / 95×9 / 95×9");
  assert.equal(pulldown.weightProgressText, "Прогресс веса: 1 повышение · 80 → 90 кг");
  assert.equal(pulldown.failedAttemptText, "");
  assert.equal(chestPress.categoryId, "weight_up");
  assert.equal(chestPress.bestText, "45×15 / 45×9 / 45×8");
  assert.equal(chestPress.weightProgressText, "Прогресс веса: 1 повышение · 40 → 45 кг");
  assert.equal(chestPress.failedAttemptText, "");
  assert.equal(summary.weight_up, 2);
  assert.equal(summary.failed_weight_attempt, 0);
});

test("strength progress switches to comparable analytics after two comparable profiles and keeps previous as latest display", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 46, reps: 15 },
          { setNumber: 2, weight: 46, reps: 12 },
          { setNumber: 3, weight: 46, reps: 11 },
          { setNumber: 4, weight: 46, reps: 9 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-05T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 50, reps: 10 },
          { setNumber: 2, weight: 50, reps: 9 },
          { setNumber: 3, weight: 50, reps: 8 },
          { setNumber: 4, weight: 50, reps: 7 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-09T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 52.5, reps: 10 },
          { setNumber: 2, weight: 52.5, reps: 9 },
          { setNumber: 3, weight: 52.5, reps: 8 },
          { setNumber: 4, weight: 52.5, reps: 7 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const chestTemplate = dev
    .getProgressOverview()
    .strengthProgress.items.find((item) => item.templateId === "chest-back-biceps");
  const incline = chestTemplate.exercises.find((item) => item.selectedExerciseId === "incline-dumbbell-press");

  assert.equal(incline.categoryId, "weight_up");
  assert.equal(incline.startText, "46×15 / 46×12 / 46×11 / 46×9");
  assert.equal(incline.previousText, "52.5×10 / 52.5×9 / 52.5×8 / 52.5×7");
  assert.equal(incline.bestText, "52.5×10 / 52.5×9 / 52.5×8 / 52.5×7");
  assert.equal(incline.weightProgressText, "Прогресс веса: 2 повышения · 46 → 50 → 52.5 кг");
  assert.equal(incline.repsProgressText, "Прогресс по повторам: без отдельного роста повторов");
});

test("strength progress counts real repeated chest workout examples above range as factual progress", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle({
    templateSnapshot: [
      {
        templateId: "chest-back-biceps",
        templateName: "Грудь основная + Спина дополнительная + Бицепс",
        orderIndex: 0,
        exercises: [
          {
            slotId: "chest-main-press",
            slotName: "Грудь: горизонтальный жим",
            selectedExerciseId: "selectorized-seated-chest-press-mid",
            plannedSets: 3
          }
        ]
      }
    ]
  });
  const completed = [
    ["chest-upper-press", "incline-dumbbell-press", "Жим гантелей на наклонной скамье", 4, "2026-07-07T15:04:06.750Z", [[56, 15], [56, 12], [56, 11], [56, 9]]],
    ["chest-upper-press", "incline-dumbbell-press", "Жим гантелей на наклонной скамье", 4, "2026-07-12T16:19:40.438Z", [[60, 15], [60, 12], [60, 12], [60, 12]]],
    ["chest-main-press", "selectorized-seated-chest-press-mid", "Жим в грузоблочном тренажёре сидя на среднюю грудь", 3, "2026-07-07T15:04:06.750Z", [[65, 13], [65, 11], [65, 11], [65, 9]]],
    ["chest-main-press", "selectorized-seated-chest-press-mid", "Жим в грузоблочном тренажёре сидя на среднюю грудь", 3, "2026-07-12T16:19:40.438Z", [[70, 13], [70, 10], [70, 10]]],
    ["chest-fly", "low-to-high-cable-fly", "Сведение рук в кроссовере снизу вверх", 3, "2026-07-07T15:04:06.750Z", [[36, 15], [36, 12], [36, 11]]],
    ["chest-fly", "low-to-high-cable-fly", "Сведение рук в кроссовере снизу вверх", 3, "2026-07-12T16:19:40.438Z", [[46, 12], [46, 11], [46, 10]]],
    ["back-lat-isolation", "straight-arm-pulldown", "Прямая тяга верхнего блока на широчайшие", 3, "2026-07-07T15:04:06.750Z", [[27.5, 16], [27.5, 15], [27.5, 12], [27.5, 12]]],
    ["back-lat-isolation", "straight-arm-pulldown", "Прямая тяга верхнего блока на широчайшие", 3, "2026-07-12T16:19:40.438Z", [[32.5, 15], [32.5, 14], [32.5, 11]]],
    ["back-second-horizontal-pull", "seated-cable-row-medium-neutral-grip", "Горизонтальная тяга нижнего блока сидя средним нейтральным хватом", 3, "2026-07-07T15:04:06.750Z", [[65, 12], [65, 12], [65, 12]]],
    ["back-second-horizontal-pull", "seated-cable-row-medium-neutral-grip", "Горизонтальная тяга нижнего блока сидя средним нейтральным хватом", 3, "2026-07-12T16:19:40.438Z", [[75, 11], [75, 10], [75, 9]]],
    ["biceps-finish", "machine-preacher-curl", "Сгибание рук на бицепс в тренажёре Скотта", 4, "2026-07-07T15:04:06.750Z", [[25, 12], [25, 10], [25, 10], [25, 10]]],
    ["biceps-finish", "machine-preacher-curl", "Сгибание рук на бицепс в тренажёре Скотта", 4, "2026-07-12T16:19:40.438Z", [[25, 15], [25, 10], [25, 10], [25, 11]]]
  ].map(([slotId, selectedExerciseId, exerciseName, plannedSets, completedAt, sets]) =>
    createProgressExerciseCompletedWorkout({
      cycle,
      slotId,
      selectedExerciseId,
      exerciseName,
      plannedSets,
      completedAt,
      sets: sets.map(([weight, reps], index) => ({ setNumber: index + 1, weight, reps }))
    })
  );

  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem("hypertrophy_pwa_completed_workouts_v1", JSON.stringify(completed));

  const run = bootApp(storage);
  const strength = run.context.window.__workoutDev.getProgressOverview().strengthProgress;
  const chestTemplate = strength.items.find((item) => item.templateId === "chest-back-biceps");
  const summary = Object.fromEntries(chestTemplate.summaryItems.map((item) => [item.categoryId, item.count]));
  const getExercise = (selectedExerciseId) => chestTemplate.exercises.find((item) => item.selectedExerciseId === selectedExerciseId);

  assert.equal(summary.weight_up, 5);
  assert.equal(summary.reps_up, 1);
  assert.equal(summary.insufficient_data, 0);
  assert.equal(getExercise("incline-dumbbell-press").categoryId, "weight_up");
  assert.equal(getExercise("incline-dumbbell-press").weightProgressText, "Прогресс веса: 1 повышение · 56 → 60 кг");
  assert.equal(getExercise("selectorized-seated-chest-press-mid").categoryId, "weight_up");
  assert.equal(getExercise("selectorized-seated-chest-press-mid").startText, "65×13 / 65×11 / 65×11 · +1 доп.");
  assert.equal(getExercise("selectorized-seated-chest-press-mid").weightProgressText, "Прогресс веса: 1 повышение · 65 → 70 кг");
  assert.equal(getExercise("straight-arm-pulldown").categoryId, "weight_up");
  assert.equal(getExercise("straight-arm-pulldown").weightProgressText, "Прогресс веса: 1 повышение · 27.5 → 32.5 кг");
  assert.equal(getExercise("low-to-high-cable-fly").categoryId, "weight_up");
  assert.equal(getExercise("seated-cable-row-medium-neutral-grip").categoryId, "weight_up");
  assert.equal(getExercise("machine-preacher-curl").categoryId, "reps_up");
  assert.equal(getExercise("machine-preacher-curl").repsProgressText, "Прогресс по повторам: +4 повторов при том же весе");
  assert.doesNotMatch(run.byId["#progress-strength-list"].innerHTML, /rangeStatus|above_range|below_range|isValidPerformance/);
});

test("strength progress keeps slight below-range weight increase factual and not failed", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 65, reps: 12 },
          { setNumber: 2, weight: 65, reps: 11 },
          { setNumber: 3, weight: 65, reps: 10 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        completedAt: "2026-06-05T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 70, reps: 8 },
          { setNumber: 2, weight: 70, reps: 7 },
          { setNumber: 3, weight: 70, reps: 7 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const bench = getStrengthExerciseFromOverview(run, "chest-back-biceps", (item) => item.selectedExerciseId === "barbell-bench-press");

  assert.equal(bench.categoryId, "weight_up");
  assert.equal(bench.categoryLabel, "Вес вырос");
  assert.equal(bench.failedAttemptText, "");
  assert.equal(bench.weightProgressText, "Прогресс веса: 1 повышение · 65 → 70 кг");
});

test("strength progress keeps failed heavy jump out of best entry", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 65, reps: 12 },
          { setNumber: 2, weight: 65, reps: 11 },
          { setNumber: 3, weight: 65, reps: 10 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        completedAt: "2026-06-05T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 90, reps: 3 },
          { setNumber: 2, weight: 90, reps: 2 },
          { setNumber: 3, weight: 90, reps: 2 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const bench = getStrengthExerciseFromOverview(run, "chest-back-biceps", (item) => item.selectedExerciseId === "barbell-bench-press");

  assert.equal(bench.categoryId, "failed_weight_attempt");
  assert.equal(bench.previousText, "90×3 / 90×2 / 90×2");
  assert.equal(bench.bestText, "65×12 / 65×11 / 65×10");
  assert.equal(bench.weightProgressText, "Прогресс веса: попытка повышения веса не закрепилась");
  assert.equal(bench.failedAttemptText, "");
});

test("strength progress keeps best established profile after fourth failed attempt", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 65, reps: 10 },
          { setNumber: 2, weight: 65, reps: 9 },
          { setNumber: 3, weight: 65, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        completedAt: "2026-06-04T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 70, reps: 10 },
          { setNumber: 2, weight: 70, reps: 9 },
          { setNumber: 3, weight: 70, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        completedAt: "2026-06-07T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 72.5, reps: 10 },
          { setNumber: 2, weight: 72.5, reps: 9 },
          { setNumber: 3, weight: 72.5, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        completedAt: "2026-06-10T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 90, reps: 3 },
          { setNumber: 2, weight: 90, reps: 2 },
          { setNumber: 3, weight: 90, reps: 2 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const bench = getStrengthExerciseFromOverview(run, "chest-back-biceps", (item) => item.selectedExerciseId === "barbell-bench-press");

  assert.equal(bench.categoryId, "weight_up");
  assert.equal(bench.startText, "65×10 / 65×9 / 65×8");
  assert.equal(bench.previousText, "90×3 / 90×2 / 90×2");
  assert.equal(bench.bestText, "72.5×10 / 72.5×9 / 72.5×8");
  assert.equal(bench.weightProgressText, "Прогресс веса: 2 повышения · 65 → 70 → 72.5 кг");
  assert.equal(bench.failedAttemptText, "90 кг не закрепились");
});

test("strength progress keeps same slot separated by selectedExerciseId", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "selectorized-seated-chest-press-mid",
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 65, reps: 13 },
          { setNumber: 2, weight: 65, reps: 11 },
          { setNumber: 3, weight: 65, reps: 11 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        completedAt: "2026-06-05T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 70, reps: 10 },
          { setNumber: 2, weight: 70, reps: 9 },
          { setNumber: 3, weight: 70, reps: 8 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const bench = getStrengthExerciseFromOverview(run, "chest-back-biceps", (item) => item.selectedExerciseId === "barbell-bench-press");

  assert.equal(bench.categoryId, "insufficient_data");
  assert.equal(bench.startText, "70×10 / 70×9 / 70×8");
  assert.equal(bench.previousText, "70×10 / 70×9 / 70×8");
});

test("strength progress reports no clear progress for same weight without rep growth", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 65, reps: 10 },
          { setNumber: 2, weight: 65, reps: 9 },
          { setNumber: 3, weight: 65, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        completedAt: "2026-06-05T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 65, reps: 10 },
          { setNumber: 2, weight: 65, reps: 9 },
          { setNumber: 3, weight: 65, reps: 8 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const bench = getStrengthExerciseFromOverview(run, "chest-back-biceps", (item) => item.selectedExerciseId === "barbell-bench-press");

  assert.equal(bench.categoryId, "no_clear_progress");
  assert.equal(bench.weightProgressText, "Прогресс веса: без роста веса");
  assert.equal(bench.repsProgressText, "Прогресс по повторам: без роста повторов");
});

test("strength progress compares missing profiles when no full profiles exist", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        plannedSets: 4,
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 40, reps: 10 },
          { setNumber: 2, weight: 40, reps: 9 },
          { setNumber: 3, weight: 40, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        plannedSets: 4,
        completedAt: "2026-06-05T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 42.5, reps: 10 },
          { setNumber: 2, weight: 42.5, reps: 9 },
          { setNumber: 3, weight: 42.5, reps: 8 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const incline = getStrengthExerciseFromOverview(run, "chest-back-biceps", (item) => item.selectedExerciseId === "incline-dumbbell-press");

  assert.equal(incline.categoryId, "weight_up");
  assert.equal(incline.startText, "40×10 / 40×9 / 40×8 · 3 из 4");
  assert.equal(incline.bestText, "42.5×10 / 42.5×9 / 42.5×8 · 3 из 4");
  assert.equal(incline.weightProgressText, "Прогресс веса: 1 повышение · 40 → 42.5 кг");
});

test("strength progress keeps unified values for progress reference and ai export", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        plannedSets: 4,
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 56, reps: 15 },
          { setNumber: 2, weight: 56, reps: 12 },
          { setNumber: 3, weight: 56, reps: 11 },
          { setNumber: 4, weight: 56, reps: 9 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        plannedSets: 4,
        completedAt: "2026-06-05T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 60, reps: 15 },
          { setNumber: 2, weight: 60, reps: 12 },
          { setNumber: 3, weight: 60, reps: 12 },
          { setNumber: 4, weight: 60, reps: 12 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const progressItem = getStrengthExerciseFromOverview(run, "chest-back-biceps", (item) => item.selectedExerciseId === "incline-dumbbell-press");
  const referenceAnalytics = dev.getExerciseReferenceAnalyticsForTest("slot-chest-second-press", {
    templateId: "chest-back-biceps"
  });
  const aiExercise = dev
    .getAiCycleAnalysisExportPayloadForTest()
    .exerciseDynamics.find((item) => item.technical.selectedExerciseId === "incline-dumbbell-press");

  assert.equal(progressItem.categoryLabel, aiExercise.category.label);
  assert.equal(progressItem.weightProgressText, aiExercise.weightProgressText);
  assert.equal(progressItem.repsProgressText, aiExercise.repsProgressText);
  assert.equal(progressItem.startText, referenceAnalytics.startText);
  assert.equal(progressItem.previousText, referenceAnalytics.previousText);
  assert.equal(progressItem.bestText, referenceAnalytics.bestText);
  assert.equal(progressItem.taskText, referenceAnalytics.taskText);
  assert.equal(progressItem.taskText, aiExercise.taskText);
  assert.equal(aiExercise.firstAppearance.profile, progressItem.startText);
  assert.equal(aiExercise.lastAppearance.profile, progressItem.previousText);
  assert.equal(aiExercise.bestProfile, progressItem.bestText);
});

test("strength progress summarizes categories by slot and keeps task text synced with exercise reference logic", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 30, reps: 9 },
          { setNumber: 2, weight: 30, reps: 8 },
          { setNumber: 3, weight: 30, reps: 8 },
          { setNumber: 4, weight: 30, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-05T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 32, reps: 9 },
          { setNumber: 2, weight: 32, reps: 8 },
          { setNumber: 3, weight: 32, reps: 8 },
          { setNumber: 4, weight: 32, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        exerciseName: "Жим штанги лёжа на горизонтальной скамье",
        completedAt: "2026-06-02T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 75, reps: 8 },
          { setNumber: 2, weight: 75, reps: 8 },
          { setNumber: 3, weight: 75, reps: 7 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-main-press",
        selectedExerciseId: "barbell-bench-press",
        exerciseName: "Жим штанги лёжа на горизонтальной скамье",
        completedAt: "2026-06-06T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 75, reps: 10 },
          { setNumber: 2, weight: 75, reps: 9 },
          { setNumber: 3, weight: 75, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-fly",
        selectedExerciseId: "low-to-high-cable-fly",
        exerciseName: "Сведение рук в кроссовере снизу вверх",
        completedAt: "2026-06-03T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 20, reps: 14 },
          { setNumber: 2, weight: 20, reps: 13 },
          { setNumber: 3, weight: 20, reps: 12 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-fly",
        selectedExerciseId: "low-to-high-cable-fly",
        exerciseName: "Сведение рук в кроссовере снизу вверх",
        completedAt: "2026-06-07T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 22.5, reps: 11 },
          { setNumber: 2, weight: 22.5, reps: 7 },
          { setNumber: 3, weight: 22.5, reps: 6 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "back-lat-isolation",
        selectedExerciseId: "straight-arm-pulldown",
        exerciseName: "Прямая тяга верхнего блока на широчайшие",
        completedAt: "2026-06-01T11:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 45, reps: 14 },
          { setNumber: 2, weight: 45, reps: 13 },
          { setNumber: 3, weight: 45, reps: 12 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "back-lat-isolation",
        selectedExerciseId: "straight-arm-pulldown",
        exerciseName: "Прямая тяга верхнего блока на широчайшие",
        completedAt: "2026-06-08T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 45, reps: 14 },
          { setNumber: 2, weight: 45, reps: 13 },
          { setNumber: 3, weight: 45, reps: 12 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "back-second-horizontal-pull",
        selectedExerciseId: "seated-cable-row-medium-neutral-grip",
        exerciseName: "Горизонтальная тяга нижнего блока сидя",
        completedAt: "2026-06-02T11:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 50, reps: 12 },
          { setNumber: 2, weight: 50, reps: 11 },
          { setNumber: 3, weight: 50, reps: 10 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const strength = dev.getProgressOverview().strengthProgress;
  const chestTemplate = strength.items.find((item) => item.templateId === "chest-back-biceps");
  const summary = Object.fromEntries(chestTemplate.summaryItems.map((item) => [item.categoryId, item.count]));

  assert.equal(summary.weight_up, 1);
  assert.equal(summary.reps_up, 1);
  assert.equal(summary.failed_weight_attempt, 1);
  assert.equal(summary.no_clear_progress, 1);
  assert.equal(summary.insufficient_data, 2);

  const failedFly = chestTemplate.exercises.find((item) => item.exerciseName === "Сведение рук в кроссовере снизу вверх");
  const repsBench = chestTemplate.exercises.find((item) => item.exerciseName === "Жим штанги лёжа на горизонтальной скамье");
  const weightIncline = chestTemplate.exercises.find((item) => item.exerciseName === "Жим гантелей на наклонной скамье");
  const noProgressBack = chestTemplate.exercises.find((item) => item.selectedExerciseId === "straight-arm-pulldown");

  assert.equal(weightIncline.categoryId, "weight_up");
  assert.equal(weightIncline.weightProgressText, "Прогресс веса: 1 повышение · 30 → 32 кг");
  assert.equal(weightIncline.repsProgressText, "Прогресс по повторам: без отдельного роста повторов");

  assert.equal(repsBench.categoryId, "reps_up");
  assert.equal(repsBench.repsProgressText, "Прогресс по повторам: +4 повторов при том же весе");

  assert.equal(failedFly.categoryId, "failed_weight_attempt");
  assert.equal(failedFly.startText, "20×14 / 20×13 / 20×12");
  assert.equal(failedFly.previousText, "22.5×11 / 22.5×7 / 22.5×6");
  assert.equal(failedFly.bestText, "20×14 / 20×13 / 20×12");
  assert.equal(failedFly.weightProgressText, "Прогресс веса: попытка повышения веса не закрепилась");
  assert.equal(failedFly.repsProgressText, "Прогресс по повторам: без роста повторов");
  assert.equal(failedFly.taskText, "закрепи или снизь вес, верни подходы в рабочий диапазон.");

  assert.equal(noProgressBack.categoryId, "no_clear_progress");
  assert.equal(noProgressBack.weightProgressText, "Прогресс веса: без роста веса");
  assert.equal(noProgressBack.repsProgressText, "Прогресс по повторам: без роста повторов");

  assert.equal(dev.toggleProgressStrengthTemplateForTest("chest-back-biceps"), true);
  assert.equal(dev.getProgressUiState().expandedStrengthTemplateIds.includes("chest-back-biceps"), true);
  const firstExerciseKey = dev.getProgressStrengthExerciseKeyForTest("chest-back-biceps", chestTemplate.exercises[0]);
  const secondExerciseKey = dev.getProgressStrengthExerciseKeyForTest("chest-back-biceps", chestTemplate.exercises[1]);
  const getTemplateCardHtml = (sourceHtml, templateId, nextTemplateId) => {
    const startToken = `data-progress-strength-card-id="${templateId}"`;
    const startIndex = sourceHtml.indexOf(startToken);
    assert.notEqual(startIndex, -1);
    if (!nextTemplateId) {
      return sourceHtml.slice(startIndex);
    }

    const nextStartToken = `data-progress-strength-card-id="${nextTemplateId}"`;
    const nextIndex = sourceHtml.indexOf(nextStartToken, startIndex + startToken.length);
    return sourceHtml.slice(startIndex, nextIndex === -1 ? sourceHtml.length : nextIndex);
  };
  const getExpandedExerciseButtonCount = (templateHtml) =>
    (templateHtml.match(/class="secondary-action-btn progress-strength-exercise-toggle-btn"[^>]*aria-expanded="true"/g) || []).length;
  const getExpandedTemplateButtonCount = (templateHtml) =>
    (templateHtml.match(/class="secondary-action-btn progress-strength-toggle-btn"[^>]*aria-expanded="true"/g) || []).length;
  const getExpandedQuickMetricButtonCount = (sourceHtml) =>
    (sourceHtml.match(/class="progress-strength-metric-row progress-strength-metric-group-toggle is-active"[^>]*aria-expanded="true"/g) || [])
      .length;
  const getHiddenExerciseDetailsCount = (templateHtml) =>
    (templateHtml.match(/class="progress-strength-exercise-details" hidden/g) || []).length;
  const getQuickMetricGroupVisibleCount = (sourceHtml) => {
    const total = (sourceHtml.match(/class="progress-strength-metric-group-details"/g) || []).length;
    const hidden = (sourceHtml.match(/class="progress-strength-metric-group-details" hidden/g) || []).length;
    return total - hidden;
  };
  const clickStrengthMetric = (metricId) => {
    const target = new MockElement();
    target.setAttribute("data-progress-strength-metric-id", metricId);
    const handlers = run.byId["#progress-strength-metric-list"].listeners.click || [];
    handlers.forEach((cb) => cb({ target, currentTarget: run.byId["#progress-strength-metric-list"], preventDefault() {} }));
  };
  const clickStrengthMetricTemplate = (templateId) => {
    const target = new MockElement();
    target.setAttribute("data-progress-strength-metric-template-id", templateId);
    const handlers = run.byId["#progress-strength-metric-details-list"].listeners.click || [];
    handlers.forEach((cb) => cb({ target, currentTarget: run.byId["#progress-strength-metric-details-list"], preventDefault() {} }));
  };

  let html = run.byId["#progress-strength-list"].innerHTML;
  let chestTemplateHtml = getTemplateCardHtml(html, "chest-back-biceps", "legs-shoulders");
  const weightIndex = html.indexOf("Вес вырос");
  const repsIndex = html.indexOf("Повторы выросли");
  const failedIndex = html.indexOf("Попытка веса не закрепилась");
  const noClearIndex = html.indexOf("Без прогресса");
  const insufficientIndex = html.indexOf("Недостаточно данных");
  assert.ok(weightIndex !== -1);
  assert.ok(repsIndex !== -1);
  assert.ok(failedIndex !== -1);
  assert.ok(noClearIndex !== -1);
  assert.ok(insufficientIndex !== -1);
  assert.ok(weightIndex < repsIndex);
  assert.ok(repsIndex < failedIndex);
  assert.ok(failedIndex < noClearIndex);
  assert.ok(noClearIndex < insufficientIndex);

  const strengthArchiveTitle = run.byId["#progress-strength-details-toggle-btn"].querySelector("span");
  const strengthArchiveHtmlBeforeMetricClick = run.byId["#progress-strength-list"].innerHTML;
  const expandedStrengthTemplatesBeforeMetricClick = JSON.parse(
    JSON.stringify(dev.getProgressUiState().expandedStrengthTemplateIds)
  );
  const expandedStrengthExercisesBeforeMetricClick = JSON.parse(
    JSON.stringify(dev.getProgressUiState().expandedStrengthExerciseKeys)
  );
  assert.equal(strengthArchiveTitle.textContent, "Силовая динамика");
  clickStrengthMetric("weight_up");
  assert.equal(run.byId["#progress-strength-metric-details"].hidden, false);
  assert.equal(run.byId["#progress-strength-metric-details-title"].textContent, "Вес вырос");
  assert.match(run.byId["#progress-strength-metric-details-list"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс/);
  assert.match(run.byId["#progress-strength-metric-details-list"].innerHTML, /1 упражнение/);
  assert.equal(getQuickMetricGroupVisibleCount(run.byId["#progress-strength-metric-details-list"].innerHTML), 0);
  assert.equal(strengthArchiveTitle.textContent, "Силовая динамика");
  assert.equal(run.byId["#progress-strength-list"].innerHTML, strengthArchiveHtmlBeforeMetricClick);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthTemplateIds)), expandedStrengthTemplatesBeforeMetricClick);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthExerciseKeys)), expandedStrengthExercisesBeforeMetricClick);
  const strengthListHtmlBeforeQuickTemplateToggle = run.byId["#progress-strength-list"].innerHTML;
  const firstQuickMetricSelector = '[data-progress-strength-metric-group-id="chest-back-biceps"]';
  clickStrengthMetricTemplate("chest-back-biceps");
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthMetricTemplateIds)), ["chest-back-biceps"]);
  assert.equal(run.byId["#progress-strength-list"].innerHTML, strengthListHtmlBeforeQuickTemplateToggle);
  assert.equal(getQuickMetricGroupVisibleCount(run.byId["#progress-strength-metric-details-list"].innerHTML), 1);
  assert.equal(getExpandedQuickMetricButtonCount(run.byId["#progress-strength-metric-details-list"].innerHTML), 1);
  const quickDetailsHtml = run.byId["#progress-strength-metric-details-list"].innerHTML;
  assert.match(quickDetailsHtml, /Жим гантелей на наклонной скамье/);
  assert.match(quickDetailsHtml, /Вес вырос[\s\S]*1 повышение · 30 → 32 кг/);
  assert.equal(quickDetailsHtml.includes(weightIncline.bestText), true);
  assert.match(quickDetailsHtml, /Задача/);
  assert.doesNotMatch(quickDetailsHtml, /Динамика цикла/);
  assert.doesNotMatch(quickDetailsHtml, /Старт цикла/);
  assert.doesNotMatch(quickDetailsHtml, /Прогресс веса/);
  assert.doesNotMatch(quickDetailsHtml, /Прогресс по повторам/);
  assert.equal(run.selectorElements[firstQuickMetricSelector].scrollIntoViewCalls.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(run.selectorElements[firstQuickMetricSelector].scrollIntoViewCalls[0])), {
    block: "start",
    inline: "nearest"
  });
  clickStrengthMetricTemplate("chest-back-biceps");
  assert.equal(dev.getProgressUiState().expandedStrengthMetricTemplateIds.length, 0);
  assert.equal(getQuickMetricGroupVisibleCount(run.byId["#progress-strength-metric-details-list"].innerHTML), 0);
  run.byId["#progress-strength-metric-close-btn"].click();
  assert.equal(run.byId["#progress-strength-metric-details"].hidden, true);
  assert.equal(dev.getProgressUiState().expandedStrengthMetricTemplateIds.length, 0);

  assert.match(html, /1\. Жим гантелей на наклонной скамье/);
  assert.match(html, /Подробнее/);
  assert.equal(dev.getProgressUiState().expandedStrengthExerciseKeys.length, 0);
  assert.equal(getHiddenExerciseDetailsCount(chestTemplateHtml), chestTemplate.exercises.length);
  assert.equal(getExpandedExerciseButtonCount(chestTemplateHtml), 0);
  assert.equal(getExpandedTemplateButtonCount(chestTemplateHtml), 1);

  assert.equal(dev.toggleProgressStrengthExerciseForTest(firstExerciseKey), true);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthExerciseKeys)), [firstExerciseKey]);
  html = run.byId["#progress-strength-list"].innerHTML;
  chestTemplateHtml = getTemplateCardHtml(html, "chest-back-biceps", "legs-shoulders");
  assert.equal(getHiddenExerciseDetailsCount(chestTemplateHtml), chestTemplate.exercises.length - 1);
  assert.equal(getExpandedExerciseButtonCount(chestTemplateHtml), 1);
  assert.equal(getExpandedTemplateButtonCount(chestTemplateHtml), 1);
  assert.match(html, /Динамика цикла/);
  assert.match(html, /Текущая задача/);
  assert.match(html, /Прогресс веса/);
  assert.match(html, /Прогресс по повторам/);

  const lowerArchiveHtmlWithExpandedExercise = run.byId["#progress-strength-list"].innerHTML;
  clickStrengthMetric("reps_up");
  assert.equal(run.byId["#progress-strength-metric-details-title"].textContent, "Повторы выросли");
  clickStrengthMetricTemplate("chest-back-biceps");
  const repsQuickDetailsHtml = run.byId["#progress-strength-metric-details-list"].innerHTML;
  assert.match(repsQuickDetailsHtml, /Жим штанги лёжа на горизонтальной скамье/);
  assert.match(repsQuickDetailsHtml, /Повторы выросли[\s\S]*\+4 повторов при том же весе/);
  assert.equal(repsQuickDetailsHtml.includes(repsBench.bestText), true);
  assert.match(repsQuickDetailsHtml, /Задача/);
  assert.doesNotMatch(repsQuickDetailsHtml, /Прогресс по повторам/);
  assert.equal(strengthArchiveTitle.textContent, "Силовая динамика");
  assert.equal(run.byId["#progress-strength-list"].innerHTML, lowerArchiveHtmlWithExpandedExercise);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthTemplateIds)), ["chest-back-biceps"]);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthExerciseKeys)), [firstExerciseKey]);

  assert.equal(dev.toggleProgressStrengthExerciseForTest(secondExerciseKey), true);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getProgressUiState().expandedStrengthExerciseKeys)), [secondExerciseKey]);
  html = run.byId["#progress-strength-list"].innerHTML;
  chestTemplateHtml = getTemplateCardHtml(html, "chest-back-biceps", "legs-shoulders");
  assert.equal(getHiddenExerciseDetailsCount(chestTemplateHtml), chestTemplate.exercises.length - 1);
  assert.equal(getExpandedExerciseButtonCount(chestTemplateHtml), 1);
  assert.equal(getExpandedTemplateButtonCount(chestTemplateHtml), 1);

  assert.equal(dev.toggleProgressStrengthExerciseForTest(secondExerciseKey), true);
  assert.equal(dev.getProgressUiState().expandedStrengthExerciseKeys.length, 0);
  html = run.byId["#progress-strength-list"].innerHTML;
  chestTemplateHtml = getTemplateCardHtml(html, "chest-back-biceps", "legs-shoulders");
  assert.equal(getHiddenExerciseDetailsCount(chestTemplateHtml), chestTemplate.exercises.length);
  assert.equal(getExpandedExerciseButtonCount(chestTemplateHtml), 0);
  assert.equal(getExpandedTemplateButtonCount(chestTemplateHtml), 1);

  const firstIndex = html.indexOf("Жим гантелей на наклонной скамье");
  const secondIndex = html.indexOf("Жим штанги лёжа на горизонтальной скамье");
  const thirdIndex = html.indexOf("Сведение рук в кроссовере снизу вверх");
  const fourthIndex = html.indexOf("Прямая тяга верхнего блока на широчайшие");
  const fifthIndex = html.indexOf("Горизонтальная тяга нижнего блока сидя средним нейтральным хватом");
  const sixthIndex = html.indexOf("Сгибание рук на бицепс в тренажёре Скотта");

  assert.ok(firstIndex < secondIndex);
  assert.ok(secondIndex < thirdIndex);
  assert.ok(thirdIndex < fourthIndex);
  assert.ok(fourthIndex < fifthIndex);
  assert.ok(fifthIndex < sixthIndex);

  const referenceAnalytics = dev.getExerciseReferenceAnalyticsForTest("slot-chest-fly", { templateId: "chest-back-biceps" });
  assert.equal(failedFly.taskText, referenceAnalytics.taskText);
});

test("strength progress keeps weight_up when latest heavier attempt failed after working weight increase", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 30, reps: 9 },
          { setNumber: 2, weight: 30, reps: 8 },
          { setNumber: 3, weight: 30, reps: 8 },
          { setNumber: 4, weight: 30, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-04T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 32, reps: 9 },
          { setNumber: 2, weight: 32, reps: 8 },
          { setNumber: 3, weight: 32, reps: 8 },
          { setNumber: 4, weight: 32, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-08T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 34, reps: 8 },
          { setNumber: 2, weight: 34, reps: 6 },
          { setNumber: 3, weight: 34, reps: 5 },
          { setNumber: 4, weight: 34, reps: 5 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const chestTemplate = dev
    .getProgressOverview()
    .strengthProgress.items.find((item) => item.templateId === "chest-back-biceps");
  const incline = chestTemplate.exercises.find((item) => item.exerciseName === "Жим гантелей на наклонной скамье");
  const summary = Object.fromEntries(chestTemplate.summaryItems.map((item) => [item.categoryId, item.count]));

  assert.equal(incline.categoryId, "weight_up");
  assert.equal(incline.categoryLabel, "Вес вырос");
  assert.equal(incline.weightProgressText, "Прогресс веса: 1 повышение · 30 → 32 кг");
  assert.equal(incline.failedAttemptText, "34 кг не закрепились");
  assert.equal(incline.previousText, "34×8 / 34×6 / 34×5 / 34×5");
  assert.equal(incline.bestText, "32×9 / 32×8 / 32×8 / 32×8");
  assert.equal(incline.taskText, "закрепи или снизь вес, верни подходы в рабочий диапазон.");
  assert.equal(summary.weight_up, 1);
  assert.equal(summary.failed_weight_attempt, 0);

  assert.equal(dev.toggleProgressStrengthTemplateForTest("chest-back-biceps"), true);
  const inclineKey = dev.getProgressStrengthExerciseKeyForTest("chest-back-biceps", incline);
  assert.equal(dev.toggleProgressStrengthExerciseForTest(inclineKey), true);
  const html = run.byId["#progress-strength-list"].innerHTML;
  assert.match(html, /Динамика цикла[\s\S]*Вес вырос/);
  assert.match(html, /Последняя попытка[\s\S]*34 кг не закрепились/);
});

test("strength progress keeps failed_weight_attempt when heavier attempt failed after comparable baseline without growth", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 30, reps: 9 },
          { setNumber: 2, weight: 30, reps: 8 },
          { setNumber: 3, weight: 30, reps: 8 },
          { setNumber: 4, weight: 30, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-04T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 30, reps: 9 },
          { setNumber: 2, weight: 30, reps: 8 },
          { setNumber: 3, weight: 30, reps: 8 },
          { setNumber: 4, weight: 30, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-08T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 32, reps: 8 },
          { setNumber: 2, weight: 32, reps: 6 },
          { setNumber: 3, weight: 32, reps: 5 },
          { setNumber: 4, weight: 32, reps: 5 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const chestTemplate = run.context.window.__workoutDev
    .getProgressOverview()
    .strengthProgress.items.find((item) => item.templateId === "chest-back-biceps");
  const incline = chestTemplate.exercises.find((item) => item.exerciseName === "Жим гантелей на наклонной скамье");

  assert.equal(incline.categoryId, "failed_weight_attempt");
  assert.equal(incline.categoryLabel, "Попытка веса не закрепилась");
  assert.equal(incline.weightProgressText, "Прогресс веса: попытка повышения веса не закрепилась");
  assert.equal(incline.repsProgressText, "Прогресс по повторам: без роста повторов");
  assert.equal(incline.failedAttemptText, "");
});

test("strength progress keeps cycle category and adds no_new_progress as a secondary signal", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 30, reps: 9 },
          { setNumber: 2, weight: 30, reps: 8 },
          { setNumber: 3, weight: 30, reps: 8 },
          { setNumber: 4, weight: 30, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-04T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 32, reps: 9 },
          { setNumber: 2, weight: 32, reps: 8 },
          { setNumber: 3, weight: 32, reps: 8 },
          { setNumber: 4, weight: 32, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-08T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 32, reps: 9 },
          { setNumber: 2, weight: 32, reps: 8 },
          { setNumber: 3, weight: 32, reps: 8 },
          { setNumber: 4, weight: 32, reps: 8 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const chestTemplate = dev
    .getProgressOverview()
    .strengthProgress.items.find((item) => item.templateId === "chest-back-biceps");
  const incline = chestTemplate.exercises.find((item) => item.exerciseName === "Жим гантелей на наклонной скамье");

  assert.equal(incline.categoryId, "weight_up");
  assert.equal(incline.hasNoNewProgress, true);
  assert.match(run.byId["#progress-strength-metric-list"].innerHTML, /Без нового прогресса/);
  const getQuickMetricGroupVisibleCount = (sourceHtml) => {
    const total = (sourceHtml.match(/class="progress-strength-metric-group-details"/g) || []).length;
    const hidden = (sourceHtml.match(/class="progress-strength-metric-group-details" hidden/g) || []).length;
    return total - hidden;
  };

  const target = new MockElement();
  target.setAttribute("data-progress-strength-metric-id", "no_new_progress");
  const handlers = run.byId["#progress-strength-metric-list"].listeners.click || [];
  handlers.forEach((cb) => cb({ target, currentTarget: run.byId["#progress-strength-metric-list"], preventDefault() {} }));

  assert.equal(run.byId["#progress-strength-metric-details"].hidden, false);
  assert.equal(run.byId["#progress-strength-metric-details-title"].textContent, "Без нового прогресса");
  assert.equal(getQuickMetricGroupVisibleCount(run.byId["#progress-strength-metric-details-list"].innerHTML), 0);
  const detailsTarget = new MockElement();
  detailsTarget.setAttribute("data-progress-strength-metric-template-id", "chest-back-biceps");
  const detailHandlers = run.byId["#progress-strength-metric-details-list"].listeners.click || [];
  detailHandlers.forEach((cb) => cb({ target: detailsTarget, currentTarget: run.byId["#progress-strength-metric-details-list"], preventDefault() {} }));
  assert.equal(getQuickMetricGroupVisibleCount(run.byId["#progress-strength-metric-details-list"].innerHTML), 1);
  assert.match(run.byId["#progress-strength-metric-details-list"].innerHTML, /Прогресс[\s\S]*Вес вырос/);
  assert.match(run.byId["#progress-strength-metric-details-list"].innerHTML, /Сейчас[\s\S]*лучший профиль не обновлён/);
  assert.match(run.byId["#progress-strength-metric-details-list"].innerHTML, /Лучший/);
  assert.match(run.byId["#progress-strength-metric-details-list"].innerHTML, /Задача/);
  assert.doesNotMatch(run.byId["#progress-strength-metric-details-list"].innerHTML, /Текущая динамика/);
  assert.doesNotMatch(run.byId["#progress-strength-metric-details-list"].innerHTML, /Предыдущий раз/);
});

test("strength progress keeps reps_up when latest heavier attempt failed after reps improved", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 30, reps: 9 },
          { setNumber: 2, weight: 30, reps: 8 },
          { setNumber: 3, weight: 30, reps: 8 },
          { setNumber: 4, weight: 30, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-04T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 30, reps: 10 },
          { setNumber: 2, weight: 30, reps: 9 },
          { setNumber: 3, weight: 30, reps: 8 },
          { setNumber: 4, weight: 30, reps: 8 }
        ]
      }),
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        plannedSets: 4,
        completedAt: "2026-06-08T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 32, reps: 8 },
          { setNumber: 2, weight: 32, reps: 6 },
          { setNumber: 3, weight: 32, reps: 5 },
          { setNumber: 4, weight: 32, reps: 5 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const chestTemplate = run.context.window.__workoutDev
    .getProgressOverview()
    .strengthProgress.items.find((item) => item.templateId === "chest-back-biceps");
  const incline = chestTemplate.exercises.find((item) => item.exerciseName === "Жим гантелей на наклонной скамье");

  assert.equal(incline.categoryId, "reps_up");
  assert.equal(incline.categoryLabel, "Повторы выросли");
  assert.equal(incline.weightProgressText, "Прогресс веса: без роста веса");
  assert.equal(incline.repsProgressText, "Прогресс по повторам: +2 повторов при том же весе");
  assert.equal(incline.failedAttemptText, "32 кг не закрепились");
});

test("progress muscle details block is collapsed by default and toggles open and closed", () => {
  const run = bootApp();
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.getProgressUiState().isWindowExpanded, false);
  assert.equal(run.byId["#progress-window-content"].hidden, true);
  assert.equal(run.byId["#progress-window-toggle-btn"].getAttribute("aria-expanded"), "false");
  assert.equal(run.byId["#progress-window-toggle-label"].textContent, "Развернуть ▼");

  run.byId["#progress-window-toggle-btn"].click();

  assert.equal(dev.getProgressUiState().isWindowExpanded, true);
  assert.equal(run.byId["#progress-window-content"].hidden, false);
  assert.equal(run.byId["#progress-window-toggle-btn"].getAttribute("aria-expanded"), "true");
  assert.equal(run.byId["#progress-window-toggle-label"].textContent, "Свернуть ▲");
  assert.doesNotMatch(run.byId["#progress-window-content"].innerHTML, /Справка за последние 10 календарных дней/i);
  assert.match(run.byId["#progress-muscle-list"].innerHTML, /Грудь[\s\S]*последнее касание/i);
  assert.doesNotMatch(run.byId["#progress-muscle-list"].innerHTML, /подход/i);
  assert.doesNotMatch(run.byId["#progress-muscle-list"].innerHTML, /\d+\s+касани[еяй]/i);

  run.byId["#progress-window-toggle-btn"].click();

  assert.equal(dev.getProgressUiState().isWindowExpanded, false);
  assert.equal(run.byId["#progress-window-content"].hidden, true);
  assert.equal(run.byId["#progress-window-toggle-btn"].getAttribute("aria-expanded"), "false");
});

test("progress muscle details scrolls to block only on expand", () => {
  const run = bootApp();
  const target = run.byId["#progress-window-card"];

  assert.equal(target.scrollIntoViewCalls.length, 0);

  run.byId["#progress-window-toggle-btn"].click();
  assert.equal(target.scrollIntoViewCalls.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(target.scrollIntoViewCalls[0])), {
    block: "start",
    inline: "nearest"
  });

  run.byId["#progress-window-toggle-btn"].click();
  assert.equal(target.scrollIntoViewCalls.length, 1);
});

test("progress muscle stats use completed workouts plannedSets touches and calendar 10 day window", () => {
  const storage = createStorage();
  const completed = [
    createCompletedWorkoutRecord({
      id: "today-chest",
      completedAt: "2026-06-08T10:00:00.000Z",
      exercises: [
        {
          id: "slot-chest-main-press",
          cycleId: "cycle-test-1",
          templateId: "chest-back-biceps",
          slotId: "chest-main-press",
          slotName: "Грудь: горизонтальный жим",
          slotRole: "main",
          selectedExerciseId: "barbell-bench-press",
          exerciseName: "Жим штанги лёжа на горизонтальной скамье",
          targetMuscle: "chest",
          targetMuscleLabel: "Грудь",
          plannedSets: 3,
          sets: [
            { setNumber: 1, weight: 80, reps: 8 },
            { setNumber: 2, weight: 80, reps: 8 }
          ]
        },
        {
          id: "slot-chest-fly",
          cycleId: "cycle-test-1",
          templateId: "chest-back-biceps",
          slotId: "chest-fly",
          slotName: "Грудь: сведение",
          slotRole: "isolation",
          selectedExerciseId: "low-to-high-cable-fly",
          exerciseName: "Сведение рук в кроссовере снизу вверх",
          targetMuscle: "chest",
          targetMuscleLabel: "Грудь",
          plannedSets: 3,
          sets: [
            { setNumber: 1, weight: 20, reps: 12 },
            { setNumber: 2, weight: 20, reps: 11 },
            { setNumber: 3, weight: 20, reps: 10 }
          ]
        }
      ]
    }),
    createCompletedWorkoutRecord({
      id: "empty-planned-chest",
      completedAt: "2026-06-07T10:00:00.000Z",
      sets: []
    }),
    createCompletedWorkoutRecord({
      id: "calendar-window-boundary-legs",
      completedAt: "2026-05-30T10:00:00.000",
      templateId: "legs-shoulders",
      templateName: "Ноги + Плечи",
      selectedExerciseId: "leg-press",
      targetMuscle: "legs",
      targetMuscleLabel: "Ноги",
      sets: [{ setNumber: 1, weight: 120, reps: 12 }]
    }),
    createCompletedWorkoutRecord({
      id: "outside-calendar-window-legs",
      completedAt: "2026-05-29T10:00:00.000",
      templateId: "legs-shoulders",
      templateName: "Ноги + Плечи",
      selectedExerciseId: "leg-press",
      targetMuscle: "legs",
      targetMuscleLabel: "Ноги",
      sets: [
        { setNumber: 1, weight: 120, reps: 12 },
        { setNumber: 2, weight: 120, reps: 10 }
      ]
    }),
    createCompletedWorkoutRecord({
      id: "biceps-restored-from-library",
      completedAt: "2026-06-01T10:00:00.000Z",
      selectedExerciseId: "machine-preacher-curl",
      targetMuscle: "unknown",
      targetMuscleLabel: "Мышца",
      sets: [
        { setNumber: 1, weight: 35, reps: 10 },
        { setNumber: 2, weight: 35, reps: 9 }
      ]
    }),
    createCompletedWorkoutRecord({
      id: "invalid-date-triceps",
      completedAt: "not-a-date",
      selectedExerciseId: "rope-pushdown",
      targetMuscle: "triceps",
      targetMuscleLabel: "Трицепс",
      sets: [{ setNumber: 1, weight: 30, reps: 12 }]
    }),
    createCompletedWorkoutRecord({
      id: "unknown-muscle",
      completedAt: "2026-06-08T10:00:00.000Z",
      selectedExerciseId: "missing-exercise",
      targetMuscle: "unknown",
      targetMuscleLabel: "Мышца",
      sets: [{ setNumber: 1, weight: 10, reps: 12 }]
    })
  ];

  storage.setItem("hypertrophy_pwa_completed_workouts_v1", JSON.stringify(completed));

  const run = bootApp(storage);
  const overview = run.context.window.__workoutDev.getProgressOverview({ now: "2026-06-08T12:00:00.000Z" });
  const byMuscle = Object.fromEntries(overview.muscles.map((muscle) => [muscle.key, muscle]));

  assert.equal(byMuscle.chest.actualSets, 5);
  assert.equal(byMuscle.chest.plannedSets, 16);
  assert.equal(byMuscle.chest.actualTouches, 1);
  assert.equal(byMuscle.chest.plannedTouches, 2);
  assert.equal(byMuscle.chest.lastText, "сегодня");

  assert.equal(byMuscle.legs.actualSets, 1);
  assert.equal(byMuscle.legs.plannedSets, 12);
  assert.equal(byMuscle.legs.actualTouches, 1);
  assert.equal(byMuscle.legs.plannedTouches, 1);
  assert.equal(byMuscle.legs.lastText, "9 дней назад");
  assert.equal(byMuscle.legs.daysSinceLastTouch, 9);

  assert.equal(byMuscle.biceps.actualSets, 2);
  assert.equal(byMuscle.biceps.plannedSets, 12);
  assert.equal(byMuscle.biceps.actualTouches, 1);
  assert.equal(byMuscle.biceps.plannedTouches, 2);
  assert.equal(byMuscle.biceps.lastText, "7 дней назад");

  assert.equal(byMuscle.shoulders.actualSets, 0);
  assert.equal(byMuscle.shoulders.plannedSets, 18);
  assert.equal(byMuscle.shoulders.plannedTouches, 2);
  assert.equal(byMuscle.shoulders.lastText, "нет данных");

  assert.equal(byMuscle.triceps.actualSets, 0);
  assert.equal(byMuscle.triceps.plannedSets, 12);
  assert.equal(byMuscle.triceps.plannedTouches, 2);
  assert.equal(byMuscle.triceps.lastText, "нет данных");
  assert.equal(overview.muscleControl.status, "attention");
  assert.match(overview.muscleControl.items.map((item) => item.text).join("\n"), /Ноги — последнее касание 9 дней назад/);
});

test("muscle control warning disappears after a fresh direct muscle touch", () => {
  const storage = createStorage();
  const oldLegsWorkout = createCompletedWorkoutRecord({
    id: "old-legs",
    completedAt: "2026-05-30T10:00:00.000Z",
    templateId: "legs-shoulders",
    templateName: "Ноги + Плечи",
    selectedExerciseId: "leg-press",
    targetMuscle: "legs",
    targetMuscleLabel: "Ноги",
    sets: [{ setNumber: 1, weight: 140, reps: 10 }]
  });
  storage.setItem("hypertrophy_pwa_completed_workouts_v1", JSON.stringify([oldLegsWorkout]));

  const run = bootApp(storage, { now: "2026-06-08T12:00:00.000Z" });
  const dev = run.context.window.__workoutDev;
  const attentionOverview = dev.getProgressOverview({ now: "2026-06-08T12:00:00.000Z" });
  assert.equal(attentionOverview.muscleControl.status, "attention");
  assert.match(attentionOverview.muscleControl.items[0].text, /Ноги/);

  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "fresh-legs",
        completedAt: "2026-06-08T10:00:00.000Z",
        templateId: "legs-shoulders",
        templateName: "Название без нужной мышцы",
        selectedExerciseId: "leg-press",
        targetMuscle: "legs",
        targetMuscleLabel: "Ноги",
        sets: [{ setNumber: 1, weight: 145, reps: 10 }]
      }),
      oldLegsWorkout
    ])
  );
  dev.reloadCompletedWorkouts();

  const freshOverview = dev.getProgressOverview({ now: "2026-06-08T12:00:00.000Z" });
  assert.equal(freshOverview.muscleControl.status, "ok");
  assert.equal(run.byId["#progress-muscle-control-status"].textContent, "Покрытие по плану");
  assert.equal(run.byId["#progress-muscle-control-list"].hidden, true);
});

test("cycle execution block shows four templates with per-cycle counts", () => {
  const run = bootApp(createStorage(), { search: "?dev=1" });
  const dev = run.context.window.__workoutDev;
  dev.loadDevDemoCycleForTest({ skipConfirm: true });
  const overview = dev.getProgressOverview();

  assert.equal(overview.cycleExecution.hasCycle, true);
  assert.equal(overview.cycleExecution.items.length, 4);
  overview.cycleExecution.items.forEach((item) => {
    assert.equal(item.completedCount, 5);
    assert.equal(item.expectedCount, 6);
  });
  assert.match(run.byId["#progress-cycle-execution-list"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс[\s\S]*5 \/ 6/);
  assert.match(run.byId["#progress-cycle-execution-list"].innerHTML, /Ноги \+ Плечи[\s\S]*5 \/ 6/);
});

test("off-plan workout completion credits the nearest future slot of the same template and keeps the first open slot as next planned", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  const confirmMessages = [];
  const completed = [createOrderedCycleTemplateCompletedWorkout("chest-back-biceps", 1, { cycle })];
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem("hypertrophy_pwa_completed_workouts_v1", JSON.stringify(completed));

  const run = bootApp(storage, {
    confirm(message) {
      confirmMessages.push(message);
      return true;
    }
  });
  const dev = run.context.window.__workoutDev;

  dev.selectWorkoutTemplate("arms-side-rear-delt", { skipConfirm: true });
  assert.equal(
    dev.addSetForTest("slot-arms-biceps-main-curl", {
      weight: 22,
      reps: 11,
      failure: false
    }),
    true
  );

  const result = dev.completeWorkoutForTest();
  const progress = dev.getActiveCycleProgress();
  const execution = dev.getActiveCycleTemplateProgressItems();

  assert.equal(result.ok, true);
  assert.equal(confirmMessages.length, 1);
  assert.match(confirmMessages[0], /^Это не следующая тренировка по плану\./);
  assert.match(confirmMessages[0], /По плану: Ноги \+ Плечи/);
  assert.match(confirmMessages[0], /Выбрано: Руки \+ Средняя \/ Задняя дельта/);
  assert.equal(progress.completedCount, 2);
  assert.equal(progress.nextTemplateId, "legs-shoulders");
  assert.equal(run.byId["#today-cycle-visual-planned-name"].textContent, "Ноги + Плечи");
  assert.equal(run.byId["#today-cycle-visual-completed"].textContent, "Выполнено: 2 из 24");
  assert.equal(execution.find((item) => item.templateId === "arms-side-rear-delt").completedCount, 1);
  assert.equal(execution.find((item) => item.templateId === "chest-back-biceps").completedCount, 1);
  assert.match(run.byId["#progress-cycle-execution-list"].innerHTML, /Руки \+ Средняя \/ Задняя дельта[\s\S]*1 \/ 6/);
  assert.match(run.byId["#progress-cycle-execution-list"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс[\s\S]*1 \/ 6/);
  assert.equal(dev.getCompletedWorkouts().length, 2);
  assert.equal(dev.getCompletedWorkouts()[0].cycleWorkoutIndex, 4);
  assert.equal(dev.getCompletedWorkouts()[0].rotationNumber, 1);
  assert.equal(dev.getCompletedWorkouts()[0].workoutNumberInRotation, 4);
});

test("cancelled off-plan workout completion keeps active workout and active cycle unchanged", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  const completed = [
    ...Array.from({ length: 5 }, (_, index) => createCycleTemplateCompletedWorkout("chest-back-biceps", index + 1, { cycle })),
    ...Array.from({ length: 5 }, (_, index) => createCycleTemplateCompletedWorkout("legs-shoulders", index + 6, { cycle })),
    ...Array.from({ length: 5 }, (_, index) => createCycleTemplateCompletedWorkout("back-chest-triceps", index + 11, { cycle })),
    ...Array.from({ length: 5 }, (_, index) => createCycleTemplateCompletedWorkout("arms-side-rear-delt", index + 16, { cycle }))
  ];
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem("hypertrophy_pwa_completed_workouts_v1", JSON.stringify(completed));

  const run = bootApp(storage, { confirm: () => false });
  const dev = run.context.window.__workoutDev;

  dev.selectWorkoutTemplate("arms-side-rear-delt", { skipConfirm: true });
  assert.equal(
    dev.addSetForTest("slot-arms-biceps-main-curl", {
      weight: 22,
      reps: 11,
      failure: false
    }),
    true
  );

  const result = dev.completeWorkoutForTest();

  assert.equal(result.ok, false);
  assert.equal(result.reason, "cancelled");
  assert.equal(dev.getCompletedWorkouts().length, 20);
  assert.equal(dev.getActiveCycleProgress().completedCount, 20);
  assert.equal(dev.getState().exercises.find((exercise) => exercise.id === "slot-arms-biceps-main-curl").sets.length, 1);
  assert.equal(run.byId["#today-cycle-visual-planned-name"].textContent, "Грудь основная + Спина дополнительная + Бицепс");
});

test("extra completion for already closed template stays in history but does not create 7/6", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  const confirmMessages = [];
  const completed = [
    ...Array.from({ length: 6 }, (_, index) => createCycleTemplateCompletedWorkout("chest-back-biceps", index + 1, { cycle })),
    ...Array.from({ length: 5 }, (_, index) => createCycleTemplateCompletedWorkout("legs-shoulders", index + 7, { cycle })),
    ...Array.from({ length: 5 }, (_, index) => createCycleTemplateCompletedWorkout("back-chest-triceps", index + 12, { cycle })),
    ...Array.from({ length: 6 }, (_, index) => createCycleTemplateCompletedWorkout("arms-side-rear-delt", index + 17, { cycle }))
  ];
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem("hypertrophy_pwa_completed_workouts_v1", JSON.stringify(completed));

  const run = bootApp(storage, {
    confirm(message) {
      confirmMessages.push(message);
      return true;
    }
  });
  const dev = run.context.window.__workoutDev;

  dev.selectWorkoutTemplate("chest-back-biceps", { skipConfirm: true });
  dev.addSetForTest("slot-chest-main-press", {
    weight: 90,
    reps: 8,
    failure: false
  });

  const result = dev.completeWorkoutForTest();
  const progress = dev.getActiveCycleProgress();
  const execution = dev.getActiveCycleTemplateProgressItems();

  assert.equal(result.ok, true);
  assert.equal(confirmMessages.length, 1);
  assert.match(confirmMessages[0], /^Этот шаблон уже закрыт в текущем цикле\./);
  assert.equal(progress.completedCount, 22);
  assert.equal(progress.nextTemplateId, "legs-shoulders");
  assert.equal(execution.find((item) => item.templateId === "chest-back-biceps").completedCount, 6);
  assert.equal(dev.getCompletedWorkouts().length, 23);
  assert.equal(dev.getCompletedWorkouts()[0].cycleWorkoutIndex, null);
  assert.match(run.byId["#progress-cycle-execution-list"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс[\s\S]*6 \/ 6/);
  assert.doesNotMatch(run.byId["#progress-cycle-execution-list"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс[\s\S]*7 \/ 6/);
  assert.equal(run.byId["#today-cycle-visual-planned-name"].textContent, "Ноги + Плечи");
});

test("open next planned workout selects planned template and switches to workout tab", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      {
        id: "completed-1",
        completedAt: "2026-06-01T10:00:00.000Z",
        cycleId: cycle.id,
        cycleName: cycle.name,
        cycleWorkoutIndex: 1,
        rotationNumber: 1,
        workoutNumberInRotation: 1,
        templateId: "chest-back-biceps",
        templateName: "Грудь основная + Спина дополнительная + Бицепс",
        sourceWorkoutId: "source-1",
        exercises: [],
        summary: { exerciseCount: 6, recordedSetCount: 1 }
      }
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  assert.match(run.byId["#today-template-list"].innerHTML, /Тренировка по плану/);
  assert.match(run.byId["#today-template-list"].innerHTML, /Выполнено в цикле: 1 из 6/);
  assert.equal(run.byId["#today-cycle-visual-planned-name"].textContent, "Ноги + Плечи");

  const result = dev.openNextPlannedWorkoutForTest();
  assert.equal(result.ok, true);
  assert.equal(result.templateId, "legs-shoulders");
  assert.equal(dev.getActiveWorkoutTemplateId(), "legs-shoulders");

  const activeScreen = run.tabScreens.find((screen) => screen.classList.contains("is-active"));
  assert.ok(activeScreen);
  assert.equal(activeScreen.getAttribute("data-tab"), "workout");
  assert.equal(run.byId["#page-title"].textContent, "Тренировка");
});

test("today selection asks before opening a non-planned workout and keeps today on cancel", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  const confirmMessages = [];
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      {
        id: "completed-1",
        completedAt: "2026-06-01T10:00:00.000Z",
        cycleId: cycle.id,
        cycleName: cycle.name,
        cycleWorkoutIndex: 1,
        rotationNumber: 1,
        workoutNumberInRotation: 1,
        templateId: "chest-back-biceps",
        templateName: "Грудь основная + Спина дополнительная + Бицепс",
        sourceWorkoutId: "source-1",
        exercises: [],
        summary: { exerciseCount: 6, recordedSetCount: 1 }
      }
    ])
  );

  const run = bootApp(storage, {
    confirm(message) {
      confirmMessages.push(message);
      return false;
    }
  });
  const dev = run.context.window.__workoutDev;

  const result = dev.selectTodayWorkoutTemplateForTest("back-chest-triceps");
  assert.equal(result.ok, false);
  assert.equal(result.reason, "cancelled");
  assert.equal(dev.getActiveWorkoutTemplateId(), "chest-back-biceps");
  assert.equal(confirmMessages.length, 1);
  assert.match(confirmMessages[0], /^Не по плану/);
  assert.match(confirmMessages[0], /По плану: Ноги \+ Плечи/);
  assert.match(confirmMessages[0], /Выбрано: Спина основная \+ Грудь дополнительная \+ Трицепс/);

  const activeScreen = run.tabScreens.find((screen) => screen.classList.contains("is-active"));
  assert.ok(activeScreen);
  assert.equal(activeScreen.getAttribute("data-tab"), "today");
});

test("today selection opens confirmed non-planned workout but skips warning for planned workout", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  const confirmMessages = [];
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      {
        id: "completed-1",
        completedAt: "2026-06-01T10:00:00.000Z",
        cycleId: cycle.id,
        cycleName: cycle.name,
        cycleWorkoutIndex: 1,
        rotationNumber: 1,
        workoutNumberInRotation: 1,
        templateId: "chest-back-biceps",
        templateName: "Грудь основная + Спина дополнительная + Бицепс",
        sourceWorkoutId: "source-1",
        exercises: [],
        summary: { exerciseCount: 6, recordedSetCount: 1 }
      }
    ])
  );

  const run = bootApp(storage, {
    confirm(message) {
      confirmMessages.push(message);
      return true;
    }
  });
  const dev = run.context.window.__workoutDev;

  const nonPlanned = dev.selectTodayWorkoutTemplateForTest("back-chest-triceps");
  assert.equal(nonPlanned.ok, true);
  assert.equal(nonPlanned.opened, true);
  assert.equal(dev.getActiveWorkoutTemplateId(), "back-chest-triceps");
  assert.equal(confirmMessages.length, 1);

  dev.selectWorkoutTemplate("legs-shoulders", { skipConfirm: true });
  const planned = dev.selectTodayWorkoutTemplateForTest("legs-shoulders");
  assert.equal(planned.ok, true);
  assert.equal(planned.opened, true);
  assert.equal(dev.getActiveWorkoutTemplateId(), "legs-shoulders");
  assert.equal(confirmMessages.length, 1);

  const activeScreen = run.tabScreens.find((screen) => screen.classList.contains("is-active"));
  assert.ok(activeScreen);
  assert.equal(activeScreen.getAttribute("data-tab"), "workout");
});

test("reset active cycle removes only current cycle data and returns today card to not started state", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  const otherCycle = createTestActiveCycle({ id: "cycle-other-1" });
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      {
        id: "cycle-record-1",
        completedAt: "2026-06-01T10:00:00.000Z",
        cycleId: cycle.id,
        cycleName: cycle.name,
        cycleWorkoutIndex: 1,
        rotationNumber: 1,
        workoutNumberInRotation: 1,
        templateId: "chest-back-biceps",
        templateName: "Грудь основная + Спина дополнительная + Бицепс",
        sourceWorkoutId: "source-1",
        exercises: [],
        summary: { exerciseCount: 6, recordedSetCount: 1 }
      },
      {
        id: "legacy-record",
        completedAt: "2026-05-01T10:00:00.000Z",
        templateId: "legacy-template",
        templateName: "Старая тренировка",
        sourceWorkoutId: "legacy",
        exercises: [],
        summary: { exerciseCount: 6, recordedSetCount: 1 }
      },
      {
        id: "other-cycle-record",
        completedAt: "2026-06-02T10:00:00.000Z",
        cycleId: otherCycle.id,
        cycleName: otherCycle.name,
        cycleWorkoutIndex: 1,
        rotationNumber: 1,
        workoutNumberInRotation: 1,
        templateId: "legs-shoulders",
        templateName: "Ноги + Плечи",
        sourceWorkoutId: "source-2",
        exercises: [],
        summary: { exerciseCount: 6, recordedSetCount: 1 }
      }
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  assert.equal(
    dev.addSetFromFormForTest("slot-chest-main-press", {
      weight: "40",
      reps: "8",
      failure: "false"
    }),
    true
  );

  const result = dev.resetActiveCycleForTest({ skipConfirm: true });
  assert.equal(result.ok, true);
  assert.equal(result.deletedCompletedCount, 1);
  assert.equal(dev.getActiveCycle(), null);
  assert.equal(storage.getItem("hypertrophy_pwa_active_cycle_v1"), null);
  assert.equal(dev.getState().exercises.every((exercise) => exercise.sets.length === 0), true);

  const remainingHistory = JSON.parse(storage.getItem("hypertrophy_pwa_completed_workouts_v1"));
  assert.equal(remainingHistory.length, 2);
  assert.equal(remainingHistory.some((item) => item.id === "cycle-record-1"), false);
  assert.equal(remainingHistory.some((item) => item.id === "legacy-record"), true);
  assert.equal(remainingHistory.some((item) => item.id === "other-cycle-record"), true);

  assert.equal(run.byId["#today-cycle-heading"].textContent, "Активный цикл");
  assert.equal(run.byId["#today-cycle-status"].textContent, "Цикл не начат");
  assertTodayCycleLegacyFieldsHidden(run);
  assertTodayCycleVisualHidden(run);
  assert.equal(run.byId["#today-cycle-length-picker"].hidden, false);
  assert.equal(run.byId["#today-cycle-length-label"].textContent, "Выбрать цикл");
  assert.equal(run.byId["#today-cycle-length-6-btn"].classList.contains("is-active"), true);
  assert.equal(run.byId["#today-cycle-start-btn"].hidden, false);
});

test("deleting one completed workout keeps active cycle and recalculates cycle progress", () => {
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      {
        id: "cycle-record-1",
        completedAt: "2026-06-01T10:00:00.000Z",
        cycleId: cycle.id,
        cycleName: cycle.name,
        cycleWorkoutIndex: 1,
        rotationNumber: 1,
        workoutNumberInRotation: 1,
        templateId: "chest-back-biceps",
        templateName: "Грудь основная + Спина дополнительная + Бицепс",
        sourceWorkoutId: "source-1",
        exercises: [],
        summary: { exerciseCount: 6, recordedSetCount: 1 }
      },
      {
        id: "cycle-record-2",
        completedAt: "2026-06-02T10:00:00.000Z",
        cycleId: cycle.id,
        cycleName: cycle.name,
        cycleWorkoutIndex: 2,
        rotationNumber: 1,
        workoutNumberInRotation: 2,
        templateId: "legs-shoulders",
        templateName: "Ноги + Плечи",
        sourceWorkoutId: "source-2",
        exercises: [],
        summary: { exerciseCount: 6, recordedSetCount: 1 }
      }
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  assert.equal(run.byId["#today-cycle-visual-completed"].textContent, "Выполнено: 2 из 24");
  assert.equal(dev.deleteCompletedWorkoutById("cycle-record-2", { skipConfirm: true }), true);
  assert.ok(dev.getActiveCycle());
  assert.equal(run.byId["#today-cycle-visual-completed"].textContent, "Выполнено: 1 из 24");
  assert.equal(run.byId["#today-cycle-visual-planned-name"].textContent, "Ноги + Плечи");
});

test("library has seeded exercise data", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const items = dev.getLibraryItems();

  assert.equal(items.length, 127);
  assert.ok(items.some((item) => item.name === "Жим гантелей на наклонной скамье"));
  assert.ok(items.some((item) => item.name === "Жим штанги на наклонной скамье"));
  assert.ok(items.some((item) => item.name === "Подъём изогнутого грифа на бицепс"));
  assert.ok(items.some((item) => item.name === "Жим гантелей сидя"));
  assert.ok(items.some((item) => item.name === "Тяга каната к лицу"));
  assert.ok(items.some((item) => item.name === "Приседания со штангой на спине"));
  assert.ok(items.some((item) => item.name === "Жим ногами в грузоблочном тренажёре"));
  assert.ok(items.some((item) => item.name === "Разгибание рук в трицепс-машине сидя"));
  assert.ok(items.some((item) => item.id === "seated-single-dumbbell-overhead-extension"));
  assert.ok(items.some((item) => item.id === "close-grip-triceps-push-up"));
  assert.ok(items.some((item) => item.id === "seated-cable-row-medium-neutral-grip"));
  assert.ok(items.some((item) => item.id === "selectorized-seated-chest-press-mid"));
  assert.ok(items.some((item) => item.name === "Жим в грузоблочном тренажёре сидя на среднюю грудь"));
});

test("exercise library rest values use seconds-only format", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const items = dev.getLibraryItems();

  assert.ok(items.length > 0);

  for (const item of items) {
    assert.equal(/минута|минуты|минут/i.test(item.rest), false, `${item.id} rest must not contain minutes words`);
    assert.match(item.rest, /секунд/i);
  }
});

test("chest and biceps library items have hypertrophy slot metadata", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const items = dev.getLibraryItems();
  const classifiedItems = items.filter((item) => item.muscleGroup === "chest" || item.muscleGroup === "biceps");

  assert.equal(classifiedItems.length, 37);

  for (const item of classifiedItems) {
    assert.ok(item.movementPattern, `${item.id} has movement pattern`);
    assert.ok(item.muscleSubgroups.length > 0, `${item.id} has muscle subgroup`);
    assert.ok(item.suitableSlots.length > 0, `${item.id} has suitable slot`);
    assert.ok(item.suitableRoles.length > 0, `${item.id} has suitable role`);
    assert.ok(item.primaryMuscles.includes(item.targetMuscle), `${item.id} has direct target muscle`);
    assert.ok(Array.isArray(item.secondaryMuscles), `${item.id} has indirect muscle list`);
    assert.equal(typeof item.lengthenedPositionLoad, "boolean", `${item.id} has lengthened-position marker`);
  }

  const inclinePress = items.find((item) => item.id === "incline-dumbbell-press");
  assert.ok(inclinePress.muscleSubgroups.includes("upper_chest"));
  assert.ok(inclinePress.suitableSlots.includes("chest-second-press"));
  assert.ok(inclinePress.suitableRoles.includes("main"));
  assert.ok(inclinePress.suitableRoles.includes("second"));

  const lowerCableFly = items.find((item) => item.id === "high-to-low-cable-fly");
  assert.ok(lowerCableFly.muscleSubgroups.includes("lower_chest"));
  assert.equal(lowerCableFly.muscleSubgroups.length, 1);

  const selectorizedChestPress = items.find((item) => item.id === "selectorized-seated-chest-press-mid");
  assert.ok(selectorizedChestPress.muscleSubgroups.includes("mid_chest"));
  assert.ok(selectorizedChestPress.suitableSlots.includes("chest-main-press"));
  assert.ok(selectorizedChestPress.suitableSlots.includes("chest-second-press"));
  assert.ok(selectorizedChestPress.suitableRoles.includes("main"));
  assert.ok(selectorizedChestPress.suitableRoles.includes("second"));
  assert.equal(selectorizedChestPress.movementPattern, "selectorized_chest_press");

  const hammerCurl = items.find((item) => item.id === "hammer-dumbbell-curl");
  assert.ok(hammerCurl.muscleSubgroups.includes("brachialis_focus"));
  assert.ok(hammerCurl.suitableSlots.includes("biceps-brachialis"));
});

test("triceps library items have hypertrophy slot metadata", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const items = dev.getLibraryItems();
  const tricepsItems = items.filter((item) => item.muscleGroup === "triceps");

  assert.equal(tricepsItems.length, 17);

  for (const item of tricepsItems) {
    assert.ok(item.movementPattern, `${item.id} has movement pattern`);
    assert.ok(item.muscleSubgroups.length > 0, `${item.id} has muscle subgroup`);
    assert.ok(item.suitableSlots.length > 0, `${item.id} has suitable slot`);
    assert.ok(item.suitableRoles.length > 0, `${item.id} has suitable role`);
    assert.ok(item.primaryMuscles.includes("triceps"), `${item.id} has direct target muscle`);
    assert.ok(Array.isArray(item.secondaryMuscles), `${item.id} has indirect muscles`);
    assert.equal(typeof item.lengthenedPositionLoad, "boolean", `${item.id} has stretch marker`);
  }
});

test("new triceps library exercises keep required fields and seconds-only rest", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const items = dev.getLibraryItems();
  const requiredFields = [
    "id",
    "name",
    "targetMuscle",
    "targetMuscleLabel",
    "muscleGroup",
    "roleTags",
    "muscleSubgroups",
    "movementPattern",
    "suitableSlots",
    "suitableRoles",
    "primaryMuscles",
    "secondaryMuscles",
    "lengthenedPositionLoad",
    "roleLabel",
    "repRange",
    "rest",
    "hint",
    "priority",
    "availableInGym"
  ];
  const ids = ["seated-single-dumbbell-overhead-extension", "close-grip-triceps-push-up"];

  for (const id of ids) {
    const item = items.find((exercise) => exercise.id === id);
    assert.ok(item, `${id} exists in library`);

    for (const field of requiredFields) {
      assert.notEqual(item[field], undefined, `${id} has ${field}`);
    }

    assert.equal(item.availableInGym, true, `${id} is available in gym`);
    assert.equal(/минута|минуты|минут/i.test(item.rest), false, `${id} rest should not use minutes`);
    assert.match(item.rest, /секунд/i, `${id} rest should use seconds`);
  }
});

test("triceps subgroup filter shows agreed accents", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.setLibraryFilter("triceps");
  const allTriceps = dev.getFilteredLibraryItems();
  assert.equal(allTriceps.length, 17);

  dev.setLibrarySubgroupFilter("triceps_mass");
  const massItems = dev.getFilteredLibraryItems();
  assert.equal(massItems.length, 4);
  assert.ok(massItems.every((item) => item.muscleSubgroups.includes("triceps_mass")));

  dev.setLibrarySubgroupFilter("triceps_long_head");
  const longHeadItems = dev.getFilteredLibraryItems();
  assert.equal(longHeadItems.length, 6);
  assert.ok(longHeadItems.every((item) => item.muscleSubgroups.includes("triceps_long_head")));
  assert.ok(longHeadItems.some((item) => item.id === "seated-single-dumbbell-overhead-extension"));

  dev.setLibrarySubgroupFilter("triceps_lateral_medial");
  const lateralMedialItems = dev.getFilteredLibraryItems();
  assert.equal(lateralMedialItems.length, 3);
  assert.ok(lateralMedialItems.every((item) => item.muscleSubgroups.includes("triceps_lateral_medial")));

  dev.setLibrarySubgroupFilter("triceps_finish");
  const finishItems = dev.getFilteredLibraryItems();
  assert.equal(finishItems.length, 2);
  assert.ok(finishItems.some((item) => item.id === "close-grip-triceps-push-up"));
});

test("library filters by muscle group", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.setLibraryFilter("chest");
  const chestItems = dev.getFilteredLibraryItems();
  assert.ok(chestItems.length > 0);
  assert.ok(chestItems.every((item) => item.muscleGroup === "chest"));

  dev.setLibraryFilter("legs");
  const legItems = dev.getFilteredLibraryItems();
  assert.ok(legItems.length > 0);
  assert.ok(legItems.every((item) => item.muscleGroup === "legs"));
});

test("chest subgroup filter narrows chest library by press and region", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.setLibraryFilter("chest");
  const allChest = dev.getFilteredLibraryItems();
  assert.equal(allChest.length, 20);

  dev.setLibrarySubgroupFilter("upper_chest");
  const upperChestItems = dev.getFilteredLibraryItems();
  assert.equal(upperChestItems.length, 6);
  assert.ok(upperChestItems.every((item) => item.muscleSubgroups.includes("upper_chest")));

  dev.setLibrarySubgroupFilter("mid_chest");
  const midChestItems = dev.getFilteredLibraryItems();
  assert.equal(midChestItems.length, 11);
  assert.ok(midChestItems.every((item) => item.muscleSubgroups.includes("mid_chest")));

  dev.setLibrarySubgroupFilter("lower_chest");
  const lowerChestItems = dev.getFilteredLibraryItems();
  assert.equal(lowerChestItems.length, 3);
  assert.ok(lowerChestItems.every((item) => item.muscleSubgroups.includes("lower_chest")));
});

test("back library items have smart subgroup metadata without duplicates", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const items = dev.getLibraryItems();
  const backItems = items.filter((item) => item.muscleGroup === "back");

  assert.equal(backItems.length, 18);

  for (const item of backItems) {
    assert.ok(item.movementPattern, `${item.id} has movement pattern`);
    assert.ok(item.muscleSubgroups.length === 1, `${item.id} has single accent subgroup`);
    assert.ok(item.suitableSlots.length > 0, `${item.id} has slots`);
    assert.ok(item.suitableRoles.length > 0, `${item.id} has roles`);
    assert.ok(item.primaryMuscles.includes("back"), `${item.id} counts as direct back work`);
    assert.ok(Array.isArray(item.secondaryMuscles), `${item.id} has indirect muscles`);
    assert.equal(typeof item.lengthenedPositionLoad, "boolean", `${item.id} has stretch marker`);
  }
});

test("new back cable row variant is configured for second horizontal back slot", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const items = dev.getLibraryItems();
  const exercise = items.find((item) => item.id === "seated-cable-row-medium-neutral-grip");

  assert.ok(exercise);
  assert.equal(exercise.muscleGroup, "back");
  assert.ok(exercise.muscleSubgroups.includes("mid_back"));
  assert.equal(exercise.movementPattern, "cable_horizontal_row");
  assert.ok(exercise.suitableSlots.includes("back-second-horizontal-pull"));
  assert.ok(exercise.suitableRoles.includes("second"));
  assert.equal(exercise.repRange, "8-12");
  assert.equal(exercise.rest, "90-120 секунд");
});

test("biceps subgroup filter shows function-focused accents", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.setLibraryFilter("biceps");
  const allBiceps = dev.getFilteredLibraryItems();
  assert.equal(allBiceps.length, 17);

  dev.setLibrarySubgroupFilter("biceps_mass");
  const massItems = dev.getFilteredLibraryItems();
  assert.equal(massItems.length, 6);
  assert.ok(massItems.every((item) => item.muscleSubgroups.includes("biceps_mass")));

  dev.setLibrarySubgroupFilter("brachialis_focus");
  const brachialisItems = dev.getFilteredLibraryItems();
  assert.equal(brachialisItems.length, 4);
  assert.ok(brachialisItems.every((item) => item.muscleSubgroups.includes("brachialis_focus")));

  dev.setLibrarySubgroupFilter("biceps_lengthened");
  const lengthenedItems = dev.getFilteredLibraryItems();
  assert.equal(lengthenedItems.length, 1);
  assert.ok(lengthenedItems.every((item) => item.muscleSubgroups.includes("biceps_lengthened")));

  dev.setLibrarySubgroupFilter("biceps_tension_peak");
  const peakItems = dev.getFilteredLibraryItems();
  assert.equal(peakItems.length, 6);
  assert.ok(peakItems.every((item) => item.muscleSubgroups.includes("biceps_tension_peak")));
});

test("legs library items have smart subgroup metadata in unified hypertrophy format", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const items = dev.getLibraryItems();
  const legItems = items.filter((item) => item.muscleGroup === "legs");

  assert.equal(legItems.length, 25);

  for (const item of legItems) {
    assert.ok(item.movementPattern, `${item.id} has movement pattern`);
    assert.ok(item.muscleSubgroups.length === 1, `${item.id} has single accent subgroup`);
    assert.ok(item.suitableSlots.length > 0, `${item.id} has slots`);
    assert.ok(item.suitableRoles.length > 0, `${item.id} has roles`);
    assert.ok(item.primaryMuscles.includes("legs"), `${item.id} counts as direct leg work`);
    assert.ok(Array.isArray(item.secondaryMuscles), `${item.id} has indirect muscles`);
    assert.equal(typeof item.lengthenedPositionLoad, "boolean", `${item.id} has stretch marker`);
  }
});

test("legs subgroup filter narrows list by accent", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.setLibraryFilter("legs");
  const allLegs = dev.getFilteredLibraryItems();
  assert.equal(allLegs.length, 25);

  dev.setLibrarySubgroupFilter("quads");
  const quadItems = dev.getFilteredLibraryItems();
  assert.ok(quadItems.length > 0);
  assert.ok(quadItems.every((item) => item.muscleSubgroups.includes("quads")));

  dev.setLibrarySubgroupFilter("hamstrings_glutes");
  const hamGluteItems = dev.getFilteredLibraryItems();
  assert.ok(hamGluteItems.length > 0);
  assert.ok(hamGluteItems.every((item) => item.muscleSubgroups.includes("hamstrings_glutes")));

  dev.setLibrarySubgroupFilter("calves");
  const calfItems = dev.getFilteredLibraryItems();
  assert.equal(calfItems.length, 2);
  assert.ok(calfItems.every((item) => item.muscleSubgroups.includes("calves")));
});

test("back subgroup filter narrows list by one accent per exercise", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.setLibraryFilter("back");
  const allBack = dev.getFilteredLibraryItems();
  assert.equal(allBack.length, 18);

  dev.setLibrarySubgroupFilter("lat_width");
  const latItems = dev.getFilteredLibraryItems();
  assert.equal(latItems.length, 9);
  assert.ok(latItems.every((item) => item.muscleSubgroups.includes("lat_width")));
  assert.ok(latItems.some((item) => item.id === "lat-pulldown-medium-grip"));
  assert.ok(latItems.some((item) => item.id === "lat-pulldown-close-neutral-grip"));
  assert.ok(latItems.some((item) => item.id === "lat-pulldown-wide-grip"));

  dev.setLibrarySubgroupFilter("mid_back");
  const midBackItems = dev.getFilteredLibraryItems();
  assert.equal(midBackItems.length, 8);
  assert.ok(midBackItems.every((item) => item.muscleSubgroups.includes("mid_back")));
  assert.ok(midBackItems.some((item) => item.id === "seated-cable-row-medium-neutral-grip"));

  dev.setLibrarySubgroupFilter("spinal_erectors");
  const erectorsItems = dev.getFilteredLibraryItems();
  assert.equal(erectorsItems.length, 1);
  assert.ok(erectorsItems.every((item) => item.muscleSubgroups.includes("spinal_erectors")));
});

test("shoulder library items have smart subgroup metadata", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const items = dev.getLibraryItems();
  const shoulderItems = items.filter((item) => item.muscleGroup === "shoulders");

  assert.equal(shoulderItems.length, 30);

  for (const item of shoulderItems) {
    assert.ok(item.movementPattern, `${item.id} has movement pattern`);
    assert.ok(item.muscleSubgroups.length > 0, `${item.id} has subgroup`);
    assert.ok(item.suitableSlots.length > 0, `${item.id} has slots`);
    assert.ok(item.suitableRoles.length > 0, `${item.id} has roles`);
    assert.ok(item.primaryMuscles.includes("shoulders"), `${item.id} counts as direct shoulder work`);
    assert.ok(Array.isArray(item.secondaryMuscles), `${item.id} has indirect muscles`);
    assert.equal(typeof item.lengthenedPositionLoad, "boolean", `${item.id} has stretch marker`);
  }

  const lateralRaise = items.find((item) => item.id === "lateral-raise-machine");
  assert.ok(lateralRaise.suitableRoles.includes("main"));
  assert.ok(lateralRaise.suitableRoles.includes("pump"));
  assert.ok(lateralRaise.suitableSlots.includes("shoulders-lateral-main"));

  const arnoldPress = items.find((item) => item.id === "arnold-press");
  assert.equal(arnoldPress.suitableRoles.length, 1);
  assert.equal(arnoldPress.suitableRoles[0], "second");

  const frontRaise = items.find((item) => item.id === "dumbbell-front-raise");
  assert.equal(frontRaise.priority, "low");
  assert.equal(frontRaise.suitableRoles.includes("main"), false);
});

test("shoulder subgroup filter narrows a long library list", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.setLibraryFilter("shoulders");
  const allShoulders = dev.getFilteredLibraryItems();
  assert.equal(allShoulders.length, 30);

  dev.setLibrarySubgroupFilter("side_delt");
  const sideDeltItems = dev.getFilteredLibraryItems();
  assert.equal(sideDeltItems.length, 6);
  assert.ok(sideDeltItems.every((item) => item.muscleSubgroups.includes("side_delt")));

  dev.setLibrarySubgroupFilter("front_delt");
  const frontDeltItems = dev.getFilteredLibraryItems();
  assert.equal(frontDeltItems.length, 15);
  assert.ok(frontDeltItems.every((item) => item.muscleSubgroups.includes("front_delt")));

  dev.setLibraryFilter("chest");
  assert.equal(dev.getLibraryUiState().activeSubgroupFilterId, "all");
});

test("library exercise cards use unified type and accent tags", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  assert.equal(
    dev.getLibraryDisplayTags("lateral-raise-machine").join("|"),
    "Тип / акцент: махи в стороны · средняя дельта"
  );

  assert.equal(
    dev.getLibraryDisplayTags("seated-dumbbell-shoulder-press").join("|"),
    "Тип / акцент: жим вверх · передняя дельта"
  );

  assert.equal(
    dev.getLibraryDisplayTags("dumbbell-front-raise").join("|"),
    "Тип / акцент: подъём перед собой · передняя дельта"
  );

  assert.equal(
    dev.getLibraryDisplayTags("flat-dumbbell-press").join("|"),
    "Тип / акцент: горизонтальный жим · средняя грудь"
  );

  assert.equal(
    dev.getLibraryDisplayTags("ez-bar-curl").join("|"),
    "Тип / акцент: сгибание · бицепс"
  );

  assert.equal(
    dev.getLibraryDisplayTags("machine-preacher-curl").join("|"),
    "Тип / акцент: сгибание · бицепс"
  );

  assert.equal(
    dev.getLibraryDisplayTags("close-grip-barbell-bench-press").join("|"),
    "Тип / акцент: узкий жим · трицепс"
  );

  assert.equal(
    dev.getLibraryDisplayTags("rope-pushdown").join("|"),
    "Тип / акцент: разгибание · трицепс"
  );

  assert.equal(
    dev.getLibraryDisplayTags("low-to-high-cable-fly").join("|"),
    "Тип / акцент: сведение · верх груди"
  );

  assert.equal(
    dev.getLibraryDisplayTags("pull-up").join("|"),
    "Тип / акцент: вертикальная тяга · широчайшие"
  );

  assert.equal(
    dev.getLibraryDisplayTags("back-extension").join("|"),
    "Тип / акцент: гиперэкстензия · разгибатели спины"
  );

  assert.equal(
    dev.getLibraryDisplayTags("smith-squat").join("|"),
    "Тип / акцент: присед · квадрицепс / ягодицы"
  );

  assert.equal(
    dev.getLibraryDisplayTags("hamstring-hyperextension").join("|"),
    "Тип / акцент: гиперэкстензия · задняя поверхность бедра"
  );

  dev.setLibraryFilter("shoulders");
  dev.setLibrarySubgroupFilter("side_delt");
  const libraryHtml = run.byId["#library-list"].innerHTML;
  assert.match(libraryHtml, /Тип \/ акцент: махи в стороны · средняя дельта/);
  assert.doesNotMatch(libraryHtml, /Роль:/);
  assert.doesNotMatch(libraryHtml, /Тип: /);
  assert.doesNotMatch(libraryHtml, /Акцент: /);
  assert.doesNotMatch(libraryHtml, /стабильность/);
  assert.doesNotMatch(libraryHtml, /контроль темпа/);
});

test("library search filters by exercise name", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.setLibraryFilter("all");
  dev.setLibrarySearchQuery("изогнутого грифа на бицепс");
  const ezItems = dev.getFilteredLibraryItems();
  assert.equal(ezItems.length, 1);
  assert.equal(ezItems[0].id, "ez-bar-curl");

  dev.setLibrarySearchQuery("жим");
  const pressItems = dev.getFilteredLibraryItems();
  assert.ok(pressItems.length > 1);
  assert.ok(pressItems.every((item) => item.name.toLowerCase().includes("жим")));
});

test("library list uses hypertrophy sorting by subgroup role and priority", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.setLibraryFilter("chest");
  const chestIds = Array.from(dev.getFilteredLibraryItems().map((item) => item.id));
  const expectedIds = [
    "incline-dumbbell-press",
    "incline-barbell-press",
    "incline-smith-machine-press",
    "machine-chest-press-upper",
    "low-to-high-cable-fly",
    "incline-dumbbell-fly",
    "barbell-bench-press",
    "flat-dumbbell-press",
    "smith-machine-bench-press",
    "machine-chest-press-mid",
    "selectorized-seated-chest-press-mid",
    "standing-machine-chest-press",
    "cable-chest-press",
    "pec-deck-fly",
    "machine-pec-deck-handles",
    "cable-crossover",
    "flat-dumbbell-fly",
    "chest-dips",
    "machine-chest-press-lower",
    "high-to-low-cable-fly"
  ];

  assert.equal(chestIds.join("|"), expectedIds.join("|"));
});

test("library validation report confirms required hypertrophy fields", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const report = dev.getLibraryValidationReport();

  assert.equal(report.totalExercises, 127);
  assert.equal(report.invalidExercises, 0);
  assert.equal(report.validExercises, 127);
  assert.equal(report.issues.length, 0);
});

test("default active template is chest-back-biceps and all four new templates are present in catalog", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const templates = dev.getWorkoutTemplates();

  assert.equal(dev.getActiveWorkoutTemplateId(), "chest-back-biceps");
  assert.ok(templates.some((template) => template.id === "chest-back-biceps" && template.selectable === true));
  assert.ok(templates.some((template) => template.id === "legs-shoulders" && template.selectable === true));
  assert.ok(templates.some((template) => template.id === "back-chest-triceps" && template.selectable === true));
  assert.ok(templates.some((template) => template.id === "arms-side-rear-delt" && template.selectable === true));
  assert.equal(templates.some((template) => template.id === "chest-biceps"), false);
  assert.equal(templates.some((template) => template.id === "back-triceps"), false);
  assert.equal(templates.some((template) => template.id === "arms-side-delt"), false);
});

test("trainingPrograms catalog exposes built-in programs and falls back to Program 1", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const programs = JSON.parse(JSON.stringify(dev.getTrainingProgramsForTest()));
  const defaultProgram = JSON.parse(JSON.stringify(dev.getTrainingProgramByIdForTest("hypertrophy-default")));
  const secondProgram = JSON.parse(JSON.stringify(dev.getTrainingProgramByIdForTest("hypertrophy-program-2")));
  const fallbackProgram = JSON.parse(JSON.stringify(dev.getTrainingProgramByIdForTest("missing-program")));

  assert.equal(programs.length, 2);
  assert.deepEqual(programs[0], {
    id: "hypertrophy-default",
    name: "Программа 1",
    description: "",
    workoutsPerRotation: 4,
    templateIds: ["chest-back-biceps", "legs-shoulders", "back-chest-triceps", "arms-side-rear-delt"]
  });
  assert.deepEqual(programs[1], {
    id: "hypertrophy-program-2",
    name: "Программа 2",
    description: "",
    workoutsPerRotation: 4,
    templateIds: [
      "program-2-chest-biceps",
      "program-2-back-triceps",
      "program-2-legs-shoulders",
      "program-2-arms-side-delt"
    ]
  });
  assert.deepEqual(defaultProgram, programs[0]);
  assert.deepEqual(secondProgram, programs[1]);
  assert.deepEqual(fallbackProgram, programs[0]);
  assert.equal(dev.getTrainingProgramWorkoutsPerRotationForTest("missing-program"), 4);
  assert.deepEqual(JSON.parse(JSON.stringify(dev.getTrainingProgramTemplateIdsForTest("missing-program"))), programs[0].templateIds);
  assert.deepEqual(
    JSON.parse(JSON.stringify(dev.getTrainingProgramTemplatesForTest("hypertrophy-default"))).map((template) => template.id),
    programs[0].templateIds
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(dev.getTrainingProgramTemplatesForTest("hypertrophy-program-2"))).map((template) => template.id),
    programs[1].templateIds
  );
});

test("stored user training programs are loaded into catalog after built-ins", () => {
  const storage = createStorage();
  const userProgram = createStoredUserTrainingProgram();
  storage.setItem("hypertrophy_pwa_user_training_programs_v1", JSON.stringify([userProgram]));

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const programs = JSON.parse(JSON.stringify(dev.getTrainingProgramsForTest()));
  const storedPrograms = JSON.parse(JSON.stringify(dev.getUserTrainingProgramsForTest()));
  const loadedProgram = JSON.parse(JSON.stringify(dev.getTrainingProgramByIdForTest(userProgram.id)));

  assert.equal(programs.length, 3);
  assert.equal(programs[0].id, "hypertrophy-default");
  assert.equal(programs[1].id, "hypertrophy-program-2");
  assert.equal(programs[2].id, userProgram.id);
  assert.deepEqual(storedPrograms.map((program) => program.id), [userProgram.id]);
  assert.equal(loadedProgram.id, userProgram.id);
  assert.equal(loadedProgram.name, "Программа 3");
  assert.equal(loadedProgram.workoutsPerRotation, 2);
  assert.deepEqual(loadedProgram.templateIds, userProgram.templates.map((template) => template.id));

  const selected = dev.selectPendingTrainingProgramForTest(userProgram.id);
  assert.equal(selected.ok, true);
  assert.equal(dev.getPendingTrainingProgramIdForTest(), userProgram.id);
  assert.equal(run.byId["#today-cycle-program-current"].textContent, "Программа 3");
  assert.equal(run.byId["#today-template-count-badge"].textContent, "2 шаблона");
  assert.match(run.byId["#today-template-list"].innerHTML, /Пользовательская грудь/);
});

test("stored user training programs are loaded before active cycle is sanitized", () => {
  const storage = createStorage();
  const userProgram = createStoredUserTrainingProgram();
  storage.setItem("hypertrophy_pwa_user_training_programs_v1", JSON.stringify([userProgram]));
  storage.setItem(
    "hypertrophy_pwa_active_cycle_v1",
    JSON.stringify({
      id: "cycle-user-program",
      programId: userProgram.id,
      programName: userProgram.name,
      status: "active",
      startedAt: "2026-06-24T09:00:00.000Z",
      totalRotations: 7,
      templateIds: userProgram.templates.map((template) => template.id)
    })
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const cycle = dev.getActiveCycle();

  assert.ok(cycle);
  assert.equal(cycle.programId, userProgram.id);
  assert.equal(cycle.programName, "Программа 3");
  assert.equal(cycle.totalRotations, 7);
  assert.equal(cycle.workoutsPerRotation, 2);
  assert.equal(cycle.totalTargetWorkouts, 14);
  assert.deepEqual(JSON.parse(JSON.stringify(cycle.templateIds)), userProgram.templates.map((template) => template.id));
  assert.equal(cycle.templateSnapshot.length, 2);
  assert.equal(cycle.templateSnapshot[0].templateId, userProgram.templates[0].id);
  assert.equal(run.byId["#today-cycle-visual-program-name"].textContent, "Программа 3");
  assert.equal(run.byId["#today-template-count-badge"].textContent, "2 шаблона");
});

test("trainingPrograms fallback numbering follows the full catalog order", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const unnamedThreeTemplateProgram = createMockTrainingProgram("test-three", 3);
  const unnamedFiveTemplateProgram = createMockTrainingProgram("test-five", 5);

  unnamedThreeTemplateProgram.name = "";
  unnamedFiveTemplateProgram.name = "";

  dev.setAdditionalTrainingProgramsForTest([unnamedThreeTemplateProgram, unnamedFiveTemplateProgram]);

  const programs = JSON.parse(JSON.stringify(dev.getTrainingProgramsForTest()));
  assert.equal(programs.length, 4);
  assert.equal(programs[0].name, "Программа 1");
  assert.equal(programs[1].name, "Программа 2");
  assert.equal(programs[2].name, "Программа 3");
  assert.equal(programs[3].name, "Программа 4");

  dev.resetAdditionalTrainingProgramsForTest();
});

test("trainingPrograms test-only mocks stay in helper layer and do not leak into default workout catalog", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const threeTemplateProgram = createMockTrainingProgram("test-three", 3);
  const fiveTemplateProgram = createMockTrainingProgram("test-five", 5);

  dev.setAdditionalTrainingProgramsForTest([threeTemplateProgram, fiveTemplateProgram]);

  assert.equal(JSON.parse(JSON.stringify(dev.getTrainingProgramsForTest())).length, 4);
  assert.equal(dev.getTrainingProgramWorkoutsPerRotationForTest("test-three"), 3);
  assert.equal(dev.getTrainingProgramWorkoutsPerRotationForTest("test-five"), 5);
  assert.deepEqual(
    JSON.parse(JSON.stringify(dev.getTrainingProgramTemplateIdsForTest("test-three"))),
    threeTemplateProgram.templates.map((template) => template.id)
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(dev.getTrainingProgramTemplateIdsForTest("test-five"))),
    fiveTemplateProgram.templates.map((template) => template.id)
  );
  assert.equal(JSON.parse(JSON.stringify(dev.getTrainingProgramTemplatesForTest("test-three"))).length, 3);
  assert.equal(JSON.parse(JSON.stringify(dev.getTrainingProgramTemplatesForTest("test-five"))).length, 5);
  assert.deepEqual(
    JSON.parse(JSON.stringify(dev.getWorkoutTemplates())).map((template) => template.id),
    ["chest-back-biceps", "legs-shoulders", "back-chest-triceps", "arms-side-rear-delt"]
  );

  dev.resetAdditionalTrainingProgramsForTest();
  assert.equal(JSON.parse(JSON.stringify(dev.getTrainingProgramsForTest())).length, 2);
});

test("Program 2 templates keep 4 workouts 24 sets each and use only existing exerciseLibrary ids", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const libraryIds = new Set(dev.getLibraryItems().map((exercise) => exercise.id));
  const expectedPlans = [
    {
      templateId: "program-2-chest-biceps",
      name: "Грудь + Бицепс",
      selectedExerciseIds: [
        "barbell-bench-press",
        "incline-dumbbell-press",
        "pec-deck-fly",
        "barbell-biceps-curl-standing",
        "hammer-dumbbell-curl",
        "machine-preacher-curl"
      ]
    },
    {
      templateId: "program-2-back-triceps",
      name: "Спина + Трицепс",
      selectedExerciseIds: [
        "lat-pulldown-close-neutral-grip",
        "seated-cable-row-medium-neutral-grip",
        "straight-arm-pulldown",
        "seated-single-dumbbell-overhead-extension",
        "rope-pushdown",
        "close-grip-triceps-push-up"
      ]
    },
    {
      templateId: "program-2-legs-shoulders",
      name: "Ноги + Плечи",
      selectedExerciseIds: [
        "seated-cable-machine-shoulder-press-back-supported",
        "lateral-raise-machine",
        "reverse-pec-deck-rear-delt",
        "leg-press",
        "seated-leg-curl",
        "seated-calf-raise"
      ]
    },
    {
      templateId: "program-2-arms-side-delt",
      name: "Руки + Средняя дельта",
      selectedExerciseIds: [
        "standing-dumbbell-biceps-curl",
        "rope-hammer-curl-low-cable",
        "seated-triceps-dip-machine",
        "rope-pushdown",
        "seated-supported-dumbbell-lateral-raise",
        "standing-dumbbell-lateral-raise"
      ]
    }
  ];

  const program = JSON.parse(JSON.stringify(dev.getTrainingProgramByIdForTest("hypertrophy-program-2")));
  assert.deepEqual(program.templateIds, expectedPlans.map((item) => item.templateId));
  assert.equal(program.workoutsPerRotation, 4);

  const selectedProgram = dev.selectPendingTrainingProgramForTest("hypertrophy-program-2");
  assert.equal(selectedProgram.ok, true);
  assert.equal(selectedProgram.reason, "changed");
  assert.equal(dev.getPendingTrainingProgramIdForTest(), "hypertrophy-program-2");

  let totalProgramSets = 0;

  expectedPlans.forEach((plan) => {
    const selectResult = dev.selectWorkoutTemplate(plan.templateId, { skipConfirm: true });
    assert.equal(selectResult.ok, true, plan.templateId);
    assert.equal(dev.getActiveWorkoutTemplateId(), plan.templateId, plan.templateId);

    const state = dev.getState();
    const selectedExerciseIds = JSON.parse(JSON.stringify(state.exercises.map((exercise) => exercise.selectedExerciseId)));
    assert.equal(state.name, plan.name, plan.templateId);
    assert.equal(state.exercises.length, 6, plan.templateId);
    assert.deepEqual(selectedExerciseIds, plan.selectedExerciseIds, plan.templateId);

    const totalTemplateSets = state.exercises.reduce((sum, exercise) => sum + exercise.plannedSets, 0);
    assert.equal(totalTemplateSets, 24, plan.templateId);
    totalProgramSets += totalTemplateSets;

    state.exercises.forEach((exercise) => {
      assert.equal(exercise.plannedSets, 4, `${plan.templateId}:${exercise.id}`);
      assert.ok(libraryIds.has(exercise.selectedExerciseId), `${plan.templateId}:${exercise.selectedExerciseId}`);
    });
  });

  assert.equal(totalProgramSets, 96);
});

test("prestart selector switches Today list between Program 1 and Program 2", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  assert.equal(run.byId["#today-cycle-program-current"].textContent, "Программа 1");
  assert.equal(run.byId["#today-template-count-badge"].textContent, "4 шаблона");
  assert.equal(run.byId["#today-current-workout"].textContent, "Грудь основная + Спина дополнительная + Бицепс");

  run.byId["#today-cycle-program-toggle-btn"].click();
  assert.equal(run.byId["#today-cycle-program-options"].hidden, false);
  assert.match(run.byId["#today-cycle-program-options"].innerHTML, /Программа 2/);

  const switchedToProgramTwo = dev.selectPendingTrainingProgramForTest("hypertrophy-program-2");
  assert.equal(switchedToProgramTwo.ok, true);
  assert.equal(switchedToProgramTwo.reason, "changed");
  assert.equal(run.byId["#today-cycle-program-options"].hidden, true);
  assert.equal(run.byId["#today-cycle-program-current"].textContent, "Программа 2");
  assert.equal(run.byId["#today-template-count-badge"].textContent, "4 шаблона");
  assert.equal(run.byId["#today-current-workout"].textContent, "Грудь + Бицепс");
  assert.match(run.byId["#today-template-list"].innerHTML, /Грудь \+ Бицепс/);
  assert.match(run.byId["#today-template-list"].innerHTML, /Спина \+ Трицепс/);
  assert.match(run.byId["#today-template-list"].innerHTML, /Руки \+ Средняя дельта/);
  assert.doesNotMatch(run.byId["#today-template-list"].innerHTML, /Руки \+ Средняя \/ Задняя дельта/);

  const switchedBackToProgramOne = dev.selectPendingTrainingProgramForTest("hypertrophy-default");
  assert.equal(switchedBackToProgramOne.ok, true);
  assert.equal(switchedBackToProgramOne.reason, "changed");
  assert.equal(run.byId["#today-cycle-program-current"].textContent, "Программа 1");
  assert.equal(run.byId["#today-current-workout"].textContent, "Грудь основная + Спина дополнительная + Бицепс");
  assert.match(run.byId["#today-template-list"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс/);
  assert.doesNotMatch(run.byId["#today-template-list"].innerHTML, /Грудь \+ Бицепс/);
});

test("starting cycle with Program 2 stores program data hides selector and resets back to Program 1", () => {
  const scenarios = [
    { totalRotations: 6, totalTargetWorkouts: 24, title: "6 недель · 24 тренировки" },
    { totalRotations: 7, totalTargetWorkouts: 28, title: "7 недель · 28 тренировок" },
    { totalRotations: 8, totalTargetWorkouts: 32, title: "8 недель · 32 тренировки" }
  ];

  scenarios.forEach((scenario) => {
    const run = bootApp(createStorage());
    const dev = run.context.window.__workoutDev;

    const selectedProgram = dev.selectPendingTrainingProgramForTest("hypertrophy-program-2");
    assert.equal(selectedProgram.ok, true, scenario.title);

    const started = dev.startActiveCycleForTest({
      totalRotations: scenario.totalRotations,
      programId: "hypertrophy-program-2"
    });
    assert.equal(started.ok, true, scenario.title);

    const cycle = dev.getActiveCycle();
    assert.ok(cycle, scenario.title);
    assert.equal(cycle.programId, "hypertrophy-program-2", scenario.title);
    assert.equal(cycle.programName, "Программа 2", scenario.title);
    assert.equal(cycle.totalRotations, scenario.totalRotations, scenario.title);
    assert.equal(cycle.workoutsPerRotation, 4, scenario.title);
    assert.equal(cycle.totalTargetWorkouts, scenario.totalTargetWorkouts, scenario.title);
    assert.equal(run.byId["#today-cycle-program-picker"].hidden, true, scenario.title);
    assertTodayCycleLegacyFieldsHidden(run);
    assertTodayCycleVisualState(run, {
      programName: "Программа 2",
      meta: scenario.title,
      completed: `Выполнено: 0 из ${scenario.totalTargetWorkouts}`,
      plannedName: "Грудь + Бицепс"
    });
    assert.equal(run.byId["#today-template-count-badge"].textContent, "4 шаблона", scenario.title);
    assert.match(run.byId["#today-template-list"].innerHTML, /Грудь \+ Бицепс/, scenario.title);
    assert.doesNotMatch(run.byId["#today-template-list"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс/, scenario.title);

    const resetResult = dev.resetActiveCycleForTest({ skipConfirm: true });
    assert.equal(resetResult.ok, true, scenario.title);
    assert.equal(run.byId["#today-cycle-program-picker"].hidden, false, scenario.title);
    assert.equal(run.byId["#today-cycle-program-current"].textContent, "Программа 1", scenario.title);
    assert.equal(dev.getPendingTrainingProgramIdForTest(), "hypertrophy-default", scenario.title);
    assert.equal(run.byId["#today-current-workout"].textContent, "Грудь основная + Спина дополнительная + Бицепс", scenario.title);
  });
});

test("active cycle with alternate training program switches visible workout catalog and resets back to default after cycle reset", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const threeTemplateProgram = createMockTrainingProgram("test-three", 3);

  dev.setAdditionalTrainingProgramsForTest([threeTemplateProgram]);

  const started = dev.startActiveCycleForTest({ totalRotations: 7, programId: "test-three" });
  assert.equal(started.ok, true);
  assert.equal(dev.getActiveWorkoutTemplateId(), "test-three-template-1");
  assert.equal(dev.getState().id, "test-three-template-1");
  assert.equal(dev.getState().name, "Test template 1");
  assert.equal(dev.getState().exercises.length, 1);
  assert.deepEqual(
    JSON.parse(JSON.stringify(dev.getWorkoutTemplates())).map((template) => template.id),
    ["test-three-template-1", "test-three-template-2", "test-three-template-3"]
  );
  assert.match(run.byId["#today-template-list"].innerHTML, /Test template 1/);
  assert.doesNotMatch(run.byId["#today-template-list"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс/);

  const resetResult = dev.resetActiveCycleForTest({ skipConfirm: true });
  assert.equal(resetResult.ok, true);
  assert.equal(dev.getActiveWorkoutTemplateId(), "chest-back-biceps");
  assert.deepEqual(
    JSON.parse(JSON.stringify(dev.getWorkoutTemplates())).map((template) => template.id),
    ["chest-back-biceps", "legs-shoulders", "back-chest-triceps", "arms-side-rear-delt"]
  );

  dev.resetAdditionalTrainingProgramsForTest();
});

test("alternate training program rejects foreign templates and openNextPlannedWorkout uses cycle template order", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const threeTemplateProgram = createMockTrainingProgram("test-three", 3);

  dev.setAdditionalTrainingProgramsForTest([threeTemplateProgram]);

  const started = dev.startActiveCycleForTest({ totalRotations: 7, programId: "test-three" });
  assert.equal(started.ok, true);
  assert.equal(dev.getActiveWorkoutTemplateId(), "test-three-template-1");

  const blocked = dev.selectWorkoutTemplate("legs-shoulders", { skipConfirm: true });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, "not_selectable");
  assert.equal(dev.getActiveWorkoutTemplateId(), "test-three-template-1");

  const switched = dev.selectWorkoutTemplate("test-three-template-2", { skipConfirm: true });
  assert.equal(switched.ok, true);
  assert.equal(switched.templateId, "test-three-template-2");
  assert.equal(dev.getActiveWorkoutTemplateId(), "test-three-template-2");

  const opened = dev.openNextPlannedWorkoutForTest();
  assert.equal(opened.ok, true);
  assert.equal(opened.templateId, "test-three-template-1");
  assert.equal(dev.getActiveWorkoutTemplateId(), "test-three-template-1");
  const activeScreen = run.tabScreens.find((screen) => screen.classList.contains("is-active"));
  assert.ok(activeScreen);
  assert.equal(activeScreen.getAttribute("data-tab"), "workout");

  const resetResult = dev.resetActiveCycleForTest({ skipConfirm: true });
  assert.equal(resetResult.ok, true);
  dev.resetAdditionalTrainingProgramsForTest();
});

test("today template selection switches workout to back-chest-triceps with back chest and triceps slots", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const selectResult = dev.selectWorkoutTemplate("back-chest-triceps", { skipConfirm: true });
  assert.equal(selectResult.ok, true);
  assert.equal(selectResult.reason, "switched");
  assert.equal(dev.getActiveWorkoutTemplateId(), "back-chest-triceps");

  const state = dev.getState();
  assert.equal(state.name, "Спина основная + Грудь дополнительная + Трицепс");
  assert.equal(state.exercises.length, 6);
  assert.equal(state.exercises.every((exercise) => Number.isInteger(exercise.plannedSets) && exercise.plannedSets > 0), true);

  const backMain = state.exercises.find((exercise) => exercise.slotId === "back-main-vertical-pull");
  const backSecond = state.exercises.find((exercise) => exercise.slotId === "back-second-horizontal-pull");
  const backIsolation = state.exercises.find((exercise) => exercise.slotId === "back-lat-isolation");
  const chestPress = state.exercises.find((exercise) => exercise.slotId === "chest-upper-press");
  const chestFly = state.exercises.find((exercise) => exercise.slotId === "chest-fly");
  const tricepsMain = state.exercises.find((exercise) => exercise.slotId === "triceps-main-press");

  assert.ok(backMain);
  assert.ok(backSecond);
  assert.ok(backIsolation);
  assert.ok(chestPress);
  assert.ok(chestFly);
  assert.ok(tricepsMain);
  assert.equal(backMain.selectedExerciseId, "lat-pulldown-close-neutral-grip");
  assert.equal(backSecond.selectedExerciseId, "tbar-row-chest-supported");
  assert.equal(backIsolation.selectedExerciseId, "straight-arm-pulldown");
  assert.equal(chestPress.selectedExerciseId, "machine-chest-press-upper");
  assert.equal(chestFly.selectedExerciseId, "pec-deck-fly");
  assert.equal(tricepsMain.selectedExerciseId, "seated-single-dumbbell-overhead-extension");

  assert.equal(run.byId["#today-current-workout"].textContent, "Спина основная + Грудь дополнительная + Трицепс");
  assert.match(run.byId["#today-template-list"].innerHTML, /data-select-template-id=\"back-chest-triceps\"[\s\S]*>Выбран</);
  assert.equal(run.byId["#workout-name"].textContent, "Спина основная + Грудь дополнительная + Трицепс");

  const html = run.byId["#exercise-cards"].innerHTML;
  assert.match(html, /Тяга верхнего блока к груди узким нейтральным хватом/);
  assert.match(html, /Тяга Т-грифа с упором грудью/);
  assert.match(html, /Прямая тяга верхнего блока на широчайшие/);
  assert.match(html, /Рычажный жим от груди сидя, акцент на верх груди/);
  assert.match(html, /Сведение рук в тренажёре “бабочка”/);
  assert.match(html, /Французский жим гантели из-за головы сидя/);
  assert.doesNotMatch(html, /Рекомендованный отдых/);
});

test("all current templates can be selected from today rotation", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const legsResult = dev.selectWorkoutTemplate("legs-shoulders", { skipConfirm: true });
  const armsResult = dev.selectWorkoutTemplate("arms-side-rear-delt", { skipConfirm: true });

  assert.equal(legsResult.ok, true);
  assert.equal(legsResult.reason, "switched");
  assert.equal(armsResult.ok, true);
  assert.equal(armsResult.reason, "switched");
  assert.equal(dev.getActiveWorkoutTemplateId(), "arms-side-rear-delt");
});

test("today template selection switches workout to legs-shoulders with shoulders and legs blocks", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const selectResult = dev.selectWorkoutTemplate("legs-shoulders", { skipConfirm: true });
  assert.equal(selectResult.ok, true);
  assert.equal(selectResult.reason, "switched");
  assert.equal(dev.getActiveWorkoutTemplateId(), "legs-shoulders");

  const state = dev.getState();
  assert.equal(state.name, "Ноги + Плечи");
  assert.equal(state.exercises.length, 6);
  assert.equal(state.exercises.every((exercise) => Number.isInteger(exercise.plannedSets) && exercise.plannedSets > 0), true);
  assert.equal(
    state.exercises.map((exercise) => exercise.slotId).join("|"),
    [
      "shoulders-lateral-main",
      "shoulders-rear-delt-isolation",
      "shoulders-press-main",
      "legs-main-knee-dominant",
      "legs-hamstrings-isolation",
      "legs-calves-isolation"
    ].join("|")
  );

  const shouldersPress = state.exercises.find((exercise) => exercise.slotId === "shoulders-press-main");
  const shouldersLateral = state.exercises.find((exercise) => exercise.slotId === "shoulders-lateral-main");
  const shouldersRear = state.exercises.find((exercise) => exercise.slotId === "shoulders-rear-delt-isolation");
  const legsMain = state.exercises.find((exercise) => exercise.slotId === "legs-main-knee-dominant");
  const legsHamstrings = state.exercises.find((exercise) => exercise.slotId === "legs-hamstrings-isolation");
  const legsCalves = state.exercises.find((exercise) => exercise.slotId === "legs-calves-isolation");

  assert.ok(shouldersPress);
  assert.ok(shouldersLateral);
  assert.ok(shouldersRear);
  assert.ok(legsMain);
  assert.ok(legsHamstrings);
  assert.ok(legsCalves);
  assert.equal(shouldersPress.selectedExerciseId, "seated-cable-machine-shoulder-press-back-supported");
  assert.equal(shouldersLateral.selectedExerciseId, "lateral-raise-machine");
  assert.equal(shouldersRear.selectedExerciseId, "reverse-pec-deck-rear-delt");
  assert.equal(legsMain.selectedExerciseId, "leg-press");
  assert.equal(legsHamstrings.selectedExerciseId, "seated-leg-curl");
  assert.equal(legsCalves.selectedExerciseId, "seated-calf-raise");
  assert.equal(shouldersPress.plannedSets, 3);
  assert.equal(shouldersLateral.plannedSets, 4);
  assert.equal(shouldersRear.plannedSets, 3);
  assert.equal(legsMain.plannedSets, 4);
  assert.equal(legsHamstrings.plannedSets, 4);
  assert.equal(legsCalves.plannedSets, 4);
  assert.equal(Object.prototype.hasOwnProperty.call(shouldersPress, "name"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(shouldersPress, "rest"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(shouldersPress, "repRange"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(shouldersPress, "hint"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(legsMain, "name"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(legsMain, "rest"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(legsMain, "repRange"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(legsMain, "hint"), false);

  assert.equal(run.byId["#today-current-workout"].textContent, "Ноги + Плечи");
  assert.match(run.byId["#today-template-list"].innerHTML, /data-select-template-id=\"legs-shoulders\"[\s\S]*>Выбран</);
  assert.equal(run.byId["#workout-name"].textContent, "Ноги + Плечи");
  assert.equal(run.byId["#workout-template-note"].textContent, "План: 22 подхода");

  const html = run.byId["#exercise-cards"].innerHTML;
  assert.match(html, /Жим вверх сидя в грузоблочном тренажёре с упором спиной/);
  assert.match(html, /Отведение рук в стороны в тренажёре/);
  assert.match(html, /Обратная разводка в комбинированном тренажёре на заднюю дельту/);
  assert.match(html, /Жим ногами в грузоблочном тренажёре/);
  assert.match(html, /Сгибание ног сидя в тренажёре/);
  assert.match(html, /Подъём на носки сидя в тренажёре/);
  assert.doesNotMatch(html, /Рекомендованный отдых/);
});

test("today template selection switches workout to arms-side-rear-delt with full arms and delts block", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const selectResult = dev.selectWorkoutTemplate("arms-side-rear-delt", { skipConfirm: true });
  assert.equal(selectResult.ok, true);
  assert.equal(selectResult.reason, "switched");
  assert.equal(dev.getActiveWorkoutTemplateId(), "arms-side-rear-delt");

  const state = dev.getState();
  assert.equal(state.name, "Руки + Средняя / Задняя дельта");
  assert.equal(state.exercises.length, 6);
  assert.equal(state.exercises.every((exercise) => Number.isInteger(exercise.plannedSets) && exercise.plannedSets > 0), true);
  assert.equal(
    state.exercises.map((exercise) => exercise.id).join("|"),
    [
      "slot-arms-biceps-main-curl",
      "slot-arms-triceps-main-press",
      "slot-arms-biceps-brachialis",
      "slot-arms-triceps-isolation",
      "slot-arms-shoulders-lateral-supported",
      "slot-arms-shoulders-lateral-standing"
    ].join("|")
  );

  const bicepsMain = state.exercises.find((exercise) => exercise.id === "slot-arms-biceps-main-curl");
  const bicepsBrachialis = state.exercises.find((exercise) => exercise.id === "slot-arms-biceps-brachialis");
  const tricepsMain = state.exercises.find((exercise) => exercise.id === "slot-arms-triceps-main-press");
  const tricepsIsolation = state.exercises.find((exercise) => exercise.id === "slot-arms-triceps-isolation");
  const sideDeltSupported = state.exercises.find((exercise) => exercise.id === "slot-arms-shoulders-lateral-supported");
  const sideDeltStanding = state.exercises.find((exercise) => exercise.id === "slot-arms-shoulders-lateral-standing");

  assert.ok(bicepsMain);
  assert.ok(bicepsBrachialis);
  assert.ok(tricepsMain);
  assert.ok(tricepsIsolation);
  assert.ok(sideDeltSupported);
  assert.ok(sideDeltStanding);
  assert.equal(bicepsMain.selectedExerciseId, "barbell-biceps-curl-standing");
  assert.equal(bicepsBrachialis.selectedExerciseId, "hammer-dumbbell-curl");
  assert.equal(tricepsMain.selectedExerciseId, "seated-triceps-dip-machine");
  assert.equal(tricepsIsolation.selectedExerciseId, "rope-pushdown");
  assert.equal(sideDeltSupported.selectedExerciseId, "seated-supported-dumbbell-lateral-raise");
  assert.equal(sideDeltStanding.selectedExerciseId, "reverse-pec-deck-rear-delt");
  assert.equal(bicepsMain.plannedSets, 4);
  assert.equal(bicepsBrachialis.plannedSets, 4);
  assert.equal(tricepsMain.plannedSets, 4);
  assert.equal(tricepsIsolation.plannedSets, 4);
  assert.equal(sideDeltSupported.plannedSets, 5);
  assert.equal(sideDeltStanding.plannedSets, 3);
  assert.equal(state.exercises.every((exercise) => typeof exercise.plannedSets === "number"), true);
  assert.equal(Object.prototype.hasOwnProperty.call(bicepsMain, "name"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(bicepsMain, "rest"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(bicepsMain, "repRange"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(bicepsMain, "hint"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(sideDeltSupported, "name"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(sideDeltSupported, "rest"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(sideDeltSupported, "repRange"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(sideDeltSupported, "hint"), false);

  assert.equal(run.byId["#today-current-workout"].textContent, "Руки + Средняя / Задняя дельта");
  assert.match(run.byId["#today-template-list"].innerHTML, /data-select-template-id=\"arms-side-rear-delt\"[\s\S]*>Выбран</);
  assert.equal(run.byId["#workout-name"].textContent, "Руки + Средняя / Задняя дельта");
  assert.equal(run.byId["#workout-template-note"].textContent, "План: 24 подхода");

  const html = run.byId["#exercise-cards"].innerHTML;
  assert.match(html, /Подъём штанги на бицепс стоя/);
  assert.match(html, /Молотковые сгибания с гантелями/);
  assert.match(html, /Отжимания сидя в тренажёре/);
  assert.match(html, /Разгибание рук на верхнем блоке с канатом/);
  assert.match(html, /Махи гантелями в стороны сидя с упором спиной/);
  assert.match(html, /Обратная разводка в комбинированном тренажёре на заднюю дельту/);
  assert.match(html, /План[\s\S]*3 подхода/);
  assert.match(html, /План[\s\S]*4 подхода/);
  assert.match(html, /План[\s\S]*5 подходов/);
  assert.doesNotMatch(html, /Рекомендованный отдых/);
});

test("arms-side-rear-delt recorded sets can exceed the planned sets", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const selectResult = dev.selectWorkoutTemplate("arms-side-rear-delt", { skipConfirm: true });
  assert.equal(selectResult.ok, true);

  const before = dev.getState();
  const tricepsIsolation = before.exercises.find((exercise) => exercise.id === "slot-arms-triceps-isolation");

  assert.ok(tricepsIsolation);
  assert.equal(tricepsIsolation.plannedSets, 4);
  assert.equal(typeof tricepsIsolation.plannedSets, "number");

  dev.addSetForTest("slot-arms-triceps-isolation", {
    weight: 35,
    reps: 15,
    rir: 2,
    techniqueQuality: "normal",
    failure: false
  });
  dev.addSetForTest("slot-arms-triceps-isolation", {
    weight: 35,
    reps: 14,
    rir: 2,
    techniqueQuality: "normal",
    failure: false
  });
  dev.addSetForTest("slot-arms-triceps-isolation", {
    weight: 35,
    reps: 13,
    rir: 1,
    techniqueQuality: "normal",
    failure: false
  });
  dev.addSetForTest("slot-arms-triceps-isolation", {
    weight: 32,
    reps: 13,
    rir: 1,
    techniqueQuality: "normal",
    failure: false
  });
  dev.addSetForTest("slot-arms-triceps-isolation", {
    weight: 30,
    reps: 12,
    rir: 1,
    techniqueQuality: "normal",
    failure: false
  });

  const after = dev.getState();
  const updatedTricepsIsolation = after.exercises.find((exercise) => exercise.id === "slot-arms-triceps-isolation");

  assert.ok(updatedTricepsIsolation);
  assert.equal(updatedTricepsIsolation.plannedSets, 4);
  assert.equal(updatedTricepsIsolation.sets.length, 5);
});

test("switching template with recorded sets asks confirm and can be cancelled", () => {
  const run = bootApp(createStorage(), { confirm: () => false });
  const dev = run.context.window.__workoutDev;

  dev.addSetForTest("slot-chest-main-press", {
    weight: 70,
    reps: 8,
    rir: 2,
    techniqueQuality: "normal",
    failure: false
  });

  const result = dev.selectWorkoutTemplate("back-chest-triceps");
  assert.equal(result.ok, false);
  assert.equal(result.reason, "cancelled");
  assert.equal(dev.getActiveWorkoutTemplateId(), "chest-back-biceps");
  assert.equal(dev.getState().name, "Грудь основная + Спина дополнительная + Бицепс");
  assert.equal(dev.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press").sets.length, 1);
});

test("prepared back+chest+triceps template is available without switching active workout", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const activeState = dev.getState();
  const preparedTemplate = dev.getPreparedBackChestTricepsTemplate();

  assert.equal(activeState.name, "Грудь основная + Спина дополнительная + Бицепс");
  assert.equal(activeState.exercises.some((exercise) => exercise.slotId === "back-main-vertical-pull"), false);

  assert.equal(preparedTemplate.name, "Спина основная + Грудь дополнительная + Трицепс");
  assert.equal(preparedTemplate.exercises.length, 6);

  const backMain = preparedTemplate.exercises.find((exercise) => exercise.slotId === "back-main-vertical-pull");
  const backSecond = preparedTemplate.exercises.find((exercise) => exercise.slotId === "back-second-horizontal-pull");
  const backIsolation = preparedTemplate.exercises.find((exercise) => exercise.slotId === "back-lat-isolation");
  const chestPress = preparedTemplate.exercises.find((exercise) => exercise.slotId === "chest-upper-press");
  const chestFly = preparedTemplate.exercises.find((exercise) => exercise.slotId === "chest-fly");
  const tricepsMain = preparedTemplate.exercises.find((exercise) => exercise.slotId === "triceps-main-press");

  assert.ok(backMain);
  assert.ok(backSecond);
  assert.ok(backIsolation);
  assert.ok(chestPress);
  assert.ok(chestFly);
  assert.ok(tricepsMain);

  assert.equal(backMain.selectedExerciseId, "lat-pulldown-close-neutral-grip");
  assert.equal(backSecond.selectedExerciseId, "tbar-row-chest-supported");
  assert.equal(backIsolation.selectedExerciseId, "straight-arm-pulldown");
  assert.equal(chestPress.selectedExerciseId, "machine-chest-press-upper");
  assert.equal(chestFly.selectedExerciseId, "pec-deck-fly");
  assert.equal(tricepsMain.selectedExerciseId, "seated-single-dumbbell-overhead-extension");

  assert.equal(backMain.plannedSets, 4);
  assert.equal(backSecond.plannedSets, 3);
  assert.equal(backIsolation.plannedSets, 3);
  assert.equal(chestPress.plannedSets, 3);
  assert.equal(chestFly.plannedSets, 3);
  assert.equal(tricepsMain.plannedSets, 4);

  assert.equal(
    preparedTemplate.exercises.every((exercise) => Number.isInteger(exercise.plannedSets) && exercise.plannedSets > 0),
    true
  );
});

test("chest block is fixed in current rotation template with planned sets", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const state = dev.getState();

  const chestMain = state.exercises.find((exercise) => exercise.id === "slot-chest-main-press");
  const chestSecond = state.exercises.find((exercise) => exercise.id === "slot-chest-second-press");
  const chestFly = state.exercises.find((exercise) => exercise.id === "slot-chest-fly");

  assert.ok(chestMain);
  assert.ok(chestSecond);
  assert.ok(chestFly);

  assert.equal(chestMain.selectedExerciseId, "barbell-bench-press");
  assert.equal(chestMain.slotMuscleSubgroups.join("|"), "mid_chest");
  assert.equal(chestMain.plannedSets, 3);
  assert.equal(Object.prototype.hasOwnProperty.call(chestMain, "name"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(chestMain, "repRange"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(chestMain, "rest"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(chestMain, "hint"), false);

  assert.equal(chestSecond.selectedExerciseId, "incline-dumbbell-press");
  assert.equal(chestSecond.slotMuscleSubgroups.join("|"), "upper_chest");
  assert.equal(chestSecond.plannedSets, 4);

  assert.equal(chestFly.selectedExerciseId, "low-to-high-cable-fly");
  assert.equal(chestFly.slotMuscleSubgroups.join("|"), "upper_chest");
  assert.equal(chestFly.plannedSets, 3);

  assert.equal(chestMain.plannedSets + chestSecond.plannedSets + chestFly.plannedSets, 10);
});

test("biceps block is fixed in current rotation template with planned sets", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const state = dev.getState();
  const html = run.byId["#exercise-cards"].innerHTML;

  const bicepsMain = state.exercises.find((exercise) => exercise.id === "slot-biceps-main-curl");

  assert.ok(bicepsMain);

  assert.equal(bicepsMain.selectedExerciseId, "machine-preacher-curl");
  assert.equal(bicepsMain.plannedSets, 4);
  assert.equal(Object.prototype.hasOwnProperty.call(bicepsMain, "name"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(bicepsMain, "rest"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(bicepsMain, "hint"), false);

  assert.match(html, /Сгибание рук на бицепс в тренажёре Скотта/);
});

test("template plannedSets values are numbers in all workout slots", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const state = dev.getState();

  assert.ok(state.exercises.length > 0);
  assert.ok(state.exercises.every((exercise) => Number.isInteger(exercise.plannedSets) && exercise.plannedSets > 0));
});

test("template does not keep plannedSets as range-like strings", () => {
  assert.doesNotMatch(appSource, /plannedSets:\s*["']\s*\d+\s*[–-]\s*\d+\s*["']/);
  assert.doesNotMatch(appSource, /plannedSets:\s*["']\s*\d+\s*\+\s*\d+\s*["']/);
});

test("direct add from library is locked in slot mode", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const before = dev.getState();

  assert.equal(before.exercises.length, 6);

  const result = dev.addLibraryExerciseToWorkout("rope-pushdown");
  assert.equal(result.ok, false);
  assert.equal(result.reason, "slot_only");
  assert.equal(result.exerciseId, null);

  const after = dev.getState();
  assert.equal(after.exercises.length, 6);
  assert.equal(dev.getActiveExerciseId(), null);
});

test("library cards show slot-only workflow hint", () => {
  const run = bootApp(createStorage());
  const libraryHtml = run.byId["#library-list"].innerHTML;

  assert.match(libraryHtml, /Выбор делается через замену в нужном слоте/i);
  assert.match(libraryHtml, /Сейчас уже выбрано в одном из слотов тренировки/i);
  assert.doesNotMatch(libraryHtml, /Добавить в тренировку/i);
});

test("library usage check includes selectedExerciseId from slot workout", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.isLibraryExerciseInWorkout("barbell-bench-press"), true);
  assert.equal(dev.isLibraryExerciseInWorkout("incline-dumbbell-press"), true);
  assert.equal(dev.isLibraryExerciseInWorkout("low-to-high-cable-fly"), true);
  assert.equal(dev.isLibraryExerciseInWorkout("straight-arm-pulldown"), true);
  assert.equal(dev.isLibraryExerciseInWorkout("seated-cable-row-medium-neutral-grip"), true);
  assert.equal(dev.isLibraryExerciseInWorkout("machine-preacher-curl"), true);
  assert.equal(dev.isLibraryExerciseInWorkout("pec-deck-fly"), false);
  assert.equal(dev.isLibraryExerciseInWorkout("rope-pushdown"), false);
});

test("library cards show rest only in seconds", () => {
  const run = bootApp(createStorage());
  const libraryHtml = run.byId["#library-list"].innerHTML;

  assert.match(libraryHtml, /секунд/i);
  assert.doesNotMatch(libraryHtml, /минута|минуты|минут/i);
});

test("slot exercises cannot be deleted directly", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const before = dev.getState();

  assert.equal(before.exercises.length, 6);
  assert.equal(dev.getActiveExerciseId(), null);

  const removed = dev.deleteExerciseById("slot-chest-main-press");
  assert.equal(removed, false);

  const after = dev.getState();
  assert.equal(after.exercises.length, 6);
  assert.ok(after.exercises.some((exercise) => exercise.id === "slot-chest-main-press"));
  assert.equal(dev.getActiveExerciseId(), null);
});

test("empty stored workout auto-restores template slots", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_workout_v1",
    JSON.stringify({
      id: "test",
      name: "test",
      status: "in_progress",
      exercises: []
    })
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const state = dev.getState();

  assert.equal(state.exercises.length, 6);
  assert.equal(state.exercises[0].id, "slot-chest-second-press");
  assert.equal(state.exercises.every((exercise) => typeof exercise.slotId === "string" && exercise.slotId.length > 0), true);
});

test("slot workout can be restored after forced slot deletion in dev mode", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.deleteExerciseById("slot-chest-main-press", { allowSlotDelete: true }), true);
  assert.equal(dev.deleteExerciseById("slot-chest-second-press", { allowSlotDelete: true }), true);
  assert.equal(dev.getState().exercises.length, 4);

  dev.restoreSlots();

  const restored = dev.getState();
  assert.equal(restored.exercises.length, 6);
  assert.equal(restored.exercises[0].id, "slot-chest-second-press");
  assert.equal(restored.exercises.every((exercise) => Array.isArray(exercise.sets) && exercise.sets.length === 0), true);

  const restoredMain = restored.exercises.find((exercise) => exercise.id === "slot-chest-main-press");
  const restoredSecond = restored.exercises.find((exercise) => exercise.id === "slot-chest-second-press");
  const restoredFly = restored.exercises.find((exercise) => exercise.id === "slot-chest-fly");
  const restoredBicepsMain = restored.exercises.find((exercise) => exercise.id === "slot-biceps-main-curl");
  assert.equal(restoredMain.selectedExerciseId, "barbell-bench-press");
  assert.equal(restoredSecond.selectedExerciseId, "incline-dumbbell-press");
  assert.equal(restoredFly.selectedExerciseId, "low-to-high-cable-fly");
  assert.equal(restoredMain.plannedSets, 3);
  assert.equal(restoredSecond.plannedSets, 4);
  assert.equal(restoredFly.plannedSets, 3);
  assert.equal(restoredBicepsMain.selectedExerciseId, "machine-preacher-curl");
  assert.equal(restoredBicepsMain.plannedSets, 4);
});

test("slot exercise can be replaced only by an allowed analogue", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const chestMainCandidates = dev.getReplacementCandidates("slot-chest-main-press");
  const candidateIds = Array.from(chestMainCandidates.map((exercise) => exercise.id));
  assert.equal(
    candidateIds.join("|"),
    ["flat-dumbbell-press", "smith-machine-bench-press", "machine-chest-press-mid", "selectorized-seated-chest-press-mid"].join("|")
  );
  assert.ok(chestMainCandidates.some((exercise) => exercise.id === "flat-dumbbell-press"));
  assert.equal(chestMainCandidates.some((exercise) => exercise.id === "barbell-bench-press"), false);
  assert.equal(chestMainCandidates.some((exercise) => exercise.id === "chest-dips"), false);
  assert.equal(chestMainCandidates.some((exercise) => exercise.id === "pec-deck-fly"), false);
  assert.ok(chestMainCandidates.every((exercise) => exercise.suitableSlots.includes("chest-main-press")));
  assert.ok(chestMainCandidates.every((exercise) => exercise.suitableRoles.includes("main")));

  const chestFlyCandidates = dev.getReplacementCandidates("slot-chest-fly");
  assert.ok(chestFlyCandidates.length > 0);
  assert.equal(chestFlyCandidates.some((exercise) => exercise.id === "low-to-high-cable-fly"), false);
  assert.ok(chestFlyCandidates.every((exercise) => exercise.suitableSlots.includes("chest-fly")));
  assert.ok(chestFlyCandidates.every((exercise) => exercise.suitableRoles.includes("isolation")));
  assert.ok(chestFlyCandidates.every((exercise) => exercise.muscleSubgroups.includes("upper_chest")));
  assert.equal(chestFlyCandidates.some((exercise) => exercise.id === "barbell-bench-press"), false);
  assert.equal(chestFlyCandidates.some((exercise) => exercise.id === "cable-chest-press"), false);

  const chestSecondCandidates = dev.getReplacementCandidates("slot-chest-second-press");
  assert.ok(chestSecondCandidates.length > 0);
  assert.equal(chestSecondCandidates.some((exercise) => exercise.id === "incline-dumbbell-press"), false);
  assert.equal(chestSecondCandidates.some((exercise) => exercise.id === "flat-dumbbell-press"), false);
  assert.equal(chestSecondCandidates.some((exercise) => exercise.id === "pec-deck-fly"), false);
  assert.ok(chestSecondCandidates.every((exercise) => exercise.suitableSlots.includes("chest-upper-press")));
  assert.ok(chestSecondCandidates.every((exercise) => exercise.suitableRoles.includes("main")));

  const bicepsMainCandidates = dev.getReplacementCandidates("slot-biceps-main-curl");
  assert.ok(bicepsMainCandidates.length > 0);
  assert.equal(bicepsMainCandidates.some((exercise) => exercise.id === "machine-preacher-curl"), false);
  assert.ok(bicepsMainCandidates.every((exercise) => exercise.suitableSlots.includes("biceps-finish")));
  assert.ok(bicepsMainCandidates.every((exercise) => exercise.suitableRoles.includes("isolation")));
  assert.equal(bicepsMainCandidates.some((exercise) => exercise.id === "hammer-dumbbell-curl"), false);

  const allowed = dev.replaceExerciseById("slot-chest-main-press", "flat-dumbbell-press");
  assert.equal(allowed.ok, true);

  const replaced = dev.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press");
  assert.equal(replaced.selectedExerciseId, "flat-dumbbell-press");
  assert.equal(replaced.slotId, "chest-main-press");
  assert.equal(Object.prototype.hasOwnProperty.call(replaced, "name"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(replaced, "repRange"), false);

  const workoutHtml = run.byId["#exercise-cards"].innerHTML;
  assert.match(workoutHtml, /Жим гантелей лёжа на горизонтальной скамье/);
  assert.match(workoutHtml, /Диапазон повторений[\s\S]*8-12/);
  assert.doesNotMatch(workoutHtml, /Рекомендованный отдых/);

  const blocked = dev.replaceExerciseById("slot-chest-main-press", "pec-deck-fly");
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, "not_allowed");

  const secondBlocked = dev.replaceExerciseById("slot-chest-second-press", "scott-bench-curl");
  assert.equal(secondBlocked.ok, false);
  assert.equal(secondBlocked.reason, "not_allowed");
});

test("strict slot replacement works for triceps slot in back+chest+triceps template", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const switched = dev.selectWorkoutTemplate("back-chest-triceps", { skipConfirm: true });
  assert.equal(switched.ok, true);

  const tricepsMainCandidates = dev.getReplacementCandidates("slot-triceps-main-press");
  assert.ok(tricepsMainCandidates.length > 0);
  assert.equal(
    tricepsMainCandidates.some((exercise) => exercise.id === "seated-single-dumbbell-overhead-extension"),
    false
  );
  assert.ok(tricepsMainCandidates.every((exercise) => exercise.suitableSlots.includes("triceps-main-press")));
  assert.ok(tricepsMainCandidates.every((exercise) => exercise.suitableRoles.includes("main")));
  assert.ok(tricepsMainCandidates.every((exercise) => exercise.muscleSubgroups.includes("triceps_long_head")));
});

test("strict slot replacement works for leg slots in legs+shoulders template", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const switched = dev.selectWorkoutTemplate("legs-shoulders", { skipConfirm: true });
  assert.equal(switched.ok, true);

  const legsMainCandidates = dev.getReplacementCandidates("slot-legs-main-knee-dominant");
  assert.ok(legsMainCandidates.length > 0);
  assert.equal(legsMainCandidates.some((exercise) => exercise.id === "leg-press"), false);
  assert.ok(legsMainCandidates.every((exercise) => exercise.suitableSlots.includes("legs-main-knee-dominant")));
  assert.ok(legsMainCandidates.every((exercise) => exercise.suitableRoles.includes("main")));
  assert.ok(legsMainCandidates.every((exercise) => exercise.muscleSubgroups.includes("quads_glutes")));

  const hamstringsCandidates = dev.getReplacementCandidates("slot-legs-hamstrings-isolation");
  assert.ok(hamstringsCandidates.length > 0);
  assert.equal(hamstringsCandidates.some((exercise) => exercise.id === "seated-leg-curl"), false);
  assert.ok(hamstringsCandidates.every((exercise) => exercise.suitableSlots.includes("legs-hamstrings-isolation")));
  assert.ok(hamstringsCandidates.every((exercise) => exercise.suitableRoles.includes("isolation")));
  assert.ok(hamstringsCandidates.every((exercise) => exercise.muscleSubgroups.includes("hamstrings")));

  const calvesCandidates = dev.getReplacementCandidates("slot-legs-calves-isolation");
  assert.ok(calvesCandidates.length > 0);
  assert.equal(calvesCandidates.some((exercise) => exercise.id === "seated-calf-raise"), false);
  assert.ok(calvesCandidates.every((exercise) => exercise.suitableSlots.includes("legs-calves-isolation")));
  assert.ok(calvesCandidates.every((exercise) => exercise.suitableRoles.includes("isolation")));
  assert.ok(calvesCandidates.every((exercise) => exercise.muscleSubgroups.includes("calves")));
});

test("strict slot replacement works for arm slots in arms+side+rear-delt template", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const switched = dev.selectWorkoutTemplate("arms-side-rear-delt", { skipConfirm: true });
  assert.equal(switched.ok, true);

  const bicepsMainCandidates = dev.getReplacementCandidates("slot-arms-biceps-main-curl");
  assert.ok(bicepsMainCandidates.length > 0);
  assert.equal(bicepsMainCandidates.some((exercise) => exercise.id === "barbell-biceps-curl-standing"), false);
  assert.ok(bicepsMainCandidates.every((exercise) => exercise.suitableSlots.includes("biceps-main-curl")));
  assert.ok(bicepsMainCandidates.every((exercise) => exercise.suitableRoles.includes("main")));
  assert.ok(bicepsMainCandidates.every((exercise) => exercise.muscleSubgroups.includes("biceps_mass")));

  const bicepsBrachialisCandidates = dev.getReplacementCandidates("slot-arms-biceps-brachialis");
  assert.ok(bicepsBrachialisCandidates.length > 0);
  assert.equal(bicepsBrachialisCandidates.some((exercise) => exercise.id === "hammer-dumbbell-curl"), false);
  assert.ok(bicepsBrachialisCandidates.every((exercise) => exercise.suitableSlots.includes("biceps-brachialis")));
  assert.ok(bicepsBrachialisCandidates.every((exercise) => exercise.suitableRoles.includes("second")));
  assert.ok(bicepsBrachialisCandidates.every((exercise) => exercise.muscleSubgroups.includes("brachialis_focus")));

  const tricepsMainCandidates = dev.getReplacementCandidates("slot-arms-triceps-main-press");
  assert.ok(tricepsMainCandidates.length > 0);
  assert.equal(tricepsMainCandidates.some((exercise) => exercise.id === "seated-triceps-dip-machine"), false);
  assert.ok(tricepsMainCandidates.every((exercise) => exercise.suitableSlots.includes("triceps-main-press")));
  assert.ok(tricepsMainCandidates.every((exercise) => exercise.suitableRoles.includes("main")));
  assert.ok(tricepsMainCandidates.every((exercise) => exercise.muscleSubgroups.includes("triceps_mass")));

  const tricepsIsolationCandidates = dev.getReplacementCandidates("slot-arms-triceps-isolation");
  assert.ok(tricepsIsolationCandidates.length > 0);
  assert.equal(tricepsIsolationCandidates.some((exercise) => exercise.id === "rope-pushdown"), false);
  assert.ok(tricepsIsolationCandidates.every((exercise) => exercise.suitableSlots.includes("triceps-isolation")));
  assert.ok(tricepsIsolationCandidates.every((exercise) => exercise.suitableRoles.includes("isolation")));
  assert.ok(
    tricepsIsolationCandidates.every((exercise) => exercise.muscleSubgroups.includes("triceps_lateral_medial"))
  );

  const sideDeltSupportedCandidates = dev.getReplacementCandidates("slot-arms-shoulders-lateral-supported");
  assert.ok(sideDeltSupportedCandidates.length > 0);
  assert.equal(
    sideDeltSupportedCandidates.some((exercise) => exercise.id === "seated-supported-dumbbell-lateral-raise"),
    false
  );
  assert.ok(sideDeltSupportedCandidates.every((exercise) => exercise.suitableSlots.includes("shoulders-lateral-second")));
  assert.ok(sideDeltSupportedCandidates.every((exercise) => exercise.suitableRoles.includes("second")));
  assert.ok(sideDeltSupportedCandidates.every((exercise) => exercise.muscleSubgroups.includes("side_delt")));
  assert.equal(sideDeltSupportedCandidates.some((exercise) => exercise.id === "seated-dumbbell-shoulder-press"), false);
  assert.equal(sideDeltSupportedCandidates.some((exercise) => exercise.id === "reverse-pec-deck-rear-delt"), false);

  const rearDeltCandidates = dev.getReplacementCandidates("slot-arms-shoulders-lateral-standing");
  assert.ok(rearDeltCandidates.length > 0);
  assert.equal(rearDeltCandidates.some((exercise) => exercise.id === "reverse-pec-deck-rear-delt"), false);
  assert.ok(rearDeltCandidates.every((exercise) => exercise.suitableSlots.includes("shoulders-rear-delt-isolation")));
  assert.ok(rearDeltCandidates.every((exercise) => exercise.suitableRoles.includes("isolation")));
  assert.ok(rearDeltCandidates.every((exercise) => exercise.muscleSubgroups.includes("rear_delt")));
  assert.equal(rearDeltCandidates.some((exercise) => exercise.id === "seated-dumbbell-shoulder-press"), false);
  assert.equal(rearDeltCandidates.some((exercise) => exercise.id === "standing-dumbbell-lateral-raise"), false);
});

test("strict slot replacement keeps brachialis slot from mixing with biceps mass curls", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const switched = dev.selectWorkoutTemplate("arms-side-rear-delt", { skipConfirm: true });
  assert.equal(switched.ok, true);

  const brachialisCandidates = dev.getReplacementCandidates("slot-arms-biceps-brachialis");
  const ids = brachialisCandidates.map((exercise) => exercise.id);

  assert.equal(ids.includes("hammer-dumbbell-curl"), false);
  assert.ok(ids.includes("rope-hammer-curl-low-cable"));
  assert.ok(ids.includes("reverse-ez-bar-curl"));
  assert.equal(ids.includes("standing-dumbbell-biceps-curl"), false);
  assert.equal(ids.includes("ez-bar-curl"), false);
});

test("strict slot replacement for lat vertical pull excludes mid-back rows", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const candidates = dev.getReplacementCandidatesBySlot({
    slotId: "back-main-vertical-pull",
    slotRole: "main",
    slotMuscleSubgroups: ["lat_width"],
    targetMuscle: "back",
    movementPattern: "lat_pulldown",
    selectedExerciseId: "lat-pulldown-medium-grip"
  });
  const ids = candidates.map((exercise) => exercise.id);

  assert.ok(ids.includes("pull-up"));
  assert.ok(ids.includes("lat-pulldown-close-neutral-grip"));
  assert.equal(ids.includes("lat-pulldown-medium-grip"), false);
  assert.equal(ids.includes("tbar-row-handle"), false);
  assert.equal(ids.includes("seated-cable-row"), false);
});

test("strict slot replacement for side delt excludes front delt presses", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const candidates = dev.getReplacementCandidatesBySlot({
    slotId: "shoulders-lateral-second",
    slotRole: "second",
    slotMuscleSubgroups: ["side_delt"],
    targetMuscle: "shoulders",
    movementPattern: "lateral_raise_machine",
    selectedExerciseId: "lateral-raise-machine"
  });
  const ids = candidates.map((exercise) => exercise.id);

  assert.ok(ids.includes("seated-supported-dumbbell-lateral-raise"));
  assert.ok(ids.includes("single-arm-cable-lateral-raise"));
  assert.equal(ids.includes("lateral-raise-machine"), false);
  assert.equal(ids.includes("seated-dumbbell-shoulder-press"), false);
});

test("strict slot replacement for quads isolation excludes hamstrings and glute isolation", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const candidates = dev.getReplacementCandidatesBySlot({
    slotId: "legs-quad-isolation",
    slotRole: "isolation",
    slotMuscleSubgroups: ["quads"],
    targetMuscle: "legs",
    movementPattern: "leg_extension",
    selectedExerciseId: "seated-leg-extension"
  });
  const ids = candidates.map((exercise) => exercise.id);

  assert.equal(ids.includes("seated-leg-extension"), false);
  assert.equal(ids.includes("seated-leg-curl"), false);
  assert.equal(ids.includes("lying-leg-curl"), false);
  assert.equal(ids.includes("machine-glute-kickback"), false);
  assert.equal(ids.includes("glute-hyperextension"), false);
});

test("slot replacement persists after reload and clears old sets", () => {
  const storage = createStorage();
  const firstRun = bootApp(storage);
  const devOne = firstRun.context.window.__workoutDev;

  devOne.addSetForTest("slot-chest-main-press", {
    weight: 80,
    reps: 8,
    rir: 2,
    techniqueQuality: "normal",
    failure: false
  });

  const replaceResult = devOne.replaceExerciseById("slot-chest-main-press", "flat-dumbbell-press");
  assert.equal(replaceResult.ok, true);

  const secondRun = bootApp(storage);
  const devTwo = secondRun.context.window.__workoutDev;

  const restored = devTwo.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press");
  assert.equal(restored.selectedExerciseId, "flat-dumbbell-press");
  assert.equal(restored.sets.length, 0);
});

test("cycle locks replacements per template after first completion and keeps snapshot inside the same cycle", () => {
  const storage = createStorage();
  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.startActiveCycleForTest().ok, true);
  assert.equal(dev.getTemplateReplacementState("chest-back-biceps").canReplace, true);

  const replaceResult = dev.replaceExerciseById("slot-chest-main-press", "flat-dumbbell-press");
  assert.equal(replaceResult.ok, true);

  const chestSnapshot = dev.getActiveCycleSnapshotTemplate("chest-back-biceps");
  assert.ok(chestSnapshot);
  assert.equal(
    chestSnapshot.exercises.find((exercise) => exercise.slotId === "chest-main-press").selectedExerciseId,
    "flat-dumbbell-press"
  );

  assert.equal(dev.selectWorkoutTemplate("legs-shoulders", { skipConfirm: true }).ok, true);
  assert.equal(dev.selectWorkoutTemplate("chest-back-biceps", { skipConfirm: true }).ok, true);
  assert.equal(
    dev.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press").selectedExerciseId,
    "flat-dumbbell-press"
  );

  assert.equal(
    dev.addSetFromFormForTest("slot-chest-main-press", {
      weight: "32.5",
      reps: "9",
      failure: "false"
    }),
    true
  );
  assert.equal(dev.getExerciseReplacementState("slot-chest-main-press").reason, "exercise_has_sets");
  assert.equal(dev.getExerciseReplacementState("slot-chest-fly").canReplace, true);
  assert.equal(dev.replaceExerciseById("slot-chest-main-press", "barbell-bench-press").ok, false);

  assert.equal(dev.completeWorkoutForTest({ skipConfirm: true }).ok, true);
  assert.equal(dev.getCompletedWorkoutCountForCycleTemplate(dev.getActiveCycle().id, "chest-back-biceps"), 1);
  assert.equal(dev.getTemplateReplacementState("chest-back-biceps").reason, "template_completed");
  assert.equal(dev.replaceExerciseById("slot-chest-main-press", "barbell-bench-press").ok, false);

  assert.equal(dev.selectWorkoutTemplate("legs-shoulders", { skipConfirm: true }).ok, true);
  assert.equal(dev.getTemplateReplacementState("legs-shoulders").canReplace, true);

  const libraryItem = dev.getLibraryItems().find((item) => item.id === "flat-dumbbell-press");
  assert.ok(libraryItem);
  assert.equal(libraryItem.name, "Жим гантелей лёжа на горизонтальной скамье");
});

test("sets in one exercise do not block replacement in other exercises of the same unfinished cycle workout", () => {
  const storage = createStorage();
  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.startActiveCycleForTest().ok, true);
  assert.equal(
    dev.addSetFromFormForTest("slot-chest-main-press", {
      weight: "30",
      reps: "10",
      failure: "false"
    }),
    true
  );

  assert.equal(dev.getExerciseReplacementState("slot-chest-main-press").reason, "exercise_has_sets");
  assert.equal(dev.getExerciseReplacementState("slot-chest-fly").canReplace, true);
  assert.equal(dev.toggleReplacementPanel("slot-chest-main-press"), false);
  assert.equal(dev.toggleReplacementPanel("slot-chest-fly"), true);
  assert.equal(dev.replaceExerciseById("slot-chest-main-press", "pec-deck-fly").ok, false);
  assert.equal(dev.replaceExerciseById("slot-chest-fly", "incline-dumbbell-fly").ok, true);
});

test("active workout slots do not keep minute-based rest fields", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const state = dev.getState();

  for (const exercise of state.exercises) {
    const restCandidates = [exercise.rest, exercise.fallbackRest].filter(
      (value) => typeof value === "string" && value.trim()
    );

    for (const rest of restCandidates) {
      assert.equal(/минута|минуты|минут/i.test(rest), false, `${exercise.id} has minute-based rest`);
    }
  }
});

test("slot workout normalization drops non-slot free-add leftovers on reload", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_workout_v1",
    JSON.stringify({
      id: "test",
      name: "test",
      status: "in_progress",
      exercises: [
        {
          id: "slot-chest-main-press",
          slotId: "chest-main-press",
          slotName: "Грудь: основное жимовое движение",
          slotRole: "main",
          movementPattern: "horizontal_press",
          selectedExerciseId: "flat-dumbbell-press",
          sourceLibraryExerciseId: "flat-dumbbell-press",
          name: "Жим гантелей лёжа на горизонтальной скамье",
          targetMuscle: "chest",
          targetMuscleLabel: "Грудь",
          role: "Основное упражнение",
          repRange: "8-12",
          rest: "120-180 секунд",
          hint: "test",
          sets: []
        },
        {
          id: "rope-pushdown-custom",
          slotId: "",
          selectedExerciseId: "rope-pushdown",
          sourceLibraryExerciseId: "rope-pushdown",
          name: "Разгибание рук на верхнем блоке с канатом",
          targetMuscle: "triceps",
          targetMuscleLabel: "Трицепс",
          role: "Изоляция",
          repRange: "10-15",
          rest: "60-90 секунд",
          hint: "test",
          sets: []
        }
      ]
    })
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const state = dev.getState();

  assert.equal(state.exercises.length, 6);
  assert.equal(state.exercises.some((exercise) => exercise.id === "rope-pushdown-custom"), false);
  assert.equal(state.exercises.find((exercise) => exercise.id === "slot-chest-main-press").selectedExerciseId, "flat-dumbbell-press");
});

test("workout card takes exercise data from library even if storage has stale duplicated fields", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_workout_v1",
    JSON.stringify({
      id: "test",
      name: "test",
      status: "in_progress",
      exercises: [
        {
          id: "slot-chest-main-press",
          slotId: "chest-main-press",
          slotName: "Грудь: основное жимовое движение",
          slotRole: "main",
          selectedExerciseId: "barbell-bench-press",
          plannedSets: 4,
          name: "СТАРОЕ ИМЯ ИЗ ХРАНИЛИЩА",
          repRange: "999-999",
          rest: "999 минут",
          hint: "СТАРАЯ ПОДСКАЗКА",
          sets: []
        }
      ]
    })
  );

  const run = bootApp(storage);
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Жим штанги лёжа на горизонтальной скамье/);
  assert.match(html, /Тип \/ акцент[\s\S]*горизонтальный жим · средняя грудь/);
  assert.match(html, /Диапазон повторений[\s\S]*6-10/);
  assert.match(html, /Ориентир/);
  assert.doesNotMatch(html, /Рекомендованный отдых/);
  assert.doesNotMatch(html, /Главный горизонтальный жим/);
  assert.doesNotMatch(html, /workout-tip/);
  assert.doesNotMatch(html, /Слот тренировки/);
  assert.doesNotMatch(html, /Грудь: основное жимовое движение/);
  assert.doesNotMatch(html, /Роль упражнения/);
  assert.doesNotMatch(html, /Основное упражнение/);
  assert.doesNotMatch(html, /СТАРОЕ ИМЯ ИЗ ХРАНИЛИЩА/);
  assert.doesNotMatch(html, /999-999/);
  assert.doesNotMatch(html, /999 минут/);
  assert.doesNotMatch(html, /СТАРАЯ ПОДСКАЗКА/);
});

test("workout cards hide rest hints and static slot notes while keeping working controls", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Жим штанги лёжа на горизонтальной скамье/);
  assert.match(html, /Целевая мышца[\s\S]*Грудь/);
  assert.match(html, /Тип \/ акцент[\s\S]*горизонтальный жим · средняя грудь/);
  assert.match(html, /План[\s\S]*3 подхода/);
  assert.match(html, /Диапазон повторений[\s\S]*6-10/);
  assert.match(html, /Ориентир/);
  assert.match(html, /Заменить упражнение/);
  assert.match(html, /Добавленные подходы/);
  assert.match(html, /Добавить подход/);
  assert.doesNotMatch(html, /Рекомендованный отдых/);
  assert.doesNotMatch(html, /Главный горизонтальный жим/);
  assert.doesNotMatch(html, /workout-tip/);
  assert.doesNotMatch(html, /Слот закреплён/);
  assert.doesNotMatch(html, /минута|минуты|минут/i);
});

test("workout cards show planned sets only as numeric plan", () => {
  const run = bootApp(createStorage());
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /План[\s\S]*4 подхода/);
  assert.match(html, /План[\s\S]*3 подхода/);
  assert.doesNotMatch(html, /План[\s\S]*3–4 подхода/);
  assert.doesNotMatch(html, /План[\s\S]*3-4 подхода/);
});

test("exercise reference block follows rep range and asks to start cycle without active cycle", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Диапазон повторений[\s\S]*6-10[\s\S]*<div class=\"exercise-reference-block\">[\s\S]*Ориентир/);
  assert.match(html, /Ориентир[\s\S]*Начните цикл, чтобы видеть прошлые результаты\./);
  assert.ok(html.indexOf("Диапазон повторений") < html.indexOf("Ориентир"));
  assert.doesNotMatch(html, /Рекомендованный отдых/);
  assert.doesNotMatch(html, /Главный горизонтальный жим/);
});

test("exercise reference block shows empty state with active cycle but no matching cycle data", () => {
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "legacy-without-cycle",
        cycleId: "",
        completedAt: "2026-06-05T10:00:00.000Z",
        sets: [{ setNumber: 1, weight: 80, reps: 20 }]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Ориентир[\s\S]*Прошлых данных пока нет/);
  assert.match(html, /Текущая задача[\s\S]*подбери вес примерно под 8-9 повторов в первом подходе/);
  assert.doesNotMatch(html, /Предыдущий раз/);
  assert.doesNotMatch(html, /Лучшее в цикле/);
  assert.doesNotMatch(html, /Лучший рабочий профиль/);
  assert.doesNotMatch(html, /80×20/);
});

test("exercise reference previous result uses newest completed workout in the same cycle template slot and exercise", () => {
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "older-match",
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 40, reps: 8 },
          { setNumber: 2, weight: 40, reps: 7 }
        ]
      }),
      createCompletedWorkoutRecord({
        id: "newer-match",
        completedAt: "2026-06-03T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 42.5, reps: 8 },
          { setNumber: 2, weight: 42.5, reps: 7 }
        ]
      }),
      createCompletedWorkoutRecord({
        id: "other-exercise",
        completedAt: "2026-06-04T10:00:00.000Z",
        selectedExerciseId: "flat-dumbbell-press",
        sets: [{ setNumber: 1, weight: 100, reps: 20 }]
      }),
      createCompletedWorkoutRecord({
        id: "other-slot",
        completedAt: "2026-06-05T10:00:00.000Z",
        slotId: "chest-second-press",
        sets: [{ setNumber: 1, weight: 100, reps: 19 }]
      }),
      createCompletedWorkoutRecord({
        id: "other-template",
        completedAt: "2026-06-06T10:00:00.000Z",
        templateId: "back-chest-triceps",
        sets: [{ setNumber: 1, weight: 100, reps: 18 }]
      }),
      createCompletedWorkoutRecord({
        id: "other-cycle",
        completedAt: "2026-06-07T10:00:00.000Z",
        cycleId: "cycle-other",
        sets: [{ setNumber: 1, weight: 100, reps: 17 }]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  assert.equal(
    dev.addSetFromFormForTest("slot-chest-main-press", {
      weight: "120",
      reps: "20"
    }),
    true
  );

  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Предыдущий раз · 03\.06[\s\S]*42\.5×8 \/ 42\.5×7 · 2 из 3/);
  assert.doesNotMatch(html, /100×20|100×19|100×18|100×17|120×20/);
});

test("exercise reference best working profile prefers working weight over total tonnage", () => {
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "lower-weight-higher-tonnage",
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 30, reps: 10 },
          { setNumber: 2, weight: 30, reps: 10 },
          { setNumber: 3, weight: 30, reps: 10 }
        ]
      }),
      createCompletedWorkoutRecord({
        id: "higher-working-weight",
        completedAt: "2026-06-02T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 40, reps: 8 },
          { setNumber: 2, weight: 40, reps: 7 },
          { setNumber: 3, weight: 40, reps: 6 }
        ]
      }),
      createCompletedWorkoutRecord({
        id: "heavier-collapsed-profile",
        completedAt: "2026-06-04T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 50, reps: 6 },
          { setNumber: 2, weight: 50, reps: 4 },
          { setNumber: 3, weight: 50, reps: 4 }
        ]
      }),
      createCompletedWorkoutRecord({
        id: "previous-not-best",
        completedAt: "2026-06-05T10:00:00.000Z",
        sets: [{ setNumber: 1, weight: 10, reps: 8 }]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Предыдущий раз · 05\.06[\s\S]*10×8 · 1 из 3/);
  assert.match(html, /Лучший рабочий профиль[\s\S]*40×8 \/ 40×7 \/ 40×6/);
  assert.match(html, /Текущая задача[\s\S]*держи вес и добирай повторы/);
  assert.doesNotMatch(html, /Лучшее в цикле/);
  assert.doesNotMatch(html, /Лучший рабочий профиль[\s\S]*30×10 \/ 30×10 \/ 30×10/);
  assert.doesNotMatch(html, /Лучший рабочий профиль[\s\S]*50×6 \/ 50×4 \/ 50×4/);
});

test("exercise reference classifies first set above range as light and suggests a small step up", () => {
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "light-profile",
        completedAt: "2026-06-03T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 30, reps: 11 },
          { setNumber: 2, weight: 30, reps: 9 },
          { setNumber: 3, weight: 30, reps: 8 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Предыдущий раз · 03\.06[\s\S]*30×11 \/ 30×9 \/ 30×8/);
  assert.match(html, /Лучший рабочий профиль[\s\S]*30×11 \/ 30×9 \/ 30×8/);
  assert.match(html, /Текущая задача[\s\S]*можно попробовать небольшой шаг вверх/);
});

test("exercise reference classifies two sets below range as heavy and suggests lowering or holding weight", () => {
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "heavy-profile",
        completedAt: "2026-06-03T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 50, reps: 6 },
          { setNumber: 2, weight: 50, reps: 4 },
          { setNumber: 3, weight: 50, reps: 4 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Предыдущий раз · 03\.06[\s\S]*50×6 \/ 50×4 \/ 50×4/);
  assert.match(html, /Лучший рабочий профиль[\s\S]*50×6 \/ 50×4 \/ 50×4/);
  assert.match(html, /Текущая задача[\s\S]*закрепи или снизь вес/);
});

test("exercise reference treats one soft-floor set as working for 8-12 rep range", () => {
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "soft-floor-profile",
        completedAt: "2026-06-03T10:00:00.000Z",
        exerciseId: "slot-chest-second-press",
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        plannedSets: 4,
        sets: [
          { setNumber: 1, weight: 35, reps: 10 },
          { setNumber: 2, weight: 35, reps: 9 },
          { setNumber: 3, weight: 35, reps: 8 },
          { setNumber: 4, weight: 35, reps: 7 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  dev.setActiveExercise("slot-chest-second-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Предыдущий раз · 03\.06[\s\S]*35×10 \/ 35×9 \/ 35×8 \/ 35×7/);
  assert.match(html, /Лучший рабочий профиль[\s\S]*35×10 \/ 35×9 \/ 35×8 \/ 35×7/);
  assert.match(html, /Текущая задача[\s\S]*держи вес и добирай повторы/);
});

test("exercise reference suggests a small step up when working first set reaches max reps", () => {
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "max-reps-working-profile",
        completedAt: "2026-06-03T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 40, reps: 10 },
          { setNumber: 2, weight: 40, reps: 8 },
          { setNumber: 3, weight: 40, reps: 7 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Лучший рабочий профиль[\s\S]*40×10 \/ 40×8 \/ 40×7/);
  assert.match(html, /Текущая задача[\s\S]*можно попробовать небольшой шаг вверх/);
});

test("exercise reference suggests a small step up for mature working profile near upper range bound (8-12)", () => {
  // Сценарий 2: зрелый рабочий профиль близко к верхней зоне диапазона
  // firstReps = 11 >= maxReps-1 = 11, среднее = (11+10+10+9)/4 = 10.0 >= 10 → шаг вверх
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "mature-working-profile",
        completedAt: "2026-06-03T10:00:00.000Z",
        exerciseId: "slot-chest-second-press",
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        plannedSets: 4,
        sets: [
          { setNumber: 1, weight: 30, reps: 11 },
          { setNumber: 2, weight: 30, reps: 10 },
          { setNumber: 3, weight: 30, reps: 10 },
          { setNumber: 4, weight: 30, reps: 9 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  dev.setActiveExercise("slot-chest-second-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Текущая задача[\s\S]*можно попробовать небольшой шаг вверх/);
});

test("exercise reference holds weight for working but not yet mature profile (8-12)", () => {
  // Сценарий 3: рабочий, но недостаточно зрелый → держи вес
  // firstReps = 9 < maxReps-1 = 11 → не проходит порог
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "immature-working-profile",
        completedAt: "2026-06-03T10:00:00.000Z",
        exerciseId: "slot-chest-second-press",
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        plannedSets: 4,
        sets: [
          { setNumber: 1, weight: 30, reps: 9 },
          { setNumber: 2, weight: 30, reps: 8 },
          { setNumber: 3, weight: 30, reps: 8 },
          { setNumber: 4, weight: 30, reps: 8 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  dev.setActiveExercise("slot-chest-second-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Текущая задача[\s\S]*держи вес и добирай повторы/);
  assert.doesNotMatch(html, /можно попробовать небольшой шаг вверх/);
});

test("exercise reference suggests lowering weight for heavy or collapsed profile (8-12)", () => {
  // Сценарий 4: тяжёлый / развалившийся профиль → закрепи или снизь вес
  // firstReps < minReps → heavy
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "heavy-collapsed-profile",
        completedAt: "2026-06-03T10:00:00.000Z",
        exerciseId: "slot-chest-second-press",
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        plannedSets: 4,
        sets: [
          { setNumber: 1, weight: 50, reps: 7 },
          { setNumber: 2, weight: 50, reps: 5 },
          { setNumber: 3, weight: 50, reps: 4 },
          { setNumber: 4, weight: 50, reps: 4 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  dev.setActiveExercise("slot-chest-second-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Текущая задача[\s\S]*закрепи или снизь вес/);
  assert.doesNotMatch(html, /держи вес и добирай повторы/);
  assert.doesNotMatch(html, /можно попробовать небольшой шаг вверх/);
});

test("strength progress taskText matches reference block task for same exercise (scenario 5)", () => {
  // Сценарий 5: Силовой прогресс берёт taskText из той же логики, что и Ориентир
  const storage = createStorage();
  const cycle = createTestActiveCycle();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(cycle));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createProgressExerciseCompletedWorkout({
        cycle,
        slotId: "chest-upper-press",
        selectedExerciseId: "incline-dumbbell-press",
        exerciseName: "Жим гантелей на наклонной скамье",
        completedAt: "2026-06-03T10:00:00.000Z",
        sets: [
          { setNumber: 1, weight: 30, reps: 11 },
          { setNumber: 2, weight: 30, reps: 10 },
          { setNumber: 3, weight: 30, reps: 10 },
          { setNumber: 4, weight: 30, reps: 9 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  const referenceAnalytics = dev.getExerciseReferenceAnalyticsForTest("slot-chest-second-press", {
    templateId: "chest-back-biceps"
  });

  const strength = dev.getProgressOverview().strengthProgress;
  const chestTemplate = strength.items.find((item) => item.templateId === "chest-back-biceps");
  const inclineItem = chestTemplate && chestTemplate.exercises.find(
    (item) => item.selectedExerciseId === "incline-dumbbell-press"
  );

  assert.ok(inclineItem, "incline-dumbbell-press должен быть найден в Силовом прогрессе");
  assert.equal(inclineItem.taskText, referenceAnalytics.taskText);
});

test("exercise reference best result falls back to reps when weight is missing", () => {
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "lower-reps",
        completedAt: "2026-06-01T10:00:00.000Z",
        sets: [
          { setNumber: 1, reps: 8 },
          { setNumber: 2, reps: 7 }
        ]
      }),
      createCompletedWorkoutRecord({
        id: "higher-reps",
        completedAt: "2026-06-02T10:00:00.000Z",
        sets: [
          { setNumber: 1, reps: 10 },
          { setNumber: 2, reps: 9 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Предыдущий раз · 02\.06[\s\S]*10 повторов \/ 9 повторов · 2 из 3/);
  assert.match(html, /Лучший рабочий профиль[\s\S]*10 повторов \/ 9 повторов · 2 из 3/);
  assert.doesNotMatch(html, /0×10|0×9|Лучшее в цикле/);
});

test("exercise reference best working profile uses only first planned sets and shows extra sets compactly", () => {
  const storage = createStorage();
  const reference = {
    plannedSets: 4
  };
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "better-planned-profile",
        completedAt: "2026-06-01T10:00:00.000Z",
        ...reference,
        sets: [
          { setNumber: 1, weight: 30, reps: 10 },
          { setNumber: 2, weight: 30, reps: 10 },
          { setNumber: 3, weight: 30, reps: 10 },
          { setNumber: 4, weight: 30, reps: 10 }
        ]
      }),
      createCompletedWorkoutRecord({
        id: "worse-with-extra-sets",
        completedAt: "2026-06-03T10:00:00.000Z",
        ...reference,
        sets: [
          { setNumber: 1, weight: 28, reps: 10 },
          { setNumber: 2, weight: 28, reps: 10 },
          { setNumber: 3, weight: 28, reps: 10 },
          { setNumber: 4, weight: 28, reps: 10 },
          { setNumber: 5, weight: 20, reps: 15 },
          { setNumber: 6, weight: 20, reps: 15 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Предыдущий раз · 03\.06[\s\S]*28×10 \/ 28×10 \/ 28×10 \/ 28×10 · \+2 доп\./);
  assert.match(html, /Лучший рабочий профиль[\s\S]*30×10 \/ 30×10 \/ 30×10 \/ 30×10/);
  assert.doesNotMatch(html, /Лучший рабочий профиль[\s\S]*20×15/);
  assert.doesNotMatch(html, /Лучшее в цикле/);
});

test("exercise reference tie-break can choose newer extra-set profile without extra sets improving the profile", () => {
  const storage = createStorage();
  const reference = {
    plannedSets: 4
  };
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "same-profile-older",
        completedAt: "2026-06-01T10:00:00.000Z",
        ...reference,
        sets: [
          { setNumber: 1, weight: 30, reps: 10 },
          { setNumber: 2, weight: 30, reps: 10 },
          { setNumber: 3, weight: 30, reps: 10 },
          { setNumber: 4, weight: 30, reps: 10 }
        ]
      }),
      createCompletedWorkoutRecord({
        id: "same-profile-newer-extra",
        completedAt: "2026-06-02T10:00:00.000Z",
        ...reference,
        sets: [
          { setNumber: 1, weight: 30, reps: 10 },
          { setNumber: 2, weight: 30, reps: 10 },
          { setNumber: 3, weight: 30, reps: 10 },
          { setNumber: 4, weight: 30, reps: 10 },
          { setNumber: 5, weight: 30, reps: 8 },
          { setNumber: 6, weight: 30, reps: 8 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Лучший рабочий профиль[\s\S]*30×10 \/ 30×10 \/ 30×10 \/ 30×10 · \+2 доп\./);
  assert.doesNotMatch(html, /Лучший рабочий профиль[\s\S]*30×8/);
  assert.doesNotMatch(html, /Лучшее в цикле/);
});

test("exercise reference best prefers full profiles over incomplete heavier profiles", () => {
  const storage = createStorage();
  const reference = {
    plannedSets: 4
  };
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "incomplete-heavy",
        completedAt: "2026-06-03T10:00:00.000Z",
        ...reference,
        sets: [
          { setNumber: 1, weight: 50, reps: 10 },
          { setNumber: 2, weight: 50, reps: 10 }
        ]
      }),
      createCompletedWorkoutRecord({
        id: "full-lighter",
        completedAt: "2026-06-01T10:00:00.000Z",
        ...reference,
        sets: [
          { setNumber: 1, weight: 30, reps: 10 },
          { setNumber: 2, weight: 30, reps: 10 },
          { setNumber: 3, weight: 30, reps: 10 },
          { setNumber: 4, weight: 30, reps: 10 }
        ]
      }),
      createCompletedWorkoutRecord({
        id: "full-lighter-repeat",
        completedAt: "2026-06-02T10:00:00.000Z",
        ...reference,
        sets: [
          { setNumber: 1, weight: 30, reps: 10 },
          { setNumber: 2, weight: 30, reps: 10 },
          { setNumber: 3, weight: 30, reps: 10 },
          { setNumber: 4, weight: 30, reps: 10 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Предыдущий раз · 03\.06[\s\S]*50×10 \/ 50×10 · 2 из 4/);
  assert.match(html, /Лучший рабочий профиль[\s\S]*30×10 \/ 30×10 \/ 30×10 \/ 30×10/);
  assert.doesNotMatch(html, /Лучший рабочий профиль[\s\S]*50×10 \/ 50×10/);
  assert.doesNotMatch(html, /Лучшее в цикле/);
});

test("exercise reference best uses best incomplete profile when no full profiles exist", () => {
  const storage = createStorage();
  const reference = {
    plannedSets: 4
  };
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "incomplete-lower",
        completedAt: "2026-06-01T10:00:00.000Z",
        ...reference,
        sets: [
          { setNumber: 1, weight: 30, reps: 10 },
          { setNumber: 2, weight: 30, reps: 9 }
        ]
      }),
      createCompletedWorkoutRecord({
        id: "incomplete-higher",
        completedAt: "2026-06-02T10:00:00.000Z",
        ...reference,
        sets: [
          { setNumber: 1, weight: 30, reps: 10 },
          { setNumber: 2, weight: 30, reps: 10 },
          { setNumber: 3, weight: 28, reps: 9 }
        ]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Лучший рабочий профиль[\s\S]*30×10 \/ 30×10 \/ 28×9 · 3 из 4/);
  assert.doesNotMatch(html, /Лучшее в цикле/);
});

test("exercise reference does not mix the same exercise from another template or slot", () => {
  const storage = createStorage();
  storage.setItem("hypertrophy_pwa_active_cycle_v1", JSON.stringify(createTestActiveCycle()));
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      createCompletedWorkoutRecord({
        id: "same-exercise-other-template",
        completedAt: "2026-06-02T10:00:00.000Z",
        templateId: "back-chest-triceps",
        selectedExerciseId: "barbell-bench-press",
        sets: [{ setNumber: 1, weight: 70, reps: 10 }]
      }),
      createCompletedWorkoutRecord({
        id: "same-exercise-other-slot",
        completedAt: "2026-06-03T10:00:00.000Z",
        slotId: "chest-second-press",
        selectedExerciseId: "barbell-bench-press",
        sets: [{ setNumber: 1, weight: 80, reps: 10 }]
      })
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  dev.setActiveExercise("slot-chest-main-press");
  const html = run.byId["#exercise-cards"].innerHTML;

  assert.match(html, /Ориентир[\s\S]*Прошлых данных пока нет/);
  assert.doesNotMatch(html, /70×10|80×10/);
});

test("set rows show multiplication sign between weight and reps", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.addSetForTest("slot-chest-main-press", {
    weight: 20,
    reps: 12,
    rir: 2,
    techniqueQuality: "normal",
    failure: false
  });

  const html = run.byId["#exercise-cards"].innerHTML;
  assert.match(html, /20 кг × 12/);
  assert.doesNotMatch(html, /20 кг \? 12/);
});

test("shared add-set form saves with weight and reps only across templates", () => {
  const storage = createStorage();
  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  assert.equal(
    dev.addSetFromFormForTest("slot-chest-main-press", {
      weight: "20",
      reps: "12"
    }),
    true
  );

  let state = dev.getState();
  let chestMain = state.exercises.find((exercise) => exercise.id === "slot-chest-main-press");
  assert.ok(chestMain);
  assert.equal(chestMain.sets.length, 1);
  assert.equal(chestMain.sets[0].weight, 20);
  assert.equal(chestMain.sets[0].reps, 12);
  assert.equal("failure" in chestMain.sets[0], false);
  assert.equal("rir" in chestMain.sets[0], false);
  assert.equal("techniqueQuality" in chestMain.sets[0], false);

  const firstHtml = run.byId["#exercise-cards"].innerHTML;
  assert.match(firstHtml, /20 кг × 12/);
  assert.doesNotMatch(firstHtml, /повтора в запасе/i);
  assert.doesNotMatch(firstHtml, /техника/i);
  assert.doesNotMatch(firstHtml, /отказ/i);

  const switchResult = dev.selectWorkoutTemplate("back-chest-triceps", { skipConfirm: true });
  assert.equal(switchResult.ok, true);

  state = dev.getState();
  const secondExerciseId = state.exercises[0].id;
  assert.equal(
    dev.addSetFromFormForTest(secondExerciseId, {
      weight: "55",
      reps: "10"
    }),
    true
  );

  state = dev.getState();
  const secondExercise = state.exercises.find((exercise) => exercise.id === secondExerciseId);
  assert.ok(secondExercise);
  assert.equal(secondExercise.sets.length, 1);
  assert.equal(secondExercise.sets[0].weight, 55);
  assert.equal(secondExercise.sets[0].reps, 10);
  assert.equal("failure" in secondExercise.sets[0], false);
  assert.equal("rir" in secondExercise.sets[0], false);
  assert.equal("techniqueQuality" in secondExercise.sets[0], false);

  const persisted = JSON.parse(storage.getItem("hypertrophy_pwa_workout_v1"));
  const persistedExercise = persisted.exercises.find((exercise) => exercise.id === secondExerciseId);
  assert.ok(persistedExercise);
  assert.equal(persistedExercise.sets.length, 1);
  assert.equal("failure" in persistedExercise.sets[0], false);
  assert.equal("rir" in persistedExercise.sets[0], false);
  assert.equal("techniqueQuality" in persistedExercise.sets[0], false);
});

test("set rows expose shared edit and delete actions", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.addSetFromFormForTest("slot-chest-main-press", {
    weight: "20",
    reps: "12"
  });

  const html = run.byId["#exercise-cards"].innerHTML;
  assert.match(html, /data-edit-set-id=/i);
  assert.match(html, /data-edit-exercise-id=\"slot-chest-main-press\"/i);
  assert.match(html, /Изменить/i);
  assert.match(html, /data-delete-set-id=/i);
  assert.match(html, /Удалить/i);
});

test("existing set opens in edit mode and edited values persist after reload", () => {
  const storage = createStorage();
  const firstRun = bootApp(storage);
  const devOne = firstRun.context.window.__workoutDev;

  assert.equal(
    devOne.addSetFromFormForTest("slot-chest-main-press", {
      weight: "20",
      reps: "12"
    }),
    true
  );

  const initialSet = devOne.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press").sets[0];
  devOne.openSetModalForTest("slot-chest-main-press", { setId: initialSet.id });

  const modalState = devOne.getSetModalState();
  assert.equal(modalState.isHidden, false);
  assert.match(modalState.title, /Изменить подход/i);
  assert.equal(modalState.weight, "20");
  assert.equal(modalState.reps, "12");
  assert.equal(modalState.submitLabel, "Сохранить изменения");
  assert.equal(modalState.editingSetId, initialSet.id);
  assert.equal(modalState.editingExerciseId, "slot-chest-main-press");

  assert.equal(
    devOne.editSetFromFormForTest("slot-chest-main-press", initialSet.id, {
      weight: "22.5",
      reps: "10"
    }),
    true
  );

  const afterEdit = devOne.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press");
  assert.equal(afterEdit.sets.length, 1);
  assert.equal(afterEdit.sets[0].id, initialSet.id);
  assert.equal(afterEdit.sets[0].weight, 22.5);
  assert.equal(afterEdit.sets[0].reps, 10);

  const secondRun = bootApp(storage);
  const reloadedSet = secondRun.context.window.__workoutDev
    .getState()
    .exercises.find((exercise) => exercise.id === "slot-chest-main-press").sets[0];
  assert.equal(reloadedSet.id, initialSet.id);
  assert.equal(reloadedSet.weight, 22.5);
  assert.equal(reloadedSet.reps, 10);
});

test("set deletion asks for confirmation and cancellation keeps the set", () => {
  const run = bootApp(createStorage(), { confirm: () => false });
  const dev = run.context.window.__workoutDev;

  dev.addSetFromFormForTest("slot-chest-main-press", {
    weight: "20",
    reps: "12"
  });

  const setId = dev.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press").sets[0].id;
  const result = dev.deleteSetWithConfirmForTest("slot-chest-main-press", setId);

  assert.equal(result, false);
  assert.equal(dev.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press").sets.length, 1);
});

test("set deletion removes only the confirmed set", () => {
  const run = bootApp(createStorage(), { confirm: () => true });
  const dev = run.context.window.__workoutDev;

  dev.addSetFromFormForTest("slot-chest-main-press", {
    weight: "20",
    reps: "12"
  });
  dev.addSetFromFormForTest("slot-chest-fly", {
    weight: "15",
    reps: "14"
  });

  const setId = dev.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press").sets[0].id;
  const result = dev.deleteSetWithConfirmForTest("slot-chest-main-press", setId);

  assert.equal(result, true);
  assert.equal(dev.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press").sets.length, 0);
  assert.equal(dev.getState().exercises.find((exercise) => exercise.id === "slot-chest-fly").sets.length, 1);
});

test("empty workout is not saved to history", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const result = dev.completeWorkoutForTest({ skipConfirm: true });

  assert.equal(result.ok, false);
  assert.equal(result.reason, "empty");
  assert.equal(dev.getCompletedWorkouts().length, 0);
  assert.match(run.byId["#workout-action-feedback"].textContent, /В тренировке пока нет подходов/i);
  assert.match(run.byId["#history-note"].textContent, /История тренировок пока пустая/i);
});

test("completed workout save can be cancelled without clearing current sets", () => {
  const run = bootApp(createStorage(), { confirm: () => false });
  const dev = run.context.window.__workoutDev;

  dev.addSetForTest("slot-chest-main-press", {
    weight: 40,
    reps: 10,
    rir: 1,
    techniqueQuality: "normal",
    failure: false
  });

  const result = dev.completeWorkoutForTest();

  assert.equal(result.ok, false);
  assert.equal(result.reason, "cancelled");
  assert.equal(dev.getCompletedWorkouts().length, 0);
  assert.equal(dev.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press").sets.length, 1);
});

test("completed workout asks for confirmation before saving", () => {
  const confirmCalls = [];
  const run = bootApp(createStorage(), {
    confirm: (message) => {
      confirmCalls.push(message);
      return false;
    }
  });
  const dev = run.context.window.__workoutDev;

  dev.addSetFromFormForTest("slot-chest-main-press", {
    weight: "20",
    reps: "12"
  });

  const result = dev.completeWorkoutForTest();

  assert.equal(result.ok, false);
  assert.equal(result.reason, "cancelled");
  assert.deepEqual(confirmCalls, ["Сохранить тренировку в историю?"]);
  assert.equal(dev.getCompletedWorkouts().length, 0);
});

test("completed workout is saved as snapshot, resets current workout and appears in history tab", () => {
  const storage = createStorage();
  const firstRun = bootApp(storage);
  const devOne = firstRun.context.window.__workoutDev;

  assert.equal(
    devOne.addSetFromFormForTest("slot-chest-main-press", {
      weight: "20",
      reps: "12",
      failure: "false"
    }),
    true
  );

  const result = devOne.completeWorkoutForTest({ skipConfirm: true });
  assert.equal(result.ok, true);

  const history = JSON.parse(JSON.stringify(devOne.getCompletedWorkouts()));
  assert.equal(history.length, 1);
  assert.equal(history[0].programId, "hypertrophy-default");
  assert.equal(history[0].programName, "Программа 1");
  assert.equal(history[0].templateId, "chest-back-biceps");
  assert.equal(history[0].templateName, "Грудь основная + Спина дополнительная + Бицепс");
  assert.equal(history[0].summary.exerciseCount, 6);
  assert.equal(history[0].summary.recordedSetCount, 1);
  const savedBenchPress = history[0].exercises.find((exercise) => exercise.id === "slot-chest-main-press");
  assert.ok(savedBenchPress);
  assert.equal(savedBenchPress.selectedExerciseId, "barbell-bench-press");
  assert.equal(savedBenchPress.exerciseName, "Жим штанги лёжа на горизонтальной скамье");
  assert.equal(savedBenchPress.sets.length, 1);
  assert.equal(savedBenchPress.sets[0].weight, 20);
  assert.equal(savedBenchPress.sets[0].reps, 12);
  assert.equal("failure" in savedBenchPress.sets[0], false);

  assert.equal(devOne.getState().exercises.every((exercise) => exercise.sets.length === 0), true);
  assert.match(firstRun.byId["#workout-action-feedback"].textContent, /Тренировка сохранена в историю/i);

  const storedHistory = JSON.parse(storage.getItem("hypertrophy_pwa_completed_workouts_v1"));
  assert.equal(Array.isArray(storedHistory), true);
  assert.equal(storedHistory.length, 1);
  assert.equal(storedHistory[0].programId, "hypertrophy-default");
  assert.equal(storedHistory[0].programName, "Программа 1");
  assert.equal(
    storedHistory[0].exercises.find((exercise) => exercise.id === "slot-chest-main-press").exerciseName,
    "Жим штанги лёжа на горизонтальной скамье"
  );

  const secondRun = bootApp(storage);
  const devTwo = secondRun.context.window.__workoutDev;
  assert.equal(devTwo.getCompletedWorkouts().length, 1);
  assert.match(secondRun.byId["#history-list"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс/);
  assert.match(secondRun.byId["#history-list"].innerHTML, /Упражнения 1\/6/i);
  assert.match(secondRun.byId["#history-list"].innerHTML, /Подходы 1\/20/i);
  assert.doesNotMatch(secondRun.byId["#history-list"].innerHTML, /6 упражнений · 1 подход/i);
  assert.match(secondRun.byId["#progress-muscle-list"].innerHTML, /Грудь[\s\S]*последнее касание/i);
  assert.doesNotMatch(secondRun.byId["#progress-muscle-list"].innerHTML, /подход/i);
  assert.doesNotMatch(secondRun.byId["#progress-muscle-list"].innerHTML, /\d+\s+касани[еяй]/i);
  assert.doesNotMatch(secondRun.byId["#progress-muscle-list"].innerHTML, /Подходы: 1 \/ 16/i);
  assert.equal(devTwo.getState().exercises.every((exercise) => exercise.sets.length === 0), true);
});

test("completed workout stores active cycle metadata and per-exercise context for future progression", () => {
  const storage = createStorage();
  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  const started = dev.startActiveCycleForTest();
  assert.equal(started.ok, true);

  assert.equal(
    dev.addSetFromFormForTest("slot-chest-main-press", {
      weight: "22.5",
      reps: "10",
      failure: "false"
    }),
    true
  );

  const result = dev.completeWorkoutForTest({ skipConfirm: true });
  assert.equal(result.ok, true);

  const history = JSON.parse(JSON.stringify(dev.getCompletedWorkouts()));
  assert.equal(history.length, 1);
  assert.equal(history[0].programId, "hypertrophy-default");
  assert.equal(history[0].programName, "Программа 1");
  assert.match(history[0].cycleId, /^cycle-/);
  assert.equal(history[0].cycleName, "Гипертрофия · 6 ротаций");
  assert.equal(history[0].cycleWorkoutIndex, 1);
  assert.equal(history[0].rotationNumber, 1);
  assert.equal(history[0].workoutNumberInRotation, 1);
  assert.equal(history[0].templateId, "chest-back-biceps");
  assert.equal(history[0].templateName, "Грудь основная + Спина дополнительная + Бицепс");

  const savedBenchPress = history[0].exercises.find((exercise) => exercise.id === "slot-chest-main-press");
  assert.ok(savedBenchPress);
  assert.equal(savedBenchPress.cycleId, history[0].cycleId);
  assert.equal(savedBenchPress.templateId, "chest-back-biceps");
  assert.equal(savedBenchPress.slotId, "chest-main-press");
  assert.equal(savedBenchPress.selectedExerciseId, "barbell-bench-press");
  assert.equal(savedBenchPress.exerciseName, "Жим штанги лёжа на горизонтальной скамье");
  assert.equal(savedBenchPress.plannedSets, 3);
  assert.equal(savedBenchPress.sets.length, 1);
  assert.equal(savedBenchPress.sets[0].weight, 22.5);
  assert.equal(savedBenchPress.sets[0].reps, 10);
});

test("history filter shows all records or only selected workout type with newest first", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      {
        id: "history-1",
        completedAt: "2026-06-01T10:00:00.000Z",
        templateId: "back-chest-triceps",
        templateName: "Спина основная + Грудь дополнительная + Трицепс",
        sourceWorkoutId: "one",
        exercises: [],
        summary: { exerciseCount: 6, recordedSetCount: 9 }
      },
      {
        id: "history-2",
        completedAt: "2026-06-03T10:00:00.000Z",
        templateId: "chest-back-biceps",
        templateName: "Грудь основная + Спина дополнительная + Бицепс",
        sourceWorkoutId: "two",
        exercises: [],
        summary: { exerciseCount: 6, recordedSetCount: 10 }
      }
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.getHistoryUiState().activeFilterId, "all");
  assert.match(run.byId["#history-filter-row"].innerHTML, /Все/);
  assert.match(run.byId["#history-filter-row"].innerHTML, /Грудь основная \+ Спина дополнительная \+ Бицепс/);
  assert.match(run.byId["#history-filter-row"].innerHTML, /Спина основная \+ Грудь дополнительная \+ Трицепс/);

  const allHtml = run.byId["#history-list"].innerHTML;
  const chestIndex = allHtml.indexOf("Грудь основная + Спина дополнительная + Бицепс");
  const backIndex = allHtml.indexOf("Спина основная + Грудь дополнительная + Трицепс");
  assert.notEqual(chestIndex, -1);
  assert.notEqual(backIndex, -1);
  assert.ok(chestIndex < backIndex, "newest workout should be first");

  dev.setHistoryFilter("back-chest-triceps");
  const filteredHtml = run.byId["#history-list"].innerHTML;
  assert.match(filteredHtml, /Спина основная \+ Грудь дополнительная \+ Трицепс/);
  assert.doesNotMatch(filteredHtml, /Грудь основная \+ Спина дополнительная \+ Бицепс/);
});

test("history shows latest 10 records first and load more reveals additional records", () => {
  const storage = createStorage();
  const records = Array.from({ length: 12 }, (_, index) => ({
    id: `history-${index + 1}`,
    completedAt: `2026-06-${String(index + 1).padStart(2, "0")}T10:00:00.000Z`,
    templateId: "chest-biceps",
    templateName: "Грудь + Бицепс",
    sourceWorkoutId: `source-${index + 1}`,
    exercises: [],
    summary: { exerciseCount: 6, recordedSetCount: index + 1 }
  }));
  storage.setItem("hypertrophy_pwa_completed_workouts_v1", JSON.stringify(records));

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  const initialHtml = run.byId["#history-list"].innerHTML;
  assert.match(initialHtml, /12\.06/);
  assert.match(initialHtml, /03\.06/);
  assert.doesNotMatch(initialHtml, /02\.06/);
  assert.equal(run.byId["#history-load-more-btn"].hidden, false);

  dev.showMoreHistory();

  const expandedHtml = run.byId["#history-list"].innerHTML;
  assert.match(expandedHtml, /02\.06/);
  assert.match(expandedHtml, /01\.06/);
  assert.equal(run.byId["#history-load-more-btn"].hidden, true);
});

test("history cards are collapsed by default and use compact fact plan format", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      {
        id: "history-details",
        completedAt: "2026-06-03T10:00:00.000Z",
        templateId: "back-triceps",
        templateName: "Спина + Трицепс",
        sourceWorkoutId: "details",
        exercises: [
          {
            id: "slot-back-row",
            targetMuscleLabel: "Спина",
            plannedSets: 4,
            exerciseName: "Тяга верхнего блока к груди",
            sets: [
              { setNumber: 1, weight: 60, reps: 12 },
              { setNumber: 2, weight: 60, reps: 10 }
            ]
          },
          {
            id: "slot-back-row-2",
            targetMuscleLabel: "Спина",
            plannedSets: 4,
            exerciseName: "Горизонтальная тяга нижнего блока сидя средним нейтральным хватом",
            sets: []
          },
          {
            id: "slot-back-row-3",
            targetMuscleLabel: "Спина",
            plannedSets: 3,
            exerciseName: "Прямая тяга верхнего блока на широчайшие",
            sets: []
          },
          {
            id: "slot-triceps-1",
            targetMuscleLabel: "Трицепс",
            plannedSets: 4,
            exerciseName: "Французский жим гантели из-за головы сидя",
            sets: []
          },
          {
            id: "slot-triceps-2",
            targetMuscleLabel: "Трицепс",
            plannedSets: 4,
            exerciseName: "Разгибание рук на верхнем блоке с канатом",
            sets: []
          },
          {
            id: "slot-triceps-3",
            targetMuscleLabel: "Трицепс",
            plannedSets: 3,
            exerciseName: "Отжимания узким хватом с акцентом на трицепс",
            sets: []
          }
        ],
        summary: { exerciseCount: 6, recordedSetCount: 2 }
      },
      {
        id: "history-second",
        completedAt: "2026-06-02T10:00:00.000Z",
        templateId: "chest-biceps",
        templateName: "Грудь + Бицепс",
        sourceWorkoutId: "second",
        exercises: [
          {
            id: "slot-chest",
            targetMuscleLabel: "Грудь",
            plannedSets: 4,
            exerciseName: "Жим штанги лёжа",
            sets: []
          }
        ],
        summary: { exerciseCount: 1, recordedSetCount: 0 }
      }
    ])
  );

  const run = bootApp(storage);
  const html = run.byId["#history-list"].innerHTML;

  assert.match(html, /03\.06 · Спина \+ Трицепс/);
  assert.match(html, /Упражнения 1\/6 · Подходы 2\/22/);
  assert.match(html, /Подробнее ›/);
  assert.doesNotMatch(html, /Скрыть подробности/);
  assert.doesNotMatch(html, /Подходы в этой записи не найдены/i);
});

test("history details keep muscle summary but render exercises in snapshot order", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      {
        id: "history-details",
        completedAt: "2026-06-03T10:00:00.000Z",
        templateId: "arms-delts",
        templateName: "Руки + Средняя / Задняя дельта",
        sourceWorkoutId: "details",
        exercises: [
          {
            id: "slot-biceps-1",
            targetMuscleLabel: "Бицепс",
            plannedSets: 4,
            exerciseName: "Сгибание рук на бицепс с нижнего блока",
            sets: [
              { setNumber: 1, weight: 60, reps: 12 },
              { setNumber: 2, weight: 60, reps: 10 }
            ]
          },
          {
            id: "slot-triceps-1",
            targetMuscleLabel: "Трицепс",
            plannedSets: 4,
            exerciseName: "Разгибание рук на верхнем блоке с канатом",
            sets: []
          },
          {
            id: "slot-biceps-2",
            targetMuscleLabel: "Бицепс",
            plannedSets: 3,
            exerciseName: "Сгибание рук на бицепс в тренажёре Скотта",
            sets: []
          },
          {
            id: "slot-triceps-2",
            targetMuscleLabel: "Трицепс",
            plannedSets: 3,
            exerciseName: "Французский жим гантели из-за головы сидя",
            sets: []
          }
        ],
        summary: { exerciseCount: 4, recordedSetCount: 2 }
      },
      {
        id: "history-other",
        completedAt: "2026-06-02T10:00:00.000Z",
        templateId: "chest-biceps",
        templateName: "Грудь + Бицепс",
        sourceWorkoutId: "other",
        exercises: [
          {
            id: "slot-chest-1",
            targetMuscleLabel: "Грудь",
            plannedSets: 4,
            exerciseName: "Жим штанги лёжа",
            sets: [{ setNumber: 1, weight: 80, reps: 8 }]
          }
        ],
        summary: { exerciseCount: 1, recordedSetCount: 1 }
      }
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.getHistoryUiState().expandedWorkoutIds.length, 0);
  assert.equal(dev.toggleHistoryWorkoutDetails("history-details"), true);

  let html = run.byId["#history-list"].innerHTML;
  assert.equal(dev.getHistoryUiState().expandedWorkoutIds.join(","), "history-details");
  assert.match(html, /Скрыть подробности/);
  assert.match(html, /Бицепс · упражнения 1\/2 · подходы 2\/7/);
  assert.match(html, /Трицепс · упражнения 0\/2 · подходы 0\/7/);
  assert.match(html, /✓ Сгибание рук на бицепс с нижнего блока/);
  assert.match(html, /○ Разгибание рук на верхнем блоке с канатом/);
  assert.match(html, /○ Сгибание рук на бицепс в тренажёре Скотта/);
  assert.match(html, /○ Французский жим гантели из-за головы сидя/);
  assert.match(html, /Подходы не записаны/);
  assert.match(html, /60 кг × 12/);
  assert.match(html, /60 кг × 10/);
  assert.match(html, /Удалить запись/);
  assert.doesNotMatch(html, /отказ/i);
  assert.doesNotMatch(html, /техника/i);
  assert.doesNotMatch(html, /запас/i);

  const firstBicepsIndex = html.indexOf("Сгибание рук на бицепс с нижнего блока");
  const firstTricepsIndex = html.indexOf("Разгибание рук на верхнем блоке с канатом");
  const secondBicepsIndex = html.indexOf("Сгибание рук на бицепс в тренажёре Скотта");
  const secondTricepsIndex = html.indexOf("Французский жим гантели из-за головы сидя");
  assert.ok(firstBicepsIndex >= 0);
  assert.ok(firstTricepsIndex > firstBicepsIndex);
  assert.ok(secondBicepsIndex > firstTricepsIndex);
  assert.ok(secondTricepsIndex > secondBicepsIndex);

  assert.equal(dev.toggleHistoryWorkoutDetails("history-other"), true);
  html = run.byId["#history-list"].innerHTML;
  assert.equal(dev.getHistoryUiState().expandedWorkoutIds.join(","), "history-other");
  assert.doesNotMatch(html, /Бицепс · упражнения 1\/2 · подходы 2\/7/);
  assert.match(html, /Грудь · упражнения 1\/1 · подходы 1\/4/);

  assert.equal(dev.toggleHistoryWorkoutDetails("history-other"), true);
  assert.equal(dev.getHistoryUiState().expandedWorkoutIds.join(","), "");
});

test("history record deletion asks for confirmation and removes only selected snapshot", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      {
        id: "history-keep",
        completedAt: "2026-06-02T10:00:00.000Z",
        templateId: "back-triceps",
        templateName: "Спина + Трицепс",
        sourceWorkoutId: "keep",
        exercises: [],
        summary: { exerciseCount: 6, recordedSetCount: 9 }
      },
      {
        id: "history-delete",
        completedAt: "2026-06-03T10:00:00.000Z",
        templateId: "chest-biceps",
        templateName: "Грудь + Бицепс",
        sourceWorkoutId: "delete",
        exercises: [],
        summary: { exerciseCount: 6, recordedSetCount: 10 }
      }
    ])
  );

  const confirmCalls = [];
  const cancelledRun = bootApp(storage, {
    confirm: (message) => {
      confirmCalls.push(message);
      return false;
    }
  });
  const cancelledDev = cancelledRun.context.window.__workoutDev;
  assert.equal(cancelledDev.deleteCompletedWorkoutById("history-delete"), false);
  assert.deepEqual(confirmCalls, ["Удалить эту тренировку из истории?"]);
  assert.equal(cancelledDev.getCompletedWorkouts().length, 2);

  const confirmedRun = bootApp(storage, { confirm: () => true });
  const confirmedDev = confirmedRun.context.window.__workoutDev;
  confirmedDev.addSetFromFormForTest("slot-chest-main-press", {
    weight: "20",
    reps: "12"
  });

  assert.equal(confirmedDev.deleteCompletedWorkoutById("history-delete"), true);
  assert.equal(confirmedDev.getCompletedWorkouts().length, 1);
  assert.equal(confirmedDev.getCompletedWorkouts()[0].id, "history-keep");
  assert.equal(confirmedDev.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press").sets.length, 1);
});

test("current workout reset asks for confirmation and cancellation keeps sets", () => {
  const confirmCalls = [];
  const run = bootApp(createStorage(), {
    confirm: (message) => {
      confirmCalls.push(message);
      return false;
    }
  });
  const dev = run.context.window.__workoutDev;

  dev.addSetFromFormForTest("slot-chest-main-press", {
    weight: "20",
    reps: "12"
  });

  const result = dev.clear();

  assert.equal(result, false);
  assert.deepEqual(confirmCalls, ["Удалить все добавленные подходы в текущей тренировке?"]);
  assert.equal(dev.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press").sets.length, 1);
});

test("confirmed current workout reset clears only current sets and keeps history", () => {
  const storage = createStorage();
  const firstRun = bootApp(storage);
  const devOne = firstRun.context.window.__workoutDev;

  devOne.addSetFromFormForTest("slot-chest-main-press", {
    weight: "20",
    reps: "12"
  });
  assert.equal(devOne.completeWorkoutForTest({ skipConfirm: true }).ok, true);
  assert.equal(devOne.getCompletedWorkouts().length, 1);

  devOne.addSetFromFormForTest("slot-chest-fly", {
    weight: "15",
    reps: "14"
  });

  const secondRun = bootApp(storage, { confirm: () => true });
  const devTwo = secondRun.context.window.__workoutDev;
  const beforeResetHistoryCount = devTwo.getCompletedWorkouts().length;

  const resetResult = devTwo.clear();

  assert.equal(resetResult, true);
  assert.equal(beforeResetHistoryCount, 1);
  assert.equal(devTwo.getCompletedWorkouts().length, 1);
  assert.equal(devTwo.getState().exercises.every((exercise) => exercise.sets.length === 0), true);

  const persistedWorkout = JSON.parse(storage.getItem("hypertrophy_pwa_workout_v1"));
  assert.equal(persistedWorkout.exercises.every((exercise) => Array.isArray(exercise.sets) && exercise.sets.length === 0), true);

  const persistedHistory = JSON.parse(storage.getItem("hypertrophy_pwa_completed_workouts_v1"));
  assert.equal(Array.isArray(persistedHistory), true);
  assert.equal(persistedHistory.length, 1);
  assert.match(secondRun.byId["#library-feedback"].textContent, /История тренировок сохранена/i);
});

test("legacy failure fields in workout and history are ignored safely", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_workout_v1",
    JSON.stringify({
      id: "test",
      name: "test",
      status: "in_progress",
      exercises: [
        {
          id: "slot-chest-main-press",
          slotId: "chest-main-press",
          slotName: "Грудь: основное жимовое движение",
          slotRole: "main",
          selectedExerciseId: "barbell-bench-press",
          plannedSets: 4,
          sets: [
            {
              id: "legacy-set",
              setNumber: 1,
              weight: 40,
              reps: 8,
              failure: true
            }
          ]
        }
      ]
    })
  );
  storage.setItem(
    "hypertrophy_pwa_completed_workouts_v1",
    JSON.stringify([
      {
        id: "legacy-history",
        completedAt: "2026-06-02T10:00:00.000Z",
        templateId: "chest-biceps",
        templateName: "Грудь + Бицепс",
        sourceWorkoutId: "legacy-source",
        exercises: [
          {
            id: "slot-chest-main-press",
            slotId: "chest-main-press",
            slotName: "Грудь: основное жимовое движение",
            slotRole: "main",
            selectedExerciseId: "barbell-bench-press",
            exerciseName: "Жим штанги лёжа на горизонтальной скамье",
            targetMuscle: "chest",
            targetMuscleLabel: "Грудь",
            plannedSets: 4,
            sets: [
              {
                setNumber: 1,
                weight: 40,
                reps: 8,
                failure: true
              }
            ]
          }
        ],
        summary: {
          exerciseCount: 1,
          recordedSetCount: 1
        }
      }
    ])
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const workoutSet = dev.getState().exercises.find((exercise) => exercise.id === "slot-chest-main-press").sets[0];
  const historySet = dev.getCompletedWorkouts()[0].exercises[0].sets[0];

  assert.equal(workoutSet.weight, 40);
  assert.equal(workoutSet.reps, 8);
  assert.equal("failure" in workoutSet, false);
  assert.equal(historySet.weight, 40);
  assert.equal(historySet.reps, 8);
  assert.equal("failure" in historySet, false);
  assert.doesNotMatch(run.byId["#exercise-cards"].innerHTML, /отказ/i);
  assert.doesNotMatch(run.byId["#history-list"].innerHTML, /отказ/i);
});

test("exercise card selection toggles open/close behavior", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.getActiveExerciseId(), null);

  dev.setActiveExercise("slot-chest-main-press");
  assert.equal(dev.getActiveExerciseId(), "slot-chest-main-press");

  dev.setActiveExercise("slot-chest-fly");
  assert.equal(dev.getActiveExerciseId(), "slot-chest-fly");

  dev.setActiveExercise("slot-chest-fly");
  assert.equal(dev.getActiveExerciseId(), null);

  dev.setActiveExercise("slot-biceps-main-curl");
  assert.equal(dev.getActiveExerciseId(), "slot-biceps-main-curl");
});

test("workout exercise cards use short expand labels", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  assert.match(run.byId["#exercise-cards"].innerHTML, /exercise-toggle-btn/);
  assert.match(run.byId["#exercise-cards"].innerHTML, /Подробнее/);
  assert.doesNotMatch(run.byId["#exercise-cards"].innerHTML, /Нажмите, чтобы развернуть детали упражнения/);

  dev.setActiveExercise("slot-chest-main-press");
  assert.match(run.byId["#exercise-cards"].innerHTML, /Свернуть/);
  assert.doesNotMatch(run.byId["#exercise-cards"].innerHTML, /Нажмите, чтобы свернуть детали упражнения/);
});

test("exercise card selection scrolls to card only when expanding", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const chestSelector = '[data-exercise-card-id="slot-chest-main-press"]';
  const flySelector = '[data-exercise-card-id="slot-chest-fly"]';

  dev.setActiveExercise("slot-chest-main-press");
  assert.equal(run.selectorElements[chestSelector].scrollIntoViewCalls.length, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(run.selectorElements[chestSelector].scrollIntoViewCalls[0])), {
    block: "start",
    inline: "nearest"
  });

  dev.setActiveExercise("slot-chest-main-press");
  assert.equal(run.selectorElements[chestSelector].scrollIntoViewCalls.length, 1);

  dev.setActiveExercise("slot-chest-fly");
  assert.equal(run.selectorElements[flySelector].scrollIntoViewCalls.length, 1);
});

test("workout cards are collapsed by default for every workout template", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  assert.equal(dev.getActiveExerciseId(), null);
  assert.doesNotMatch(run.byId["#exercise-cards"].innerHTML, /workout-exercise-card is-active/);

  const templateIds = ["chest-back-biceps", "legs-shoulders", "back-chest-triceps", "arms-side-rear-delt"];

  for (const templateId of templateIds) {
    const result = dev.selectWorkoutTemplate(templateId, { skipConfirm: true });

    assert.equal(result.ok, true);
    assert.equal(dev.getActiveExerciseId(), null);
    assert.doesNotMatch(run.byId["#exercise-cards"].innerHTML, /workout-exercise-card is-active/);
  }
});

test("sets are stored separately per exercise and are not mixed", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.addSetForTest("slot-chest-main-press", {
    weight: 36,
    reps: 12,
    rir: 2,
    techniqueQuality: "normal",
    failure: false
  });

  dev.addSetForTest("slot-chest-fly", {
    weight: 28,
    reps: 14,
    rir: 2,
    techniqueQuality: "normal",
    failure: false
  });

  const state = dev.getState();
  const incline = state.exercises.find((x) => x.id === "slot-chest-main-press");
  const fly = state.exercises.find((x) => x.id === "slot-chest-fly");
  const ez = state.exercises.find((x) => x.id === "slot-biceps-main-curl");

  assert.equal(incline.sets.length, 1);
  assert.equal(fly.sets.length, 1);
  assert.equal(ez.sets.length, 0);
});

test("deletion works for a specific exercise only", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.addSetForTest("slot-chest-main-press", {
    weight: 36,
    reps: 10,
    rir: 1,
    techniqueQuality: "normal",
    failure: false
  });
  dev.addSetForTest("slot-chest-fly", {
    weight: 27,
    reps: 13,
    rir: 2,
    techniqueQuality: "normal",
    failure: false
  });

  const before = dev.getState();
  const inclineId = before.exercises.find((x) => x.id === "slot-chest-main-press").sets[0].id;
  dev.deleteSetById("slot-chest-main-press", inclineId);

  const after = dev.getState();
  assert.equal(after.exercises.find((x) => x.id === "slot-chest-main-press").sets.length, 0);
  assert.equal(after.exercises.find((x) => x.id === "slot-chest-fly").sets.length, 1);
});

test("state persists and restore works, clear resets set lists and keeps exercises", () => {
  const storage = createStorage();

  const firstRun = bootApp(storage);
  const devOne = firstRun.context.window.__workoutDev;

  devOne.addSetForTest("slot-chest-main-press", {
    weight: 36,
    reps: 12,
    rir: 2,
    techniqueQuality: "normal",
    failure: false
  });
  devOne.addSetForTest("slot-biceps-main-curl", {
    weight: 22,
    reps: 11,
    rir: 1,
    techniqueQuality: "unstable",
    failure: false
  });

  const snapshot = storage.getItem("hypertrophy_pwa_workout_v1");
  assert.ok(snapshot);

  const secondRun = bootApp(storage);
  const devTwo = secondRun.context.window.__workoutDev;
  const stateAfterReload = devTwo.getState();

  assert.equal(stateAfterReload.exercises.find((x) => x.id === "slot-chest-main-press").sets.length, 1);
  assert.equal(stateAfterReload.exercises.find((x) => x.id === "slot-biceps-main-curl").sets.length, 1);

  devTwo.clear();

  const stateAfterClear = devTwo.getState();
  assert.equal(stateAfterClear.exercises.find((x) => x.id === "slot-chest-main-press").sets.length, 0);
  assert.equal(stateAfterClear.exercises.find((x) => x.id === "slot-chest-fly").sets.length, 0);
  assert.equal(stateAfterClear.exercises.find((x) => x.id === "slot-biceps-main-curl").sets.length, 0);
  const payloadAfterClear = storage.getItem("hypertrophy_pwa_workout_v1");
  assert.ok(payloadAfterClear);
  const parsedAfterClear = JSON.parse(payloadAfterClear);
  assert.ok(Array.isArray(parsedAfterClear.exercises));
  assert.equal(parsedAfterClear.exercises.every((item) => Array.isArray(item.sets) && item.sets.length === 0), true);
});

test("actual workout volume uses recorded sets even when they exceed plannedSets", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const chestFly = dev.getState().exercises.find((exercise) => exercise.id === "slot-chest-fly");
  assert.equal(chestFly.plannedSets, 3);

  dev.addSetForTest("slot-chest-fly", {
    weight: 26,
    reps: 12,
    rir: 2,
    techniqueQuality: "normal",
    failure: false
  });
  dev.addSetForTest("slot-chest-fly", {
    weight: 26,
    reps: 11,
    rir: 2,
    techniqueQuality: "normal",
    failure: false
  });
  dev.addSetForTest("slot-chest-fly", {
    weight: 26,
    reps: 10,
    rir: 1,
    techniqueQuality: "normal",
    failure: false
  });
  dev.addSetForTest("slot-chest-fly", {
    weight: 24,
    reps: 10,
    rir: 1,
    techniqueQuality: "normal",
    failure: false
  });

  const state = dev.getState();
  const summary = JSON.parse(JSON.stringify(dev.getSummary()));
  const updatedChestFly = state.exercises.find((exercise) => exercise.id === "slot-chest-fly");

  assert.equal(updatedChestFly.sets.length, 4);
  assert.equal(summary.recordedSetsTotal, 4);
  assert.equal(summary.plannedSetsTotal, 20);
  assert.equal(summary.remainingSets, 16);
  assert.equal(summary.directSetsByMuscle.chest.directSets, 4);
  assert.equal(summary.directSetsByMuscle.chest.plannedSets, 10);
});

test("slot workout normalization refreshes plannedSets from template and keeps recorded sets", () => {
  const storage = createStorage();
  storage.setItem(
    "hypertrophy_pwa_workout_v1",
    JSON.stringify({
      id: "test",
      name: "test",
      status: "in_progress",
      exercises: [
        {
          id: "slot-chest-fly",
          slotId: "chest-fly",
          slotName: "Грудь: изоляция / сведение",
          slotRole: "isolation",
          movementPattern: "chest_fly",
          selectedExerciseId: "cable-crossover",
          plannedSets: 4,
          sets: [
            {
              id: "set-one",
              setNumber: 1,
              weight: 18,
              reps: 15,
              rir: 2,
              techniqueQuality: "normal",
              failure: false,
              createdAt: "2026-06-01T10:00:00.000Z"
            },
            {
              id: "set-two",
              setNumber: 2,
              weight: 18,
              reps: 13,
              rir: 1,
              techniqueQuality: "unstable",
              failure: false,
              createdAt: "2026-06-01T10:03:00.000Z"
            }
          ]
        }
      ]
    })
  );

  const run = bootApp(storage);
  const dev = run.context.window.__workoutDev;
  const fly = dev.getState().exercises.find((exercise) => exercise.id === "slot-chest-fly");

  assert.ok(fly);
  assert.equal(fly.selectedExerciseId, "cable-crossover");
  assert.equal(fly.plannedSets, 3);
  assert.equal(fly.sets.length, 2);
  assert.equal(fly.sets[0].id, "set-one");
  assert.equal(fly.sets[0].setNumber, 1);
  assert.equal(fly.sets[1].id, "set-two");
  assert.equal(fly.sets[1].setNumber, 2);
});

test("today static markup does not show outdated template statuses", () => {
  const html = read("index.html");

  assert.doesNotMatch(html, /Черновик/i);
  assert.doesNotMatch(html, /Будет позже/i);
});

test("summary shows fact plan remaining and muscle totals", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.addSetForTest("slot-chest-main-press", {
    weight: 36,
    reps: 12,
    rir: 2,
    techniqueQuality: "normal",
    failure: false
  });
  dev.addSetForTest("slot-chest-fly", {
    weight: 30,
    reps: 10,
    rir: 1,
    techniqueQuality: "unstable",
    failure: false
  });
  dev.addSetForTest("slot-chest-fly", {
    weight: 30,
    reps: 8,
    rir: 0,
    techniqueQuality: "bad",
    failure: false
  });
  dev.addSetForTest("slot-biceps-main-curl", {
    weight: 24,
    reps: 10,
    rir: 1,
    techniqueQuality: "normal",
    failure: false
  });

  const summary = JSON.parse(JSON.stringify(dev.getSummary()));
  assert.equal(summary.recordedSetsTotal, 4);
  assert.equal(summary.plannedSetsTotal, 20);
  assert.equal(summary.remainingSets, 16);
  assert.equal(summary.directSetsByMuscle.chest.directSets, 3);
  assert.equal(summary.directSetsByMuscle.chest.plannedSets, 10);
  assert.equal(summary.directSetsByMuscle.biceps.directSets, 1);
  assert.equal(summary.directSetsByMuscle.biceps.plannedSets, 4);
  assert.equal(summary.directSetsByMuscle.back.directSets, 0);
  assert.equal(summary.directSetsByMuscle.back.plannedSets, 6);
});

test("summary keeps slot muscles even before first sets", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const summary = JSON.parse(JSON.stringify(dev.getSummary()));
  assert.ok(summary.directSetsByMuscle.chest);
  assert.ok(summary.directSetsByMuscle.back);
  assert.ok(summary.directSetsByMuscle.biceps);
  assert.equal(summary.recordedSetsTotal, 0);
  assert.equal(summary.plannedSetsTotal, 20);
  assert.equal(summary.remainingSets, 20);
  assert.equal(summary.directSetsByMuscle.chest.directSets, 0);
  assert.equal(summary.directSetsByMuscle.chest.plannedSets, 10);
  assert.equal(summary.directSetsByMuscle.back.directSets, 0);
  assert.equal(summary.directSetsByMuscle.back.plannedSets, 6);
  assert.equal(summary.directSetsByMuscle.biceps.directSets, 0);
  assert.equal(summary.directSetsByMuscle.biceps.plannedSets, 4);
});

test("summary stays valid after slot replacement", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const replaceResult = dev.replaceExerciseById("slot-chest-main-press", "flat-dumbbell-press");
  assert.equal(replaceResult.ok, true);

  dev.addSetForTest("slot-chest-main-press", {
    weight: 36,
    reps: 10,
    rir: 1,
    techniqueQuality: "normal",
    failure: false
  });

  const summary = JSON.parse(JSON.stringify(dev.getSummary()));
  assert.equal(summary.recordedSetsTotal, 1);
  assert.equal(summary.plannedSetsTotal, 20);
  assert.equal(summary.remainingSets, 19);
  assert.equal(summary.directSetsByMuscle.chest.directSets, 1);
  assert.equal(summary.directSetsByMuscle.chest.plannedSets, 10);
});

test("summary render shows only fact plan remaining and muscle rows", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  assert.equal(run.byId["#summary-total-sets"].textContent, "0 / 20");
  assert.equal(run.byId["#summary-remaining-sets"].textContent, "20");
  assert.match(run.byId["#summary-muscle-direct-list"].innerHTML, /Грудь/i);
  assert.match(run.byId["#summary-muscle-direct-list"].innerHTML, /Спина/i);
  assert.match(run.byId["#summary-muscle-direct-list"].innerHTML, /Бицепс/i);
  assert.doesNotMatch(run.byId["#summary-muscle-direct-list"].innerHTML, /техник/i);
  assert.doesNotMatch(run.byId["#exercise-cards"].innerHTML, /отказ/i);

  dev.addSetForTest("slot-chest-main-press", {
    weight: 36,
    reps: 10,
    rir: 1,
    techniqueQuality: "normal",
    failure: true
  });

  assert.equal(run.byId["#summary-total-sets"].textContent, "1 / 20");
  assert.equal(run.byId["#summary-remaining-sets"].textContent, "19");
  assert.match(run.byId["#summary-muscle-direct-list"].innerHTML, /1 \/ 10/i);
});

test("summary recalculates for another workout template", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  const switched = dev.selectWorkoutTemplate("back-chest-triceps", { skipConfirm: true });
  assert.equal(switched.ok, true);
  assert.equal(run.byId["#summary-total-sets"].textContent, "0 / 20");
  assert.equal(run.byId["#summary-remaining-sets"].textContent, "20");
  assert.match(run.byId["#summary-muscle-direct-list"].innerHTML, /Спина/i);
  assert.match(run.byId["#summary-muscle-direct-list"].innerHTML, /Грудь/i);
  assert.match(run.byId["#summary-muscle-direct-list"].innerHTML, /Трицепс/i);

  dev.addSetForTest("slot-back-main-vertical-pull", {
    weight: 55,
    reps: 10,
    rir: 1,
    techniqueQuality: "normal",
    failure: false
  });

  assert.equal(run.byId["#summary-total-sets"].textContent, "1 / 20");
  assert.equal(run.byId["#summary-remaining-sets"].textContent, "19");
  assert.match(run.byId["#summary-muscle-direct-list"].innerHTML, /Спина/i);
  assert.match(run.byId["#summary-muscle-direct-list"].innerHTML, /1 \/ 10/i);
});

test("legacy failure data does not create warnings anymore", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;

  dev.addSetForTest("slot-chest-main-press", {
    weight: 36,
    reps: 9,
    rir: 0,
    techniqueQuality: "unstable",
    failure: true
  });
  dev.addSetForTest("slot-chest-fly", {
    weight: 30,
    reps: 9,
    rir: 0,
    techniqueQuality: "bad",
    failure: true
  });

  let warnings = JSON.parse(JSON.stringify(dev.getWarnings()));
  assert.deepEqual(warnings, []);

  dev.addSetForTest("slot-chest-main-press", {
    weight: 36,
    reps: 7,
    rir: 0,
    techniqueQuality: "normal",
    failure: true
  });

  warnings = JSON.parse(JSON.stringify(dev.getWarnings()));
  assert.deepEqual(warnings, []);
});

test("library has no non-calf exercises with repRange 12-20 or 10-20 after rep range unification", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const library = dev.getLibraryItems();
  const forbidden = library.filter(
    (ex) =>
      (ex.repRange === "12-20" || ex.repRange === "10-20") &&
      !(ex.muscleSubgroups || []).includes("calves")
  );
  const forbiddenSummary = JSON.parse(
    JSON.stringify(forbidden.map((ex) => ({ id: ex.id, repRange: ex.repRange })))
  );
  assert.deepEqual(
    forbiddenSummary,
    [],
    "Non-calf exercises must not have repRange 12-20 or 10-20"
  );
});

test("library calf exercises have repRange 15-20 after rep range unification", () => {
  const run = bootApp(createStorage());
  const dev = run.context.window.__workoutDev;
  const library = dev.getLibraryItems();
  const calves = library.filter((ex) => (ex.muscleSubgroups || []).includes("calves"));
  assert.ok(calves.length > 0, "Expected at least one calf exercise in library");
  calves.forEach((ex) => {
    assert.equal(
      ex.repRange,
      "15-20",
      `Calf exercise "${ex.id}" must have repRange 15-20, got ${ex.repRange}`
    );
  });
});

