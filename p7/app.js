const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');

const PORT = 3002;

// In-memory data storage (basic fields only)
let categories = [
  { id: 1, name: 'Electronics', parentId: null },
  { id: 2, name: 'Clothing', parentId: null },
  { id: 3, name: 'Laptops', parentId: 1 },
  { id: 4, name: 'Phones', parentId: 1 },
  { id: 5, name: 'Men', parentId: 2 },
  { id: 6, name: 'Women', parentId: 2 }
];

let products = [
  { id: 1, name: 'MacBook Pro', price: 1299, categoryId: 3, stock: 10 },
  { id: 2, name: 'iPhone 15', price: 999, categoryId: 4, stock: 15 },
  { id: 3, name: 'Men T-Shirt', price: 29, categoryId: 5, stock: 50 },
  { id: 4, name: 'Women Dress', price: 79, categoryId: 6, stock: 25 }
];

let cart = [];
let nextCategoryId = 7;
let nextProductId = 5;

// Helper functions
function getSubcategories(parentId) {
  return categories.filter(cat => cat.parentId === parentId);
}

function getMainCategories() {
  return categories.filter(cat => cat.parentId === null);
}

function getProductsByCategory(categoryId) {
  return products.filter(p => p.categoryId == categoryId);
}

// Create HTTP server
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (pathname === '/') {
    // Serve main page
    fs.readFile(path.join(__dirname, 'index.html'), (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('File not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(data);
    });
  }
  
  // Admin routes
  else if (pathname === '/admin') {
    fs.readFile(path.join(__dirname, 'admin.html'), (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('Admin page not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(data);
    });
  }
  
  // API Routes
  else if (pathname === '/api/categories') {
    if (method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(categories));
    } else if (method === 'POST') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        const newCategory = JSON.parse(body);
        newCategory.id = nextCategoryId++;
        categories.push(newCategory);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(newCategory));
      });
    }
  }
  
  else if (pathname === '/api/products') {
    if (method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(products));
    } else if (method === 'POST') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        const newProduct = JSON.parse(body);
        newProduct.id = nextProductId++;
        newProduct.price = parseFloat(newProduct.price);
        newProduct.stock = parseInt(newProduct.stock);
        products.push(newProduct);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(newProduct));
      });
    }
  }
  
  else if (pathname === '/api/cart') {
    if (method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(cart));
    } else if (method === 'POST') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        const item = JSON.parse(body);
        const existingItem = cart.find(c => c.productId == item.productId);
        if (existingItem) {
          existingItem.quantity += 1;
        } else {
          cart.push({ productId: item.productId, quantity: 1 });
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(cart));
      });
    }
  }
  
  else if (pathname.startsWith('/api/cart/')) {
    const productId = pathname.split('/')[3];
    if (method === 'DELETE') {
      cart = cart.filter(c => c.productId != productId);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(cart));
    }
  }
  
  else if (pathname === '/api/main-categories') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(getMainCategories()));
  }
  
  else if (pathname.startsWith('/api/subcategories/')) {
    const parentId = pathname.split('/')[3];
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(getSubcategories(parseInt(parentId))));
  }
  
  else if (pathname.startsWith('/api/products-by-category/')) {
    const categoryId = pathname.split('/')[3];
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(getProductsByCategory(parseInt(categoryId))));
  }
  
  else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`🛒 Shopping Cart Server running on http://localhost:${PORT}`);
  console.log(`📱 User Site: http://localhost:${PORT}`);
  console.log(`⚙️  Admin Site: http://localhost:${PORT}/admin`);
  console.log(`📦 Features: 2-level categories, products, shopping cart`);
});
