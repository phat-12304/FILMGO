const express = require('express');
const { join } = require('path');

const app = express();
const PORT = process.env['PORT'] || 4000;
const HOST = '127.0.0.1';
const DIST_FOLDER = join(process.cwd(), 'dist', 'fe');

// Serve static files from browser folder
app.use(express.static(join(DIST_FOLDER, 'browser')));

// All routes should serve the index.csr.html file
app.get('*', (req, res) => {
  const indexPath = join(DIST_FOLDER, 'browser', 'index.csr.html');
  res.sendFile(indexPath);
});

app.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
});