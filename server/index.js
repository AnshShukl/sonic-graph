// server/index.js
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3001;

// 1. Enable CORS so Frontend can talk to Backend
app.use(cors());

// 2. Serve "uploads" folder statically (so we can play back if needed)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// 3. Configure Storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    // Sanitize filename to prevent errors
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
    cb(null, Date.now() + '-' + safeName);
  }
});

const upload = multer({ storage });

// 4. Upload Route
app.post('/upload', upload.single('audio'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  
  console.log(`File uploaded: ${req.file.filename}`);
  
  res.json({ 
    message: 'Upload successful',
    url: `http://localhost:${PORT}/uploads/${req.file.filename}` 
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});