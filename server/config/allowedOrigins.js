const allowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "https://next-ep-h8c3.onrender.com",
];

if (process.env.CLIENT_URL) {
  allowedOrigins.push(process.env.CLIENT_URL);
}

module.exports = allowedOrigins;
