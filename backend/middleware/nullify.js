
// Convert empty strings to null before database operations
export const nullify = (req, res, next) => {
  if (req.body && typeof req.body === "object") {
    for (const key of Object.keys(req.body)) {
      if (req.body[key] === "") {
        req.body[key] = null;
      }
    }
  }

  next();
};
