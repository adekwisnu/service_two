module.exports = function (app) {
  const claimController = require("../../controllers/web/claimContainerController");
  const multer = require("multer");
  const path = require("path");

  // Multer Storage Configuration
  const storage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, "uploads/");
    },
    filename: function (req, file, cb) {
      cb(null, Date.now() + path.extname(file.originalname));
    },
  });

  const upload = multer({ storage: storage });

  // Check Service
  app.get("/api/claim/", claimController.getRun);

  // User
  app.post("/api/job-desc/login", claimController.userLogin);

  // New Form Claim
  app.post("/api/claim/new-form-claim", claimController.newFormClaim);
  // Get Form Claim
  app.post("/api/claim/get-form-claim", claimController.getFormClaim);
  // Update Form Claim
  app.post("/api/claim/update-form-claim", claimController.updateFormClaim);
  // Get Nama Kapal
  app.post("/api/claim/get-kapal-claim", claimController.getKapalClaim);
  // Get Bongkaran
  app.post("/api/claim/get-bongkaran-claim", claimController.getBongkaranClaim);
  // Add Chat Claim
  app.post("/api/claim/add-chat-claim", claimController.addChatClaim);
  // Get Chat Claim
  app.post("/api/claim/get-chat-claim", claimController.getChatClaim);
};
