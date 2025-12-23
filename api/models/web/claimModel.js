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

  console.log("data di simpan", data);
};

exports.getKapalClaim = async function (data){
let { id_kota } = data || {};
if (!id_kota) id_kota = 'null'; // Prevent SQL error if undefined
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
  let { kode_voyage, kategori, ta } = data || {};
  
  if (!kode_voyage) kode_voyage = 'null';
  if (kategori == 'Bongkaran' && ta != '') {
    console.log("AKU BONGKAR: ", true);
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
    console.log("AKU BONGKAR: ", false);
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



