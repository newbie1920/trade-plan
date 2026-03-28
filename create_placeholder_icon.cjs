const fs = require('fs');
const path = require('path');

// 1x1 White Pixel PNG
const base64Png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAANSURBVBhXY2BgYAAAAAQAAVzN/2kAAAAASUVORK5CYII=";
const buffer = Buffer.from(base64Png, 'base64');
fs.writeFileSync(path.join(__dirname, 'public/icon.png'), buffer);
console.log("Created placeholder PNG icon");
