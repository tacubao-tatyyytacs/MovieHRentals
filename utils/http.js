const fail = (status, message) => Object.assign(new Error(message), { status });

const nextId = async (Model, key, start) => {
  const last = await Model.findOne().sort({ [key]: -1 }).lean();
  return last ? last[key] + 1 : start;
};

const number = (value, name) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw fail(400, name + ' is required');
  return n;
};

const string = (value) => typeof value === 'string' ? value.trim() : '';

module.exports = { fail, nextId, number, string };
