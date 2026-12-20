export const mapFieldErrors = (issues) => {
  if (!Array.isArray(issues)) return {};
  return issues.reduce((acc, issue) => {
    const field = issue.path?.[0];
    if (field && !acc[field]) acc[field] = issue.message;
    return acc;
  }, {});
};