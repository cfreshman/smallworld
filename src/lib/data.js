import { tokenTypes } from './tokens'
import { uuid } from './uuid'
import { outer, tiles as mapTiles, mine, magic, underworld } from './map'

const phases = {
  turnInitialization: -1,
  decideToContinue: 0,
  raceSelection: 1,
  mapInvasion: 2,
  redistributeTokens: 3,
  endTurn: 4,
}

const newGame = (map, tiles, races, powers) => {
  const state = {}

  const raceStack = []
  const tileData = {}
  const players = []

  // randomly pair races and powers
  const raceOrder = races.sort(() => Math.random() - 0.5)
  const powerOrder = powers.sort(() => Math.random() - 0.5)
  for (let i = 0; i < raceOrder.length; i++) {
    const race = raceOrder[i]
    const power = powerOrder[i]
    raceStack.push({
      id: uuid(),
      race,
      power,
      name: power.name + ' ' + race.name,
      coins: 0,
    })
  }

  // initialize tile tokens: mountain tiles on mountain tokens, lost tribe token on each lost tile, nothing else
  for (const tile of tiles) {
    const data = {
      id: tile.id,
      tokens: [],
    }
    if (tile.type.id === 'mountain') {
      data.tokens.push({
        type: tokenTypes.mountain,
        count: 1,
        id: uuid(),
      })
    }
    if (tile.lost) {
      data.tokens.push({
        type: tokenTypes.race,
        count: 1,
        id: uuid(),
      })
    }
    tileData[tile.id] = data
  }

  // initialize players
  // players start with 5 coins and no races, active or in decline
  // when a player has no active race, they will be prompted to select one on their turn
  const numPlayers = 2
  for (let i = 0; i < numPlayers; i++) {
    players.push({
      id: uuid(),
      name: `Player ${i + 1}`,
      races: [],
      score: 5,
    })
  }

  state.raceStack = raceStack
  state.tileData = tileData
  state.players = players
  state.turn = 0
  state.phase = phases.turnInitialization
  state.conquered = 0
  state.entered = false
  state.sorcererConverted = false
  state.fortified = false
  state.dragonAttacked = false

  return state
}

const canPickUpToken = (state, tileId, raceId) => {
  // players are allowed to pick up tokens at the start of their conquest before entering any tiles
  const player = state.players[state.turn % state.players.length]
  if (!player) return false
  
  if (state.entered) return false

  // check if this tile is owned by the player
  const tile = state.tileData[tileId]
  if (!tile) return false
  const token = tile.tokens.find((token) => token.race === raceId)
  if (!token) return false
  return true
}

const doPickUpToken = (state, tileId, raceId) => {
  const player = state.players[state.turn % state.players.length]
  if (!player) return false

  const race = player.races.find((race) => race.id === raceId)
  if (!race) return false

  const tile = state.tileData[tileId]
  if (!tile) return false
  
  const token = tile.tokens.find((token) => token.race === raceId)
  if (!token) return false

  // just verify the player actually wants to pick up the token
  const confirm = window.confirm(`You have ${race.extraTokens} free tokens. Pick up this token?`)
  if (!confirm) return false

  token.count -= 1
  race.extraTokens += 1

  // if that was the last token on the tile, remove the token object from the tile
  if (token.count <= 0) {
    tile.tokens.splice(tile.tokens.indexOf(token), 1)

    // remove fortress & lair & hole & heroic & dragon tokens
    const existingFortress = tile.tokens.find((token) => token.type.id === 'fortress')
    if (existingFortress) {
      tile.tokens.splice(tile.tokens.indexOf(existingFortress), 1)
    }
    const existingLair = tile.tokens.find((token) => token.type.id === 'lair')
    if (existingLair) {
      tile.tokens.splice(tile.tokens.indexOf(existingLair), 1)
    }
    const existingHole = tile.tokens.find((token) => token.type.id === 'hole')
    if (existingHole) {
      tile.tokens.splice(tile.tokens.indexOf(existingHole), 1)
    }
    const existingHeroic = tile.tokens.find((token) => token.type.id === 'heroic')
    if (existingHeroic) {
      tile.tokens.splice(tile.tokens.indexOf(existingHeroic), 1)
    }
    const existingDragon = tile.tokens.find((token) => token.type.id === 'dragon')
    if (existingDragon) {
      tile.tokens.splice(tile.tokens.indexOf(existingDragon), 1)
    }
  }

  return { ...state }
}

const getTokenInvadeCount = (state, tileId, raceId) => {
  // given the current state and a tile, determine the number of tokens required to invade the tile
  // this is 2 + the number of tokens on the tile

  const player = state.players[state.turn % state.players.length]
  if (!player) return 0

  const tileData = state.tileData[tileId]
  if (!tileData) return 0
  const tile = mapTiles.find((tile) => tile.id === tileId)
  if (!tile) return 0

  const race = state.players[state.turn % state.players.length].races.find((race) => race.id === raceId)
  if (!race) return false

  let required = 2 + tileData.tokens.reduce((acc, token) => acc + token.count, 0)

  // if commando, reduce by 1
  if (race.power.id === 'commando') {
    required -= 1
  }

  // if power is mounted and plains or farm, reduce by 1
  if (race.power.id === 'mounted' && (tile.type.id === 'plains' || tile.type.id === 'farm')) {
    required -= 1
  }

  // if power is underworld and underworld tile, reduce by 1
  if (race.power.id === 'underworld' && tile.underworld) {
    required -= 1
  }

  // if race is tritons and adjacent to water, reduce by 1
  if (race.race.id === 'tritons' && tile.adjacent.some((adjacentId) => mapTiles.find((tile) => tile.id === adjacentId)?.type.id === 'water')) {
    required -= 1
  }

  // if protected by dragon/hero/hole, return infinity
  if (tileData.tokens.some((token) => token.type.id === 'bivouacking' || token.type.id === 'hole' || token.type.id === 'heroic' || token.type.id === 'dragon')) {
    return Infinity
  }

  // if race is giants and adjacent to mountain owned by giants, reduce by 1
  const activeGiants = player.races.find((race) => race.race.id === 'giants' && race.active)
  if (activeGiants) {
    // find the tiles the mountain tiles the giant tribe inhabits
    const mountainTiles = tile.adjacent.map((adjacentId) => mapTiles.find((tile) => tile.id === adjacentId && tile.type.id === 'mountain')).filter((tile) => tile)
    const mountainTilesWithGiantTokens = mountainTiles.filter((tile) => state.tileData[tile.id].tokens.some((token) => token.type.id === 'race' && token.race === activeGiants.id))
    if (mountainTilesWithGiantTokens.length > 0) {
      required -= 1
    }
  }

  return Math.max(1, required)
}

const hasEnoughExtraTokens = (state, tileId, raceId) => {
  const race = state.players[state.turn % state.players.length].races.find((race) => race.id === raceId)
  if (!race) return false
  return getTokenInvadeCount(state, tileId, raceId) <= race.extraTokens
}

const getAllRaceTileIds = (state, raceId) => {
  const tileIds = []
  for (const data of Object.values(state.tileData)) {
    for (const token of data.tokens) {
      if (token.race === raceId) {
        tileIds.push(data.id)
      }
    }
  }
  return tileIds
}

const getIsAdjacentToRace = (state, raceId, tileId) => {
  const race = state.players[state.turn % state.players.length].races.find((race) => race.id === raceId)
  if (!race) return false

  // short-circuit if flying (can always invade any tile)
  if (race.power.id === 'flying') {
    return true
  }

  const tileIds = getAllRaceTileIds(state, raceId)

  // then, check if the tile is adjacent to any of the tiles the race's tokens are currently occupying (but not a tile itself)
  for (const otherTileId of tileIds) {
    if (mapTiles.find((tile) => tile.id === otherTileId)?.adjacent.includes(tileId)) {
      return true
    }
  }

  // also, if this tribe is underworld, allow adjacency to other underworld tiles
  if (race.power.id === 'underworld' && underworld.has(tileId)) {
    console.log('underworld?', tileIds, underworld)
    return tileIds.some((ownedTileId) => underworld.has(ownedTileId))
  }

  return false
}

const canInvade = (state, tileId, raceId, { ignoreCost=false }={}) => {
  // given the current state and a tile, determine if the player can invade the tile
  const tile = mapTiles.find((tile) => tile.id === tileId)
  if (!tile) return false
  const tileData = state.tileData[tileId]
  if (!tileData) return false

  // short-circuit if the tile is already occupied by the race
  for (const token of tileData.tokens) {
    if (token.race === raceId) {
      return false
    }
  }

  const player = state.players[state.turn % state.players.length]
  if (!player) return false

  const race = player.races.find((race) => race.id === raceId)
  if (!race) return false

  // short-circuit if water tile and not seafaring race
  if (tile.type.id === 'water' && !race.seafaring) {
    return false
  }

  // short-circuit for various invincible tokens
  if (tileData.tokens.some((token) => token.type.id === 'hole' || token.type.id === 'heroic' || token.type.id === 'dragon')) {
    return false
  }

  // short-circuit if selected tile has a diplomat which selected the active player as their ally this turn
  const tribe = tileData.tokens.find((token) => token.type.id === 'race')
  const diplomacyPlayer = state.players.find((otherPlayer) => otherPlayer.diplomacy === player.id)
  if (tribe && diplomacyPlayer && diplomacyPlayer.races.some((otherTribe) => otherTribe.id === tribe.race && otherTribe.active)) {
    return false
  }

  // short-circuit if the player does not have enough extra tiles to invade the tile
  if (!hasEnoughExtraTokens(state, tileId, raceId) && !ignoreCost) return false

  // short-circuit if flying (can always invade any tile)
  if (race.power.id === 'flying') {
    return true
  }

  // check if the tile is adjacent to any of the player's active races OR if no tiles have been invaded yet, along the outside

  // first, collect all the tiles the race's tokens are current occupying
  const tileIds = getAllRaceTileIds(state, raceId)

  // console.log('tiles', tileIds)

  // short-circuit if no tiles have been invaded yet
  if (tileIds.length === 0) {
    // halfings can invade any tile on start, not just outside
    if (race.race.id === 'halfings') {
      return true
    }
    return outer.has(tileId)
  }

  // then, check if the tile is adjacent to any of the tiles the race's tokens are currently occupying (but not a tile itself)
  for (const otherTileId of tileIds) {
    if (mapTiles.find((tile) => tile.id === otherTileId)?.adjacent.includes(tileId)) {
      return true
    }
  }

  // also, if this tribe is underworld, allow adjacency to other underworld tiles
  if (race.power.id === 'underworld' && underworld.has(tileId)) {
    console.log('underworld?', tileIds, underworld)
    return tileIds.some((ownedTileId) => underworld.has(ownedTileId))
  }

  return false
}

const doInvade = (state, tileId, raceId, { doSorcererConversion=false, doDragonAttack=false }={}) => {
  // invade the tile:
  // remove the existing race tokens from the tile. subract one from the count and return the rest to the owner's extra tiles
  // place the new race tokens on the tile, the count that was determined by the existing tokens on the tile
  // remove the used tokens from the player's extra tiles

  const player = state.players[state.turn % state.players.length]
  const race = player.races.find((race) => race.id === raceId)
  if (!race) return false

  const tileData = state.tileData[tileId]
  if (!tileData) return false
  const existingTribeTokens = tileData.tokens.find((token) => token.type.id === 'race')

  let tokenInvadeCount, convert = false, dragon = false

  // special case: sorcerer conversion
  // once per turn, a sorcerer can convert a singular token on an opponent's tile
  if (race.race.id === 'sorcerers' && !state.sorcererConverted) {
    const existingProtectionTokens = tileData.tokens.find((token) => token.type.id === 'bivouacking' || token.type.id === 'hole' || token.type.id === 'heroic' || token.type.id === 'dragon')
    
    const isExistingTribeActive = existingTribeTokens && state.players.flatMap((player) => player.races).find((race) => race.id === existingTribeTokens.race)?.active
    
    const sorcererTribeId = state.players.flatMap((player) => player.races).find((race) => race.race.id === 'sorcerers')?.id
    const anySorcerersOnMap = Object.values(state.tileData).flatMap((tileData) => tileData.tokens.filter((token) => token.race === sorcererTribeId)).length > 0
    
    if (existingTribeTokens && isExistingTribeActive && existingTribeTokens.count === 1 && !existingProtectionTokens && anySorcerersOnMap) {
      convert = doSorcererConversion ? true : confirm('Use your Sorcerer ability to convert this token?')
      if (convert) {
        state.sorcererConverted = true

        // remove other tokens from the tile too
        const existingFortress = tileData.tokens.find((token) => token.type.id === 'fortress')
        if (existingFortress) {
          tileData.tokens.splice(tileData.tokens.indexOf(existingFortress), 1)
        }
        const existingLair = tileData.tokens.find((token) => token.type.id === 'lair')
        if (existingLair) {
          tileData.tokens.splice(tileData.tokens.indexOf(existingLair), 1)
        }

        race.extraTokens += 1
        tokenInvadeCount = 1
        state.sorcererConverted = true
      }
    } else if (doSorcererConversion) {
      return false
    }
  }
  if (race.power.id === 'dragonmaster' && doDragonAttack) {
    // special case: once per turn, a dragon can conquer any non-special tile
    const existingProtectionTokens = tileData.tokens.find((token) => token.type.id === 'bivouacking' || token.type.id === 'hole' || token.type.id === 'heroic' || token.type.id === 'dragon')

    if (!existingProtectionTokens) {
      dragon = true
      state.dragonAttacked = true

      // remove existing dragon token from map
      const currenTileDataWithDragon = Object.values(state.tileData).find((tileData) => tileData.tokens.some((token) => token.type.id === 'dragon'))
      if (currenTileDataWithDragon) {
        const existingDragon = currenTileDataWithDragon.tokens.find((token) => token.type.id === 'dragon')
        currenTileDataWithDragon.tokens.splice(currenTileDataWithDragon.tokens.indexOf(existingDragon), 1)
      }

      // add new dragon token to the tile
      tileData.tokens.push({
        type: tokenTypes.dragon,
        count: 1,
        id: uuid(),
      })

      tokenInvadeCount = 1
    }
  }
  if (!convert && !dragon) {
    let beserkCount = 0
    if (race.power.id === 'beserk') {
      beserkCount = [0, 0, 0, 1, 2, 3][Math.floor(Math.random() * 6)]
      alert(`You rolled ${beserkCount} extra tokens for beserk`)
    }
    tokenInvadeCount = Math.min(race.extraTokens, Math.max(1, getTokenInvadeCount(state, tileId, raceId) - beserkCount))
  }

  // for diplomat, track which players were attacked this turn
  state.diplomatAttacked = state.diplomatAttacked || {}

  // remove the existing race tokens from the tile
  if (existingTribeTokens) {
    tileData.tokens.splice(tileData.tokens.indexOf(existingTribeTokens), 1)
    const otherPlayer = state.players.find((player) => player.races.some((race) => race.id === existingTribeTokens.race))
    if (otherPlayer) {
      let subtractCount = 1
      const otherTribe = otherPlayer.races.find((tribe) => tribe.id === existingTribeTokens.race)
      if (otherTribe) {
        // only prevent subtraction if the other race is elves
        if (otherTribe.race.id === 'elves') {
          subtractCount = 0
        }
        otherTribe.extraTokens += existingTribeTokens.count - subtractCount

        // for diplomat, track which players were attacked this turn
        // only count attacks on active tribes
        if (otherTribe.active) {
          state.diplomatAttacked[otherPlayer.id] = true
        }
      }
    }
  }

  // remove existing fortress, lair, and bivouacking tokens
  const existingFortress = tileData.tokens.find((token) => token.type.id === 'fortress')
  if (existingFortress) {
    tileData.tokens.splice(tileData.tokens.indexOf(existingFortress), 1)
  }
  const existingLair = tileData.tokens.find((token) => token.type.id === 'lair')
  if (existingLair) {
    tileData.tokens.splice(tileData.tokens.indexOf(existingLair), 1)
  }
  const existingBivouacking = tileData.tokens.find((token) => token.type.id === 'bivouacking')
  if (existingBivouacking) {
    tileData.tokens.splice(tileData.tokens.indexOf(existingBivouacking), 1)
  }

  // add the new race tokens to the tile
  tileData.tokens.push({
    type: tokenTypes.race,
    count: tokenInvadeCount,
    id: uuid(),
    race: raceId,
  })

  // for trolls, add a lair token to the tile
  if (race.race.id === 'trolls') {
    tileData.tokens.push({
      type: tokenTypes.lair,
      count: 1,
      id: uuid(),
    })
  }

  // for halfings, add their two holes
  if (race.holes > 0) {
    tileData.tokens.push({
      type: tokenTypes.hole,
      count: 1,
      id: uuid(),
    })
    race.holes -= 1
  }

  console.log('tile tokens', tileData.tokens)

  // remove the used tokens from the player's extra tokens
  race.extraTokens -= tokenInvadeCount

  // mark additional conquered tile for this turn if there were any race tokens on the tile
  if (existingTribeTokens) state.conquered += 1
  // mark all entered tiles as well (for picking up tokens)
  state.entered = true

  return { ...state }
}

const doAddToken = (state, tileId) => {
  // in distribution phase, while player has extra tokens, clicking a tile you own will add a token to that tile
  const player = state.players[state.turn % state.players.length]
  if (!player) return false

  const tileData = state.tileData[tileId]
  if (!tileData) return false

  const activeTribe = player.races.find((race) => race.active)
  if (!activeTribe) return false

  const existingTribeTokensOnTile = tileData.tokens.find((token) => token.race === activeTribe.id)
  if (existingTribeTokensOnTile) {
    existingTribeTokensOnTile.count += 1
    activeTribe.extraTokens -= 1
  }

  return { ...state }
}

const doRemoveToken = (state, tileId, raceId) => {

  // in distribution phase, while player has extra tokens, clicking a tile you own will add a token to that tile
  const player = state.players[state.turn % state.players.length]
  if (!player) return false

  const tileData = state.tileData[tileId]
  if (!tileData) return false

  const activeTribe = player.races.find((race) => race.active)
  if (!activeTribe) return false

  const existingTribeTokensOnTile = tileData.tokens.find((token) => token.race === activeTribe.id)
  if (existingTribeTokensOnTile) {
    existingTribeTokensOnTile.count -= 1
    activeTribe.extraTokens += 1

    // if that was the last token on the tile, remove the token object from the tile
    if (existingTribeTokensOnTile.count <= 0) {
      tileData.tokens.splice(tileData.tokens.indexOf(existingTribeTokensOnTile), 1)

      // remove fortress & lair & hole & heroic & dragon tokens
      const existingFortress = tileData.tokens.find((token) => token.type.id === 'fortress')
      if (existingFortress) {
        tileData.tokens.splice(tileData.tokens.indexOf(existingFortress), 1)
      }
      const existingLair = tileData.tokens.find((token) => token.type.id === 'lair')
      if (existingLair) {
        tileData.tokens.splice(tileData.tokens.indexOf(existingLair), 1)
      }
      const existingHole = tileData.tokens.find((token) => token.type.id === 'hole')
      if (existingHole) {
        tileData.tokens.splice(tileData.tokens.indexOf(existingHole), 1)
      }
      const existingHeroic = tileData.tokens.find((token) => token.type.id === 'heroic')
      if (existingHeroic) {
        tileData.tokens.splice(tileData.tokens.indexOf(existingHeroic), 1)
      }
      const existingDragon = tileData.tokens.find((token) => token.type.id === 'dragon')
      if (existingDragon) {
        tileData.tokens.splice(tileData.tokens.indexOf(existingDragon), 1)
      }
    }
  }

  return { ...state }
}

const doMoveToken = (state, fromTileId, newTileId) => {
  const fromTile = state.tileData[fromTileId]
  if (!fromTile) return false

  const newTile = state.tileData[newTileId]
  if (!newTile) return false

  const token = fromTile.tokens.find((token) => token.type.id === 'race')
  if (!token) return false

  // remove one token count from the from tile, and add it to the new tile
  fromTile.tokens.find((token) => token.type.id === 'race').count -= 1
  newTile.tokens.find((token) => token.type.id === 'race').count += 1

  return { ...state }
}

const getTurnScore = (state) => {
  // add up the number of tiles the player occupies
  const player = state.players[state.turn % state.players.length]
  if (!player) return false

  // score each player tribe individually
  let score = 0
  for (const tribe of player.races) {
    // score each tile the tribe occupies individually, accounting for bonuses
    for (const tileData of Object.values(state.tileData)) {
      const tile = mapTiles.find((tile) => tile.id === tileData.id)
      if (tileData.tokens.some((token) => token.race === tribe.id)) {
        score += 1
        console.log('base score', score, tile.id)
        if (tribe.race.id === 'dwarves' && tile.mine) {
          score += 1
          console.log('mine score', score, tile.id)
        }
        if (tribe.active) {
          if (tribe.race.id === 'humans' && tile.type.id === 'farm') {
            score += 1
            console.log('farm score', score, tile.id)
          }
          if (tribe.race.id === 'wizards' && tile.magic) {
            score += 1
            console.log('magic score', score, tile.id)
          }
          if (tribe.power.id === 'forest' && tile.type.id === 'forest') {
            score += 1
            console.log('forest score', score, tile.id)
          }
          const fortresses = tileData.tokens.find((token) => token.type.id === 'fortress')
          if (fortresses) {
            score += fortresses.count
            console.log('fortress score', score, tile.id)
          }
          if (tribe.power.id === 'hill' && tile.type.id === 'plains') {
            score += 1
            console.log('hill score', score, tile.id)
          }
          if (tribe.power.id === 'merchant') {
            score += 1
            console.log('merchant score', score, tile.id)
          }
          if (tribe.power.id === 'swamp' && tile.type.id === 'swamp') {
            score += 1
            console.log('swamp score', score, tile.id)
          }
        }
      }
    }
    if (tribe.race.id === 'orcs') {
      score += state.conquered
      console.log('conquered score', score, state.conquered)
    }
    if (tribe.power.id === 'pillaging') {
      score += state.conquered
      console.log('pillaging score', score, state.conquered)
    }
    if (tribe.wealthy) {
      score += 7
      tribe.wealthy = false
      console.log('wealthy score', score)
    }
    if (tribe.active) {
      if (tribe.power.id === 'alchemist') {
        score += 2
        console.log('alchemist score', score)
      }
    }
  }

  return score
}

export {
  phases,
  newGame,
  canPickUpToken,
  doPickUpToken,
  canInvade,
  doInvade,
  getTokenInvadeCount,
  hasEnoughExtraTokens,
  doAddToken,
  doRemoveToken,
  doMoveToken,
  getTurnScore,
  getIsAdjacentToRace,
}