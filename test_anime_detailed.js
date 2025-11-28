// test_anime_detailed.js
const axios = require('axios');
const fs = require('fs');

const testImageUrl = 'https://i.imgur.com/2ZQ2Q9M.jpg'; // Contoh gambar test

const testApis = [
  {
    name: 'Primary API',
    url: `https://zelapioffciall.koyeb.app/imagecreator/toanime?url=${encodeURIComponent(testImageUrl)}`
  },
  {
    name: 'Alternative API 1',
    url: `https://api.itsrose.site/image/anime?url=${encodeURIComponent(testImageUrl)}`
  },
  {
    name: 'Alternative API 2',
    url: `https://anime-api.cyclic.app/toanime?url=${encodeURIComponent(testImageUrl)}`
  },
  {
    name: 'Alternative API 3',
    url: `https://api.lolhuman.xyz/api/ephoto1/anime?apikey=dannlaina&img=${encodeURIComponent(testImageUrl)}`
  },
  {
    name: 'Alternative API 4', 
    url: `https://api.erdwpe.com/api/animeai?url=${encodeURIComponent(testImageUrl)}`
  }
];

async function testApisDetailed() {
  console.log('🧪 Testing Anime Conversion APIs (Detailed)...\n');
  
  for (const api of testApis) {
    console.log(`🔹 Testing: ${api.name}`);
    console.log(`   URL: ${api.url.split('?')[0]}`);
    
    try {
      const response = await axios.get(api.url, {
        timeout: 15000,
        responseType: 'arraybuffer'
      });
      
      const buffer = Buffer.from(response.data);
      const magicBytes = buffer.slice(0, 4).toString('hex').toUpperCase();
      
      // Determine image type from magic bytes
      let imageType = 'Unknown';
      if (magicBytes.startsWith('FFD8FF')) imageType = 'JPEG';
      else if (magicBytes.startsWith('89504E47')) imageType = 'PNG';
      else if (magicBytes.startsWith('47494638')) imageType = 'GIF';
      else if (magicBytes.startsWith('52494646')) imageType = 'WEBP';
      
      console.log(`   ✅ STATUS: ${response.status}`);
      console.log(`   📊 SIZE: ${(buffer.length / 1024).toFixed(2)} KB`);
      console.log(`   🖼️  FORMAT: ${imageType} (${magicBytes})`);
      
      // Save sample image for inspection
      const filename = `test_${api.name.replace(/\s+/g, '_')}.${imageType.toLowerCase()}`;
      fs.writeFileSync(filename, buffer);
      console.log(`   💾 SAVED: ${filename}`);
      
    } catch (error) {
      console.log(`   ❌ ERROR: ${error.message}`);
    }
    
    console.log('');
  }
}

testApisDetailed();