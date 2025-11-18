const { query } = require("express");
const database = require("../database");
const db = database.connectDB();
const logger = require("../logger");

function delay(t, val) {
  return new Promise(function (resolve) {
    setTimeout(function () {
      resolve(val);
    }, t);
  });
}

async function insertLog(
  action_type,
  menu,
  activity,
  ip_address,
  user_agent,
  cruser
) {
  let qLog = `
        insert into log_jobdesc (action_type, menu, activity, ip_address, user_agent, cruser)
        values ('${action_type}', '${menu}', '${activity}', '${ip_address}', '${user_agent}', '${cruser}')
    `;

  db.none(qLog).catch((err) => {
    logger.logJobDesc(
      `Error: jobDescModel / insertLog / qLog: ${qLog}, err: ${
        err.message || err
      }`
    );
  });

  return true;
}

// ==================== USER LOGIN ====================
exports.userLogin = async function (
  username,
  password,
  ip_address,
  user_agent
) {
  let result = { status: false, data: [], msg: "Invalid username / password." },
    qLogin = `
            select     
                u.username, 
                s.nama as nama_karyawan,
                kt.id as id_kota, 
                kt.kode_kota,
                kt.nama_kota,
                coalesce(readwrite_rights, '') as readwrite_rights,
                u.web_rights,
                b.nama_bagian
            from tb_user u 
            inner join tb_seaman s on s.nipdepo = u.nip  
            inner join vw_seaman_rank r on r.id_seaman = s.id_seaman and r.status in ('SIGN ON','MUTATION')
            inner join tb_bagian b on b.id_bagian = r.id_bagian 
            left join vw_list_kota kt on kt.kode_kota = u.kodekota
            where 
                upper(u.username) = upper('${username}')
                and (u.locked is null or u.locked = 0)
                and "checkUID"('${username}', '${password}') = '1'
            limit 1
        `;

  await db
    .oneOrNone(qLogin)
    .then(async (data) => {
      if (data != null) {
        result = { status: true, data, msg: "OK" };

        // log
        insertLog(
          "LOGIN",
          "LOGIN",
          "Login web Job Desc",
          ip_address,
          user_agent,
          username
        );
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / userLogin / qLogin: ${qLogin}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

// ==================== JOB TITLE ====================
exports.getJobTitle = async function () {
  let result = { status: false, data: [], msg: "No data found." },
    qJobTitle = `
            select distinct
                bg.id_bagian,
                bg.nama_bagian,
                bg.dept_name as nama_departemen
            from tb_bagian bg
            inner join vw_seaman_rank sr on sr.id_bagian = bg.id_bagian and sr.status = 'SIGN ON'
            where 
                bg.aktif = 1
                and length(bg.dept_name) > 1 
            order by 
                bg.dept_name,
                bg.nama_bagian
        `;

  await db
    .any(qJobTitle)
    .then((data) => {
      if (data.length > 0) {
        result = { status: true, data: data, msg: "OK" };
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / getJobTitle / qJobTitle: ${qJobTitle}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

// ==================== JOB DESC (Main) ====================
async function checkOrCreateJobDesc(data) {
  let result = {
    status: false,
    data: [],
    msg: "Unable to process Job Description.",
    is_new: false,
  };

  try {
    // Check if id_jobdesc is provided and not empty
    if (
      data["id_jobdesc"] &&
      data["id_jobdesc"] !== "" &&
      data["id_jobdesc"] !== null
    ) {
      // If id_jobdesc exists, skip checking and return the id_jobdesc
      result = {
        status: true,
        data: {
          id_jobdesc: data["id_jobdesc"],
          id_bagian: data["id_bagian"],
          id_atasan: data["id_atasan"] || 0,
        },
        msg: "Using existing Job Description ID.",
        is_new: false,
      };

      console.log("Using existing id_jobdesc:", data["id_jobdesc"]);
      return result;
    }
    // Check if already exists
    let qCheck = `
            select id_jobdesc from tb_jobdesc 
            where id_bagian = ${data["id_bagian"]}
            and id_atasan = ${data["id_atasan"] || 0}
            and is_active = '1'
            limit 1
        `;

    let existing = await db.oneOrNone(qCheck);

    if (existing != null) {
      // Already exists, return existing id_jobdesc
      result = {
        status: true,
        data: {
          id_jobdesc: existing.id_jobdesc,
          id_bagian: data["id_bagian"],
          id_atasan: data["id_atasan"] || 0,
        },
        msg: "Job Description already exists.",
        is_new: false,
      };
    } else {
      // Not exists, insert new
      let qInsert = `
                insert into tb_jobdesc (id_bagian, id_atasan, job_desc, cruser)
                values (
                    ${data["id_bagian"]}, 
                    ${data["id_atasan"] || 0}, 
                    '${data["job_desc"] || ""}', 
                    '${data["cruser"]}'
                )
                returning id_jobdesc
            `;

      let inserted = await db.one(qInsert);
      result = {
        status: true,
        data: {
          id_jobdesc: inserted.id_jobdesc,
          id_bagian: data["id_bagian"],
          id_atasan: data["id_atasan"] || 0,
        },
        msg: "Job Description created successfully.",
        is_new: true,
      };

      // Log
      insertLog(
        "ADD",
        "JOB DESC",
        `Add Job Desc for id_bagian: ${data["id_bagian"]}, id_atasan: ${
          data["id_atasan"] || 0
        }`,
        "",
        "",
        data["cruser"]
      );
    }
  } catch (err) {
    logger.logJobDesc(
      `Error: jobDescModel / checkOrCreateJobDesc: ${err.message || err}`
    );
    result.msg = err.message || err;
  }

  return result;
}

// ==================== 1. JOB DESCRIPTION ====================
exports.addJobDesc = async function (data) {
  let result = {
    status: false,
    data: [],
    msg: "Unable to add Job Description.",
  };

  let check = await checkOrCreateJobDesc(data);
  if (check.status) {
    let qJob = `
              update tb_jobdesc set id_bagian = ${data["id_bagian"]}, job_desc = '${data["job_desc"]}', cruser = '${data["cruser"]}'
              where id_jobdesc = ${check.data.id_jobdesc}
          `;

    await db
      .oneOrNone(qJob)
      .then(() => {
        result = {
          status: true,
          data: { id_jobdesc: check.data.id_jobdesc },
          msg: "OK",
        };

        // Log
        insertLog(
          "ADD",
          "JOB DESC",
          `Add Job Desc for id_bagian: ${data["id_bagian"]}`,
          "",
          "",
          data["cruser"]
        );
      })
      .catch((err) => {
        logger.logJobDesc(
          `Error: jobDescModel / addJobDesc / qJob: ${qJob}, err: ${
            err.message || err
          }`
        );
      });
  }

  return result;
};

exports.getJobDescByBagian = async function (id_bagian) {
  let result = { status: false, data: [], msg: "No data found." },
    qJobDesc = `
            select 
                jd.id_jobdesc,
                jd.id_bagian,
                bg.nama_bagian,
                bg.dept_name as nama_departemen,
                jd.id_atasan,
                jd.level_jabatan,
                jd.job_desc,
                jd.is_active,
                jd.cruser,
                jd.crdate
            from tb_jobdesc jd
            inner join tb_bagian bg on bg.id_bagian = jd.id_bagian
            where jd.id_bagian = ${id_bagian}
                and jd.is_active = '1'
            order by jd.level_jabatan
        `;

  await db
    .any(qJobDesc)
    .then((data) => {
      if (data.length > 0) {
        result = { status: true, data: data, msg: "OK" };
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / getJobDescByBagian / qJobDesc: ${qJobDesc}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.updateJobDesc = async function (data) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to update Job Description.",
    },
    qUpdate = `
            update tb_jobdesc 
            set 
                id_atasan = ${data["id_atasan"]},
                level_jabatan = ${data["level_jabatan"]},
                job_desc = '${data["job_desc"]}'
            where id_jobdesc = ${data["id_jobdesc"]}
        `;

  await db
    .none(qUpdate)
    .then((_) => {
      result = { status: true, data: data, msg: "OK" };

      // Log
      insertLog(
        "EDIT",
        "JOB DESC",
        `Update Job Desc id: ${data["id_jobdesc"]}`,
        "",
        "",
        data["cruser"]
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / updateJobDesc / qUpdate: ${qUpdate}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.deleteJobDesc = async function (id_jobdesc, cruser) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to delete Job Description.",
    },
    qDelete = `
            update tb_jobdesc 
            set is_active = '0'
            where id_jobdesc = ${id_jobdesc}
        `;

  await db
    .none(qDelete)
    .then((_) => {
      result = { status: true, data: { id_jobdesc }, msg: "OK" };

      // Log
      insertLog(
        "DELETE",
        "JOB DESC",
        `Delete Job Desc id: ${id_jobdesc}`,
        "",
        "",
        cruser
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / deleteJobDesc / qDelete: ${qDelete}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

// ==================== 2. LINGKUP KERJA ====================
exports.addLingkupKerja = async function (data) {
  let result = { status: false, data: [], msg: "Unable to add Lingkup Kerja." };
  let check = await checkOrCreateJobDesc(data);
  if (check.status) {
    let qInsert = `
            insert into tb_jobdesc_lingkup_kerja (id_jobdesc, kategori, desc1, desc2, desc3, cruser)
            values (${check.data.id_jobdesc}, '${data["kategori"]}', '${data["desc1"]}', '${data["desc2"]}', '${data["desc3"]}', '${data["cruser"]}')
            returning field_id
        `;

    await db
      .oneOrNone(qInsert)
      .then((inserted) => {
        result = {
          status: true,
          data: { field_id: inserted.field_id },
          msg: "OK",
        };
        // Log
        insertLog(
          "ADD",
          "LINGKUP KERJA",
          `Add Lingkup Kerja for id_jobdesc: ${data["id_jobdesc"]}`,
          "",
          "",
          data["cruser"]
        );
      })
      .catch((err) => {
        logger.logJobDesc(
          `Error: jobDescModel / addLingkupKerja / qInsert: ${qInsert}, err: ${
            err.message || err
          }`
        );
      });
  }

  return result;
};

exports.getLingkupKerja = async function (id_jobdesc, kategori) {
  let result = { status: false, data: [], msg: "No data found." };

  let whereKategori = kategori ? `and kategori = '${kategori}'` : "";

  qSelect = `
    select * from tb_jobdesc_lingkup_kerja
    where id_jobdesc = ${id_jobdesc} 
    ${whereKategori}
    order by field_id
  `;
  console.log(qSelect);

  await db
    .any(qSelect)
    .then((data) => {
      if (data.length > 0) {
        result = { status: true, data: data, msg: "OK" };
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / getLingkupKerja / qSelect: ${qSelect}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.updateLingkupKerja = async function (data) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to update Lingkup Kerja.",
    },
    qUpdate = `
            update tb_jobdesc_lingkup_kerja 
            set 
                kategori = '${data["kategori"]}',
                desc1 = '${data["desc1"]}',
                desc2 = '${data["desc2"]}',
                desc3 = '${data["desc3"]}'
            where field_id = ${data["field_id"]}
        `;

  await db
    .none(qUpdate)
    .then((_) => {
      result = { status: true, data: data, msg: "OK" };

      // Log
      insertLog(
        "EDIT",
        "LINGKUP KERJA",
        `Update Lingkup Kerja id: ${data["field_id"]}`,
        "",
        "",
        data["cruser"]
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / updateLingkupKerja / qUpdate: ${qUpdate}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.deleteLingkupKerja = async function (field_id, cruser) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to delete Lingkup Kerja.",
    },
    qDelete = `delete from tb_jobdesc_lingkup_kerja where field_id = ${field_id}`;

  await db
    .oneOrNone(qDelete)
    .then((_) => {
      result = { status: true, data: { field_id }, msg: "OK" };

      // Log
      insertLog(
        "DELETE",
        "LINGKUP KERJA",
        `Delete Lingkup Kerja id: ${field_id}`,
        "",
        "",
        cruser
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / deleteLingkupKerja / qDelete: ${qDelete}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

// ==================== 3. HUBUNGAN KERJA ====================
exports.addHubunganKerja = async function (data) {
  let result = {
    status: false,
    data: [],
    msg: "Unable to add Hubungan Kerja.",
  };
  let check = await checkOrCreateJobDesc(data);
  if (check.status) {
    qInsert = `
              insert into tb_jobdesc_hub_kerja (id_jobdesc, kategori, desc1, desc2, cruser)
              values (${check.data.id_jobdesc}, '${data["kategori"]}', '${data["desc1"]}', '${data["desc2"]}', '${data["cruser"]}')
              returning field_id
          `;

    await db
      .one(qInsert)
      .then((inserted) => {
        result = {
          status: true,
          data: { field_id: inserted.field_id, ...data },
          msg: "OK",
        };

        // Log
        insertLog(
          "ADD",
          "HUBUNGAN KERJA",
          `Add Hubungan Kerja for id_jobdesc: ${data["id_jobdesc"]}`,
          "",
          "",
          data["cruser"]
        );
      })
      .catch((err) => {
        logger.logJobDesc(
          `Error: jobDescModel / addHubunganKerja / qInsert: ${qInsert}, err: ${
            err.message || err
          }`
        );
      });
  }

  return result;
};

exports.getHubunganKerja = async function (id_jobdesc) {
  let result = { status: false, data: [], msg: "No data found." },
    qSelect = `
            select * from tb_jobdesc_hub_kerja
            where id_jobdesc = ${id_jobdesc}
            order by field_id
        `;

  await db
    .any(qSelect)
    .then((data) => {
      if (data.length > 0) {
        result = { status: true, data: data, msg: "OK" };
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / getHubunganKerja / qSelect: ${qSelect}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.updateHubunganKerja = async function (data) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to update Hubungan Kerja.",
    },
    qUpdate = `
            update tb_jobdesc_hub_kerja 
            set 
                kategori = '${data["kategori"]}',
                desc1 = '${data["desc1"]}',
                desc2 = '${data["desc2"]}'
            where field_id = ${data["field_id"]}
        `;

  await db
    .oneOrNone(qUpdate)
    .then((_) => {
      result = { status: true, data: data, msg: "OK" };

      // Log
      insertLog(
        "EDIT",
        "HUBUNGAN KERJA",
        `Update Hubungan Kerja id: ${data["field_id"]}`,
        "",
        "",
        data["cruser"]
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / updateHubunganKerja / qUpdate: ${qUpdate}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.deleteHubunganKerja = async function (field_id, cruser) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to delete Hubungan Kerja.",
    },
    qDelete = `delete from tb_jobdesc_hub_kerja where field_id = ${field_id}`;

  await db
    .oneOrNone(qDelete)
    .then((_) => {
      result = { status: true, data: { field_id }, msg: "OK" };

      // Log
      insertLog(
        "DELETE",
        "HUBUNGAN KERJA",
        `Delete Hubungan Kerja id: ${field_id}`,
        "",
        "",
        cruser
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / deleteHubunganKerja / qDelete: ${qDelete}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

// ==================== 4. DIMENSI JABATAN ====================
exports.addDimensiJabatan = async function (data) {
  let result = {
    status: false,
    data: [],
    msg: "Unable to add Dimensi Jabatan.",
  };
  let check = await checkOrCreateJobDesc(data);
  if (check.status) {
    qInsert = `
            insert into tb_jobdesc_dimensi_jabatan (id_jobdesc, kategori, desc1, desc2, cruser)
            values (${check.data.id_jobdesc}, '${data["kategori"]}', '${data["desc1"]}', '${data["desc2"]}', '${data["cruser"]}')
            returning field_id
        `;

    await db
      .one(qInsert)
      .then((inserted) => {
        result = {
          status: true,
          data: { field_id: inserted.field_id, ...data },
          msg: "OK",
        };

        // Log
        insertLog(
          "ADD",
          "DIMENSI JABATAN",
          `Add Dimensi Jabatan for id_jobdesc: ${data["id_jobdesc"]}`,
          "",
          "",
          data["cruser"]
        );
      })
      .catch((err) => {
        logger.logJobDesc(
          `Error: jobDescModel / addDimensiJabatan / qInsert: ${qInsert}, err: ${
            err.message || err
          }`
        );
      });
  }

  return result;
};

exports.getDimensiJabatan = async function (id_jobdesc) {
  let result = { status: false, data: [], msg: "No data found." },
    qSelect = `
            select * from tb_jobdesc_dimensi_jabatan
            where id_jobdesc = ${id_jobdesc}
            order by field_id
        `;

  await db
    .any(qSelect)
    .then((data) => {
      if (data.length > 0) {
        result = { status: true, data: data, msg: "OK" };
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / getDimensiJabatan / qSelect: ${qSelect}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.updateDimensiJabatan = async function (data) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to update Dimensi Jabatan.",
    },
    qUpdate = `
            update tb_jobdesc_dimensi_jabatan 
            set 
                kategori = '${data["kategori"]}',
                desc1 = '${data["desc1"]}',
                desc2 = '${data["desc2"]}'
            where field_id = ${data["field_id"]}
        `;

  await db
    .none(qUpdate)
    .then((_) => {
      result = { status: true, data: data, msg: "OK" };

      // Log
      insertLog(
        "EDIT",
        "DIMENSI JABATAN",
        `Update Dimensi Jabatan id: ${data["field_id"]}`,
        "",
        "",
        data["cruser"]
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / updateDimensiJabatan / qUpdate: ${qUpdate}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.deleteDimensiJabatan = async function (field_id, cruser) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to delete Dimensi Jabatan.",
    },
    qDelete = `delete from tb_jobdesc_dimensi_jabatan where field_id = ${field_id}`;

  await db
    .oneOrNone(qDelete)
    .then((_) => {
      result = { status: true, data: { field_id }, msg: "OK" };

      // Log
      insertLog(
        "DELETE",
        "DIMENSI JABATAN",
        `Delete Dimensi Jabatan id: ${field_id}`,
        "",
        "",
        cruser
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / deleteDimensiJabatan / qDelete: ${qDelete}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

// ==================== 5. TANTANGAN JABATAN ====================
exports.addTantanganJabatan = async function (data) {
  let result = {
    status: false,
    data: [],
    msg: "Unable to add Tantangan Jabatan.",
  };
  let check = await checkOrCreateJobDesc(data);
  if (check.status) {
    qInsert = `
            insert into tb_jobdesc_tantangan_jabatan (id_jobdesc, desc1, cruser)
            values (${check.data.id_jobdesc}, '${data["desc1"]}', '${data["cruser"]}')
            returning field_id
        `;

    await db
      .one(qInsert)
      .then((inserted) => {
        result = {
          status: true,
          data: { field_id: inserted.field_id, ...data },
          msg: "OK",
        };

        // Log
        insertLog(
          "ADD",
          "TANTANGAN JABATAN",
          `Add Tantangan Jabatan for id_jobdesc: ${data["id_jobdesc"]}`,
          "",
          "",
          data["cruser"]
        );
      })
      .catch((err) => {
        logger.logJobDesc(
          `Error: jobDescModel / addTantanganJabatan / qInsert: ${qInsert}, err: ${
            err.message || err
          }`
        );
      });
  }

  return result;
};

exports.getTantanganJabatan = async function (id_jobdesc) {
  let result = { status: false, data: [], msg: "No data found." },
    qSelect = `
            select * from tb_jobdesc_tantangan_jabatan
            where id_jobdesc = ${id_jobdesc}
            order by field_id
        `;

  await db
    .any(qSelect)
    .then((data) => {
      if (data.length > 0) {
        result = { status: true, data: data, msg: "OK" };
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / getTantanganJabatan / qSelect: ${qSelect}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.updateTantanganJabatan = async function (data) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to update Tantangan Jabatan.",
    },
    qUpdate = `
            update tb_jobdesc_tantangan_jabatan 
            set desc1 = '${data["desc1"]}'
            where field_id = ${data["field_id"]}
        `;

  await db
    .none(qUpdate)
    .then((_) => {
      result = { status: true, data: data, msg: "OK" };

      // Log
      insertLog(
        "EDIT",
        "TANTANGAN JABATAN",
        `Update Tantangan Jabatan id: ${data["field_id"]}`,
        "",
        "",
        data["cruser"]
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / updateTantanganJabatan / qUpdate: ${qUpdate}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.deleteTantanganJabatan = async function (field_id, cruser) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to delete Tantangan Jabatan.",
    },
    qDelete = `delete from tb_jobdesc_tantangan_jabatan where field_id = ${field_id}`;

  await db
    .oneOrNone(qDelete)
    .then((_) => {
      result = { status: true, data: { field_id }, msg: "OK" };

      // Log
      insertLog(
        "DELETE",
        "TANTANGAN JABATAN",
        `Delete Tantangan Jabatan id: ${field_id}`,
        "",
        "",
        cruser
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / deleteTantanganJabatan / qDelete: ${qDelete}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

// ==================== 6. LOKASI KERJA ====================
exports.addLokasiKerja = async function (data) {
  let result = { status: false, data: [], msg: "Unable to add Lokasi Kerja." };
  let check = await checkOrCreateJobDesc(data);
  if (check.status) {
    qInsert = `
            insert into tb_jobdesc_lokasi_kerja (id_jobdesc, kategori, desc1, cruser)
            values (${check.data.id_jobdesc}, '${data["kategori"]}', '${data["desc1"]}', '${data["cruser"]}')
            returning field_id
        `;

    await db
      .one(qInsert)
      .then((inserted) => {
        result = {
          status: true,
          data: { field_id: inserted.field_id, ...data },
          msg: "OK",
        };

        // Log
        insertLog(
          "ADD",
          "LOKASI KERJA",
          `Add Lokasi Kerja for id_jobdesc: ${data["id_jobdesc"]}`,
          "",
          "",
          data["cruser"]
        );
      })
      .catch((err) => {
        logger.logJobDesc(
          `Error: jobDescModel / addLokasiKerja / qInsert: ${qInsert}, err: ${
            err.message || err
          }`
        );
      });
  }

  return result;
};

exports.getLokasiKerja = async function (id_jobdesc) {
  let result = { status: false, data: [], msg: "No data found." },
    qSelect = `
            select * from tb_jobdesc_lokasi_kerja
            where id_jobdesc = ${id_jobdesc}
            order by field_id
        `;

  await db
    .any(qSelect)
    .then((data) => {
      if (data.length > 0) {
        result = { status: true, data: data, msg: "OK" };
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / getLokasiKerja / qSelect: ${qSelect}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.updateLokasiKerja = async function (data) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to update Lokasi Kerja.",
    },
    qUpdate = `
            update tb_jobdesc_lokasi_kerja 
            set 
                kategori = '${data["kategori"]}',
                desc1 = '${data["desc1"]}'
            where field_id = ${data["field_id"]}
        `;

  await db
    .none(qUpdate)
    .then((_) => {
      result = { status: true, data: data, msg: "OK" };

      // Log
      insertLog(
        "EDIT",
        "LOKASI KERJA",
        `Update Lokasi Kerja id: ${data["field_id"]}`,
        "",
        "",
        data["cruser"]
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / updateLokasiKerja / qUpdate: ${qUpdate}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.deleteLokasiKerja = async function (field_id, cruser) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to delete Lokasi Kerja.",
    },
    qDelete = `delete from tb_jobdesc_lokasi_kerja where field_id = ${field_id}`;

  await db
    .none(qDelete)
    .then((_) => {
      result = { status: true, data: { field_id }, msg: "OK" };

      // Log
      insertLog(
        "DELETE",
        "LOKASI KERJA",
        `Delete Lokasi Kerja id: ${field_id}`,
        "",
        "",
        cruser
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / deleteLokasiKerja / qDelete: ${qDelete}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

// ==================== 7. ALAT KERJA ====================
exports.addAlatKerja = async function (data) {
  let result = { status: false, data: [], msg: "Unable to add Alat Kerja." };
  let check = await checkOrCreateJobDesc(data);
  if (check.status) {
    qInsert = `
            insert into tb_jobdesc_alat_kerja (id_jobdesc, desc1, cruser)
            values (${check.data.id_jobdesc}, '${data["desc1"]}', '${data["cruser"]}')
            returning field_id
        `;

    await db
      .one(qInsert)
      .then((inserted) => {
        result = {
          status: true,
          data: { field_id: inserted.field_id, ...data },
          msg: "OK",
        };

        // Log
        insertLog(
          "ADD",
          "ALAT KERJA",
          `Add Alat Kerja for id_jobdesc: ${data["id_jobdesc"]}`,
          "",
          "",
          data["cruser"]
        );
      })
      .catch((err) => {
        logger.logJobDesc(
          `Error: jobDescModel / addAlatKerja / qInsert: ${qInsert}, err: ${
            err.message || err
          }`
        );
      });
  }

  return result;
};

exports.getAlatKerja = async function (id_jobdesc) {
  let result = { status: false, data: [], msg: "No data found." },
    qSelect = `
            select * from tb_jobdesc_alat_kerja
            where id_jobdesc = ${id_jobdesc}
            order by field_id
        `;

  await db
    .any(qSelect)
    .then((data) => {
      if (data.length > 0) {
        result = { status: true, data: data, msg: "OK" };
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / getAlatKerja / qSelect: ${qSelect}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.updateAlatKerja = async function (data) {
  let result = { status: false, data: [], msg: "Unable to update Alat Kerja." },
    qUpdate = `
            update tb_jobdesc_alat_kerja 
            set desc1 = '${data["desc1"]}'
            where field_id = ${data["field_id"]}
        `;

  await db
    .none(qUpdate)
    .then((_) => {
      result = { status: true, data: data, msg: "OK" };

      // Log
      insertLog(
        "EDIT",
        "ALAT KERJA",
        `Update Alat Kerja id: ${data["field_id"]}`,
        "",
        "",
        data["cruser"]
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / updateAlatKerja / qUpdate: ${qUpdate}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.deleteAlatKerja = async function (field_id, cruser) {
  let result = { status: false, data: [], msg: "Unable to delete Alat Kerja." },
    qDelete = `delete from tb_jobdesc_alat_kerja where field_id = ${field_id}`;

  await db
    .none(qDelete)
    .then((_) => {
      result = { status: true, data: { field_id }, msg: "OK" };

      // Log
      insertLog(
        "DELETE",
        "ALAT KERJA",
        `Delete Alat Kerja id: ${field_id}`,
        "",
        "",
        cruser
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / deleteAlatKerja / qDelete: ${qDelete}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

// ==================== 8. KUALIFIKASI JABATAN ====================
exports.addKualifikasiJabatan = async function (data) {
  let result = {
    status: false,
    data: [],
    msg: "Unable to add Kualifikasi Jabatan.",
  };
  let check = await checkOrCreateJobDesc(data);
  if (check.status) {
    qInsert = `
            insert into tb_jobdesc_kualifikasi_jabatan (id_jobdesc, kategori, desc1, desc2, cruser)
            values (${check.data.id_jobdesc}, '${data["kategori"]}', '${data["desc1"]}', '${data["desc2"]}', '${data["cruser"]}')
            returning field_id
        `;

    await db
      .one(qInsert)
      .then((inserted) => {
        result = {
          status: true,
          data: { field_id: inserted.field_id, ...data },
          msg: "OK",
        };

        // Log
        insertLog(
          "ADD",
          "KUALIFIKASI JABATAN",
          `Add Kualifikasi Jabatan for id_jobdesc: ${data["id_jobdesc"]}`,
          "",
          "",
          data["cruser"]
        );
      })
      .catch((err) => {
        logger.logJobDesc(
          `Error: jobDescModel / addKualifikasiJabatan / qInsert: ${qInsert}, err: ${
            err.message || err
          }`
        );
      });
  }

  return result;
};

exports.getKualifikasiJabatan = async function (id_jobdesc) {
  let result = { status: false, data: [], msg: "No data found." },
    qSelect = `
            select * from tb_jobdesc_kualifikasi_jabatan
            where id_jobdesc = ${id_jobdesc}
            order by field_id
        `;

  await db
    .any(qSelect)
    .then((data) => {
      if (data.length > 0) {
        result = { status: true, data: data, msg: "OK" };
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / getKualifikasiJabatan / qSelect: ${qSelect}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.updateKualifikasiJabatan = async function (data) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to update Kualifikasi Jabatan.",
    },
    qUpdate = `
            update tb_jobdesc_kualifikasi_jabatan 
            set 
                kategori = '${data["kategori"]}',
                desc1 = '${data["desc1"]}',
                desc2 = '${data["desc2"]}'
            where field_id = ${data["field_id"]}
        `;

  await db
    .none(qUpdate)
    .then((_) => {
      result = { status: true, data: data, msg: "OK" };

      // Log
      insertLog(
        "EDIT",
        "KUALIFIKASI JABATAN",
        `Update Kualifikasi Jabatan id: ${data["field_id"]}`,
        "",
        "",
        data["cruser"]
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / updateKualifikasiJabatan / qUpdate: ${qUpdate}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.deleteKualifikasiJabatan = async function (field_id, cruser) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to delete Kualifikasi Jabatan.",
    },
    qDelete = `delete from tb_jobdesc_kualifikasi_jabatan where field_id = ${field_id}`;

  await db
    .none(qDelete)
    .then((_) => {
      result = { status: true, data: { field_id }, msg: "OK" };

      // Log
      insertLog(
        "DELETE",
        "KUALIFIKASI JABATAN",
        `Delete Kualifikasi Jabatan id: ${field_id}`,
        "",
        "",
        cruser
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / deleteKualifikasiJabatan / qDelete: ${qDelete}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

// ==================== 9. MASTER LEVEL KOMPETENSI ====================
exports.addLevelKompetensi = async function (data) {
  let result = {
    status: false,
    data: [],
    msg: "Unable to add Level Kompetensi.",
  };
  let check = await checkOrCreateJobDesc(data);
  if (check.status) {
    (qCheck = `
            select 1 from m_jobdesc_level_kompetensi 
            where level_kompetensi = '${data["level_kompetensi"]}'
            limit 1
        `),
      (qExist = await db.oneOrNone(qCheck));

    if (qExist != null) {
      result.msg = "Level Kompetensi already exists.";
      return result;
    }

    let qInsert = `
        insert into m_jobdesc_level_kompetensi (level_kompetensi, nama_level, keterangan, cruser)
        values ('${data["level_kompetensi"]}', '${data["nama_level"]}', '${data["keterangan"]}', '${data["cruser"]}')
        returning field_id
    `;

    await db
      .one(qInsert)
      .then((inserted) => {
        result = {
          status: true,
          data: { field_id: inserted.field_id, ...data },
          msg: "OK",
        };

        // Log
        insertLog(
          "ADD",
          "MASTER LEVEL KOMPETENSI",
          `Add Level Kompetensi: ${data["level_kompetensi"]}`,
          "",
          "",
          data["cruser"]
        );
      })
      .catch((err) => {
        logger.logJobDesc(
          `Error: jobDescModel / addLevelKompetensi / qInsert: ${qInsert}, err: ${
            err.message || err
          }`
        );
      });
  }

  return result;
};

exports.getLevelKompetensi = async function () {
  let result = { status: false, data: [], msg: "No data found." },
    qSelect = `
            select * from m_jobdesc_level_kompetensi
            order by level_kompetensi
        `;

  await db
    .any(qSelect)
    .then((data) => {
      if (data.length > 0) {
        result = { status: true, data: data, msg: "OK" };
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / getLevelKompetensi / qSelect: ${qSelect}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.updateLevelKompetensi = async function (data) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to update Level Kompetensi.",
    },
    qUpdate = `
            update m_jobdesc_level_kompetensi 
            set 
                nama_level = '${data["nama_level"]}',
                keterangan = '${data["keterangan"]}'
            where field_id = ${data["field_id"]}
        `;

  await db
    .none(qUpdate)
    .then((_) => {
      result = { status: true, data: data, msg: "OK" };

      // Log
      insertLog(
        "EDIT",
        "MASTER LEVEL KOMPETENSI",
        `Update Level Kompetensi id: ${data["field_id"]}`,
        "",
        "",
        data["cruser"]
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / updateLevelKompetensi / qUpdate: ${qUpdate}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.deleteLevelKompetensi = async function (field_id, cruser) {
  let result = {
      status: false,
      data: [],
      msg: "Unable to delete Level Kompetensi.",
    },
    qDelete = `delete from m_jobdesc_level_kompetensi where field_id = ${field_id}`;

  await db
    .none(qDelete)
    .then((_) => {
      result = { status: true, data: { field_id }, msg: "OK" };

      // Log
      insertLog(
        "DELETE",
        "MASTER LEVEL KOMPETENSI",
        `Delete Level Kompetensi id: ${field_id}`,
        "",
        "",
        cruser
      );
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / deleteLevelKompetensi / qDelete: ${qDelete}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

// ==================== UTILITY FUNCTIONS ====================
exports.getCompleteJobDesc = async function (id_jobdesc) {
  let result = { status: false, data: {}, msg: "No data found." };

  try {
    // Get Job Desc Main
    const qJobDesc = `
            select 
                jd.id_jobdesc,
                jd.id_bagian,
                bg.nama_bagian,
                bg.dept_name as nama_departemen,
                jd.id_atasan,
                jd.level_jabatan,
                jd.job_desc,
                jd.is_active,
                jd.cruser,
                jd.crdate
            from tb_jobdesc jd
            inner join tb_bagian bg on bg.id_bagian = jd.id_bagian
            where jd.id_jobdesc = ${id_jobdesc}
        `;
    const jobDesc = await db.oneOrNone(qJobDesc);

    if (!jobDesc) {
      return result;
    }

    // Get all related data
    const lingkupKerja = await db.any(
      `select * from tb_jobdesc_lingkup_kerja where id_jobdesc = ${id_jobdesc} order by field_id`
    );
    const hubunganKerja = await db.any(
      `select * from tb_jobdesc_hub_kerja where id_jobdesc = ${id_jobdesc} order by field_id`
    );
    const dimensiJabatan = await db.any(
      `select * from tb_jobdesc_dimensi_jabatan where id_jobdesc = ${id_jobdesc} order by field_id`
    );
    const tantanganJabatan = await db.any(
      `select * from tb_jobdesc_tantangan_jabatan where id_jobdesc = ${id_jobdesc} order by field_id`
    );
    const lokasiKerja = await db.any(
      `select * from tb_jobdesc_lokasi_kerja where id_jobdesc = ${id_jobdesc} order by field_id`
    );
    const alatKerja = await db.any(
      `select * from tb_jobdesc_alat_kerja where id_jobdesc = ${id_jobdesc} order by field_id`
    );
    const kualifikasiJabatan = await db.any(
      `select * from tb_jobdesc_kualifikasi_jabatan where id_jobdesc = ${id_jobdesc} order by field_id`
    );

    result = {
      status: true,
      data: {
        jobdesc: jobDesc,
        lingkup_kerja: lingkupKerja,
        hubungan_kerja: hubunganKerja,
        dimensi_jabatan: dimensiJabatan,
        tantangan_jabatan: tantanganJabatan,
        lokasi_kerja: lokasiKerja,
        alat_kerja: alatKerja,
        kualifikasi_jabatan: kualifikasiJabatan,
      },
      msg: "OK",
    };
  } catch (err) {
    logger.logJobDesc(
      `Error: jobDescModel / getCompleteJobDesc: ${err.message || err}`
    );
  }

  return result;
};
