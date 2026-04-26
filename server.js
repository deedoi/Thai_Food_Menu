const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');
const multer = require('multer');

const app = express();
const PORT = 3000;

// Directories
const DATA_DIR = path.join(__dirname, 'data');
const PUBLIC_DIR = path.join(__dirname, 'public');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(PUBLIC_DIR)) fs.mkdirSync(PUBLIC_DIR);

// Config Storage
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
let config = { 
  dashboard_password: 'password123',
  payment_qr_exists: false
};

function saveConfig() {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

if (fs.existsSync(CONFIG_FILE)) {
  try {
    const savedConfig = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
    config = { ...config, ...savedConfig };
  } catch (e) {
    console.error("Error reading config:", e);
  }
}

// Ensure flag matches disk
config.payment_qr_exists = fs.existsSync(path.join(PUBLIC_DIR, 'payment-qr.png'));
saveConfig();

// Multer Setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, PUBLIC_DIR);
  },
  filename: (req, file, cb) => {
    cb(null, 'payment-qr.png');
  }
});
const upload = multer({ storage: storage });

// Middleware
app.set('view engine', 'ejs');
app.use(express.static(PUBLIC_DIR));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(session({
  secret: 'food-app-secret',
  resave: false,
  saveUninitialized: true
}));

// Load Menu
const menu = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'menu.json'), 'utf-8'));

// Storage for orders
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
let orders = [];

if (fs.existsSync(ORDERS_FILE)) {
  try {
    orders = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf-8'));
  } catch (err) {
    orders = [];
  }
}

// --- ROUTES ---

app.get('/', (req, res) => {
  const table = req.query.table || 'Walk-in';
  res.render('menu', { menu, table });
});

app.post('/order', (req, res) => {
  const { table, items, total } = req.body;
  const newOrder = {
    id: Date.now(),
    table,
    items: items.map(item => ({
      ...item,
      status: 'pending' // Item-level status
    })),
    total,
    status: 'pending',
    paymentMethod: 'unselected',
    timestamp: new Date().toLocaleString()
  };
  orders.push(newOrder);
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
  res.json({ success: true, orderId: newOrder.id });
});

app.get('/bill/:table', (req, res) => {
  const table = req.params.table;
  const pendingOrders = orders.filter(o => o.table === table && o.status === 'pending');
  const totalBill = pendingOrders.reduce((sum, o) => sum + o.total, 0);
  const lastPaymentMethod = pendingOrders.length > 0 ? pendingOrders[pendingOrders.length-1].paymentMethod : 'unselected';

  if (pendingOrders.length > 0) {
    res.render('receipt', { 
      table, 
      orders: pendingOrders, 
      total: totalBill, 
      paymentMethod: lastPaymentMethod,
      paymentQrExists: config.payment_qr_exists 
    });
  } else {
    res.render('empty-bill', { table });
  }
});

app.post('/order/payment-method', (req, res) => {
  const { table, method } = req.body;
  let count = 0;
  orders.forEach(o => {
    if (o.table === table && o.status === 'pending') {
      o.paymentMethod = method;
      count++;
    }
  });
  if (count > 0) {
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
    res.json({ success: true });
  } else {
    res.status(404).json({ success: false });
  }
});

app.get('/order-status-table/:table', (req, res) => {
  const table = req.params.table;
  const pendingOrders = orders.filter(o => o.table === table && o.status === 'pending');
  
  const allItems = [];
  pendingOrders.forEach(o => {
    o.items.forEach(i => {
      allItems.push({
        name: i.name,
        extras: i.extras,
        status: i.status
      });
    });
  });

  const allItemsDone = allItems.length > 0 && allItems.every(i => i.status === 'done');
  res.json({ 
    allDone: allItemsDone, 
    items: allItems 
  });
});

// Auth Middleware
const checkAuth = (req, res, next) => {
  if (req.session.authenticated) {
    next();
  } else {
    res.redirect('/dashboard/login');
  }
};

app.get('/dashboard/login', (req, res) => {
  res.render('login', { error: null });
});

app.post('/dashboard/login', (req, res) => {
  const { password } = req.body;
  if (password === config.dashboard_password) {
    req.session.authenticated = true;
    res.redirect('/dashboard');
  } else {
    res.render('login', { error: 'Incorrect password' });
  }
});

app.get('/dashboard', checkAuth, (req, res) => {
  // We show all active orders (status pending)
  const activeOrders = orders.filter(o => o.status === 'pending');
  res.render('dashboard', { orders: activeOrders });
});

// Mark one specific type of item (name + extras) as done for a table
app.post('/dashboard/item-done', checkAuth, (req, res) => {
  const { table, name, extrasKey } = req.body;
  orders.forEach(o => {
    if (o.table === table && o.status === 'pending') {
      o.items.forEach(item => {
        const itemExtrasKey = item.extras ? item.extras.sort().join(',') : '';
        if (item.name === name && itemExtrasKey === extrasKey) {
          item.status = 'done';
        }
      });
    }
  });
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
  res.json({ success: true });
});

app.post('/dashboard/table-done', checkAuth, (req, res) => {
  const { table } = req.body;
  orders.forEach(o => {
    if (o.table === table && o.status === 'pending') {
      o.items.forEach(i => i.status = 'done');
      // We don't mark the whole order as "done" yet, because the user wants to keep the bill visible.
      // The bill status is based on o.status === 'pending'
    }
  });
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
  res.json({ success: true });
});

app.post('/dashboard/table-finalize', checkAuth, (req, res) => {
  const { table } = req.body;
  // Mark all pending orders for this table as status: 'done' (removes them from active view)
  orders.forEach(o => {
    if (o.table === table && o.status === 'pending') {
      o.status = 'done';
    }
  });
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
  res.json({ success: true });
});

app.post('/dashboard/clear-all', checkAuth, (req, res) => {
  orders.forEach(order => { order.status = 'done'; });
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2));
  res.json({ success: true });
});

// Change Password
app.get('/dashboard/change-password', checkAuth, (req, res) => {
  res.render('change-password', { error: null, success: null });
});

app.post('/dashboard/change-password', checkAuth, (req, res) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;
  if (currentPassword !== config.dashboard_password) {
    return res.render('change-password', { error: 'Current password incorrect', success: null });
  }
  if (newPassword !== confirmPassword) {
    return res.render('change-password', { error: 'New passwords do not match', success: null });
  }
  config.dashboard_password = newPassword;
  saveConfig();
  res.render('change-password', { error: null, success: 'Password updated successfully!' });
});

// QR Upload
app.post('/dashboard/upload-qr', checkAuth, upload.single('qrImage'), (req, res) => {
  if (!req.file) return res.status(400).send('No file uploaded.');
  config.payment_qr_exists = true;
  saveConfig();
  res.redirect('/dashboard');
});

app.get('/qr', async (req, res) => {
  const tableCount = 5;
  const host = req.get('host');
  const qrCodes = [];
  for (let i = 1; i <= tableCount; i++) {
    const url = `http://${host}/?table=${i}`;
    const qrDataUrl = await QRCode.toDataURL(url);
    qrCodes.push({ table: i, url, qrDataUrl });
  }
  res.render('qr', { qrCodes });
});

app.listen(PORT, () => {
  console.log(`Thai Food Ordering System running at http://localhost:${PORT}`);
});