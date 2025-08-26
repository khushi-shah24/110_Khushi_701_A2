const http = require('http');
const https = require('https');
const url = require('url');
const fs = require('fs');
const path = require('path');

const PORT = 3001;

// Utility function to make HTTP/HTTPS requests
function makeRequest(apiUrl, callback) {
  const protocol = apiUrl.startsWith('https') ? https : http;
  
  protocol.get(apiUrl, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      try {
        const jsonData = JSON.parse(data);
        callback(null, jsonData);
      } catch (error) {
        callback(error, null);
      }
    });
  }).on('error', (error) => {
    callback(error, null);
  });
}

// Create HTTP server
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (pathname === '/') {
    // Serve main HTML page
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
  
  // API Route 1: Weather API (Backend)
  else if (pathname === '/api/weather') {
    console.log('Backend: Fetching weather...');
    
    // Use a simpler weather API that works reliably
    const weatherUrl = 'https://api.open-meteo.com/v1/forecast?latitude=28.61&longitude=77.21&current_weather=true';
    
    const protocol = https;
    const request = protocol.get(weatherUrl, (apiRes) => {
      let rawData = '';
      apiRes.on('data', chunk => rawData += chunk);
      apiRes.on('end', () => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        
        try {
          const data = JSON.parse(rawData);
          if (data.current_weather) {
            const weather = data.current_weather;
            res.end(JSON.stringify({
              source: 'Backend API Call',
              temperature: weather.temperature + '°C',
              windspeed: weather.windspeed + ' km/h',
              time: weather.time,
              location: 'Delhi'
            }));
          } else {
            res.end(JSON.stringify({
              error: 'Weather data not available',
              rawResponse: rawData
            }));
          }
        } catch (parseError) {
          res.end(JSON.stringify({
            error: 'Failed to parse weather data',
            message: parseError.message,
            rawResponse: rawData
          }));
        }
      });
    });
    
    request.on('error', (error) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        error: 'Weather API request failed',
        message: error.message
      }));
    });
  }
  
  // API Route 2: Cat Facts API (Backend)
  else if (pathname === '/api/catfact') {
    console.log('Backend: Fetching cat fact...');
    makeRequest('https://catfact.ninja/fact', (error, data) => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      if (error) {
        res.end(JSON.stringify({ 
          error: 'Failed to fetch cat fact', 
          message: error.message 
        }));
      } else {
        res.end(JSON.stringify({
          source: 'Backend API Call',
          fact: data.fact,
          length: data.length
        }));
      }
    });
  }
  
  else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`🚀 API Integration Server running on http://localhost:${PORT}`);
  console.log(`📡 Available Backend API Routes:`);
  console.log(`   • GET /api/weather - Delhi weather information`);
  console.log(`   • GET /api/catfact - Random cat facts`);
  console.log(`🌐 Frontend API calls also available from the web interface`);
});
