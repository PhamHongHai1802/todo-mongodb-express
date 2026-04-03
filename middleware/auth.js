const jwt = require('jsonwebtoken');

function authRequired(req, res, next) {
  const header = req.headers.authorization;
  const token = header && header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ message: 'Cần đăng nhập (Bearer token).' });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-change-me');
    req.userId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ message: 'Token không hợp lệ hoặc hết hạn.' });
  }
}

module.exports = { authRequired };
