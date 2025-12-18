// Import library
const express = require('express');
const app = express();

// Middleware untuk JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.send('Hello Worldz!');
});

// Load routes - PANGGIL sebagai function dengan parameter app
const claimRoute = require('./api/routes/web/claimRoute');
claimRoute(app); // <-- INI YANG PENTING

// Jalankan server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});