import toIco from 'to-ico';
import fs from 'fs';

const files = [
    fs.readFileSync('build/icon.png')
];

toIco(files, { sizes: [16, 24, 32, 48, 64, 128, 256] }).then(buf => {
    fs.writeFileSync('build/icon.ico', buf);
    console.log('✅ Icon converted successfully!');
}).catch(err => {
    console.error('❌ Error converting icon:', err);
});
