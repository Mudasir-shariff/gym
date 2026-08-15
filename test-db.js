const { Client } = require('pg');
const fs = require('fs');

const envContent = fs.readFileSync('.env', 'utf8');
const lines = envContent.split('\n');
const directUrlLine = lines.find(l => l.startsWith('DIRECT_URL='));
if (!directUrlLine) {
  console.error('DIRECT_URL not found');
  process.exit(1);
}

const directUrl = directUrlLine.split('=').slice(1).join('=').replace(/"/g, '').trim();

const client = new Client({
  connectionString: directUrl,
});

console.log('Connecting to DIRECT_URL...');
client.connect()
  .then(() => {
    console.log('Successfully connected to Supabase!');
    return client.query('SELECT NOW()');
  })
  .then((res) => {
    console.log('Query result:', res.rows[0]);
    client.end();
  })
  .catch((err) => {
    console.error('Connection failed with error:', err.message);
    client.end();
  });
