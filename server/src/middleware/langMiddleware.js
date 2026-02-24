export const readLang = (req, res, next) => {
  const q = req.query.lang;
  const h = req.headers["x-lang"];

  const lang = (q || h || "en").toString().toLowerCase();

  req.lang = ["en", "si", "ta"].includes(lang) ? lang : "en";
  next();
};