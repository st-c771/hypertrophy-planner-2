const STORAGE_KEY_WORKOUT = "hypertrophy_pwa_workout_v1";
const STORAGE_KEY_ACTIVE_WORKOUT_TEMPLATE = "hypertrophy_pwa_active_workout_template_v1";
const STORAGE_KEY_COMPLETED_WORKOUTS = "hypertrophy_pwa_completed_workouts_v1";
const STORAGE_KEY_ACTIVE_CYCLE = "hypertrophy_pwa_active_cycle_v1";
const STORAGE_KEY_USER_TRAINING_PROGRAMS = "hypertrophy_pwa_user_training_programs_v1";
const STORAGE_KEY_DEV_DEMO_BACKUP = "hypertrophyPwaDevDemoBackup";
const DATA_EXPORT_VERSION = 2;
const LEGACY_DATA_EXPORT_VERSION = 1;
const USER_STORAGE_KEY_DEFINITIONS = [
  { key: STORAGE_KEY_WORKOUT, exportField: "currentWorkout", valueType: "json" },
  { key: STORAGE_KEY_ACTIVE_WORKOUT_TEMPLATE, exportField: "selectedTemplateId", valueType: "string" },
  { key: STORAGE_KEY_COMPLETED_WORKOUTS, exportField: "completedWorkouts", valueType: "json" },
  { key: STORAGE_KEY_ACTIVE_CYCLE, exportField: "activeCycle", valueType: "json" },
  { key: STORAGE_KEY_USER_TRAINING_PROGRAMS, exportField: "userTrainingPrograms", valueType: "json" }
];
const USER_STORAGE_KEYS = USER_STORAGE_KEY_DEFINITIONS.map((item) => item.key);
const LEGACY_EXPORT_FIELD_TO_STORAGE_KEY = {
  currentWorkout: STORAGE_KEY_WORKOUT,
  selectedTemplateId: STORAGE_KEY_ACTIVE_WORKOUT_TEMPLATE,
  completedWorkouts: STORAGE_KEY_COMPLETED_WORKOUTS,
  activeCycle: STORAGE_KEY_ACTIVE_CYCLE
};
const LEGACY_EXPORT_FIELD_KEYS = Object.keys(LEGACY_EXPORT_FIELD_TO_STORAGE_KEY);
const EXCLUDED_DATA_TRANSFER_KEYS = [STORAGE_KEY_DEV_DEMO_BACKUP];
const DATA_IMPORT_INVALID_FILE_MESSAGE = "Выбранный файл не похож на экспорт данных приложения.";
const APP_STORAGE_KEYS = USER_STORAGE_KEYS.slice();

function getUserStorageDefinitionByKey(key) {
  return USER_STORAGE_KEY_DEFINITIONS.find((item) => item.key === key) || null;
}

function getUserStorageDefinitionByExportField(exportField) {
  const storageKey = Object.prototype.hasOwnProperty.call(LEGACY_EXPORT_FIELD_TO_STORAGE_KEY, exportField)
    ? LEGACY_EXPORT_FIELD_TO_STORAGE_KEY[exportField]
    : "";
  return getUserStorageDefinitionByKey(storageKey);
}

function createUserStorageSnapshot(storage) {
  return USER_STORAGE_KEYS.reduce((snapshot, key) => {
    snapshot[key] = storage.getItem(key);
    return snapshot;
  }, {});
}

function createUserStorageBackupSnapshot(storage, options = {}) {
  return {
    version: Number.isInteger(options.version) ? options.version : 1,
    createdAt: typeof options.createdAt === "string" ? options.createdAt : new Date().toISOString(),
    storageKeys: USER_STORAGE_KEYS.slice(),
    values: createUserStorageSnapshot(storage)
  };
}

function getStorageJsonValue(storage, key) {
  const raw = storage.getItem(key);
  return raw === null ? null : safeJsonParse(raw);
}

function getStorageStringValue(storage, key) {
  const raw = storage.getItem(key);
  return raw === null ? null : String(raw);
}

function createDataExportPayload(storage) {
  return {
    version: DATA_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    storageKeys: USER_STORAGE_KEYS.slice(),
    values: createUserStorageSnapshot(storage)
  };
}

function isNonArrayObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isStringOrNull(value) {
  return value === null || typeof value === "string";
}

function getImportedRawStorageValue(values, key) {
  if (!isNonArrayObject(values) || !Object.prototype.hasOwnProperty.call(values, key)) {
    return null;
  }

  const raw = values[key];
  return raw === null ? null : String(raw);
}

function getImportedJsonStorageValue(values, key) {
  const raw = getImportedRawStorageValue(values, key);
  return raw === null ? null : safeJsonParse(raw);
}

function createLegacyImportSnapshot(data) {
  return Object.keys(data).reduce((snapshot, fieldName) => {
    const definition = getUserStorageDefinitionByExportField(fieldName);
    if (!definition) {
      return snapshot;
    }

    const value = data[fieldName];
    if (value === null || typeof value === "undefined") {
      snapshot[definition.key] = null;
      return snapshot;
    }

    snapshot[definition.key] = definition.valueType === "string" ? String(value) : JSON.stringify(value);
    return snapshot;
  }, {});
}

function validateLegacyDataImportPayload(payload) {
  if (payload.version !== LEGACY_DATA_EXPORT_VERSION) {
    return { ok: false, reason: "unsupported_version", message: DATA_IMPORT_INVALID_FILE_MESSAGE };
  }

  if (typeof payload.exportedAt !== "string" || !payload.exportedAt.trim()) {
    return { ok: false, reason: "invalid_exported_at", message: DATA_IMPORT_INVALID_FILE_MESSAGE };
  }

  if (!isNonArrayObject(payload.data)) {
    return { ok: false, reason: "invalid_data", message: DATA_IMPORT_INVALID_FILE_MESSAGE };
  }

  const actualKeys = Object.keys(payload.data).sort();
  const expectedKeys = LEGACY_EXPORT_FIELD_KEYS.slice().sort();
  if (actualKeys.length !== expectedKeys.length || actualKeys.some((key, index) => key !== expectedKeys[index])) {
    return { ok: false, reason: "invalid_data_keys", message: DATA_IMPORT_INVALID_FILE_MESSAGE };
  }

  const snapshot = createLegacyImportSnapshot(payload.data);
  return {
    ok: true,
    payload: {
      version: LEGACY_DATA_EXPORT_VERSION,
      exportedAt: payload.exportedAt,
      storageKeys: Object.keys(snapshot),
      values: snapshot
    }
  };
}

function validateCurrentDataImportPayload(payload) {
  if (payload.version !== DATA_EXPORT_VERSION) {
    return { ok: false, reason: "unsupported_version", message: DATA_IMPORT_INVALID_FILE_MESSAGE };
  }

  if (typeof payload.exportedAt !== "string" || !payload.exportedAt.trim()) {
    return { ok: false, reason: "invalid_exported_at", message: DATA_IMPORT_INVALID_FILE_MESSAGE };
  }

  if (!Array.isArray(payload.storageKeys) || !isNonArrayObject(payload.values)) {
    return { ok: false, reason: "invalid_storage_payload", message: DATA_IMPORT_INVALID_FILE_MESSAGE };
  }

  const fileKeys = payload.storageKeys.map((key) => (typeof key === "string" ? key : "")).filter(Boolean);
  const uniqueFileKeys = Array.from(new Set(fileKeys));
  if (uniqueFileKeys.length !== fileKeys.length) {
    return { ok: false, reason: "duplicate_storage_keys", message: DATA_IMPORT_INVALID_FILE_MESSAGE };
  }

  if (uniqueFileKeys.some((key) => !USER_STORAGE_KEYS.includes(key))) {
    return { ok: false, reason: "unknown_storage_key", message: DATA_IMPORT_INVALID_FILE_MESSAGE };
  }

  const valueKeys = Object.keys(payload.values);
  if (valueKeys.some((key) => !USER_STORAGE_KEYS.includes(key))) {
    return { ok: false, reason: "unknown_value_key", message: DATA_IMPORT_INVALID_FILE_MESSAGE };
  }

  if (valueKeys.some((key) => !isStringOrNull(payload.values[key]))) {
    return { ok: false, reason: "invalid_storage_value", message: DATA_IMPORT_INVALID_FILE_MESSAGE };
  }

  const snapshot = uniqueFileKeys.reduce((result, key) => {
    if (Object.prototype.hasOwnProperty.call(payload.values, key)) {
      result[key] = payload.values[key];
    }
    return result;
  }, {});

  return {
    ok: true,
    payload: {
      version: DATA_EXPORT_VERSION,
      exportedAt: payload.exportedAt,
      storageKeys: uniqueFileKeys,
      values: snapshot
    }
  };
}

function validateDataImportPayload(payload) {
  if (!isNonArrayObject(payload)) {
    return { ok: false, reason: "invalid_root", message: DATA_IMPORT_INVALID_FILE_MESSAGE };
  }

  if (payload.version === DATA_EXPORT_VERSION) {
    return validateCurrentDataImportPayload(payload);
  }

  if (payload.version === LEGACY_DATA_EXPORT_VERSION) {
    return validateLegacyDataImportPayload(payload);
  }

  return { ok: false, reason: "unsupported_version", message: DATA_IMPORT_INVALID_FILE_MESSAGE };
}
