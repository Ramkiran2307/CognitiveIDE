const { Jimp } = require('jimp');

async function removeBackground() {
  try {
    const image = await Jimp.read('public/boards/arduino-uno-raw.jpg');
    console.log('Original size:', image.bitmap.width, 'x', image.bitmap.height);

    // Get background color from top-left pixel
    const bgR = image.bitmap.data[0];
    const bgG = image.bitmap.data[1];
    const bgB = image.bitmap.data[2];
    
    // Process all pixels
    image.scan(0, 0, image.bitmap.width, image.bitmap.height, function(x, y, idx) {
      const red = this.bitmap.data[idx + 0];
      const green = this.bitmap.data[idx + 1];
      const blue = this.bitmap.data[idx + 2];
      
      // If color is very similar to background color, make it transparent
      if (Math.abs(red - bgR) < 15 && 
          Math.abs(green - bgG) < 15 && 
          Math.abs(blue - bgB) < 15) {
        this.bitmap.data[idx + 3] = 0; // Alpha 0
      }
    });

    await image.write('public/boards/arduino-uno.png');
    console.log('Background removed and saved successfully to public/boards/arduino-uno.png!');
  } catch (err) {
    console.error('Error processing image:', err);
  }
}

removeBackground();
