const ACTIVE_CYCLE_ALLOWED_ROTATION_COUNTS = [6, 7, 8];
const ACTIVE_CYCLE_TOTAL_ROTATIONS = 6;
const ACTIVE_CYCLE_WORKOUTS_PER_ROTATION = 4;
const ACTIVE_CYCLE_NAME = getActiveCycleName(ACTIVE_CYCLE_TOTAL_ROTATIONS);
const ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS = getActiveCycleTotalTargetWorkouts(
  ACTIVE_CYCLE_TOTAL_ROTATIONS,
  ACTIVE_CYCLE_WORKOUTS_PER_ROTATION
);
const ACTIVE_CYCLE_UI_TITLE = getActiveCycleUiTitle(ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS);

function normalizeActiveCycleRotationCount(value) {
  return ACTIVE_CYCLE_ALLOWED_ROTATION_COUNTS.includes(value) ? value : ACTIVE_CYCLE_TOTAL_ROTATIONS;
}

function getActiveCycleTotalTargetWorkouts(
  totalRotations = ACTIVE_CYCLE_TOTAL_ROTATIONS,
  workoutsPerRotation = ACTIVE_CYCLE_WORKOUTS_PER_ROTATION
) {
  const normalizedRotations = normalizeActiveCycleRotationCount(totalRotations);
  const normalizedWorkoutsPerRotation =
    Number.isInteger(workoutsPerRotation) && workoutsPerRotation > 0
      ? workoutsPerRotation
      : ACTIVE_CYCLE_WORKOUTS_PER_ROTATION;
  return normalizedRotations * normalizedWorkoutsPerRotation;
}

function getActiveCycleName(totalRotations = ACTIVE_CYCLE_TOTAL_ROTATIONS) {
  return `Гипертрофия · ${normalizeActiveCycleRotationCount(totalRotations)} ротаций`;
}

function getRussianCountLabel(count, singular, paucal, plural) {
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

function getActiveCycleWeekCountLabel(totalRotations = ACTIVE_CYCLE_TOTAL_ROTATIONS) {
  return getRussianCountLabel(normalizeActiveCycleRotationCount(totalRotations), "неделя", "недели", "недель");
}

function getActiveCycleWorkoutCountLabel(totalTargetWorkouts = ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS) {
  const normalizedTotalTargetWorkouts =
    Number.isInteger(totalTargetWorkouts) && totalTargetWorkouts > 0
      ? totalTargetWorkouts
      : ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS;
  return getRussianCountLabel(normalizedTotalTargetWorkouts, "тренировка", "тренировки", "тренировок");
}

function getWorkoutTemplateCountLabel(templateCount = ACTIVE_CYCLE_WORKOUTS_PER_ROTATION) {
  const normalizedTemplateCount =
    Number.isInteger(templateCount) && templateCount > 0 ? templateCount : ACTIVE_CYCLE_WORKOUTS_PER_ROTATION;
  return getRussianCountLabel(normalizedTemplateCount, "шаблон", "шаблона", "шаблонов");
}

function getActiveCycleUiTitle(totalTargetWorkouts = ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS) {
  return `Гипертрофия · ${getActiveCycleWorkoutCountLabel(totalTargetWorkouts)}`;
}

function getActiveCycleTodayTitle(
  totalRotations = ACTIVE_CYCLE_TOTAL_ROTATIONS,
  totalTargetWorkouts = ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS
) {
  return `Гипертрофия · ${getActiveCycleWeekCountLabel(totalRotations)} · ${getActiveCycleWorkoutCountLabel(totalTargetWorkouts)}`;
}

function getActiveCycleParametersTitle(
  totalRotations = ACTIVE_CYCLE_TOTAL_ROTATIONS,
  totalTargetWorkouts = ACTIVE_CYCLE_TOTAL_TARGET_WORKOUTS
) {
  return `${getActiveCycleWeekCountLabel(totalRotations)} · ${getActiveCycleWorkoutCountLabel(totalTargetWorkouts)}`;
}
