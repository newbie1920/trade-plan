import fs from 'fs';
import toIco from 'to-ico';

const input = fs.readFileSync('build/icon.png');

toIco([input], {
    resize: true,
    sizes: [16, 24, 32, 48, 64, 128, 256]
}).then(buf => {
    fs.writeFileSync('build/icon.ico', buf);
    console.log('Icon converted successfully!');
}).catch(err => {
    console.error('Error converting icon:', err);
});
