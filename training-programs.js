const DEFAULT_WORKOUT_TEMPLATE_ID = "chest-back-biceps";
const BACK_CHEST_TRICEPS_TEMPLATE_ID = "back-chest-triceps";

function getTrainingProgramCatalogFallbackName(catalogIndex = 0) {
  const normalizedCatalogIndex = Number.isInteger(catalogIndex) && catalogIndex >= 0 ? catalogIndex : 0;
  return `Программа ${normalizedCatalogIndex + 1}`;
}

const chestBackBicepsTemplate = {
  id: DEFAULT_WORKOUT_TEMPLATE_ID,
  name: "Грудь основная + Спина дополнительная + Бицепс",
  status: "in_progress",
  description: "Основной грудной блок с дополнительной спиной и бицепсом.",
  todayStatusLabel: "Доступен",
  todayStatusClass: "ok",
  recommendationNote: "Тренировка 1 текущей ротации гипертрофии. План: 20 рабочих подходов.",
  workoutNote: "Активный шаблон текущей ротации: грудь основная, спина дополнительная, бицепс.",
  selectable: true,
  exercises: [
    {
      id: "slot-chest-second-press",
      slotId: "chest-upper-press",
      slotName: "Грудь: основное жимовое на верх груди",
      slotRole: "main",
      slotMuscleSubgroups: ["upper_chest"],
      movementPattern: "incline_press",
      selectedExerciseId: "incline-dumbbell-press",
      plannedSets: 4
    },
    {
      id: "slot-chest-main-press",
      slotId: "chest-main-press",
      slotName: "Грудь: горизонтальный жим",
      slotRole: "main",
      slotMuscleSubgroups: ["mid_chest"],
      movementPattern: "horizontal_press",
      selectedExerciseId: "barbell-bench-press",
      plannedSets: 3
    },
    {
      id: "slot-chest-fly",
      slotId: "chest-fly",
      slotName: "Грудь: сведение на верх груди",
      slotRole: "isolation",
      slotMuscleSubgroups: ["upper_chest"],
      movementPattern: "low_to_high_cable_fly",
      selectedExerciseId: "low-to-high-cable-fly",
      plannedSets: 3
    },
    {
      id: "slot-back-lat-isolation",
      slotId: "back-lat-isolation",
      slotName: "Спина: дополнительная изоляция широчайших",
      slotRole: "isolation",
      slotMuscleSubgroups: ["lat_width"],
      movementPattern: "straight_arm_pulldown",
      selectedExerciseId: "straight-arm-pulldown",
      plannedSets: 3
    },
    {
      id: "slot-back-second-horizontal-pull",
      slotId: "back-second-horizontal-pull",
      slotName: "Спина: дополнительная горизонтальная тяга",
      slotRole: "second",
      slotMuscleSubgroups: ["mid_back"],
      movementPattern: "cable_horizontal_row",
      selectedExerciseId: "seated-cable-row-medium-neutral-grip",
      plannedSets: 3
    },
    {
      id: "slot-biceps-main-curl",
      slotId: "biceps-finish",
      slotName: "Бицепс: тренажёр Скотта",
      slotRole: "isolation",
      slotMuscleSubgroups: ["biceps_tension_peak"],
      movementPattern: "preacher_machine_curl",
      selectedExerciseId: "machine-preacher-curl",
      plannedSets: 4
    }
  ]
};

const legsShouldersTemplate = {
  id: "legs-shoulders",
  name: "Ноги + Плечи",
  status: "in_progress",
  description: "Плечи и ноги в текущей ротации.",
  todayStatusLabel: "Доступен",
  todayStatusClass: "ok",
  recommendationNote: "Тренировка 2 текущей ротации гипертрофии. План: 22 рабочих подхода.",
  workoutNote: "Активный шаблон текущей ротации: плечи и ноги.",
  selectable: true,
  exercises: [
    {
      id: "slot-shoulders-lateral-main",
      slotId: "shoulders-lateral-main",
      slotName: "Плечи: средняя дельта в тренажёре",
      slotRole: "main",
      slotMuscleSubgroups: ["side_delt"],
      movementPattern: "lateral_raise_machine",
      selectedExerciseId: "lateral-raise-machine",
      plannedSets: 4
    },
    {
      id: "slot-shoulders-rear-delt-isolation",
      slotId: "shoulders-rear-delt-isolation",
      slotName: "Плечи: задняя дельта",
      slotRole: "isolation",
      slotMuscleSubgroups: ["rear_delt"],
      movementPattern: "rear_delt_fly",
      selectedExerciseId: "reverse-pec-deck-rear-delt",
      plannedSets: 3
    },
    {
      id: "slot-shoulders-press-main",
      slotId: "shoulders-press-main",
      slotName: "Плечи: жим вверх в тренажёре",
      slotRole: "main",
      slotMuscleSubgroups: ["front_delt"],
      movementPattern: "machine_vertical_press",
      selectedExerciseId: "seated-cable-machine-shoulder-press-back-supported",
      plannedSets: 3
    },
    {
      id: "slot-legs-main-knee-dominant",
      slotId: "legs-main-knee-dominant",
      slotName: "Ноги: жим ногами",
      slotRole: "main",
      slotMuscleSubgroups: ["quads_glutes"],
      movementPattern: "selectorized_leg_press",
      selectedExerciseId: "leg-press",
      plannedSets: 4
    },
    {
      id: "slot-legs-hamstrings-isolation",
      slotId: "legs-hamstrings-isolation",
      slotName: "Ноги: сгибание ног сидя",
      slotRole: "isolation",
      slotMuscleSubgroups: ["hamstrings"],
      movementPattern: "seated_leg_curl",
      selectedExerciseId: "seated-leg-curl",
      plannedSets: 4
    },
    {
      id: "slot-legs-calves-isolation",
      slotId: "legs-calves-isolation",
      slotName: "Ноги: икры сидя",
      slotRole: "isolation",
      slotMuscleSubgroups: ["calves"],
      movementPattern: "seated_calf_raise",
      selectedExerciseId: "seated-calf-raise",
      plannedSets: 4
    }
  ]
};

const backChestTricepsTemplate = {
  id: BACK_CHEST_TRICEPS_TEMPLATE_ID,
  name: "Спина основная + Грудь дополнительная + Трицепс",
  status: "in_progress",
  description: "Основной блок спины с дополнительной грудью и трицепсом.",
  todayStatusLabel: "Доступен",
  todayStatusClass: "ok",
  recommendationNote: "Тренировка 3 текущей ротации гипертрофии. План: 20 рабочих подходов.",
  workoutNote: "Активный шаблон текущей ротации: спина основная, грудь дополнительная, трицепс.",
  selectable: true,
  exercises: [
    {
      id: "slot-back-main-vertical-pull",
      slotId: "back-main-vertical-pull",
      slotName: "Спина: основная вертикальная тяга",
      slotRole: "main",
      slotMuscleSubgroups: ["lat_width"],
      movementPattern: "lat_pulldown",
      selectedExerciseId: "lat-pulldown-close-neutral-grip",
      plannedSets: 4
    },
    {
      id: "slot-back-second-horizontal-pull",
      slotId: "back-second-horizontal-pull",
      slotName: "Спина: тяга с упором грудью",
      slotRole: "second",
      slotMuscleSubgroups: ["mid_back"],
      movementPattern: "chest_supported_row",
      selectedExerciseId: "tbar-row-chest-supported",
      plannedSets: 3
    },
    {
      id: "slot-back-lat-isolation",
      slotId: "back-lat-isolation",
      slotName: "Спина: изоляция широчайших",
      slotRole: "isolation",
      slotMuscleSubgroups: ["lat_width"],
      movementPattern: "straight_arm_pulldown",
      selectedExerciseId: "straight-arm-pulldown",
      plannedSets: 3
    },
    {
      id: "slot-back-chest-triceps-chest-upper-press",
      slotId: "chest-upper-press",
      slotName: "Грудь: дополнительный жим на верх груди",
      slotRole: "second",
      slotMuscleSubgroups: ["upper_chest"],
      movementPattern: "machine_incline_chest_press",
      selectedExerciseId: "machine-chest-press-upper",
      plannedSets: 3
    },
    {
      id: "slot-back-chest-triceps-chest-fly",
      slotId: "chest-fly",
      slotName: "Грудь: дополнительная изоляция",
      slotRole: "isolation",
      slotMuscleSubgroups: ["mid_chest"],
      movementPattern: "chest_fly",
      selectedExerciseId: "pec-deck-fly",
      plannedSets: 3
    },
    {
      id: "slot-triceps-main-press",
      slotId: "triceps-main-press",
      slotName: "Трицепс: длинная головка",
      slotRole: "main",
      slotMuscleSubgroups: ["triceps_long_head"],
      movementPattern: "seated_single_dumbbell_overhead_extension",
      selectedExerciseId: "seated-single-dumbbell-overhead-extension",
      plannedSets: 4
    }
  ]
};

const armsSideRearDeltTemplate = {
  id: "arms-side-rear-delt",
  name: "Руки + Средняя / Задняя дельта",
  status: "in_progress",
  description: "Блок рук со средней и задней дельтой.",
  todayStatusLabel: "Доступен",
  todayStatusClass: "ok",
  recommendationNote: "Тренировка 4 текущей ротации гипертрофии. План: 24 рабочих подхода.",
  workoutNote: "Активный шаблон текущей ротации: руки, средняя дельта и задняя дельта.",
  selectable: true,
  exercises: [
    {
      id: "slot-arms-biceps-main-curl",
      slotId: "biceps-main-curl",
      slotName: "Бицепс: подъём штанги",
      slotRole: "main",
      slotMuscleSubgroups: ["biceps_mass"],
      movementPattern: "barbell_curl",
      selectedExerciseId: "barbell-biceps-curl-standing",
      plannedSets: 4
    },
    {
      id: "slot-arms-triceps-main-press",
      slotId: "triceps-main-press",
      slotName: "Трицепс: отжимания в тренажёре",
      slotRole: "main",
      slotMuscleSubgroups: ["triceps_mass"],
      movementPattern: "machine_triceps_dip",
      selectedExerciseId: "seated-triceps-dip-machine",
      plannedSets: 4
    },
    {
      id: "slot-arms-biceps-brachialis",
      slotId: "biceps-brachialis",
      slotName: "Бицепс: молотковые сгибания",
      slotRole: "second",
      slotMuscleSubgroups: ["brachialis_focus"],
      movementPattern: "hammer_curl",
      selectedExerciseId: "hammer-dumbbell-curl",
      plannedSets: 4
    },
    {
      id: "slot-arms-triceps-isolation",
      slotId: "triceps-isolation",
      slotName: "Трицепс: разгибание с канатом",
      slotRole: "isolation",
      slotMuscleSubgroups: ["triceps_lateral_medial"],
      movementPattern: "rope_pushdown",
      selectedExerciseId: "rope-pushdown",
      plannedSets: 4
    },
    {
      id: "slot-arms-shoulders-lateral-supported",
      slotId: "shoulders-lateral-second",
      slotName: "Средняя дельта: махи сидя с упором",
      slotRole: "second",
      slotMuscleSubgroups: ["side_delt"],
      movementPattern: "lateral_raise",
      selectedExerciseId: "seated-supported-dumbbell-lateral-raise",
      plannedSets: 5
    },
    {
      id: "slot-arms-shoulders-lateral-standing",
      slotId: "shoulders-rear-delt-isolation",
      slotName: "Задняя дельта: обратная разводка",
      slotRole: "isolation",
      slotMuscleSubgroups: ["rear_delt"],
      movementPattern: "rear_delt_fly",
      selectedExerciseId: "reverse-pec-deck-rear-delt",
      plannedSets: 3
    }
  ]
};

const programTwoChestBicepsTemplate = {
  id: "program-2-chest-biceps",
  name: "Грудь + Бицепс",
  status: "in_progress",
  description: "Грудь и бицепс в Программе 2.",
  todayStatusLabel: "Доступен",
  todayStatusClass: "ok",
  recommendationNote: "Тренировка 1 Программы 2. План: 24 рабочих подхода.",
  workoutNote: "Активный шаблон Программы 2: грудь и бицепс.",
  selectable: true,
  exercises: [
    {
      id: "program-2-chest-biceps-chest-main-press",
      slotId: "chest-main-press",
      slotName: "Грудь: горизонтальный жим",
      slotRole: "main",
      slotMuscleSubgroups: ["mid_chest"],
      movementPattern: "horizontal_press",
      selectedExerciseId: "barbell-bench-press",
      plannedSets: 4
    },
    {
      id: "program-2-chest-biceps-chest-upper-press",
      slotId: "chest-upper-press",
      slotName: "Грудь: наклонный жим на верх груди",
      slotRole: "second",
      slotMuscleSubgroups: ["upper_chest"],
      movementPattern: "incline_press",
      selectedExerciseId: "incline-dumbbell-press",
      plannedSets: 4
    },
    {
      id: "program-2-chest-biceps-chest-fly",
      slotId: "chest-fly",
      slotName: "Грудь: изоляция",
      slotRole: "isolation",
      slotMuscleSubgroups: ["mid_chest"],
      movementPattern: "chest_fly",
      selectedExerciseId: "pec-deck-fly",
      plannedSets: 4
    },
    {
      id: "program-2-chest-biceps-biceps-main-curl",
      slotId: "biceps-main-curl",
      slotName: "Бицепс: подъём штанги",
      slotRole: "main",
      slotMuscleSubgroups: ["biceps_mass"],
      movementPattern: "barbell_curl",
      selectedExerciseId: "barbell-biceps-curl-standing",
      plannedSets: 4
    },
    {
      id: "program-2-chest-biceps-biceps-brachialis",
      slotId: "biceps-brachialis",
      slotName: "Бицепс: молотковое сгибание",
      slotRole: "second",
      slotMuscleSubgroups: ["brachialis_focus"],
      movementPattern: "hammer_curl",
      selectedExerciseId: "hammer-dumbbell-curl",
      plannedSets: 4
    },
    {
      id: "program-2-chest-biceps-biceps-finish",
      slotId: "biceps-finish",
      slotName: "Бицепс: тренажёр Скотта",
      slotRole: "isolation",
      slotMuscleSubgroups: ["biceps_tension_peak"],
      movementPattern: "preacher_machine_curl",
      selectedExerciseId: "machine-preacher-curl",
      plannedSets: 4
    }
  ]
};

const programTwoBackTricepsTemplate = {
  id: "program-2-back-triceps",
  name: "Спина + Трицепс",
  status: "in_progress",
  description: "Спина и трицепс в Программе 2.",
  todayStatusLabel: "Доступен",
  todayStatusClass: "ok",
  recommendationNote: "Тренировка 2 Программы 2. План: 24 рабочих подхода.",
  workoutNote: "Активный шаблон Программы 2: спина и трицепс.",
  selectable: true,
  exercises: [
    {
      id: "program-2-back-triceps-back-main-vertical-pull",
      slotId: "back-main-vertical-pull",
      slotName: "Спина: основная вертикальная тяга",
      slotRole: "main",
      slotMuscleSubgroups: ["lat_width"],
      movementPattern: "lat_pulldown",
      selectedExerciseId: "lat-pulldown-close-neutral-grip",
      plannedSets: 4
    },
    {
      id: "program-2-back-triceps-back-second-horizontal-pull",
      slotId: "back-second-horizontal-pull",
      slotName: "Спина: горизонтальная тяга",
      slotRole: "second",
      slotMuscleSubgroups: ["mid_back"],
      movementPattern: "cable_horizontal_row",
      selectedExerciseId: "seated-cable-row-medium-neutral-grip",
      plannedSets: 4
    },
    {
      id: "program-2-back-triceps-back-lat-isolation",
      slotId: "back-lat-isolation",
      slotName: "Спина: прямая тяга",
      slotRole: "isolation",
      slotMuscleSubgroups: ["lat_width"],
      movementPattern: "straight_arm_pulldown",
      selectedExerciseId: "straight-arm-pulldown",
      plannedSets: 4
    },
    {
      id: "program-2-back-triceps-triceps-main-press",
      slotId: "triceps-main-press",
      slotName: "Трицепс: надголовное разгибание",
      slotRole: "main",
      slotMuscleSubgroups: ["triceps_long_head"],
      movementPattern: "seated_single_dumbbell_overhead_extension",
      selectedExerciseId: "seated-single-dumbbell-overhead-extension",
      plannedSets: 4
    },
    {
      id: "program-2-back-triceps-triceps-isolation",
      slotId: "triceps-isolation",
      slotName: "Трицепс: разгибание с канатом",
      slotRole: "isolation",
      slotMuscleSubgroups: ["triceps_lateral_medial"],
      movementPattern: "rope_pushdown",
      selectedExerciseId: "rope-pushdown",
      plannedSets: 4
    },
    {
      id: "program-2-back-triceps-triceps-pump",
      slotId: "triceps-pump",
      slotName: "Трицепс: добивка",
      slotRole: "pump",
      slotMuscleSubgroups: ["triceps_finish"],
      movementPattern: "bodyweight_close_grip_push_up",
      selectedExerciseId: "close-grip-triceps-push-up",
      plannedSets: 4
    }
  ]
};

const programTwoLegsShouldersTemplate = {
  id: "program-2-legs-shoulders",
  name: "Ноги + Плечи",
  status: "in_progress",
  description: "Ноги и плечи в Программе 2.",
  todayStatusLabel: "Доступен",
  todayStatusClass: "ok",
  recommendationNote: "Тренировка 3 Программы 2. План: 24 рабочих подхода.",
  workoutNote: "Активный шаблон Программы 2: ноги и плечи.",
  selectable: true,
  exercises: [
    {
      id: "program-2-legs-shoulders-shoulders-press-main",
      slotId: "shoulders-press-main",
      slotName: "Плечи: жим вверх",
      slotRole: "main",
      slotMuscleSubgroups: ["front_delt"],
      movementPattern: "machine_vertical_press",
      selectedExerciseId: "seated-cable-machine-shoulder-press-back-supported",
      plannedSets: 4
    },
    {
      id: "program-2-legs-shoulders-shoulders-lateral-main",
      slotId: "shoulders-lateral-main",
      slotName: "Плечи: средняя дельта",
      slotRole: "main",
      slotMuscleSubgroups: ["side_delt"],
      movementPattern: "lateral_raise_machine",
      selectedExerciseId: "lateral-raise-machine",
      plannedSets: 4
    },
    {
      id: "program-2-legs-shoulders-shoulders-rear-delt-isolation",
      slotId: "shoulders-rear-delt-isolation",
      slotName: "Плечи: задняя дельта",
      slotRole: "isolation",
      slotMuscleSubgroups: ["rear_delt"],
      movementPattern: "rear_delt_fly",
      selectedExerciseId: "reverse-pec-deck-rear-delt",
      plannedSets: 4
    },
    {
      id: "program-2-legs-shoulders-legs-main-knee-dominant",
      slotId: "legs-main-knee-dominant",
      slotName: "Ноги: жим ногами",
      slotRole: "main",
      slotMuscleSubgroups: ["quads_glutes"],
      movementPattern: "selectorized_leg_press",
      selectedExerciseId: "leg-press",
      plannedSets: 4
    },
    {
      id: "program-2-legs-shoulders-legs-hamstrings-isolation",
      slotId: "legs-hamstrings-isolation",
      slotName: "Ноги: сгибание ног",
      slotRole: "isolation",
      slotMuscleSubgroups: ["hamstrings"],
      movementPattern: "seated_leg_curl",
      selectedExerciseId: "seated-leg-curl",
      plannedSets: 4
    },
    {
      id: "program-2-legs-shoulders-legs-calves-isolation",
      slotId: "legs-calves-isolation",
      slotName: "Ноги: икры",
      slotRole: "isolation",
      slotMuscleSubgroups: ["calves"],
      movementPattern: "seated_calf_raise",
      selectedExerciseId: "seated-calf-raise",
      plannedSets: 4
    }
  ]
};

const programTwoArmsSideDeltTemplate = {
  id: "program-2-arms-side-delt",
  name: "Руки + Средняя дельта",
  status: "in_progress",
  description: "Руки и средняя дельта в Программе 2.",
  todayStatusLabel: "Доступен",
  todayStatusClass: "ok",
  recommendationNote: "Тренировка 4 Программы 2. План: 24 рабочих подхода.",
  workoutNote: "Активный шаблон Программы 2: руки и средняя дельта.",
  selectable: true,
  exercises: [
    {
      id: "program-2-arms-side-delt-biceps-main-curl",
      slotId: "biceps-main-curl",
      slotName: "Бицепс: подъём гантелей",
      slotRole: "main",
      slotMuscleSubgroups: ["biceps_mass"],
      movementPattern: "dumbbell_curl",
      selectedExerciseId: "standing-dumbbell-biceps-curl",
      plannedSets: 4
    },
    {
      id: "program-2-arms-side-delt-biceps-brachialis",
      slotId: "biceps-brachialis",
      slotName: "Бицепс: молотковое сгибание на блоке",
      slotRole: "second",
      slotMuscleSubgroups: ["brachialis_focus"],
      movementPattern: "rope_hammer_curl",
      selectedExerciseId: "rope-hammer-curl-low-cable",
      plannedSets: 4
    },
    {
      id: "program-2-arms-side-delt-triceps-main-press",
      slotId: "triceps-main-press",
      slotName: "Трицепс: основное нагрузочное",
      slotRole: "main",
      slotMuscleSubgroups: ["triceps_mass"],
      movementPattern: "machine_triceps_dip",
      selectedExerciseId: "seated-triceps-dip-machine",
      plannedSets: 4
    },
    {
      id: "program-2-arms-side-delt-triceps-isolation",
      slotId: "triceps-isolation",
      slotName: "Трицепс: разгибание с канатом",
      slotRole: "isolation",
      slotMuscleSubgroups: ["triceps_lateral_medial"],
      movementPattern: "rope_pushdown",
      selectedExerciseId: "rope-pushdown",
      plannedSets: 4
    },
    {
      id: "program-2-arms-side-delt-shoulders-lateral-second",
      slotId: "shoulders-lateral-second",
      slotName: "Средняя дельта: махи сидя с упором",
      slotRole: "second",
      slotMuscleSubgroups: ["side_delt"],
      movementPattern: "lateral_raise",
      selectedExerciseId: "seated-supported-dumbbell-lateral-raise",
      plannedSets: 4
    },
    {
      id: "program-2-arms-side-delt-shoulders-lateral-pump",
      slotId: "shoulders-lateral-pump",
      slotName: "Средняя дельта: добивка",
      slotRole: "pump",
      slotMuscleSubgroups: ["side_delt"],
      movementPattern: "lateral_raise",
      selectedExerciseId: "standing-dumbbell-lateral-raise",
      plannedSets: 4
    }
  ]
};

const workoutTemplates = [
  chestBackBicepsTemplate,
  legsShouldersTemplate,
  backChestTricepsTemplate,
  armsSideRearDeltTemplate
];

const programTwoWorkoutTemplates = [
  programTwoChestBicepsTemplate,
  programTwoBackTricepsTemplate,
  programTwoLegsShouldersTemplate,
  programTwoArmsSideDeltTemplate
];

const DEFAULT_TRAINING_PROGRAM_ID = "hypertrophy-default";
const SECOND_TRAINING_PROGRAM_ID = "hypertrophy-program-2";
const LEGACY_DEFAULT_TRAINING_PROGRAM_NAME = "Гипертрофия";
const defaultTrainingProgram = {
  id: DEFAULT_TRAINING_PROGRAM_ID,
  name: getTrainingProgramCatalogFallbackName(0),
  description: "",
  templates: workoutTemplates
};
const secondTrainingProgram = {
  id: SECOND_TRAINING_PROGRAM_ID,
  name: getTrainingProgramCatalogFallbackName(1),
  description: "",
  templates: programTwoWorkoutTemplates
};
const DEFAULT_TRAINING_PROGRAM_NAME = getTrainingProgramCatalogFallbackName(0);
const builtInTrainingPrograms = [defaultTrainingProgram, secondTrainingProgram];
