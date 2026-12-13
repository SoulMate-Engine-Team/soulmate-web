const { badRequest } = require('../utils/httpError');

/**
 * validate(schema, 'body' | 'query') runs a Zod schema and stores the cleaned
 * result on req.valid so controllers never touch unvalidated input.
 */
const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    const first = details[0];
    return next(badRequest(first ? `${first.field || 'input'}: ${first.message}` : 'Invalid input', details));
  }
  req.valid = { ...(req.valid || {}), [source]: result.data };
  next();
};

module.exports = validate;
