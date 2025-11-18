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

exports.getJobTitle = async (req, res) => {
  let result = await jobDescModel.getJobTitle();
  res.status(200).json(result);
};

// ==================== JOB DESC (Main) ====================
exports.checkOrCreateJobDesc = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.checkOrCreateJobDesc(data);
  res.status(200).json(result);
};

exports.addJobDesc = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.addJobDesc(data);
  res.status(200).json(result);
};

exports.getJobDescByBagian = async (req, res) => {
  let id_bagian = req.body.id_bagian || req.query.id_bagian;
  let result = await jobDescModel.getJobDescByBagian(id_bagian);
  res.status(200).json(result);
};

exports.updateJobDesc = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.updateJobDesc(data);
  res.status(200).json(result);
};

exports.deleteJobDesc = async (req, res) => {
  let id_jobdesc = req.body.id_jobdesc;
  let cruser = req.body.cruser;
  let result = await jobDescModel.deleteJobDesc(id_jobdesc, cruser);
  res.status(200).json(result);
};

exports.getCompleteJobDesc = async (req, res) => {
  let id_jobdesc = req.body.id_jobdesc || req.query.id_jobdesc;
  let result = await jobDescModel.getCompleteJobDesc(id_jobdesc);
  res.status(200).json(result);
};

// ==================== LINGKUP KERJA ====================
exports.addLingkupKerja = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.addLingkupKerja(data);
  res.status(200).json(result);
};

exports.getLingkupKerja = async (req, res) => {
  if (req.body.kategori == "Divisi") {
  }
  let id_jobdesc = req.body.id_jobdesc || req.query.id_jobdesc;
  let kategori = req.body.kategori || req.query.kategori;
  let result = await jobDescModel.getLingkupKerja(id_jobdesc, kategori);
  res.status(200).json(result);
};

exports.updateLingkupKerja = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.updateLingkupKerja(data);
  res.status(200).json(result);
};

exports.deleteLingkupKerja = async (req, res) => {
  let field_id = req.body.field_id;
  let cruser = req.body.cruser;
  let result = await jobDescModel.deleteLingkupKerja(field_id, cruser);
  res.status(200).json(result);
};

// ==================== HUBUNGAN KERJA ====================
exports.addHubunganKerja = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.addHubunganKerja(data);
  res.status(200).json(result);
};

exports.getHubunganKerja = async (req, res) => {
  let id_jobdesc = req.body.id_jobdesc || req.query.id_jobdesc;
  let result = await jobDescModel.getHubunganKerja(id_jobdesc);
  res.status(200).json(result);
};

exports.updateHubunganKerja = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.updateHubunganKerja(data);
  res.status(200).json(result);
};

exports.deleteHubunganKerja = async (req, res) => {
  let field_id = req.body.field_id;
  let cruser = req.body.cruser;
  let result = await jobDescModel.deleteHubunganKerja(field_id, cruser);
  res.status(200).json(result);
};

// ==================== DIMENSI JABATAN ====================
exports.addDimensiJabatan = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.addDimensiJabatan(data);
  res.status(200).json(result);
};

exports.getDimensiJabatan = async (req, res) => {
  let id_jobdesc = req.body.id_jobdesc || req.query.id_jobdesc;
  let result = await jobDescModel.getDimensiJabatan(id_jobdesc);
  res.status(200).json(result);
};

exports.updateDimensiJabatan = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.updateDimensiJabatan(data);
  res.status(200).json(result);
};

exports.deleteDimensiJabatan = async (req, res) => {
  let field_id = req.body.field_id;
  let cruser = req.body.cruser;
  let result = await jobDescModel.deleteDimensiJabatan(field_id, cruser);
  res.status(200).json(result);
};

// ==================== TANTANGAN JABATAN ====================
exports.addTantanganJabatan = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.addTantanganJabatan(data);
  res.status(200).json(result);
};

exports.getTantanganJabatan = async (req, res) => {
  let id_jobdesc = req.body.id_jobdesc || req.query.id_jobdesc;
  let result = await jobDescModel.getTantanganJabatan(id_jobdesc);
  res.status(200).json(result);
};

exports.updateTantanganJabatan = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.updateTantanganJabatan(data);
  res.status(200).json(result);
};

exports.deleteTantanganJabatan = async (req, res) => {
  let field_id = req.body.field_id;
  let cruser = req.body.cruser;
  let result = await jobDescModel.deleteTantanganJabatan(field_id, cruser);
  res.status(200).json(result);
};

// ==================== LOKASI KERJA ====================
exports.addLokasiKerja = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.addLokasiKerja(data);
  res.status(200).json(result);
};

exports.getLokasiKerja = async (req, res) => {
  let id_jobdesc = req.body.id_jobdesc || req.query.id_jobdesc;
  let result = await jobDescModel.getLokasiKerja(id_jobdesc);
  res.status(200).json(result);
};

exports.updateLokasiKerja = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.updateLokasiKerja(data);
  res.status(200).json(result);
};

exports.deleteLokasiKerja = async (req, res) => {
  let field_id = req.body.field_id;
  let cruser = req.body.cruser;
  let result = await jobDescModel.deleteLokasiKerja(field_id, cruser);
  res.status(200).json(result);
};

// ==================== ALAT KERJA ====================
exports.addAlatKerja = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.addAlatKerja(data);
  res.status(200).json(result);
};

exports.getAlatKerja = async (req, res) => {
  let id_jobdesc = req.body.id_jobdesc || req.query.id_jobdesc;
  let result = await jobDescModel.getAlatKerja(id_jobdesc);
  res.status(200).json(result);
};

exports.updateAlatKerja = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.updateAlatKerja(data);
  res.status(200).json(result);
};

exports.deleteAlatKerja = async (req, res) => {
  let field_id = req.body.field_id;
  let cruser = req.body.cruser;
  let result = await jobDescModel.deleteAlatKerja(field_id, cruser);
  res.status(200).json(result);
};

// ==================== KUALIFIKASI JABATAN ====================
exports.addKualifikasiJabatan = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.addKualifikasiJabatan(data);
  res.status(200).json(result);
};

exports.getKualifikasiJabatan = async (req, res) => {
  let id_jobdesc = req.body.id_jobdesc || req.query.id_jobdesc;
  let result = await jobDescModel.getKualifikasiJabatan(id_jobdesc);
  res.status(200).json(result);
};

exports.updateKualifikasiJabatan = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.updateKualifikasiJabatan(data);
  res.status(200).json(result);
};

exports.deleteKualifikasiJabatan = async (req, res) => {
  let field_id = req.body.field_id;
  let cruser = req.body.cruser;
  let result = await jobDescModel.deleteKualifikasiJabatan(field_id, cruser);
  res.status(200).json(result);
};

// ==================== MASTER LEVEL KOMPETENSI ====================
exports.addLevelKompetensi = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.addLevelKompetensi(data);
  res.status(200).json(result);
};

exports.getLevelKompetensi = async (req, res) => {
  let result = await jobDescModel.getLevelKompetensi();
  res.status(200).json(result);
};

exports.updateLevelKompetensi = async (req, res) => {
  let data = req.body;
  let result = await jobDescModel.updateLevelKompetensi(data);
  res.status(200).json(result);
};

exports.deleteLevelKompetensi = async (req, res) => {
  let field_id = req.body.field_id;
  let cruser = req.body.cruser;
  let result = await jobDescModel.deleteLevelKompetensi(field_id, cruser);
  res.status(200).json(result);
};
