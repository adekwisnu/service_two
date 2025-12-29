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
          msg: "Login successful."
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

exports.newFormClaim = async function (data){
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
        '${data.img_id_1 || ''}', 
        '${data.img_id_2 || ''}', 
        '${data.img_id_3 || ''}', 
        '${data.img_id_4 || ''}', 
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
        cruser: data.cruser
      },
      msg: "Claim added successfully.",
    };
  } catch (error) {
    logger.logJobDesc(
      `Error: jobDescModel / userLogin / qLogin: ${qInsert}, err: ${
        error.message || error
      }`
    );
  }
  return result;
};

exports.getFormClaim = async function (){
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
                msg: "OK"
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
}

exports.updateFormClaim = async function (data) {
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
        msg: "id_claim is required."
      };
    }
    qUpdate = `
      UPDATE tb_container_claim 
      SET 
        img_id_1 = '${data.img_id_1 || ''}',
        img_id_2 = '${data.img_id_2 || ''}',
        img_id_3 = '${data.img_id_3 || ''}',
        img_id_4 = '${data.img_id_4 || ''}',
        status = '${data.status || ''}',
        nominal_disetujui = '${data.nominal_disetujui || ''}',
        tgl_selesai = '${data.tgl_selesai || ''}',
        cruser = '${data.cruser || ''}'
      WHERE id_claim = '${data.id_claim}'
    `;
    await db.none(qUpdate);
    
    result = {
      status: true,
      data: {
        id_claim: data.id_claim
      },
      msg: "Claim updated successfully with image IDs.",
    };
  } catch (error) {
    logger.logJobDesc(
      `Error: claimModel / updateFormClaim / qUpdate: ${qUpdate}, err: ${
        error.message || error
      }`
    );
  }
  return result;
}

exports.getKapalClaim = async function (data){
let { id_kota } = data || {};
if (!id_kota) id_kota = 'null'; 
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
                msg: "OK"   // Changed from "Login successful."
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

exports.getBongkaranClaim = async function (data){
  let { kode_voyage, kategori } = data || {};
  
  if (!kode_voyage) kode_voyage = 'null';
  //BONGKARAN
  if (kategori == 'Bongkaran') {
    let result = { status: false, data: [], msg: "Invalid username / password." },
    qBongkaranClaim = ` 
          SELECT 
            nobl,
            kode_do,
            kode_kontainer
          FROM dokontainer
          WHERE kode_voyage = '${kode_voyage}'
    `;
    await db
    .any(qBongkaranClaim)
    .then(async (data) => {
        if (data) {
            result = {
                status: true,
                data: data, // Changed from { user: data }
                msg: "OK"   // Changed from "Login successful."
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
  else{
    //MUATAN
    let result = { status: false, data: [], msg: "Invalid username / password." },
    qBongkaranClaim = ` 
          SELECT 
            kode_kontainer,
            kode_ref,
            urutan
          FROM daftarmuat
          WHERE kode_voyage = '${kode_voyage}'
    `;
    await db
    .any(qBongkaranClaim)
    .then(async (data) => {
        if (data) {
            result = {
                status: true,
                data: data, // Changed from { user: data }
                msg: "OK"   // Changed from "Login successful."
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

exports.addChatClaim = async function (data){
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
    .then(async (data) => {
        if (data) {
            result = {
                status: true,
                data: data,
                msg: "OK"
            };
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
}

exports.getChatClaim = async function (data){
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
                msg: "OK"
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
}
