module.exports = function (app) {
  const jobDescController = require("../../controllers/web/jobDescController");

  // Check Service
  app.get("/api/job-desc/", jobDescController.getRun);

  // User & Job Title
  app.post("/api/job-desc/login", jobDescController.userLogin);
};