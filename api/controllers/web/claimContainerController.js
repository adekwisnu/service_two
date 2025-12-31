const claimModel = require("../../models/web/claimContainerModel");

exports.getRun = (req, res) => {
  res.status(200);
  res.end("Mobile service for web Claim is running...");
};

// ==================== USER & JOB TITLE ====================
exports.userLogin = async (req, res) => {
  let username = req.body.username;
  let password = req.body.password;
  let ip_address = req.body.ip_address;
  let user_agent = req.body.user_agent;

  let result = await claimModel.userLogin(
    username,
    password,
    ip_address,
    user_agent
  );
  res.status(200).json(result);
};

// ==================== CLAIM ====================
exports.newFormClaim = async (req, res) => {
  let result = await claimModel.newFormClaim(req.body);
  res.status(200).json(result);
};

exports.updateFormClaim = async (req, res) => {
  let result = await claimModel.updateFormClaim(req.body);
  res.status(200).json(result);
};

exports.getKapalClaim = async (req, res) => {
  let result = await claimModel.getKapalClaim(req.body);
  res.status(200).json(result);
};

exports.getBongkaranClaim = async (req, res) => {
  let result = await claimModel.getBongkaranClaim(req.body);

  res.status(200).json(result);
};

exports.getFormClaim = async (req, res) => {
  let result = await claimModel.getFormClaim(req.body);
  res.status(200).json(result);
};

exports.addChatClaim = async (req, res) => {
  let result = await claimModel.addChatClaim(req.body);
  res.status(200).json(result);
};

exports.getChatClaim = async (req, res) => {
  let result = await claimModel.getChatClaim(req.body);
  res.status(200).json(result);
};
