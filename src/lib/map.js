// simple bold color scheme:
// water: #1065f5
// forest: #14941c
// mountain: #a6e6df
// plains: #acf245
// farm: #f2ce45
// swamp: #775c4c

const types = {
  water: {
    id: 'water',
    name: 'Water',
    color: '#1065f5',
  },
  forest: {
    id: 'forest',
    name: 'Forest',
    color: '#14941c',
  },
  mountain: {
    id: 'mountain',
    name: 'Mountain',
    color: '#a6e6df',
  },
  plains: {
    id: 'plains',
    name: 'Hill',
    color: '#acf245',
  },
  farm: {
    id: 'farm',
    name: 'Farm',
    color: '#f2ce45',
  },
  swamp: {
    id: 'swamp',
    name: 'Swamp',
    color: '#775c4c',
  },
}

// tile:
// id: number
// type: type object
// adjacent: array of tile ids
// color: hex string
// lost?: boolean for lost tribe
// mine?: boolean
// magic?: boolean
// underworld?: boolean

const tiles = [{
  id: 1,
  type: types.water,
  adjacent: [2, 3, 4],
  color: '#fd0886',
}, {
  id: 2,
  type: types.forest,
  adjacent: [1, 3, 5, 6],
  color: '#f5004e',
  mine: true,
}, {
  id: 3,
  type: types.farm,
  adjacent: [1, 2, 4, 6],
  color: '#ff1a34',
  lost: true,
  magic: true,
}, {
  id: 4,
  type: types.mountain,
  adjacent: [1, 3, 6, 7, 8],
  color: '#eb1400',
  mine: true,
  underworld: true,
}, {
  id: 5,
  type: types.mountain,
  adjacent: [2, 6, 9, 10],
  color: '#e64100',
}, {
  id: 6,
  type: types.swamp,
  adjacent: [2, 3, 4, 5, 7, 10],
  color: '#ff881a',
}, {
  id: 7,
  type: types.swamp,
  adjacent: [4, 6, 8, 10, 11, 12],
  color: '#faab00',
  lost: true,
}, {
  id: 8,
  type: types.farm,
  adjacent: [4, 7, 12, 13, 14],
  color: '#ebcf00',
  magic: true,
}, {
  id: 9,
  type: types.farm,
  adjacent: [5, 10, 15, 16],
  color: '#d2e600',
}, {
  id: 10,
  type: types.plains,
  adjacent: [5, 6, 7, 9, 11, 16],
  color: '#adef06',
  lost: true,
  magic: true,
}, {
  id: 11,
  type: types.water,
  adjacent: [7, 10, 12, 16, 17, 18, 19],
  color: '#90ff1a',
}, {
  id: 12,
  type: types.forest,
  adjacent: [7, 8, 11, 13, 19, 20],
  color: '#62ff1a',
  lost: true,
  underworld: true,
}, {
  id: 13,
  type: types.mountain,
  adjacent: [8, 12, 14, 20],
  color: '#1be600',
}, {
  id: 14,
  type: types.plains,
  adjacent: [8, 13],
  color: '#06fe1b',
}, {
  id: 15,
  type: types.swamp,
  adjacent: [9, 16, 21, 22],
  color: '#00eb42',
  underworld: true,
}, {
  id: 16,
  type: types.mountain,
  adjacent: [9, 10, 11, 15, 17, 22],
  color: '#00fa76',
  mine: true,
}, {
  id: 17,
  type: types.mountain,
  adjacent: [11, 16, 18, 22, 23, 24],
  color: '#10feb3',
  underworld: true,
}, {
  id: 18,
  type: types.swamp,
  adjacent: [11, 17, 19, 24, 25, 26],
  color: '#0bfee2',
  lost: true,
  magic: true,
}, {
  id: 19,
  type: types.plains,
  adjacent: [11, 12, 18, 20, 26],
  color: '#00eaff',
}, {
  id: 20,
  type: types.mountain,
  adjacent: [12, 13, 19, 26],
  color: '#04aef1',
}, {
  id: 21,
  type: types.forest,
  adjacent: [15, 22, 27],
  color: '#0081fa',
  lost: true,
}, {
  id: 22,
  type: types.farm,
  adjacent: [15, 16, 17, 21, 23, 27],
  color: '#004aeb',
  lost: true,
}, {
  id: 23,
  type: types.plains,
  adjacent: [17, 22, 24, 27, 28, 29],
  color: '#0f2bff',
  magic: true,
}, {
  id: 24,
  type: types.farm,
  adjacent: [17, 18, 23, 25, 29],
  color: '#1602ed',
  lost: true,
}, {
  id: 25,
  type: types.forest,
  adjacent: [18, 24, 26, 29, 30],
  color: '#4505e6',
  lost: true,
  mine: true,
}, {
  id: 26,
  type: types.forest,
  adjacent: [18, 19, 20, 25],
  color: '#7602f2',
}, {
  id: 27,
  type: types.swamp,
  adjacent: [21, 22, 23, 28],
  color: '#b10aff',
  mine: true,
}, {
  id: 28,
  type: types.mountain,
  adjacent: [23, 27, 29, 30],
  color: '#dd00fa',
}, {
  id: 29,
  type: types.plains,
  adjacent: [23, 24, 25, 28, 30],
  color: '#ff14eb',
  lost: true,
  underworld: true,
}, {
  id: 30,
  type: types.water,
  adjacent: [25, 28, 29],
  color: '#ff05b8',
}]

const outer = new Set([1, 2, 3, 4, 5, 8, 9, 13, 14, 15, 20, 21, 25, 26, 27, 28, 29, 30])
const mine = new Set(tiles.filter((tile) => tile.mine).map((tile) => tile.id))
const magic = new Set(tiles.filter((tile) => tile.magic).map((tile) => tile.id))
const underworld = new Set(tiles.filter((tile) => tile.underworld).map((tile) => tile.id))

let map = {
  loaded: false,
  image: null,
  effects: null,
  canvas: null,
  onload: null,
}
;(async () => {
  map.image = await new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.src = './smallworld-rainbow.png'
  })
  map.effects = await new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.src = './smallworld-effects.png'
  })

  map.canvas = document.createElement('canvas')
  map.canvas.width = map.image.width
  map.canvas.height = map.image.height
  const ctx = map.canvas.getContext('2d')
  ctx.drawImage(map.image, 0, 0)

  // for each tile color, replace with the type color
  // and form a canvas layer for each tile
  
  // need to iterate over all pixels of canvas and find their tile
  // some pixels are border (black) and do not belong to any tile

  // we then need to draw the type colors on the canvas for each tile

  const colorToTile = {}
  for (const tile of tiles) {
    colorToTile[tile.color] = tile
    tile.pixels = new Set()
  }

  const imageData = ctx.getImageData(0, 0, map.image.width, map.image.height)
  for (let i = 0; i < imageData.data.length; i += 4) {
    const x = i / 4 % map.image.width
    const y = Math.floor(i / 4 / map.image.width)

    const r = imageData.data[i]
    const g = imageData.data[i + 1]
    const b = imageData.data[i + 2]
    const color = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`
    const tile = colorToTile[color]
    if (tile) {
      tile.pixels.add(`${x},${y}`)
    }
  }
  console.log('imageData', imageData)

  for (const tile of tiles) {
    const layer = document.createElement('canvas')
    layer.width = map.image.width
    layer.height = map.image.height
    tile.layer = layer
    const layerCtx = layer.getContext('2d')
    // layerCtx.fillStyle = tile.type.color
    // vary the color of the pixel slightly to create a grainy texture
    const color = tile.type.color
    const r = parseInt(color.slice(1, 3), 16)
    const g = parseInt(color.slice(3, 5), 16)
    const b = parseInt(color.slice(5, 7), 16)
    const maxVariation = 0 // 10
    for (const pixel of tile.pixels) {
      const [x, y] = pixel.split(',')
      const newR = Math.floor(Math.max(0, Math.min(255, r + Math.random() * maxVariation - maxVariation / 2)))
      const newG = Math.floor(Math.max(0, Math.min(255, g + Math.random() * maxVariation - maxVariation / 2)))
      const newB = Math.floor(Math.max(0, Math.min(255, b + Math.random() * maxVariation - maxVariation / 2)))
      const newColor = `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`
      layerCtx.fillStyle = newColor
      layerCtx.fillRect(x, y, 1, 1)
    }
  }
  for (const tile of tiles) {
    ctx.drawImage(tile.layer, 0, 0)
  }

  // compute centroid of each tile's pixels
  for (const tile of tiles) {
    let x = 0
    let y = 0
    for (const pixel of tile.pixels) {
      const [px, py] = pixel.split(',')
      x += parseInt(px)
      y += parseInt(py)
    }
    tile.centroid = {
      x: x / tile.pixels.size,
      y: y / tile.pixels.size,
    }
  }

  // create outline by drawing each tile pixel as a 3x3 square, then subtracting the exact pixels back out
  // repeat to create a 'valid' (green) and 'invalid' (red) outline
  for (const tile of tiles) {
    const outline = document.createElement('canvas')
    outline.width = map.image.width
    outline.height = map.image.height
    const outlineCtx = outline.getContext('2d')
    outlineCtx.fillStyle = 'black'
    for (const pixel of tile.pixels) {
      const [px, py] = pixel.split(',')
      outlineCtx.fillRect(px - 2, py - 2, 5, 5)
    }
    for (const pixel of tile.pixels) {
      const [px, py] = pixel.split(',')
      outlineCtx.clearRect(px, py, 1, 1)
    }
    tile.outline = outline

    const validOutline = document.createElement('canvas')
    validOutline.width = map.image.width
    validOutline.height = map.image.height
    const validOutlineCtx = validOutline.getContext('2d')
    validOutlineCtx.drawImage(outline, 0, 0)
    validOutlineCtx.fillStyle = '#88aa22'
    for (const pixel of tile.pixels) {
      const [px, py] = pixel.split(',')
      validOutlineCtx.fillRect(px - 1, py - 1, 3, 3)
    }
    for (const pixel of tile.pixels) {
      const [px, py] = pixel.split(',')
      validOutlineCtx.clearRect(px, py, 1, 1)
    }
    tile.valid = validOutline

    const invalidOutline = document.createElement('canvas')
    invalidOutline.width = map.image.width
    invalidOutline.height = map.image.height
    const invalidOutlineCtx = invalidOutline.getContext('2d')
    invalidOutlineCtx.drawImage(outline, 0, 0)
    invalidOutlineCtx.fillStyle = '#aa2222'
    for (const pixel of tile.pixels) {
      const [px, py] = pixel.split(',')
      invalidOutlineCtx.fillRect(px - 1, py - 1, 3, 3)
    }
    for (const pixel of tile.pixels) {
      const [px, py] = pixel.split(',')
      invalidOutlineCtx.clearRect(px, py, 1, 1)
    }
    tile.invalid = invalidOutline
  }

  console.log('tiles', tiles)

  map.loaded = true
  map.onload?.()
})()

export { tiles, outer, mine, magic, underworld, map }