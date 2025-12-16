const jobDescModel = require("../../models/web/jobDescModel");

exports.getRun = (req, res) => {
  res.status(200);
  res.end("Mobile service for web Job Desc is running...");
};

// ==================== USER & JOB TITLE ====================
exports.userLogin = async (req, res) => {
  let username = req.body.username;
  let password = req.body.password;
  let ip_address = req.body.ip_address;
  let user_agent = req.body.user_agent;

  let result = await jobDescModel.userLogin(
    username,
    password,
    ip_address,
    user_agent
  );
  res.status(200).json(result);
};