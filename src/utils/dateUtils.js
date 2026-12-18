
export function formatDate(value) {
  if (!value) return "Not specified";

  const datePart = String(value).split("T")[0];
  const parts = datePart.split("-");

  if (
    parts.length === 3 &&
    parts[0].length === 4
  ) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return [
    String(date.getDate()).padStart(2, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    date.getFullYear()
  ].join("/");
}

export function getTodayDate() {
  return formatDate(new Date());
}

export function getDateForInput(value) {
  if (!value) return "";

  const datePart = String(value).split("T")[0];
  const parts = datePart.split("-");

  if (parts.length === 3 && parts[0].length === 4) {
    return datePart;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}
// Convert YYYY-MM-DD to DD/MM/YYYY
export function displayDate(value) {
  if (!value) return "";

  const datePart = String(value).split("T")[0];
  const parts = datePart.split("-");

  if (parts.length !== 3 || parts[0].length !== 4) {
    return value;
  }

  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}


// Convert DD/MM/YYYY to YYYY-MM-DD
export function convertToISODate(value) {
  if (!value) return "";

  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);

  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return `${year}-${match[2]}-${match[1]}`;
}