const fs = require('fs')
const dateTime = require('date-and-time')

function getTanggal() {
    return dateTime.format(new Date(), 'YYYY-MM-DD HH:mm:ss')
}

function getFileName(logDir = "logs", type = "") {
    let tgl = dateTime.format(new Date(), 'YYYY-MM-DD')
    return logDir + '/log-'+ ((type != "") ? type + ' ' : '') + tgl + '.txt'
}

function logJobDesc(message) {
    let logDir = 'logs/jobdesc'
    if (!fs.existsSync(logDir)) {
        fs.mkdirSync(logDir)
    }

    let tanggal = getTanggal()
    let data = `${tanggal} - ${message}`
    console.log(data)
    fs.appendFile(getFileName(logDir, 'jobdesc'), data + '\n', (err) => {})
}

module.exports = {
    logJobDesc: logJobDesc
}