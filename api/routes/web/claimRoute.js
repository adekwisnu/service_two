module.exports = function (app) {
  const claimController = require("../../controllers/web/claimController");

  // Check Service
  app.get("/api/claim/", claimController.getRun);

  // User
  app.post("/api/job-desc/login", claimController.userLogin);

  // Claim
  app.post("/api/claim/new-form-claim", claimController.newFormClaim);
  // Get Form Claim
  app.post("/api/claim/get-form-claim", claimController.getFormClaim);


  // Get Nama Kapal
  app.post("/api/claim/get-kapal-claim", claimController.getKapalClaim);
  // Get Bongkaran
  app.post("/api/claim/get-bongkaran-claim", claimController.getBongkaranClaim);
};