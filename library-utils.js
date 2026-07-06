function getLibraryFilterOption(filterId) {
  return libraryFilterOptions.find((option) => option.id === filterId) || libraryFilterOptions[0];
}

function getLibrarySubgroupOptions(filterId) {
  const activeFilter = getLibraryFilterOption(filterId);
  return activeFilter.muscleGroup ? librarySubgroupFilterOptions[activeFilter.muscleGroup] || [] : [];
}

function getLibrarySubgroupFilterOption(filterId, subgroupFilterId) {
  const options = getLibrarySubgroupOptions(filterId);
  return options.find((option) => option.id === subgroupFilterId) || options[0] || { id: "all", subgroup: null };
}

function normalizeSearchQuery(value) {
  return String(value || "")
    .trim()
    .toLocaleLowerCase("ru-RU");
}

function createLibraryExerciseOrderById(source) {
  const indexById = {};
  source.forEach((exercise, index) => {
    indexById[exercise.id] = index;
  });
  return indexById;
}

function getLibraryGroupSortIndex(muscleGroup) {
  const index = libraryFilterOptions.findIndex((option) => option.muscleGroup === muscleGroup);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

function getLibrarySubgroupSortIndex(muscleGroup, subgroup) {
  if (!muscleGroup || !subgroup) {
    return Number.MAX_SAFE_INTEGER;
  }

  const options = librarySubgroupFilterOptions[muscleGroup] || [];
  const index = options.findIndex((option) => option.subgroup === subgroup);
  return index === -1 ? Number.MAX_SAFE_INTEGER : index;
}

function getLibraryRoleSortRank(exercise) {
  const roles = Array.isArray(exercise.suitableRoles) ? exercise.suitableRoles : [];
  const hasMain = roles.includes("main");
  const hasSecond = roles.includes("second");
  const hasIsolation = roles.includes("isolation");
  const hasPump = roles.includes("pump");

  if (hasMain && !hasSecond && !hasIsolation && !hasPump) {
    return 1;
  }

  if (hasMain && hasSecond) {
    return 2;
  }

  if (!hasMain && hasSecond && !hasIsolation && !hasPump) {
    return 3;
  }

  if (!hasMain && hasSecond && hasIsolation && !hasPump) {
    return 4;
  }

  if (!hasMain && hasSecond && hasIsolation && hasPump) {
    return 5;
  }

  if (!hasMain && !hasSecond && hasIsolation && hasPump) {
    return 6;
  }

  if (!hasMain && !hasSecond && !hasIsolation && hasPump) {
    return 7;
  }

  if (hasMain) {
    return 2;
  }

  if (hasSecond) {
    return 5;
  }

  if (hasIsolation) {
    return 6;
  }

  return Number.MAX_SAFE_INTEGER;
}

function getLibraryPrioritySortRank(exercise) {
  if (exercise.priority === "high") {
    return 1;
  }

  if (exercise.priority === "medium") {
    return 2;
  }

  if (exercise.priority === "low") {
    return 3;
  }

  return Number.MAX_SAFE_INTEGER;
}

function getLibraryExercisePrimarySubgroup(exercise) {
  if (!Array.isArray(exercise.muscleSubgroups) || exercise.muscleSubgroups.length === 0) {
    return "";
  }

  return String(exercise.muscleSubgroups[0] || "");
}

function getLibraryManualOrderIndex(exercise, fallbackIndex = Number.MAX_SAFE_INTEGER) {
  if (exercise && Object.prototype.hasOwnProperty.call(libraryExerciseOrderById, exercise.id)) {
    return libraryExerciseOrderById[exercise.id];
  }

  return fallbackIndex;
}

function sortLibraryExercisesByHypertrophyLogic(source) {
  return source
    .map((exercise, index) => ({ exercise, fallbackIndex: index }))
    .sort((leftItem, rightItem) => {
      const left = leftItem.exercise;
      const right = rightItem.exercise;

      const leftGroupIndex = getLibraryGroupSortIndex(left.muscleGroup);
      const rightGroupIndex = getLibraryGroupSortIndex(right.muscleGroup);
      if (leftGroupIndex !== rightGroupIndex) {
        return leftGroupIndex - rightGroupIndex;
      }

      const leftSubgroup = getLibraryExercisePrimarySubgroup(left);
      const rightSubgroup = getLibraryExercisePrimarySubgroup(right);
      const leftSubgroupIndex = getLibrarySubgroupSortIndex(left.muscleGroup, leftSubgroup);
      const rightSubgroupIndex = getLibrarySubgroupSortIndex(right.muscleGroup, rightSubgroup);
      if (leftSubgroupIndex !== rightSubgroupIndex) {
        return leftSubgroupIndex - rightSubgroupIndex;
      }

      if (leftSubgroup !== rightSubgroup) {
        return leftSubgroup.localeCompare(rightSubgroup, "ru-RU");
      }

      const leftRoleRank = getLibraryRoleSortRank(left);
      const rightRoleRank = getLibraryRoleSortRank(right);
      if (leftRoleRank !== rightRoleRank) {
        return leftRoleRank - rightRoleRank;
      }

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

function getLibraryExerciseValidationIssues(exercise) {
  const issues = [];

  for (const fieldName of libraryRequiredExerciseFieldNames) {
    if (fieldName === "muscleSubgroups" || fieldName === "suitableRoles" || fieldName === "suitableSlots") {
      if (!Array.isArray(exercise[fieldName]) || exercise[fieldName].length === 0) {
        issues.push(`missing:${fieldName}`);
      }
      continue;
    }

    if (fieldName === "primaryMuscles" || fieldName === "secondaryMuscles") {
      if (!Array.isArray(exercise[fieldName])) {
        issues.push(`missing:${fieldName}`);
      }
      continue;
    }

    if (!exercise[fieldName]) {
      issues.push(`missing:${fieldName}`);
    }
  }

  if (!libraryAllowedPriorities.has(exercise.priority)) {
    issues.push(`invalid:priority:${exercise.priority}`);
  }

  if (Array.isArray(exercise.suitableRoles)) {
    exercise.suitableRoles.forEach((role) => {
      if (!libraryAllowedRoles.has(role)) {
        issues.push(`invalid:suitableRoles:${role}`);
      }
    });
  }

  if (Array.isArray(exercise.muscleSubgroups) && exercise.muscleSubgroups.length > 0) {
    const subgroup = exercise.muscleSubgroups[0];
    const subgroupKnownInFilter = getLibrarySubgroupSortIndex(exercise.muscleGroup, subgroup) !== Number.MAX_SAFE_INTEGER;
    if (!subgroupKnownInFilter) {
      issues.push(`suspicious:subgroup-not-in-filter:${subgroup}`);
    }
  }

  if (Array.isArray(exercise.suitableRoles) && exercise.suitableRoles.length > 0) {
    const roleRank = getLibraryRoleSortRank(exercise);
    if (roleRank === Number.MAX_SAFE_INTEGER) {
      issues.push(`suspicious:role-combination:${exercise.suitableRoles.join("+")}`);
    }
  }

  if (getLibraryMovementLabel(exercise) === "Тип движения") {
    issues.push("suspicious:movement-label-fallback");
  }

  return issues;
}

function getLibraryValidationReport(source = exerciseLibrary) {
  const reportItems = source
    .map((exercise) => ({
      id: exercise.id,
      name: exercise.name,
      issues: getLibraryExerciseValidationIssues(exercise)
    }))
    .filter((item) => item.issues.length > 0);

  return {
    totalExercises: source.length,
    invalidExercises: reportItems.length,
    validExercises: source.length - reportItems.length,
    issues: reportItems
  };
}

function toCompactDisplayLabel(value, fallback = "") {
  const normalized = getStringValue(value, fallback).trim();
  if (!normalized) {
    return "";
  }

  return normalized.charAt(0).toLocaleLowerCase("ru-RU") + normalized.slice(1);
}

function getCompactMovementTypeFromText(value) {
  const normalized = getStringValue(value, "").toLocaleLowerCase("ru-RU");
  if (!normalized) {
    return "";
  }

  if (normalized.includes("жим ног")) return "жим ногами";
  if (normalized.includes("подъём на носки")) return "подъём на носки";
  if (normalized.includes("сгибание ног")) return "сгибание ног";
  if (normalized.includes("разгибание ног")) return "разгибание ног";
  if (normalized.includes("махи в стороны") || normalized.includes("отведение рук в стороны")) return "махи в стороны";
  if (normalized.includes("обратная развод")) return "обратная разводка";
  if (normalized.includes("развод")) return "разводка";
  if (normalized.includes("сведение")) return "сведение";
  if (normalized.includes("тяга к лицу")) return "тяга к лицу";
  if (normalized.includes("прямая тяга")) return "прямая тяга";
  if (normalized.includes("вертикаль") && normalized.includes("тяга")) return "вертикальная тяга";
  if (normalized.includes("горизонталь") && normalized.includes("тяга")) return "горизонтальная тяга";
  if (normalized.includes("рычаж") && normalized.includes("жим")) return "рычажный жим";
  if (normalized.includes("наклон") && normalized.includes("жим")) return "наклонный жим";
  if (normalized.includes("горизонт") && normalized.includes("жим")) return "горизонтальный жим";
  if (normalized.includes("узкий") && normalized.includes("жим")) return "узкий жим";
  if (normalized.includes("француз")) return "французский жим";
  if (normalized.includes("жим вверх")) return "жим вверх";
  if (normalized.includes("жим")) return "жим";
  if (normalized.includes("молот")) return "молотковое сгибание";
  if (normalized.includes("обратн") && normalized.includes("сгиб")) return "обратное сгибание";
  if (normalized.includes("сгиб")) return "сгибание";
  if (normalized.includes("разгиб")) return "разгибание";
  if (normalized.includes("подъём перед собой")) return "подъём перед собой";
  if (normalized.includes("шраг")) return "шраги";
  if (normalized.includes("присед")) return "присед";
  if (normalized.includes("выпад")) return "выпады";
  if (normalized.includes("румын")) return "румынская тяга";
  if (normalized.includes("станов")) return "становая тяга";
  if (normalized.includes("гиперэкстенз")) return "гиперэкстензия";
  if (normalized.includes("ягодичный мост")) return "ягодичный мост";
  if (normalized.includes("отжим")) return "отжимания";
  if (normalized.includes("тяга")) return "тяга";

  return "";
}

function getCompactMovementTypeFallback(exercise) {
  const targetMuscle = getStringValue(exercise && exercise.targetMuscle, "").toLocaleLowerCase("ru-RU");
  const targetMuscleLabel = toCompactDisplayLabel(getStringValue(exercise && exercise.targetMuscleLabel, "целевая мышца"));

  if (targetMuscle === "chest") return "жим";
  if (targetMuscle === "back") return "тяга";
  if (targetMuscle === "biceps") return "сгибание";
  if (targetMuscle === "triceps") return "разгибание";
  if (targetMuscle === "shoulders") return "упражнение на плечи";
  if (targetMuscle === "legs") return "упражнение на ноги";
  if (targetMuscle === "glutes") return "упражнение на ягодицы";
  if (targetMuscle === "calves") return "подъём на носки";

  if (targetMuscleLabel.includes("груд")) return "жим";
  if (targetMuscleLabel.includes("спин")) return "тяга";
  if (targetMuscleLabel.includes("бицеп")) return "сгибание";
  if (targetMuscleLabel.includes("трицеп")) return "разгибание";
  if (targetMuscleLabel.includes("икр")) return "подъём на носки";

  return "изоляция";
}

function getLibraryAccentLabel(exercise) {
  if (Array.isArray(exercise.muscleSubgroups) && exercise.muscleSubgroups.length > 0) {
    const labels = exercise.muscleSubgroups.map((subgroup) => libraryAccentLabels[subgroup]).filter(Boolean);
    if (labels.length > 0) {
      return labels[0];
    }
  }

  return getStringValue(exercise.targetMuscleLabel, "Акцент");
}

function getLibraryCompactAccentLabel(exercise) {
  if (Array.isArray(exercise.muscleSubgroups) && exercise.muscleSubgroups.length > 0) {
    const labels = exercise.muscleSubgroups.map((subgroup) => libraryCompactAccentLabels[subgroup]).filter(Boolean);
    if (labels.length > 0) {
      return labels[0];
    }
  }

  if (Array.isArray(exercise.roleTags) && exercise.roleTags.length > 0) {
    return toCompactDisplayLabel(exercise.roleTags[0], "целевая мышца");
  }

  return toCompactDisplayLabel(getStringValue(exercise.targetMuscleLabel, "целевая мышца"));
}

function getLibraryRoleLabel(exercise) {
  const roles = Array.isArray(exercise.suitableRoles) ? exercise.suitableRoles : [];
  const hasMain = roles.includes("main");
  const hasSecond = roles.includes("second");
  const hasIsolation = roles.includes("isolation");
  const hasPump = roles.includes("pump");

  if (hasMain && hasIsolation) {
    return "Основное / изоляция";
  }

  if (hasMain && hasSecond) {
    return "Основное / второе";
  }

  if (hasSecond && hasIsolation) {
    return "Второе / изоляция";
  }

  if (hasSecond && hasPump) {
    return "Второе / добивка";
  }

  if (hasIsolation && hasPump) {
    return "Изоляция / добивка";
  }

  if (hasMain) {
    return "Основное";
  }

  if (hasSecond) {
    return "Второе";
  }

  if (hasIsolation) {
    return "Изоляция";
  }

  if (hasPump) {
    return "Добивка";
  }

  return getExerciseRoleValue(exercise);
}

function getLibraryMovementLabel(exercise) {
  const movementPattern = getStringValue(exercise && exercise.movementPattern, "").toLocaleLowerCase("en-US");
  if (!movementPattern) {
    const fallbackFromText = getCompactMovementTypeFromText(getStringValue(exercise && exercise.name, ""));
    return fallbackFromText || getCompactMovementTypeFallback(exercise);
  }

  if (movementPattern.includes("straight_arm_pulldown")) return "прямая тяга";
  if (movementPattern.includes("low_to_high")) return "сведение";
  if (movementPattern.includes("high_to_low")) return "сведение";
  if (movementPattern.includes("cable_chest_fly")) return "сведение";
  if (movementPattern.includes("machine_chest_fly")) return "сведение";
  if (movementPattern.includes("chest_fly")) return "сведение";
  if (movementPattern.includes("incline_dumbbell_fly")) return "сведение";
  if (movementPattern.includes("dumbbell_chest_fly")) return "сведение";
  if (movementPattern.includes("machine_incline_chest_press")) return "рычажный жим";
  if (movementPattern.includes("machine_decline_chest_press")) return "рычажный жим";
  if (movementPattern === "selectorized_chest_press") return "грузоблочный жим";
  if (movementPattern === "machine_chest_press") return "рычажный жим";
  if (movementPattern.includes("incline_press")) return "наклонный жим";
  if (movementPattern.includes("horizontal_press")) return "горизонтальный жим";
  if (movementPattern.includes("cable_chest_press")) return "жим в кроссовере";
  if (movementPattern.includes("chest_dip")) return "отжимания";
  if (movementPattern.includes("standing_machine_chest_press")) return "жим стоя";
  if (movementPattern.includes("lat_pulldown")) return "вертикальная тяга";
  if (movementPattern.includes("bodyweight_vertical_pull")) return "вертикальная тяга";
  if (movementPattern.includes("machine_vertical_pull")) return "вертикальная тяга";
  if (movementPattern.includes("high_lever_pull")) return "рычажная тяга";
  if (movementPattern.includes("row")) return "горизонтальная тяга";
  if (movementPattern.includes("back_extension")) return "гиперэкстензия";
  if (movementPattern.includes("hammer_curl")) return "молотковое сгибание";
  if (movementPattern.includes("reverse_") && movementPattern.includes("_curl")) return "обратное сгибание";
  if (movementPattern.includes("_curl") || movementPattern === "biceps_curl" || movementPattern === "biceps_finish") return "сгибание";
  if (movementPattern.includes("close_grip_barbell_press")) return "узкий жим";
  if (movementPattern.includes("french_press")) return "французский жим";
  if (movementPattern.includes("kickback")) return "кикбэк";
  if (movementPattern.includes("pushdown")) return "разгибание";
  if (movementPattern.includes("overhead") && movementPattern.includes("extension")) return "разгибание над головой";
  if (movementPattern.includes("triceps_extension")) return "разгибание";
  if (movementPattern.includes("triceps_dip")) return "отжимания";
  if (movementPattern.includes("lateral_raise")) return "махи в стороны";
  if (movementPattern.includes("rear_delt_fly")) return "обратная разводка";
  if (movementPattern.includes("face_pull")) return "тяга к лицу";
  if (movementPattern.includes("front_raise")) return "подъём перед собой";
  if (movementPattern.includes("vertical_press")) return movementPattern.includes("landmine") ? "жим под углом" : "жим вверх";
  if (movementPattern === "arnold_press") return "жим вверх";
  if (movementPattern.includes("shrug")) return "шраги";
  if (movementPattern.includes("leg_press")) return movementPattern.includes("calf_raise") ? "подъём на носки" : "жим ногами";
  if (movementPattern.includes("leg_curl")) return "сгибание ног";
  if (movementPattern.includes("leg_extension")) return "разгибание ног";
  if (movementPattern.includes("back_squat")) return "присед";
  if (movementPattern.includes("hack_squat")) return "присед";
  if (movementPattern.includes("smith_squat")) return "присед";
  if (movementPattern.includes("front_squat")) return "присед";
  if (movementPattern.includes("split_squat") || movementPattern.includes("lunge")) return "выпады";
  if (movementPattern.includes("romanian_deadlift")) return "румынская тяга";
  if (movementPattern.includes("stiff_leg_deadlift")) return "тяга на прямых ногах";
  if (movementPattern.includes("conventional_deadlift")) return "становая тяга";
  if (movementPattern.includes("hip_thrust")) return "ягодичный мост";
  if (movementPattern.includes("glute_kickback")) return "отведение ноги назад";
  if (movementPattern.includes("hyperextension")) return "гиперэкстензия";
  if (movementPattern.includes("hip_adduction")) return "сведение ног";
  if (movementPattern.includes("hip_abduction")) return "разведение ног";
  if (movementPattern.includes("calf_raise")) return "подъём на носки";

  const mappedLabel = libraryMovementLabels[movementPattern];
  const resolvedFromMappedLabel = getCompactMovementTypeFromText(mappedLabel);
  if (resolvedFromMappedLabel) {
    return resolvedFromMappedLabel;
  }

  const roleTags = Array.isArray(exercise && exercise.roleTags) ? exercise.roleTags : [];
  for (const tag of roleTags) {
    const resolved = getCompactMovementTypeFromText(tag);
    if (resolved) {
      return resolved;
    }
  }

  const resolvedFromName = getCompactMovementTypeFromText(getStringValue(exercise && exercise.name, ""));
  return resolvedFromName || getCompactMovementTypeFallback(exercise);
}

function getLibraryTypeAccentLabel(exercise) {
  const movementLabel = getLibraryMovementLabel(exercise);
  const accentLabel = getLibraryCompactAccentLabel(exercise);

  if (movementLabel && accentLabel) {
    return `${movementLabel} · ${accentLabel}`;
  }

  if (movementLabel) {
    return movementLabel;
  }

  if (accentLabel) {
    return accentLabel;
  }

  return "изоляция · целевая мышца";
}

function getLibraryDisplayTags(exercise) {
  return [`Тип / акцент: ${getLibraryTypeAccentLabel(exercise)}`];
}

function getFilteredLibraryExercises(source, filterId, searchQuery, subgroupFilterId = "all") {
  const activeFilter = getLibraryFilterOption(filterId);
  const activeSubgroupFilter = getLibrarySubgroupFilterOption(filterId, subgroupFilterId);
  const normalizedQuery = normalizeSearchQuery(searchQuery);

  const filteredExercises = source.filter((exercise) => {
    const matchesGroup = !activeFilter.muscleGroup || exercise.muscleGroup === activeFilter.muscleGroup;
    const matchesSubgroup =
      !activeSubgroupFilter.subgroup ||
      (Array.isArray(exercise.muscleSubgroups) && exercise.muscleSubgroups.includes(activeSubgroupFilter.subgroup));
    const matchesQuery = !normalizedQuery || exercise.name.toLocaleLowerCase("ru-RU").includes(normalizedQuery);
    return matchesGroup && matchesSubgroup && matchesQuery;
  });

  return sortLibraryExercisesByHypertrophyLogic(filteredExercises);
}

function getLibraryExerciseById(libraryExerciseId) {
  return exerciseLibrary.find((exercise) => exercise.id === libraryExerciseId) || null;
}
