// Simple Webhook Debug Server
// Run with: node webhook-debug.js

const http = require('http');

const PORT = 3333;

const server = http.createServer((req, res) => {
    console.log('\n' + '='.repeat(60));
    console.log(`📨 ${new Date().toISOString()}`);
    console.log(`${req.method} ${req.url}`);
    console.log('Headers:', JSON.stringify(req.headers, null, 2));

    let body = '';
    req.on('data', chunk => {
        body += chunk.toString();
    });

    req.on('end', () => {
        if (body) {
            try {
                const parsed = JSON.parse(body);
                console.log('\n🔹 Payload (formatted):');
                console.log(JSON.stringify(parsed, null, 2));
            } catch (e) {
                console.log('\n🔹 Raw Body:');
                console.log(body);
            }
        }
        console.log('='.repeat(60) + '\n');

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ received: true, timestamp: new Date().toISOString() }));
    });
});

server.listen(PORT, () => {
    console.log(`\n🚀 Webhook Debug Server running on http://localhost:${PORT}`);
    console.log('Waiting for webhooks...\n');
});
