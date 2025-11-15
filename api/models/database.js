const pgp = require('pg-promise')({

});

const db = pgp('postgres://tcmaccess:tcm1p2o3i4u@192.168.7.110:5432/tantodb')

exports.connectDB = function() { return db }
