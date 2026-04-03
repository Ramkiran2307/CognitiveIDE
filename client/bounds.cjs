const { Jimp } = require('jimp');

async function findBounds() {
  try {
    const img = await Jimp.read('public/boards/arduino-uno.png');
    let minX=img.bitmap.width, maxX=0, minY=img.bitmap.height, maxY=0;
    img.scan(0,0,img.bitmap.width,img.bitmap.height, function(x,y,idx){
      if(this.bitmap.data[idx+3]>20){ // Alpha > 20
        minX=Math.min(minX,x); maxX=Math.max(maxX,x); 
        minY=Math.min(minY,y); maxY=Math.max(maxY,y);
      }
    });
    console.log(`Bounds: minX=${minX}, maxX=${maxX}, minY=${minY}, maxY=${maxY}`);
  } catch(e) {
    console.error(e);
  }
}
findBounds();
