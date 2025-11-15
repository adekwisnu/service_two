// Import library
const express = require('express');
const app = express();

// Middleware untuk JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.send('Hello World!');
});

// Load routes - PANGGIL sebagai function dengan parameter app
const jobDescRoute = require('./api/routes/web/jobDescRoute');
jobDescRoute(app); // <-- INI YANG PENTING

// Jalankan server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});