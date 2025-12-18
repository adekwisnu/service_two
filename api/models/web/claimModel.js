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

