function formatWeight(value) {
  if (Number.isInteger(value)) {
    return String(value);
  }

  return value.toFixed(1).replace(/\.0$/, "");
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttr(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
    .replaceAll("`", "&#96;");
}

function escapeCssIdent(value) {
  const text = String(value ?? "");
  if (typeof CSS !== "undefined" && CSS && typeof CSS.escape === "function") {
    return CSS.escape(text);
  }

  let result = "";
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    const char = text.charAt(index);

    if (code === 0) {
      result += "\uFFFD";
      continue;
    }

    const isControl = (code >= 1 && code <= 31) || code === 127;
    const isFirstDigit = index === 0 && code >= 48 && code <= 57;
    const isSecondDigitAfterDash = index === 1 && code >= 48 && code <= 57 && text.charCodeAt(0) === 45;
    if (isControl || isFirstDigit || isSecondDigitAfterDash) {
      result += `\\${code.toString(16)} `;
      continue;
    }

    if (index === 0 && code === 45 && text.length === 1) {
      result += "\\-";
      continue;
    }

    const isSafeIdentChar =
      code >= 128 ||
      code === 45 ||
      code === 95 ||
      (code >= 48 && code <= 57) ||
      (code >= 65 && code <= 90) ||
      (code >= 97 && code <= 122);
    result += isSafeIdentChar ? char : `\\${char}`;
  }

  return result;
}

function padNumber(value) {
  return String(value).padStart(2, "0");
}

function formatCompletedWorkoutDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Дата не указана";
  }

  return `${padNumber(date.getDate())}.${padNumber(date.getMonth() + 1)}.${date.getFullYear()}`;
}

function formatCompletedWorkoutShortDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Дата не указана";
  }

  return `${padNumber(date.getDate())}.${padNumber(date.getMonth() + 1)}`;
}
