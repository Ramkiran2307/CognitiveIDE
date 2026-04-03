const { Jimp } = require('jimp');

async function checkPin() {
  const img = await Jimp.read('public/boards/arduino-uno.png');
  
  const pins = [
    { id: 'D0', label: 'RX0', x: 440, y: 35 },
    { id: 'D5', label: '~D5', x: 365, y: 35 },
    { id: 'D13', label: 'D13', x: 235, y: 35 },
    { id: 'A0', label: 'A0', x: 395, y: 370 },
  ];

  for (let p of pins) {
    const rx = Math.floor(p.x * 1024 / 600);
    const ry = Math.floor(p.y * 727 / 400);
    const color = img.getPixelColor(rx, ry);
    const rgba = Jimp.intToRGBA(color);
    console.log(`Pin ${p.id} encoded at (${p.x}, ${p.y}) maps to (${rx}, ${ry}) with rgba:`, rgba);
  }
}

checkPin();
