function sanitizeTrainingProgramTemplateList(templates) {
  return Array.isArray(templates)
    ? templates.filter((template) => template && typeof template === "object" && getStringValue(template.id, ""))
    : [];
}

function sanitizeTrainingProgram(program, index = 0) {
  if (!program || typeof program !== "object") {
    return null;
  }

  const templates = sanitizeTrainingProgramTemplateList(program.templates);
  if (!templates.length) {
    return null;
  }

  return {
    id: getStringValue(program.id, `training-program-${index + 1}`),
    name: getStringValue(program.name, ""),
    description: getStringValue(program.description, ""),
    templates
  };
}

function buildTrainingProgramsCatalog(additionalPrograms = []) {
  const catalog = builtInTrainingPrograms.slice();
  const usedIds = new Set(catalog.map((program) => program.id));
  const items = Array.isArray(additionalPrograms) ? additionalPrograms : [];

  items.forEach((program, index) => {
    const normalizedProgram = sanitizeTrainingProgram(program, index);
    if (!normalizedProgram || usedIds.has(normalizedProgram.id)) {
      return;
    }

    usedIds.add(normalizedProgram.id);
    normalizedProgram.name = getStringValue(normalizedProgram.name, getTrainingProgramCatalogFallbackName(catalog.length));
    catalog.push(normalizedProgram);
  });

  return catalog;
}

function getTrainingPrograms() {
  return trainingPrograms;
}

function normalizeTrainingProgramId(programId = DEFAULT_TRAINING_PROGRAM_ID) {
  const normalizedProgramId = getStringValue(programId, DEFAULT_TRAINING_PROGRAM_ID);
  return trainingProgramById[normalizedProgramId] ? normalizedProgramId : DEFAULT_TRAINING_PROGRAM_ID;
}

function getTrainingProgramById(programId = DEFAULT_TRAINING_PROGRAM_ID) {
  const normalizedProgramId = normalizeTrainingProgramId(programId);
  return trainingProgramById[normalizedProgramId] || trainingProgramById[DEFAULT_TRAINING_PROGRAM_ID] || trainingPrograms[0] || null;
}

function getTrainingProgramTemplates(programId = DEFAULT_TRAINING_PROGRAM_ID) {
  const program = getTrainingProgramById(programId);
  return program && Array.isArray(program.templates) ? program.templates : [];
}

function getTrainingProgramName(programId = DEFAULT_TRAINING_PROGRAM_ID) {
  const program = getTrainingProgramById(programId);
  return getStringValue(program && program.name, DEFAULT_TRAINING_PROGRAM_NAME);
}

function getTrustedTrainingProgramName(programId = DEFAULT_TRAINING_PROGRAM_ID, storedProgramName = "") {
  const fallbackProgramName = getTrainingProgramName(programId);
  const normalizedProgramName = getStringValue(storedProgramName, "");
  if (!normalizedProgramName) {
    return fallbackProgramName;
  }

  if (programId === DEFAULT_TRAINING_PROGRAM_ID && normalizedProgramName === LEGACY_DEFAULT_TRAINING_PROGRAM_NAME) {
    return fallbackProgramName;
  }

  return normalizedProgramName;
}

function getTrainingProgramWorkoutsPerRotation(programId = DEFAULT_TRAINING_PROGRAM_ID) {
  return getTrainingProgramTemplates(programId).length;
}

function getTrainingProgramTemplateIds(programId = DEFAULT_TRAINING_PROGRAM_ID) {
  return getTrainingProgramTemplates(programId)
    .map((template) => getStringValue(template && template.id, ""))
    .filter(Boolean);
}

function getTrainingProgramIdForTemplateId(templateId, fallbackProgramId = DEFAULT_TRAINING_PROGRAM_ID) {
  const normalizedTemplateId = getStringValue(templateId, "");
  const resolvedProgramId = normalizedTemplateId ? trainingProgramIdByTemplateId[normalizedTemplateId] : "";
  return normalizeTrainingProgramId(resolvedProgramId || fallbackProgramId);
}

function getTrainingProgramContextForTemplateId(templateId, fallbackProgramId = DEFAULT_TRAINING_PROGRAM_ID) {
  const programId = getTrainingProgramIdForTemplateId(templateId, fallbackProgramId);
  return {
    programId,
    programName: getTrainingProgramName(programId)
  };
}

function getPendingTrainingProgramId() {
  return normalizeTrainingProgramId(pendingActiveCycleProgramId);
}

function getCurrentWorkoutProgramId(cycle = activeCycle) {
  return cycle ? getActiveCycleProgramId(cycle) : getPendingTrainingProgramId();
}

function getCurrentWorkoutProgramTemplates(cycle = activeCycle) {
  return getTrainingProgramTemplates(getCurrentWorkoutProgramId(cycle));
}

function getCurrentSelectableWorkoutTemplates(cycle = activeCycle) {
  return getCurrentWorkoutProgramTemplates(cycle).filter((template) => isSelectableWorkoutTemplate(template));
}

function findCurrentWorkoutProgramTemplateById(templateId, cycle = activeCycle) {
  const normalizedTemplateId = getStringValue(templateId, "");
  return getCurrentWorkoutProgramTemplates(cycle).find((item) => item.id === normalizedTemplateId) || null;
}

function getCurrentWorkoutTemplateFallbackId(cycle = activeCycle) {
  const templates = getCurrentSelectableWorkoutTemplates(cycle);
  return templates.length > 0 ? templates[0].id : DEFAULT_WORKOUT_TEMPLATE_ID;
}

function getCurrentWorkoutTemplateById(templateId, cycle = activeCycle) {
  const template = findCurrentWorkoutProgramTemplateById(templateId, cycle);

  if (template && isSelectableWorkoutTemplate(template)) {
    return template;
  }

  return getWorkoutTemplateById(getCurrentWorkoutTemplateFallbackId(cycle));
}

function getActiveCycleProgramId(cycle = activeCycle) {
  return normalizeTrainingProgramId(cycle && cycle.programId);
}

function getActiveCycleProgramName(cycle = activeCycle) {
  const programId = getActiveCycleProgramId(cycle);
  return getTrustedTrainingProgramName(programId, cycle && cycle.programName);
}

function getWorkoutTemplateById(templateId) {
  const normalizedTemplateId = typeof templateId === "string" ? templateId.trim() : "";
  if (normalizedTemplateId && workoutTemplateById[normalizedTemplateId]) {
    return workoutTemplateById[normalizedTemplateId];
  }

  return workoutTemplateById[DEFAULT_WORKOUT_TEMPLATE_ID] || getTrainingProgramTemplates()[0];
}

function isSelectableWorkoutTemplate(template) {
  return Boolean(template && template.selectable && Array.isArray(template.exercises) && template.exercises.length > 0);
}

function normalizeActiveWorkoutTemplateId(templateId) {
  const template = getCurrentWorkoutTemplateById(templateId);
  if (!template || !isSelectableWorkoutTemplate(template)) {
    return getCurrentWorkoutTemplateFallbackId();
  }

  return template.id;
}

function getTodayCycleLengthButtonStates(pendingRotations = ACTIVE_CYCLE_TOTAL_ROTATIONS) {
  const normalizedPendingRotations = normalizeActiveCycleRotationCount(pendingRotations);
  return ACTIVE_CYCLE_ALLOWED_ROTATION_COUNTS.map((rotations) => ({
    rotations,
    isActive: normalizedPendingRotations === rotations
  }));
}

function getTodayCycleProgramOptionItems(programs = getTrainingPrograms(), activeProgramId = getPendingTrainingProgramId()) {
  const normalizedActiveProgramId = normalizeTrainingProgramId(activeProgramId);
  const items = Array.isArray(programs) ? programs : [];

  return items.map((program) => {
    const programId = getStringValue(program && program.id, DEFAULT_TRAINING_PROGRAM_ID);
    return {
      id: programId,
      name: getStringValue(program && program.name, getTrainingProgramName(programId)),
      isActive: programId === normalizedActiveProgramId
    };
  });
}

function getTodayCycleCardViewModel({
  cycle = activeCycle,
  pendingRotations = ACTIVE_CYCLE_TOTAL_ROTATIONS,
  pendingProgramId = getPendingTrainingProgramId(),
  availablePrograms = getTrainingPrograms(),
  isProgramPickerExpanded = false,
  source = completedWorkouts
} = {}) {
  const hasActiveCycle = Boolean(cycle);
  const progress = hasActiveCycle ? getActiveCycleProgress(cycle, source) : null;
  const totalTargetWorkouts = progress ? progress.totalTargetWorkouts : ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS;
  const completedCount = progress ? progress.completedCount : 0;
  const workoutsPerRotation = progress ? progress.workoutsPerRotation : ACTIVE_CYCLE_WORKOUTS_PER_ROTATION;
  const totalRotations = progress ? progress.totalRotations : ACTIVE_CYCLE_TOTAL_ROTATIONS;
  const isCompleted = Boolean(progress && progress.isCompleted);
  const nextTemplateName = getStringValue(progress && progress.nextTemplateName, "Тренировка");

  return {
    hasActiveCycle,
    isCompleted,
    pendingProgramName: getTrainingProgramName(pendingProgramId),
    programPickerExpanded: !hasActiveCycle && Boolean(isProgramPickerExpanded),
    programOptions: getTodayCycleProgramOptionItems(availablePrograms, pendingProgramId),
    cycleLengthButtons: getTodayCycleLengthButtonStates(pendingRotations),
    headingText: !hasActiveCycle ? "Активный цикл" : isCompleted ? "Активный цикл завершён" : "Активный цикл",
    statusText: !hasActiveCycle ? "Цикл не начат" : isCompleted ? "Завершён" : "Активен",
    statusClassName: !hasActiveCycle ? "status-pill low" : "status-pill ok",
    titleText: hasActiveCycle
      ? getActiveCycleParametersTitle(cycle.totalRotations, totalTargetWorkouts)
      : "",
    activeProgramName: hasActiveCycle ? getActiveCycleProgramName(cycle) : "",
    totalTargetWorkouts,
    completedCount,
    workoutsPerRotation,
    totalRotations,
    showProgramPicker: !hasActiveCycle,
    showCycleLengthPicker: !hasActiveCycle,
    showStartButton: !hasActiveCycle,
    showOpenNextButton: hasActiveCycle && !isCompleted,
    showResetButton: hasActiveCycle,
    openNextButtonText: "Открыть тренировку",
    visualHidden: !hasActiveCycle,
    visualProgramName: hasActiveCycle ? getActiveCycleProgramName(cycle) : "",
    visualMetaText: hasActiveCycle
      ? getActiveCycleWeekCountLabel(totalRotations) + " · " + getActiveCycleWorkoutCountLabel(totalTargetWorkouts)
      : "",
    visualCompletedText: hasActiveCycle
      ? "Выполнено: " + completedCount + " из " + totalTargetWorkouts
      : "",
    visualPlannedLabelText: hasActiveCycle ? (isCompleted ? "Статус:" : "Тренировка по плану:") : "",
    visualPlannedNameText: hasActiveCycle ? (isCompleted ? "Цикл завершён" : nextTemplateName) : ""
  };
}

function getTodayTemplateListItemViewModels({
  cycle = activeCycle,
  templates = getCurrentWorkoutProgramTemplates(cycle),
  activeTemplateId = activeWorkoutTemplateId,
  source = completedWorkouts
} = {}) {
  const progress = getActiveCycleProgress(cycle, source);
  const nextTemplateId = progress && !progress.isCompleted ? getStringValue(progress.nextTemplateId, "") : "";
  const highlightedTemplateId = nextTemplateId || getStringValue(activeTemplateId, "");
  const cycleId = cycle ? getStringValue(cycle.id, "") : "";
  const totalPerTemplate = getActiveCycleExpectedTemplateCount(cycle);
  const items = Array.isArray(templates) ? templates : [];

  return items.map((template) => {
    const isHighlightedTemplate = template.id === highlightedTemplateId;
    const isSelectableTemplate = isSelectableWorkoutTemplate(template);
    const completedInCycle = cycleId ? getCompletedWorkoutCreditCountForCycleTemplate(cycle, template.id, source) : 0;

    return {
      id: template.id,
      name: template.name,
      status: template.status,
      rowClass: isHighlightedTemplate ? " is-active-template-row" : "",
      statusClass: isHighlightedTemplate ? "ok" : getStringValue(template.todayStatusClass, "low"),
      statusLabel: isHighlightedTemplate
        ? "Выбран"
        : getStringValue(template.todayStatusLabel, isSelectableTemplate ? "Доступен" : "Будет позже"),
      todayStatusClass: isHighlightedTemplate ? "ok" : getStringValue(template.todayStatusClass, "low"),
      todayStatusLabel: isHighlightedTemplate
        ? "Выбран"
        : getStringValue(template.todayStatusLabel, isSelectableTemplate ? "Доступен" : "Будет позже"),
      nextPlanHintText: nextTemplateId === template.id ? "Тренировка по плану" : "",
      completedInCycleHintText: cycleId ? `Выполнено в цикле: ${completedInCycle} из ${totalPerTemplate}` : "",
      draftHintText: template.status === "draft" ? "Трицепс будет добавлен позже." : "",
      buttonClass: isHighlightedTemplate ? " is-active-template" : "",
      buttonLabel: isHighlightedTemplate ? "Выбран" : isSelectableTemplate ? "Выбрать" : "Будет позже",
      disabled: !isSelectableTemplate
    };
  });
}
