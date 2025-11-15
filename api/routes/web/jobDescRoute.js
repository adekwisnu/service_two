module.exports = function (app) {
  const jobDescController = require("../../controllers/web/jobDescController");

  // Check Service
  app.get("/api/job-desc/", jobDescController.getRun);

  // User & Job Title
  app.post("/api/job-desc/login", jobDescController.userLogin);
  app.post("/api/job-desc/get-job-title", jobDescController.getJobTitle);

  // Job Desc (Main)
  app.post(
    "/api/job-desc/check-or-create-job-desc",
    jobDescController.checkOrCreateJobDesc
  );
  app.post("/api/job-desc/add-job-desc", jobDescController.addJobDesc);
  app.post(
    "/api/job-desc/get-job-desc-by-bagian",
    jobDescController.getJobDescByBagian
  );
  app.post("/api/job-desc/update-job-desc", jobDescController.updateJobDesc);
  app.post("/api/job-desc/delete-job-desc", jobDescController.deleteJobDesc);
  app.post(
    "/api/job-desc/get-complete-job-desc",
    jobDescController.getCompleteJobDesc
  );

  // Lingkup Kerja
  app.post(
    "/api/job-desc/add-lingkup-kerja",
    jobDescController.addLingkupKerja
  );
  app.post(
    "/api/job-desc/get-lingkup-kerja",
    jobDescController.getLingkupKerja
  );
  app.post(
    "/api/job-desc/update-lingkup-kerja",
    jobDescController.updateLingkupKerja
  );
  app.post(
    "/api/job-desc/delete-lingkup-kerja",
    jobDescController.deleteLingkupKerja
  );

  // Hubungan Kerja
  app.post(
    "/api/job-desc/add-hubungan-kerja",
    jobDescController.addHubunganKerja
  );
  app.post(
    "/api/job-desc/get-hubungan-kerja",
    jobDescController.getHubunganKerja
  );
  app.post(
    "/api/job-desc/update-hubungan-kerja",
    jobDescController.updateHubunganKerja
  );
  app.post(
    "/api/job-desc/delete-hubungan-kerja",
    jobDescController.deleteHubunganKerja
  );

  // Dimensi Jabatan
  app.post(
    "/api/job-desc/add-dimensi-jabatan",
    jobDescController.addDimensiJabatan
  );
  app.post(
    "/api/job-desc/get-dimensi-jabatan",
    jobDescController.getDimensiJabatan
  );
  app.post(
    "/api/job-desc/update-dimensi-jabatan",
    jobDescController.updateDimensiJabatan
  );
  app.post(
    "/api/job-desc/delete-dimensi-jabatan",
    jobDescController.deleteDimensiJabatan
  );

  // Tantangan Jabatan
  app.post(
    "/api/job-desc/add-tantangan-jabatan",
    jobDescController.addTantanganJabatan
  );
  app.post(
    "/api/job-desc/get-tantangan-jabatan",
    jobDescController.getTantanganJabatan
  );
  app.post(
    "/api/job-desc/update-tantangan-jabatan",
    jobDescController.updateTantanganJabatan
  );
  app.post(
    "/api/job-desc/delete-tantangan-jabatan",
    jobDescController.deleteTantanganJabatan
  );

  // Lokasi Kerja
  app.post("/api/job-desc/add-lokasi-kerja", jobDescController.addLokasiKerja);
  app.post("/api/job-desc/get-lokasi-kerja", jobDescController.getLokasiKerja);
  app.post(
    "/api/job-desc/update-lokasi-kerja",
    jobDescController.updateLokasiKerja
  );
  app.post(
    "/api/job-desc/delete-lokasi-kerja",
    jobDescController.deleteLokasiKerja
  );

  // Alat Kerja
  app.post("/api/job-desc/add-alat-kerja", jobDescController.addAlatKerja);
  app.post("/api/job-desc/get-alat-kerja", jobDescController.getAlatKerja);
  app.post(
    "/api/job-desc/update-alat-kerja",
    jobDescController.updateAlatKerja
  );
  app.post(
    "/api/job-desc/delete-alat-kerja",
    jobDescController.deleteAlatKerja
  );

  // Kualifikasi Jabatan
  app.post(
    "/api/job-desc/add-kualifikasi-jabatan",
    jobDescController.addKualifikasiJabatan
  );
  app.post(
    "/api/job-desc/get-kualifikasi-jabatan",
    jobDescController.getKualifikasiJabatan
  );
  app.post(
    "/api/job-desc/update-kualifikasi-jabatan",
    jobDescController.updateKualifikasiJabatan
  );
  app.post(
    "/api/job-desc/delete-kualifikasi-jabatan",
    jobDescController.deleteKualifikasiJabatan
  );

  // Master Level Kompetensi
  app.post(
    "/api/job-desc/add-level-kompetensi",
    jobDescController.addLevelKompetensi
  );
  app.post(
    "/api/job-desc/get-level-kompetensi",
    jobDescController.getLevelKompetensi
  );
  app.post(
    "/api/job-desc/update-level-kompetensi",
    jobDescController.updateLevelKompetensi
  );
  app.post(
    "/api/job-desc/delete-level-kompetensi",
    jobDescController.deleteLevelKompetensi
  );
};
