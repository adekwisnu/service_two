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

async function insertLog(id_claim, notes, cruser, ip_address, user_agent) {
  let qLog = `
        insert into log_claim_container (id_claim, notes, cruser, ip_address, user_agent)
        values ('${id_claim}', '${notes}', '${cruser}', '${ip_address}', '${user_agent}')
    `;

  db.none(qLog).catch((err) => {
    logger.logJobDesc(
      `Error: claimModel / insertLog / qLog: ${qLog}, err: ${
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
      // if (data != null) {
      //   result = { status: true, data, msg: "OK" };
      if (data) {
        result = {
          status: true,
          data: {
            user: data,
          },
          msg: "Login successful.",
        };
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

exports.newFormClaim = async function (data) {
  console.log("data", data);
  let qInsert;
  let result = {
    status: false,
    data: [],
    msg: "Unable to add Claim.",
  };

  try {
    qInsert = ` 
    INSERT INTO tb_container_claim (id_claim, kode_voyage, kode_kontainer, tgl_kejadian, deskripsi, status, img_id_1, img_id_2, img_id_3, img_id_4, nominal_estimasi, cruser)
      VALUES (
        'CC' || to_char(current_timestamp, '-YY-') || lpad(sid_next('CONTAINER_CLAIM_WEB'), 6, '0'), 
        '${data.nama_kapal}', 
        '${data.nomor_container}', 
        '${data.tanggal_kejadian}', 
        '${data.penyebab}', 
        '0', 
        '${data.img_id_1 || ""}', 
        '${data.img_id_2 || ""}', 
        '${data.img_id_3 || ""}', 
        '${data.img_id_4 || ""}', 
        '${data.estimasi_nominal}',
        '${data.cruser}'
      )
        RETURNING id_claim;
    `;
    const insertResult = await db.one(qInsert);
    result = {
      status: true,
      data: {
        id_claim: insertResult.id_claim,
        cruser: data.cruser,
      },
      msg: "Claim added successfully.",
    };
    let logNotes = qInsert.replace(/'/g, '"');

    // Log
    insertLog(
      insertResult.id_claim,
      logNotes,
      data.cruser,
      data.ip_address || "",
      data.user_agent || ""
    );
  } catch (error) {
    logger.logJobDesc(
      `Error: jobDescModel / userLogin / qLogin: ${qInsert}, err: ${
        error.message || error
      }`
    );
  }
  return result;
};

exports.getFormClaim = async function () {
  let result = { status: false, data: [], msg: "No data found." };
  let qSelect = ` 
        SELECT 
            id_claim,
            kode_voyage,
            kode_kontainer,
            tgl_kejadian,
            deskripsi,
            status,
            nominal_estimasi,
            nominal_disetujui,
            tgl_selesai,
            img_id_1,
            img_id_2,
            img_id_3,
            img_id_4
        FROM tb_container_claim
      `;

  await db
    .any(qSelect)
    .then(async (data) => {
      if (data) {
        result = {
          status: true,
          data: data,
          msg: "OK",
        };
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / userLogin / qLogin: ${qSelect}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.updateFormClaim = async function (data) {
  console.log("Input Update Claim", data);
  let qUpdate;
  let result = {
    status: false,
    data: [],
    msg: "Unable to update Claim.",
  };
  try {
    // Validasi id_claim
    if (!data.id_claim) {
      return {
        status: false,
        data: [],
        msg: "id_claim is required.",
      };
    }
    let updates = [];
    if (data.img_id_1 !== undefined)
      updates.push(`img_id_1 = '${data.img_id_1}'`);
    if (data.img_id_2 !== undefined)
      updates.push(`img_id_2 = '${data.img_id_2}'`);
    if (data.img_id_3 !== undefined)
      updates.push(`img_id_3 = '${data.img_id_3}'`);
    if (data.img_id_4 !== undefined)
      updates.push(`img_id_4 = '${data.img_id_4}'`);
    if (data.status !== undefined) updates.push(`status = '${data.status}'`);

    // For numeric/date fields, ensure we don't update with empty string
    if (data.nominal_disetujui !== undefined && data.nominal_disetujui !== "") {
      updates.push(`nominal_disetujui = '${data.nominal_disetujui}'`);
    }
    if (data.tgl_selesai !== undefined && data.tgl_selesai !== "") {
      updates.push(`tgl_selesai = '${data.tgl_selesai}'`);
    }
    if (data.cruser !== undefined) updates.push(`cruser = '${data.cruser}'`);

    if (updates.length > 0) {
      qUpdate = `
        UPDATE tb_container_claim 
        SET ${updates.join(", ")}
        WHERE id_claim = '${data.id_claim}'
      `;
      await db.none(qUpdate);

      result = {
        status: true,
        data: {
          id_claim: data.id_claim,
        },
        msg: "Claim updated successfully.",
      };

      let logNotes = qUpdate.replace(/'/g, '"');

      // Log
      insertLog(
        data.id_claim,
        logNotes,
        data.cruser,
        data.ip_address || "",
        data.user_agent || ""
      );
    } else {
      result = {
        status: true,
        data: [],
        msg: "No changes to update.",
      };
    }
  } catch (error) {
    logger.logJobDesc(
      `Error: claimModel / updateFormClaim / qUpdate: ${qUpdate}, err: ${
        error.message || error
      }`
    );
  }
  return result;
};

exports.getKapalClaim = async function (data) {
  let { id_kota } = data || {};
  if (!id_kota) id_kota = "null";
  let result = { status: false, data: [], msg: "Invalid username / password." },
    qKapalClaim = ` 
          SELECT	
              k.nama_kapal,
              "getVoyNumber"(v.kode_voyage) AS voy_no,
              -- Format: Nama Kapal / No Voy / KODEASAL-KODETUJUAN
              k.nama_kapal || ' / ' || "getVoyNumber"(v.kode_voyage) || ' / ' || ka.kode_kota || '-' || kt.kode_kota AS vessel,
              v.kode_voyage,
              v.id_kota_asal,
              v.id_kota_tujuan,
              COALESCE(to_char(v.ta, 'DD Mon YY HH24:MI'), '') AS ta,
              COALESCE(to_char(v.td, 'DD Mon YY HH24:MI'), '') AS td
          FROM voyage v
          INNER JOIN kapal k ON k.kode_kapal = v.kode_kapal
              AND k.kode_kapal NOT IN ('OTH', 'TITIP', 'KA')
          LEFT JOIN vw_list_kota ka ON v.id_kota_asal = ka.id
          LEFT JOIN vw_list_kota kt ON v.id_kota_tujuan = kt.id
          WHERE 
              (v.id_kota_asal = ${id_kota} OR v.id_kota_tujuan = ${id_kota})
              AND (case when v.id_kota_asal = ${id_kota} then v.td is not null else v.ta is not null end)
              AND COALESCE(v.ta, v.td)::date >= CURRENT_DATE - INTERVAL '30 days'
          ORDER BY 
              COALESCE(v.ta, v.td) DESC;
      `;

  await db
    .any(qKapalClaim)
    .then(async (data) => {
      if (data) {
        result = {
          status: true,
          data: data, // Changed from { user: data }
          msg: "OK", // Changed from "Login successful."
        };
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / userLogin / qLogin: ${qKapalClaim}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.getBongkaranClaim = async function (data) {
  let { kode_voyage, kategori } = data || {};

  if (!kode_voyage) kode_voyage = "null";
  //BONGKARAN
  if (kategori == "Bongkaran") {
    let result = {
        status: false,
        data: [],
        msg: "Invalid username / password.",
      },
      qBongkaranClaim = ` 
          select 
            dk.nobl,
            dk.kode_do,
            dk.kode_kontainer
          from dokontainer dk
          inner join kontainer ko on ko.kode = dk.kode_kontainer and ko.kode_milik = 'COC'
          where kode_voyage = '${kode_voyage}'
    `;
    await db
      .any(qBongkaranClaim)
      .then(async (data) => {
        if (data) {
          result = {
            status: true,
            data: data, // Changed from { user: data }
            msg: "OK", // Changed from "Login successful."
          };
        }
      })
      .catch((err) => {
        logger.logJobDesc(
          `Error: jobDescModel / userLogin / qLogin: ${qBongkaranClaim}, err: ${
            err.message || err
          }`
        );
      });

    return result;
  } else {
    //MUATAN
    let result = {
        status: false,
        data: [],
        msg: "Invalid username / password.",
      },
      qBongkaranClaim = ` 
          select
            dm.kode_kontainer,
            dm.kode_ref,
            dm.urutan
          from daftarmuat dm
          inner join kontainer ko on ko.kode = dm.kode_kontainer and ko.kode_milik = 'COC'
          where 
            dm.kode_voyage = '${kode_voyage}'
    `;
    await db
      .any(qBongkaranClaim)
      .then(async (data) => {
        if (data) {
          result = {
            status: true,
            data: data, // Changed from { user: data }
            msg: "OK", // Changed from "Login successful."
          };
        }
      })
      .catch((err) => {
        logger.logJobDesc(
          `Error: jobDescModel / userLogin / qLogin: ${qBongkaranClaim}, err: ${
            err.message || err
          }`
        );
      });

    return result;
  }
};

exports.addChatClaim = async function (data) {
  console.log("Input Chat Claim", data);
  let result = { status: false, data: [], msg: "Unable to add chat." };
  let qInsert = ` 
    INSERT INTO tb_chat_claim (
      id_claim,
      sender,
      chat,
      img_id,
      cruser
    )
    VALUES (
      '${data.id_claim}',
      '${data.sender}',
      '${data.chat}',
      '${data.img_id}',
      '${data.cruser}'
    )
    RETURNING id_claim;
  `;
  await db
    .any(qInsert)
    .then(async (queryResult) => {
      if (queryResult) {
        result = {
          status: true,
          data: queryResult,
          msg: "OK",
        };

        let logNotes = qInsert.replace(/'/g, '"');

        // Log
        insertLog(
          data.id_claim,
          logNotes,
          data.cruser,
          data.ip_address || "",
          data.user_agent || ""
        );

        // Update status if provided
        if (
          data.status !== undefined &&
          data.status !== null &&
          data.status !== ""
        ) {
          console.log("Updating status from chat:", data.status);
          await exports.updateFormClaim({
            id_claim: data.id_claim,
            status: data.status,
            cruser: data.cruser,
            ip_address: data.ip_address,
            user_agent: data.user_agent,
          });
        }
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / userLogin / qLogin: ${qInsert}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};

exports.getChatClaim = async function (data) {
  let result = { status: false, data: [], msg: "Unable to get chat." };
  let qSelect = ` 
    SELECT
      id_claim,
      chat,
      sender,
      img_id
    FROM tb_chat_claim
    WHERE id_claim = '${data.id_claim}'
    ORDER BY id_claim ASC;
  `;
  await db
    .any(qSelect)
    .then(async (data) => {
      if (data) {
        result = {
          status: true,
          data: data,
          msg: "OK",
        };
      }
    })
    .catch((err) => {
      logger.logJobDesc(
        `Error: jobDescModel / userLogin / qLogin: ${qSelect}, err: ${
          err.message || err
        }`
      );
    });

  return result;
};
