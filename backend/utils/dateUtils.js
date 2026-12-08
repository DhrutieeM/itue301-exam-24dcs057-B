const normalizeUtcDate = (value) => {
  if (typeof value !== 'string' || !/^(\d{4})-(\d{2})-(\d{2})$/.test(value)) {
    throw new Error('Date must use YYYY-MM-DD');
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error('Date is not a valid calendar date');
  }
  return date;
};

const getUtcDateKey = (date) => date.toISOString().slice(0, 10);

module.exports = { normalizeUtcDate, getUtcDateKey };
