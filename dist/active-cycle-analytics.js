function getCompletedWorkoutCountForCycle(cycleId, source = completedWorkouts) {
  const normalizedCycleId = getStringValue(cycleId, "");
  if (!normalizedCycleId) {
    return 0;
  }

  return source.filter((workout) => getStringValue(workout.cycleId, "") === normalizedCycleId).length;
}

function getCompletedWorkoutCountForCycleTemplate(cycleId, templateId, source = completedWorkouts) {
  const normalizedCycleId = getStringValue(cycleId, "");
  const normalizedTemplateId = getStringValue(templateId, "");
  if (!normalizedCycleId || !normalizedTemplateId) {
    return 0;
  }

  return source.filter((workout) => {
    return (
      getStringValue(workout.cycleId, "") === normalizedCycleId &&
      getStringValue(workout.templateId, "") === normalizedTemplateId
    );
  }).length;
}

function getActiveCycleExpectedTemplateCount(cycle = activeCycle) {
  if (!cycle) {
    return ACTIVE_CYCLE_TOTAL_ROTATIONS;
  }

  return normalizeActiveCycleRotationCount(cycle.totalRotations);
}

function getActiveCycleTemplateOrder(cycle = activeCycle) {
  if (!cycle) {
    return [];
  }

  const snapshotTemplates = getNormalizedActiveCycleTemplateSnapshot(cycle)
    .slice()
    .sort((left, right) => left.orderIndex - right.orderIndex);

  return snapshotTemplates.map((template) => ({
    templateId: template.templateId,
    templateName: template.templateName,
    orderIndex: template.orderIndex
  }));
}

function getActiveCyclePlannedSlots(cycle = activeCycle) {
  if (!cycle) {
    return [];
  }

  const templateOrder = getActiveCycleTemplateOrder(cycle);
  if (!templateOrder.length) {
    return [];
  }

  const totalRotations = getActiveCycleExpectedTemplateCount(cycle);
  const totalTargetWorkouts =
    Number.isInteger(cycle.totalTargetWorkouts) && cycle.totalTargetWorkouts > 0
      ? cycle.totalTargetWorkouts
      : totalRotations * templateOrder.length;
  const slots = [];

  for (let rotationIndex = 0; rotationIndex < totalRotations; rotationIndex += 1) {
    for (let templateIndex = 0; templateIndex < templateOrder.length; templateIndex += 1) {
      const template = templateOrder[templateIndex];
      const cycleWorkoutIndex = slots.length + 1;
      if (cycleWorkoutIndex > totalTargetWorkouts) {
        return slots;
      }

      slots.push({
        cycleWorkoutIndex,
        rotationNumber: rotationIndex + 1,
        workoutNumberInRotation: templateIndex + 1,
        templateId: template.templateId,
        templateName: template.templateName,
        orderIndex: template.orderIndex
      });
    }
  }

  return slots;
}

function getSortedCompletedCycleWorkouts(cycle = activeCycle, source = completedWorkouts) {
  if (!cycle) {
    return [];
  }

  const normalizedCycleId = getStringValue(cycle.id, "");
  if (!normalizedCycleId) {
    return [];
  }

  return source
    .map((workout, sourceIndex) => ({ workout, sourceIndex }))
    .filter(({ workout }) => getStringValue(workout.cycleId, "") === normalizedCycleId)
    .sort((left, right) => {
      const leftTime = Date.parse(left.workout.completedAt);
      const rightTime = Date.parse(right.workout.completedAt);
      const leftHasTime = Number.isFinite(leftTime);
      const rightHasTime = Number.isFinite(rightTime);

      if (leftHasTime && rightHasTime && leftTime !== rightTime) {
        return leftTime - rightTime;
      }

      if (leftHasTime !== rightHasTime) {
        return leftHasTime ? -1 : 1;
      }

      return left.sourceIndex - right.sourceIndex;
    })
    .map(({ workout }) => workout);
}

function getActiveCycleSlotAssignmentState(cycle = activeCycle, source = completedWorkouts) {
  if (!cycle) {
    return {
      plannedSlots: [],
      occupiedSlotIndexes: new Set(),
      creditedCountByTemplateId: new Map(),
      completedCount: 0,
      nextOpenSlot: null,
      totalTargetWorkouts: ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS
    };
  }

  const plannedSlots = getActiveCyclePlannedSlots(cycle);
  const slotByIndex = new Map(plannedSlots.map((slot) => [slot.cycleWorkoutIndex, slot]));
  const occupiedSlotIndexes = new Set();
  const creditedCountByTemplateId = new Map();
  const pendingWorkouts = [];
  const workouts = getSortedCompletedCycleWorkouts(cycle, source);

  const assignWorkoutToSlot = (slot) => {
    occupiedSlotIndexes.add(slot.cycleWorkoutIndex);
    creditedCountByTemplateId.set(slot.templateId, (creditedCountByTemplateId.get(slot.templateId) || 0) + 1);
  };

  workouts.forEach((workout) => {
    const templateId = getStringValue(workout.templateId, "");
    const storedCycleWorkoutIndex =
      Number.isInteger(workout.cycleWorkoutIndex) && workout.cycleWorkoutIndex > 0 ? workout.cycleWorkoutIndex : null;
    const storedSlot = storedCycleWorkoutIndex ? slotByIndex.get(storedCycleWorkoutIndex) || null : null;

    if (storedSlot && storedSlot.templateId === templateId && !occupiedSlotIndexes.has(storedSlot.cycleWorkoutIndex)) {
      assignWorkoutToSlot(storedSlot);
      return;
    }

    pendingWorkouts.push(workout);
  });

  pendingWorkouts.forEach((workout) => {
    const templateId = getStringValue(workout.templateId, "");
    const matchingSlot =
      plannedSlots.find(
        (slot) => slot.templateId === templateId && !occupiedSlotIndexes.has(slot.cycleWorkoutIndex)
      ) || null;

    if (matchingSlot) {
      assignWorkoutToSlot(matchingSlot);
    }
  });

  return {
    plannedSlots,
    occupiedSlotIndexes,
    creditedCountByTemplateId,
    completedCount: occupiedSlotIndexes.size,
    nextOpenSlot: plannedSlots.find((slot) => !occupiedSlotIndexes.has(slot.cycleWorkoutIndex)) || null,
    totalTargetWorkouts:
      Number.isInteger(cycle.totalTargetWorkouts) && cycle.totalTargetWorkouts > 0
        ? cycle.totalTargetWorkouts
        : plannedSlots.length
  };
}

function getActiveCycleTemplateProgressItems(cycle = activeCycle, source = completedWorkouts) {
  if (!cycle) {
    return [];
  }

  const expectedCount = getActiveCycleExpectedTemplateCount(cycle);
  const assignmentState = getActiveCycleSlotAssignmentState(cycle, source);
  return getActiveCycleTemplateOrder(cycle).map((template) => {
    const rawCompletedCount = getCompletedWorkoutCountForCycleTemplate(cycle.id, template.templateId, source);
    const completedCount = Math.min(assignmentState.creditedCountByTemplateId.get(template.templateId) || 0, expectedCount);

    return {
      templateId: template.templateId,
      templateName: template.templateName,
      orderIndex: template.orderIndex,
      rawCompletedCount,
      completedCount,
      expectedCount,
      isClosed: completedCount >= expectedCount
    };
  });
}

function getCompletedWorkoutCreditCountForCycleTemplate(cycle, templateId, source = completedWorkouts) {
  const normalizedTemplateId = getStringValue(templateId, "");
  if (!cycle || !normalizedTemplateId) {
    return 0;
  }

  return getActiveCycleSlotAssignmentState(cycle, source).creditedCountByTemplateId.get(normalizedTemplateId) || 0;
}

function getActiveCycleProgress(cycle = activeCycle, source = completedWorkouts) {
  if (!cycle) {
    return null;
  }

  const assignmentState = getActiveCycleSlotAssignmentState(cycle, source);
  const totalTargetWorkouts = assignmentState.totalTargetWorkouts;
  const workoutsPerRotation =
    Number.isInteger(cycle.workoutsPerRotation) && cycle.workoutsPerRotation > 0
      ? cycle.workoutsPerRotation
      : ACTIVE_CYCLE_WORKOUTS_PER_ROTATION;
  const totalRotations = getActiveCycleExpectedTemplateCount(cycle);
  const rawCompletedCount = getCompletedWorkoutCountForCycle(cycle.id, source);
  const completedCount = Math.min(assignmentState.completedCount, totalTargetWorkouts);
  const nextTemplate = assignmentState.nextOpenSlot;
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

function getProgressCycleSummary(cycle = activeCycle, source = completedWorkouts) {
  if (!cycle) {
    return {
      isActive: false,
      isCompleted: false,
      statusLabel: "Не запущен",
      statusClassName: "low",
      completedText: "Активный цикл не запущен",
      nextText: "—"
    };
  }

  const progress = getActiveCycleProgress(cycle, source);
  if (!progress) {
    return {
      isActive: false,
      isCompleted: false,
      statusLabel: "Не запущен",
      statusClassName: "low",
      completedText: "Активный цикл не запущен",
      nextText: "—"
    };
  }

  return {
    isActive: true,
    isCompleted: Boolean(progress.isCompleted),
    statusLabel: progress.isCompleted ? "Завершён" : "Активен",
    statusClassName: "ok",
    completedText: `Выполнено: ${progress.completedCount} / ${progress.totalTargetWorkouts} тренировок`,
    nextText: progress.isCompleted ? "Цикл завершён" : getStringValue(progress.nextTemplateName, "Тренировка")
  };
}
