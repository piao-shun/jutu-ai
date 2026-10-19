const https = require('https');
https.get('https://jutu-ai.surge.sh', (res) => {
  console.log('Status:', res.statusCode);
  let data = '';
  res.on('data', d => data += d);
  res.on('end', () => {
    const jsMatch = data.match(/src="([^"]*\.js)"/);
    console.log('JS bundle:', jsMatch ? jsMatch[1] : 'not found');
    console.log('Has title:', data.includes('炬途'));
    if (jsMatch) {
      https.get('https://jutu-ai.surge.sh' + jsMatch[1], (res2) => {
        console.log('JS status:', res2.statusCode);
        let size = 0;
        res2.on('data', d => size += d.length);
        res2.on('end', () => console.log('JS size:', size, 'bytes'));
      }).on('error', e => console.log('JS Error:', e.message));
    }
  });
}).on('error', e => console.log('Error:', e.message));