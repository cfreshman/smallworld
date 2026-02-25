import { useState, useRef, useEffect, useMemo } from 'react'
import { races, powers, noPower } from './lib/races'
import { tiles, map } from './lib/map'
import { newGame, phases, canInvade, doInvade, getTokenInvadeCount, hasEnoughExtraTokens, doAddToken, doRemoveToken, doMoveToken, getTurnScore, canPickUpToken, doPickUpToken, getIsAdjacentToRace } from './lib/data'
import { tokenTypes } from './lib/tokens'
import { uuid } from './lib/uuid'

const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)

const REDISTRIBUTION_MODES = {
  none: 0,
  up: 1,
  down: 2,
}

const Tray = ({ state, overTile, isGameOver, hasNegativeExtraTokens,
  canSorcererConvert, selectingSorcererTarget,
  canDistributeEncampments, encampmentsToDistribute,
  canFortify, selectingFortifyTarget,
  canDistributeHeroes, heroesToDistribute,
  canDragonAttack, selectingDragonAttackTarget,
  isActuallyInactiveGhouls,
  redistributionMode,
  outer }) => {

  if (!state.raceStack) return null

  const [selectedTribe, setSelectedTribe] = useState(null)

  const player = state.players[state.turn % state.players.length]
  const hasActiveRaces = player.races.some((race) => race.active)
  const hasNoActiveRaces = player.races.every((race) => !race.active)

  const activeRace = player.races.find((race) => race.active)
  const activeTribeName = activeRace ? activeRace.power.name + ' ' + activeRace.race.name : null
  const extraTokens = activeRace ? activeRace.extraTokens : 0
  const tokenInvadeCount = overTile && activeRace ? getTokenInvadeCount(state, overTile.id, activeRace.id) : 0
  const hasEnoughExtraTokens = activeRace ? tokenInvadeCount >= extraTokens : false

  const isDecideToContinuePhase = state.phase === phases.decideToContinue
  const isRaceSelectionPhase = state.phase === phases.raceSelection
  const isInvadePhase = state.phase === phases.mapInvasion
  const isRedistributeTokensPhase = state.phase === phases.redistributeTokens

  const raceIdToComboName = state.players.flatMap((player) => player.races).reduce((acc, race) => {
    acc[race.id] = race.power.name + ' ' + race.race.name
    return acc
  }, {})

  const modifiers = ['mine', 'magic', 'underworld'].filter((modifier) => overTile?.[modifier]).join(' & ')

  const showContentButtons = state.phase === phases.decideToContinue || state.phase === phases.mapInvasion || state.phase === phases.redistributeTokens

  const isDiplomatTribe = activeRace?.power.id === 'diplomat'
  const diplomacyOptions = useMemo(() => {
    const result = state.players.filter((other) => other.id !== player.id && !state.diplomatAttacked?.[other.id]).map((player) => ({
      id: player.id,
      name: player.name,
    }))
    console.log('diplomacyOptions', result)
    return result
  }, [state])
  const showDiplomacyOptions = isDiplomatTribe && state.phase === phases.redistributeTokens

  const hideFreeTokenCountAtEndOfRedistributeTokens = state.phase === phases.redistributeTokens && activeRace?.extraTokens === 0

  const canRollToInvadeOverTile = useMemo(() => {
    if (!overTile) return false
    if (!isInvadePhase) return false
    return canInvade(state, overTile.id, activeRace.id, { ignoreCost: true })
  }, [state, overTile, isInvadePhase, extraTokens, tokenInvadeCount])

  const isInfiniteInvadeCount = tokenInvadeCount === Infinity

  const showMobileControls = isMobile && isRedistributeTokensPhase && !hasNegativeExtraTokens

  const selectedTribeIndex = state.raceStack.findIndex((race) => race.id === selectedTribe)

  return <div id="info-tray">
    {isGameOver ? null : hasNoActiveRaces ? (
      isRaceSelectionPhase ? <div id="race-selection">
        {state.raceStack.slice(0, 6).map((race, i) => {
          const netCoins = race.coins - i
          return selectedTribe === race.id ? (
            <div className="race-selection-detail">
              <div className="race-selection-detail-header" onClick={() => setSelectedTribe(null)}>
                {race.power.tokens + race.race.tokens} {race.power.name} {race.race.name} {race.coins > 0  ? `(${race.coins} coin${race.coins === 1 ? '' : 's'})` : ''}
              </div>
              <div className="race-selection-detail-controls">
                <button onClick={() => {
                  outer.selectRace(race)
                  setSelectedTribe(null)
                }}>Confirm! ({netCoins > 0 ? 'pays' : 'costs'} {Math.abs(netCoins)} coin{Math.abs(netCoins) === 1 ? '' : 's'})</button>
              </div>
              <div className="race-selection-detail-content">
                <div className="race-selection-detail-content-item">
                  {race.power.name} ({race.power.tokens}): {race.power.text}
                </div>
                <div className="race-selection-detail-content-item">
                  {race.race.name} ({race.race.tokens}): {race.race.text}
                </div>
              </div>
            </div>
          ) : (
            <div key={race.power.id + race.race.id} className="race-selection-item" onClick={() => setSelectedTribe(race.id)}>
              {selectedTribeIndex > i ? '(Pay coin) ' : ''}{race.power.tokens + race.race.tokens} {race.power.name} {race.race.name} {race.coins > 0  ? `(${race.coins} coin${race.coins === 1 ? '' : 's'})` : ''}
            </div>
          )
        }) ?? null}
      </div> : null
    ) : selectingSorcererTarget ? (
      <div id="info-tray-content">
        <div>{activeTribeName}</div>
        <div>Select a target token to convert</div>
      </div>
    ) : hasNegativeExtraTokens ? (
      <div id="info-tray-content">
        <div>{activeTribeName}</div>
        <div>You must remove {-activeRace.extraTokens} token{activeRace.extraTokens === 1 ? '' : 's'} from the board.</div>
      </div>
    ) : hideFreeTokenCountAtEndOfRedistributeTokens ? (
      <div id="info-tray-content">
        <div>{activeTribeName}</div>
        <div>No free tokens. You may redistribute your tokens on the map.</div>
      </div>
    ) : (
      <div id="info-tray-content">
        <div>{activeTribeName}</div>
        <div><span>You have {extraTokens} free token{extraTokens === 1 ? '' : 's'}.</span> {overTile && isInvadePhase && !isInfiniteInvadeCount ? (
          selectingSorcererTarget ? <span>Convert to Sorcerer?</span> : selectingDragonAttackTarget ? <span>Attack with dragon?</span> : <span>You need {tokenInvadeCount} token{tokenInvadeCount === 1 ? '' : 's'} to invade this tile.</span>
         ) : null} {overTile && isInvadePhase && extraTokens < tokenInvadeCount && extraTokens + 3 >= tokenInvadeCount && canRollToInvadeOverTile ? (
          selectingSorcererTarget ? null : selectingDragonAttackTarget ? null : <span>That's {tokenInvadeCount - extraTokens} more token{tokenInvadeCount - extraTokens === 1 ? '' : 's'}. Roll the die?</span>
         ) : null}</div>
        {/* render tokens for the active race similar to map tokens */}
        <div className="tile-data-ui-mockup-row">
          {Array.from({ length: activeRace?.extraTokens ?? 0 }).map((_, i) => (
            <div className="tile-data tile-data-ui-mockup" key={i}>
              <div className="tile-data-square" style={{
                width: 16,
                height: 16,
                color: 'black',
                backgroundColor: 'gold',
                border: 'none',
                boxShadow: '0 0 2px 0 #ffffff inset, 0 0 1px 1px #000000',
              }}/>
            </div>
          ))}
        </div>
      </div>
    )}
    {showDiplomacyOptions && !isGameOver ? <div id="info-tray-content-diplomat">
      <div id="info-tray-content-diplomat-header">Select a player to ally with:</div>
      {diplomacyOptions.length > 0 ? diplomacyOptions.map((other) => (
        <button key={other.id} className={other.id === player.diplomacy ? 'selected' : ''} onClick={() => {
          if (other.id === player.diplomacy) {
            outer.selectDiplomacy(null)
          } else {
            outer.selectDiplomacy(other.id)
          }
        }}>{other.name}</button>
      )) : <div>No diplomacy options</div>}
    </div> : null}
    {showContentButtons && !isGameOver && !hasNegativeExtraTokens ? <div id="info-tray-content-buttons">
      {state.phase === phases.decideToContinue ? <>
        <button onClick={outer.invadeTheMap}>Invade the Map!</button>
        {isActuallyInactiveGhouls
        ? <button onClick={outer.redistributeTokens}>Redistribute Tokens</button>
        : <button onClick={outer.goIntoDecline}>Go Into Decline</button>}
      </> : state.phase === phases.mapInvasion ? <>
        <button onClick={outer.redistributeTokens}>Redistribute Tokens</button>
        {canSorcererConvert ? <button className={selectingSorcererTarget ? 'selected' : ''} onClick={() => outer.setSelectingSorcererTarget(!selectingSorcererTarget)}>Convert Token</button> : null}
        {canDragonAttack ? <button className={selectingDragonAttackTarget ? 'selected' : ''} onClick={() => outer.setSelectingDragonAttackTarget(!selectingDragonAttackTarget)}>Attack with Dragon</button> : null}
      </> : state.phase === phases.redistributeTokens ? <>
        <button onClick={outer.endTurn}>{isActuallyInactiveGhouls ? 'Next Tribe' : 'End Turn'}</button>
        {encampmentsToDistribute ? <button>Distributing {encampmentsToDistribute} More Encampments</button> : canDistributeEncampments ? <button onClick={() => outer.distributeEncampments()}>Distribute 5 Encampments</button> : null}
        {heroesToDistribute ? <button>Distributing {heroesToDistribute} More Heroes</button> : canDistributeHeroes ? <button onClick={() => outer.distributeHeroes()}>Distribute 2 Heroes</button> : null}
        {canFortify ? <button className={selectingFortifyTarget ? 'selected' : ''} onClick={() => outer.setSelectingFortifyTarget(!selectingFortifyTarget)}>Add 1 Fortress</button> : null}
      </> : null}
    </div> : null}
    {showMobileControls ? <>
      <div id="mobile-controls">
        <button onClick={() => {
          let nextRedistributionMode
          switch (redistributionMode) {
            case REDISTRIBUTION_MODES.none:
              nextRedistributionMode = REDISTRIBUTION_MODES.up
              break
            case REDISTRIBUTION_MODES.up:
              nextRedistributionMode = REDISTRIBUTION_MODES.none // switch back to inspect since it covers putting tokens down as well
              break
            case REDISTRIBUTION_MODES.down:
              nextRedistributionMode = REDISTRIBUTION_MODES.none
              break
          }
          outer.setRedistributionMode(nextRedistributionMode)
        }}>{{
          [REDISTRIBUTION_MODES.none]: 'Inspect Mode',
          [REDISTRIBUTION_MODES.up]: 'Pick Up Mode',
          [REDISTRIBUTION_MODES.down]: 'Put Down Mode',
        }[redistributionMode]}</button>
      </div>
    </> : null}
    {overTile ? (
      <div id="selected-tile-info">
        <div id="selected-tile-info-header">
          {overTile.type.name} {modifiers ? `(${modifiers})` : ''}
        </div>
        <div id="selected-tile-info-content">
          {state.tileData[overTile.id].tokens.sort((a, b) => tokenTypes[b.type.id].order - tokenTypes[a.type.id].order).map((token) => (
            <div key={token.id}>{token.count} {raceIdToComboName[token.race] ?? (token.type.id === 'race' ? 'Lost Tribe' : tokenTypes[token.type.id].name)}</div>
          ))}
        </div>
      </div>
    ) : null}
  </div>
}

function App() {
  const [view, setView] = useState('map')
  const canvasRef = useRef(null)
  const [overTile, setOverTile] = useState(null)
  const [scale, setScale] = useState(1)
  const [state, setState] = useState(undefined)
  const [overState, setOverState] = useState('outline')

  useEffect(() => {
    const controls = {
      save: () => {
        localStorage.setItem('smallworld-control-save', JSON.stringify(state))
      },
      load: () => {
        const savedState = localStorage.getItem('smallworld-control-save')
        if (savedState) {
          setState(JSON.parse(savedState))
        }
      }
    }
    window.controls = controls
  }, [state])

  const isGameOver = useMemo(() => {
    if (!state) return false

    // game ends at round 11
    return state.turn / state.players.length >= 10
  }, [state])

  const isDecideToContinuePhase = state?.phase === phases.decideToContinue
  const isRaceSelectionPhase = state?.phase === phases.raceSelection
  const isMapInvasionPhase = state?.phase === phases.mapInvasion
  const isRedistributeTokensPhase = state?.phase === phases.redistributeTokens

  const currentPlayer = isGameOver ? undefined : state?.players[state?.turn % state?.players.length]
  const activeRace = currentPlayer?.races?.find((race) => race.active)

  const [movingTokenTile, setMovingTokenTile] = useState(undefined)
  const [selectedPlayerForDetail, setSelectedPlayerForDetail] = useState(null)

  const hasNegativeExtraTokens = activeRace?.extraTokens < 0

  const isSorcererTribe = activeRace?.race.id === 'sorcerers'
  const canSorcererConvert = isSorcererTribe && !state.sorcererConverted
  const [selectingSorcererTarget, setSelectingSorcererTarget] = useState(false)

  const canDistributeEncampments = activeRace?.power.id === 'bivouacking'
  const [encampmentsToDistribute, setEncampmentsToDistribute] = useState(0)

  const canFortify = useMemo(() => {
    if (!activeRace) return false
    if (activeRace.power.id !== 'fortified') return false

    // can only add fortification if less than 6 fortification tokens are on the map
    const fortificationTokens = Object.values(state.tileData).flatMap((tileData) => tileData.tokens.filter((token) => token.type.id === 'fortress'))
    const fortificationTokenCount = fortificationTokens.reduce((acc, token) => acc + token.count, 0)
    if (fortificationTokenCount >= 6) return false

    // and can only fortify once per turn
    if (state.fortified) return false
    
    return true
  }, [state])
  const [selectingFortifyTarget, setSelectingFortifyTarget] = useState(false)

  const canDistributeHeroes = activeRace?.power.id === 'heroic'
  const [heroesToDistribute, setHeroesToDistribute] = useState(0)

  const canDragonAttack = activeRace?.power.id === 'dragonmaster' && !state.dragonAttacked && activeRace?.extraTokens > 0
  const [selectingDragonAttackTarget, setSelectingDragonAttackTarget] = useState(false)

  const refUsingDownAsOver = useRef(false)

  const isActuallyInactiveGhouls = useMemo(() => {
    if (!state) return false
    console.log('state.ghoulState', state.ghoulState)
    if (state.ghoulState && activeRace && activeRace.race.id === 'ghouls') {
      return true
    }
    return false
  }, [state, activeRace])

  const [redistributionMode, setRedistributionMode] = useState(REDISTRIBUTION_MODES.none)

  const handle = {
    renderMap: () => {
      console.log('renderMap', canvasRef.current, map.canvas)
      if (canvasRef.current && map.canvas) {
        const ctx = canvasRef.current.getContext('2d')
        canvasRef.current.width = map.canvas.width
        canvasRef.current.height = map.canvas.height
        ctx.drawImage(map.canvas, 0, 0)

        const rect = canvasRef.current.getBoundingClientRect()
        setScale(rect.width / map.canvas.width)
      }
    },
    overCanvas: (e) => {
      if (refUsingDownAsOver.current) return

      const rect = e.target.getBoundingClientRect()
      const x = Math.floor((e.clientX - rect.left) / scale)
      const y = Math.floor((e.clientY - rect.top) / scale)
      const tile = tiles.find((t) => t.pixels.has(`${x},${y}`))

      if (tile) {
        setOverTile(tile)
        const overTileData = state.tileData[tile.id]
        const isOwnedTile = activeRace && overTileData.tokens.some((token) => token.race === activeRace.id)

        if (isMapInvasionPhase) {
          // console.log('activeRace', tile.id, activeRace.race.id, activeRace.power.id)
          if (activeRace) {
            if (selectingSorcererTarget) {
              // valid sorcerer targets are lone opponent tokens without a protection token adjacent to one of the active race's tokens
              let result = 'invalid'
              const loneOpponentToken = overTileData.tokens.find((token) => token.race !== activeRace.id && token.count === 1 && token.type.id === 'race')
              if (loneOpponentToken) {
                const loneOpponentTribe = state.players.flatMap((player) => player.races).find((race) => race.id === loneOpponentToken.race)
                if (loneOpponentTribe?.active) {
                  const isProtected = state.tileData[tile.id].tokens.some((token) => token.type.id === 'bivouacking' || token.type.id === 'hole' || token.type.id === 'heroic' || token.type.id === 'dragon')
                  if (!isProtected) {
                    // final check: is the active race's token adjacent to the lone opponent token?
                    if (getIsAdjacentToRace(state, activeRace.id, tile.id)) {
                      result = 'valid'
                    }
                  }
                }
              }
              setOverState(result)
            } else if (selectingDragonAttackTarget) {
              // valid dragon attack targets are 'canInvade' ignoring cost
              if (canInvade(state, tile.id, activeRace.id, { ignoreCost: true })) {
                setOverState('valid')
              } else {
                setOverState('invalid')
              }
            } else if (isOwnedTile) {
              // setOverState('outline')
              // if can pick up token, show green to signify possible action
              if (canPickUpToken(state, tile.id, activeRace.id)) {
                setOverState('valid')
              } else {
                setOverState('outline')
              }
            } else if (canInvade(state, tile.id, activeRace.id)) {
              setOverState('valid')
            } else {
              setOverState('invalid')
            }
          } else {
            setOverState('invalid')
          }
        } else if (isRedistributeTokensPhase) {
          // first first, distribute encampments if any
          if (encampmentsToDistribute > 0) {
            // valid encampment tiles are any tiles you own with the active race's token
            if (isOwnedTile) {
              setOverState('valid')
            } else {
              setOverState('invalid')
            }
          }
          // also first first, distribute heroes if any
          else if (heroesToDistribute > 0) {
            // valid heroic tiles are any tiles you own with the active race's token, without an existing hero token
            if (isOwnedTile) {
              const heroic = overTileData.tokens.find((token) => token.type.id === 'heroic')
              if (!heroic) {
                setOverState('valid')
              } else {
                setOverState('invalid')
              }
            } else {
              setOverState('invalid')
            }
          }
          // also first first, fortify if active
          else if (selectingFortifyTarget) {
            if (isOwnedTile) {
              // valid fortify tiles are any tiles you own with the active race's token, without an existing fortress token
              const fortress = overTileData.tokens.find((token) => token.type.id === 'fortress')
              if (!fortress) {
                setOverState('valid')
              } else {
                setOverState('invalid')
              }
            } else {
              setOverState('invalid')
            }
          }
          // first, check if player has extra tokens
          else if (activeRace.extraTokens !== 0) {
            // valid moves are any tiles you own with active race
            if (isOwnedTile) {
              setOverState('valid')
            } else {
              setOverState('invalid')
            }
          } else {
            if (movingTokenTile) {
              // valid moves are other tiles you own
              // outline move is same tile
              // invlid moves are any other tiles
              if (isOwnedTile) {
                const isSameTile = movingTokenTile === tile.id
                if (isSameTile) {
                  setOverState('outline')
                } else {
                  setOverState('valid')
                }
              } else {
                setOverState('invalid')
              }
            } else {
              // allow moving tokens from tiles you own with more than one token
              if (overTileData.tokens.some((token) => token.race === activeRace.id && token.count > 1)) {
                setOverState('valid')
              } else {
                setOverState('invalid')
              }
            }
          }
        } else {
          setOverState('outline')
        }
      } else {
        setOverTile(null)
      }
    },
    outCanvas: (e) => {
      if (refUsingDownAsOver.current) {
        refUsingDownAsOver.current = false
        setMovingTokenTile(undefined)
      } else {
        setOverTile(null)
      }
    },
    newGame: () => {
      const state = newGame(map, tiles, races, powers)
      setState(state)
      console.log('state', state)
    },
    downCanvas: (e) => {
      // invade?
      // confirm down is on overTile
      const rect = e.target.getBoundingClientRect()
      const x = Math.floor((e.clientX - rect.left) / scale)
      const y = Math.floor((e.clientY - rect.top) / scale)
      const tile = tiles.find((t) => t.pixels.has(`${x},${y}`))

      const verifiedOverTile = tile === overTile && overTile
      if (verifiedOverTile) {
        if (isMapInvasionPhase) {
          if (activeRace) {
            if (canPickUpToken(state, overTile.id, activeRace.id)) {
              const newState = doPickUpToken(state, overTile.id, activeRace.id)
              if (newState) {
                setState(newState)
              }
            } else if (selectingDragonAttackTarget) {
              const newState = doInvade(state, overTile.id, activeRace.id, { doDragonAttack: true })
              if (newState) {
                setState(newState)
                setSelectingDragonAttackTarget(false)
              }
            } else if (selectingSorcererTarget || canInvade(state, overTile.id, activeRace.id)) {
              const newState = doInvade(state, overTile.id, activeRace.id, { doSorcererConversion: selectingSorcererTarget })
              if (newState) {
                setState(newState)
                setSelectingSorcererTarget(false)
              }
            } else if (canInvade(state, overTile.id, activeRace.id, { ignoreCost: true })) {
              const hasAnyTokens = activeRace.extraTokens > 0
              const tokenInvadeCount = getTokenInvadeCount(state, overTile.id, activeRace.id)
              if (hasAnyTokens && activeRace.extraTokens + 3 >= tokenInvadeCount) {
                const requiredTokens = tokenInvadeCount - activeRace.extraTokens
                console.log('requiredTokens', requiredTokens)
                const roll = confirm(`You need ${requiredTokens} more token${requiredTokens === 1 ? '' : 's'} to invade this tile. Roll for up to 3 extra tokens?`)
                if (roll) {
                  const extraTokens = [0, 0, 0, 1, 2, 3][Math.floor(Math.random() * 6)]
                  const success = extraTokens >= requiredTokens
                  alert(`${success ? 'Success' : 'Failure'} - you rolled ${extraTokens} extra tokens`)
                  if (success) {
                    const newState = doInvade(state, overTile.id, activeRace.id)
                    if (newState) {
                      setState(newState)
                    }
                  }
                  setState((state) => {
                    state.phase = phases.redistributeTokens
                    if (activeRace.race.id === 'skeletons') {
                      activeRace.extraTokens += Math.floor(state.conquered / 2)
                    }
                    if (activeRace.race.id === 'amazons') {
                      activeRace.extraTokens -= 4
                    }
                    return { ...state }
                  })
                }
              }
            }
          }
        } else if (isRedistributeTokensPhase) {
          const overTileData = state.tileData[overTile.id]
          const isOwnedTile = overTileData.tokens.some((token) => token.race === activeRace.id)

          // first, distribute encampments if any
          if (encampmentsToDistribute > 0) {
            // valid encampment tiles are any tiles you own with the active race's token
            if (isOwnedTile) {
              const encampment = overTileData.tokens.find((token) => token.type.id === 'bivouacking')
              if (encampment) {
                encampment.count += 1
              } else {
                overTileData.tokens.push({
                  id: uuid(),
                  type: tokenTypes.bivouacking,
                  count: 1,
                })
              }
              setEncampmentsToDistribute(encampmentsToDistribute - 1)
              setState({ ...state })
            }
          }
          // also first first, distribute heroes if any
          else if (heroesToDistribute > 0) {
            // valid heroic tiles are any tiles you own with the active race's token, without an existing hero token
            if (isOwnedTile) {
              const heroic = overTileData.tokens.find((token) => token.type.id === 'heroic')
              if (heroic) {
                // pass
              } else {
                overTileData.tokens.push({
                  id: uuid(),
                  type: tokenTypes.heroic,
                  count: 1,
                })
                setHeroesToDistribute(heroesToDistribute - 1)
                setState({ ...state })
              }
            }
          }
          // also first first, fortify if active
          else if (selectingFortifyTarget) {
            const fortificationToken = overTileData.tokens.find((token) => token.type.id === 'fortress')
            if (fortificationToken) {
              // already fortified, do nothing
            } else {
              overTileData.tokens.push({
                id: uuid(),
                type: tokenTypes.fortress,
                count: 1,
              })
              state.fortified = true
              setState({ ...state })
              setSelectingFortifyTarget(false)
            }
          }
          // if redistribution mode is up, pick up tokens
          else if (redistributionMode === REDISTRIBUTION_MODES.up) {
            if (isOwnedTile) {
              const activeTokens = overTileData.tokens.find((token) => token.race === activeRace.id)
              if (activeTokens && activeTokens.count > 1) {
                activeTokens.count -= 1
                activeRace.extraTokens += 1
                setState({ ...state })
              }
            }
          }
          // if redistribution mode is down, put down tokens
          else if (redistributionMode === REDISTRIBUTION_MODES.down) {
            if (isOwnedTile && activeRace.extraTokens > 0) {
              const activeTokens = overTileData.tokens.find((token) => token.race === activeRace.id)
              if (activeTokens) {
                activeTokens.count += 1
                activeRace.extraTokens -= 1
                setState({ ...state })
              }
            }
          }
          // if extra tokens, clicking a tile you own will distrbute it to that tile
          else if (activeRace.extraTokens !== 0) {
            if (isOwnedTile) {
              // if negative tokens, *remove* tokens from the board
              if (activeRace.extraTokens < 0) {
                setState(doRemoveToken(state, overTile.id, activeRace.id))
              } else {
                setState(doAddToken(state, overTile.id))
              }
            }
          } else {
            // if click on own tile with more than one token, enter 'move token' mode. note the tile id from which to move the token
            // then, on the next click on a token you own, move the token to the new tile
            // clicking on the same tile again will exit 'move token' mode
            if (movingTokenTile) {
              if (movingTokenTile === overTile.id) {
                setMovingTokenTile(undefined)
                setOverState('valid')
              } else {
                // move the token to the new tile
                setState(doMoveToken(state, movingTokenTile, overTile.id))
                setMovingTokenTile(undefined)
              }
            } else {
              if (overTileData.tokens.some((token) => token.race === activeRace.id && token.count > 1)) {
                setMovingTokenTile(overTile.id)
                setOverState('outline')
              }
            }
          }
        }
      } else {
        // do nothing

        // for mobile, use as overCanvas
        handle.overCanvas(e)
        refUsingDownAsOver.current = true
      }
    },
    selectRace: (race) => {
      // add tribe coins until race is reached
      for (let i = 0; i < 6; i++) {
        if (state.raceStack[i].power.id + state.raceStack[i].race.id === race.power.id + race.race.id) {
          break
        }
        state.raceStack[i].coins += 1
        currentPlayer.score -= 1
      }

      // set the race as active for the current player and remove it from the race stack
      currentPlayer.races.push({
        id: uuid(),
        power: race.power,
        race: race.race,
        name: race.name,
        extraTokens: race.power.tokens + race.race.tokens,
        active: true,
        spirit: race.power.id === 'spirit',
        stout: race.power.id === 'stout',
        seafaring: race.power.id === 'seafaring',
        ghouls: race.race.id === 'ghouls',
        wealthy: race.power.id === 'wealthy',
        holes: race.race.id === 'halfings' ? 2 : 0,
      })
      currentPlayer.score += race.coins
      state.raceStack = state.raceStack.filter((r) => r.power.id + r.race.id !== race.power.id + race.race.id)
      setState({ ...state })
    },
    selectDiplomacy: (playerId) => {
      setState((state) => {
        currentPlayer.diplomacy = playerId
        return { ...state }
      })
    },
    redistributeTokens: () => {
      setState((state) => {
        state.phase = phases.redistributeTokens

        // give skeletons their 1 token per 2 conquered tiles
        if (activeRace.race.id === 'skeletons') {
          activeRace.extraTokens += Math.floor(state.conquered / 2)
        }

        // remove the extra amazon tokens
        if (activeRace.race.id === 'amazons') {
          activeRace.extraTokens -= 4
        }

        return { ...state }
      })
    },
    invadeTheMap: () => {
      setState((state) => {
        state.phase = phases.mapInvasion

        // give amazons their extra 4 tokens during map invasion
        if (activeRace.race.id === 'amazons') {
          activeRace.extraTokens += 4
        }

        return { ...state }
      })
    },
    _goIntoDeclineInner: (state) => {
      // remove other inactive race, except for spirits
      // UNLESS the active race is spirits - then simply keep the current race in decline as well
      const isActiveRaceSpirit = activeRace.power.id === 'spirit'
      if (!isActiveRaceSpirit) {
        const inactiveRaces = currentPlayer.races.filter((race) => !race.active && race.power.id !== 'spirit')
        for (const tribe of inactiveRaces) {
          console.log('removing tribe', tribe.id, tribe.power.name, tribe.race.name)
          currentPlayer.races.splice(currentPlayer.races.indexOf(tribe), 1)

          // remove all tokens from the map
          Object.values(state.tileData).forEach((tileData) => {
            const hasTribe = tileData.tokens.some((token) => token.race === tribe.id)
            if (hasTribe) {
              console.log('removing tokens from tile', tileData.id, tribe.id)
              tileData.tokens = tileData.tokens.filter((token) => token.race !== tribe.id)

              // remove fortress & lair tokens
              const existingFortress = tileData.tokens.find((token) => token.type.id === 'fortress')
              if (existingFortress) {
                tileData.tokens.splice(tileData.tokens.indexOf(existingFortress), 1)
              }
              const existingLair = tileData.tokens.find((token) => token.type.id === 'lair')
              if (existingLair) {
                tileData.tokens.splice(tileData.tokens.indexOf(existingLair), 1)
              }
            }
          })
        }
      }

      // set the active tribe to inactive
      // if ghouls, allow to redistribute tokens - dont set inactive yet
      if (activeRace.race.id !== 'ghouls') {
        activeRace.active = false
      } else {
        state.ghoulsRedistributing = true
      }

      // remove all but one token from the active tribe tiles
      // EXCEPT FOR GHOULS - they keep all their map tokens
      if (activeRace.race.id !== 'ghouls') {
        const activeTokens = Object.values(state.tileData).flatMap((tileData) => tileData.tokens.filter((token) => token.race === activeRace.id))
        for (const tokens of activeTokens) {
          tokens.count = 1
        }
      }

      // remove hole & heroic & dragon & bivouacking tokens
      Object.values(state.tileData).forEach((tileData) => {
        const hasActiveTribe = tileData.tokens.some((token) => token.race === activeRace.id)
        if (hasActiveTribe) {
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
          const existingBivouacking = tileData.tokens.find((token) => token.type.id === 'bivouacking')
          if (existingBivouacking) {
            tileData.tokens.splice(tileData.tokens.indexOf(existingBivouacking), 1)
          }
        }
      })

      // remove the tribe's power - except for special cases (spirit)
      if (activeRace.power.id !== 'spirit') {
        activeRace.power = noPower
      }
    },
    goIntoDecline: () => {
      setState((state) => {
        handle._goIntoDeclineInner(state)

        // end turn
        // if ghouls, allow to redistribute tokens
        if (activeRace.race.id === 'ghouls') {
          state.phase = phases.redistributeTokens
        } else {
          state.phase = phases.endTurn
        }
        return { ...state }
      })
    },
    endTurn: () => {
      setState((state) => {
        state.phase = phases.endTurn
        return { ...state }
      })
      setEncampmentsToDistribute(0)
      setHeroesToDistribute(0)
      setSelectingFortifyTarget(false)
      setSelectingDragonAttackTarget(false)
      setSelectingSorcererTarget(false)
      setRedistributionMode(REDISTRIBUTION_MODES.none)
      setMovingTokenTile(undefined)
    },
    scoreTurn: () => {
      setState((state) => {
        // if in-decline ghouls were just played, reset to init phase
        if (state.ghoulState && activeRace && activeRace.race.id === 'ghouls') {
          state.ghoulState.handled = true
          state.phase = phases.turnInitialization
        } else {
          // score turn
          const turnScore = getTurnScore(state)
          alert(`Coins earned: ${turnScore}`)
          state.players[state.turn % state.players.length].score += turnScore
  
          // exception for STOUT power - ask if they want to go into decline
          if (activeRace && activeRace.power.id === 'stout') {
            const decline = confirm('Using your Stout power, do you want to go into decline?')
            if (decline) {
              handle._goIntoDeclineInner(state)
            }
          }
  
          // ensure redistrubuted ghouls go into decline
          if (activeRace && activeRace.race.id === 'ghouls' && state.ghoulsRedistributing) {
            activeRace.active = false
            delete state.ghoulsRedistributing
          }

          // next turn
          state.turn = state.turn + 1
          state.phase = phases.turnInitialization
          delete state.ghoulState

          // if gameover, determine status of game
          if (state.turn / state.players.length >= 10) {
            const player1Score = state.players[0].score
            const player2Score = state.players[1].score
            
            // count each player's tokens across all owned tribes
            const raceIdToTokenCount = {}
            Object.values(state.tileData).forEach((tileData) => {
              tileData.tokens.forEach((token) => {
                if (token.race) {
                  raceIdToTokenCount[token.race] = (raceIdToTokenCount[token.race] || 0) + token.count
                }
              })
            })
            const player1Tokens = state.players[0].races.reduce((acc, race) => acc + (raceIdToTokenCount[race.id] || 0), 0)
            const player2Tokens = state.players[1].races.reduce((acc, race) => acc + (raceIdToTokenCount[race.id] || 0), 0)

            console.log('player1Score', player1Score, 'player2Score', player2Score)
            console.log('player1Tokens', player1Tokens, 'player2Tokens', player2Tokens)

            setTimeout(() => {
              if (player1Score > player2Score) {
                alert('Player 1 wins!')
              } else if (player2Score > player1Score) {
                alert('Player 2 wins!')
              } else {
                if (player1Tokens > player2Tokens) {
                  alert('Player 1 wins!')
                } else if (player2Tokens > player1Tokens) {
                  alert('Player 2 wins!')
                } else {
                  alert('Tie!')
                }
              }
            }, 250)
          }
        }

        state.conquered = 0
        state.entered = false
        state.sorcererConverted = false
        state.fortified = false
        state.dragonAttacked = false
        delete state.diplomatAttacked

        return { ...state }
      })
    },
    setSelectingSorcererTarget,
    setSelectingFortifyTarget,
    setSelectingDragonAttackTarget,
    distributeEncampments: () => {
      setEncampmentsToDistribute(5)

      // pick up all existing encampments from the active race's tiles
      const activeTiles = tiles.filter((tile) => state.tileData[tile.id].tokens.some((token) => token.race === activeRace.id))
      for (const tile of activeTiles) {
        const tileData = state.tileData[tile.id]
        const encampment = tileData.tokens.find((token) => token.type.id === 'bivouacking')
        if (encampment) {
          tileData.tokens.splice(tileData.tokens.indexOf(encampment), 1)
        }
      }
      setState({ ...state })
    },
    distributeHeroes: () => {
      setHeroesToDistribute(2)

      // pick up all existing heroes from the active race's tiles
      const activeTiles = tiles.filter((tile) => state.tileData[tile.id].tokens.some((token) => token.race === activeRace.id))
      for (const tile of activeTiles) {
        const tileData = state.tileData[tile.id]
        const heroic = tileData.tokens.find((token) => token.type.id === 'heroic')
        if (heroic) {
          tileData.tokens.splice(tileData.tokens.indexOf(heroic), 1)
        }
      }
      setState({ ...state })
    },
    setRedistributionMode,
  }

  // either load state from localStorage or create new game upon map load
  useEffect(() => {
    map.onload = () => {
      const state = localStorage.getItem('smallworld-state')
      if (state) {
        setState(JSON.parse(state))
      } else {
        handle.newGame()
      }
      setTimeout(() => {
        handle.renderMap()
      }, 100)
    }
  }, [])

  useEffect(() => {
    const resize = () => {
      handle.renderMap()
    }
    window.addEventListener('resize', resize)
    window.addEventListener('orientationchange', resize)
    window.addEventListener('fullscreenchange', resize)
    return () => {
      window.removeEventListener('resize', resize)
      window.removeEventListener('orientationchange', resize)
      window.removeEventListener('fullscreenchange', resize)
    }
  })

  useEffect(() => {
    if (state) {
      localStorage.setItem('smallworld-state', JSON.stringify(state))
      console.log('state', state)

      let doUpdate = false
      if (state.phase === phases.turnInitialization) {

        // GHOUL HANDLING:
        // if a player has ghouls in decline, they must be switched to the active race for a first conquest turn
        let reinit = false
        if (state.ghoulState) {
          // if active race is ghouls and not handled, continue
          if (activeRace?.race.id === 'ghouls' && !state.ghoulState.handled) {
            // pass
          } else if (!state.ghoulState.switchedBack) {
            // switch back to the actual active race and re-init
            const actualActiveRace = currentPlayer.races.find((race) => race.id === state.ghoulState.active)
            activeRace.active = false
            if (actualActiveRace) {
              actualActiveRace.active = true
            }

            doUpdate = true
            reinit = true
            state.ghoulState.switchedBack = true
          }
        } else {
          // determine if the current player has in-decline ghouls
          const hasInDeclineGhouls = currentPlayer?.races.some((race) => race.race.id === 'ghouls' && !race.active)
          if (hasInDeclineGhouls) {
            state.ghoulState = {
              active: activeRace?.id,
              handled: false,
              switchedBack: false,
            }

            const ghoulsTribe = currentPlayer.races.find((race) => race.race.id === 'ghouls')
            if (activeRace) {
              activeRace.active = false
            }
            ghoulsTribe.active = true

            doUpdate = true
            reinit = true
          }
        }

        if (!reinit) {
          // draw up all extra tokens from conquered tiles into the player's extra tokens
          const activeTokens = !activeRace ? [] :Object.values(state.tileData).flatMap((tileData) => tileData.tokens.filter((token) => token.race === activeRace.id))
          for (const tokens of activeTokens) {
            const extraTileTokens = tokens.count - 1
            activeRace.extraTokens += extraTileTokens
            tokens.count = 1
          }

          // un-diplomacy the active player
          if (currentPlayer) delete currentPlayer.diplomacy

          state.phase = phases.decideToContinue
          doUpdate = true
        }
      } else if (state.phase === phases.decideToContinue) {
        // if no active race, continue to race selection
        if (state.players[state.turn % state.players.length].races.every((race) => !race.active)) {
          state.phase = phases.raceSelection
          doUpdate = true
        }
      } else if (state.phase === phases.raceSelection) {
        // if active race, continue to map invasion
        if (state.players[state.turn % state.players.length].races.some((race) => race.active)) {
          state.phase = phases.mapInvasion
          // give amazons their extra 4 tokens during map invasion
          if (activeRace.race.id === 'amazons') {
            activeRace.extraTokens += 4
          }
          doUpdate = true
        }
      } else if (state.phase === phases.mapInvasion) {
        // if that was the last of the active race's tokens and not sorcerer or conversion already made, redistribute tokens
        if (activeRace.extraTokens === 0 && !canSorcererConvert) {
          state.phase = phases.redistributeTokens
          // skeletons & amazon effects:
          if (activeRace.race.id === 'skeletons') {
            activeRace.extraTokens += Math.floor(state.conquered / 2)
          }
          if (activeRace.race.id === 'amazons') {
            activeRace.extraTokens -= 4
          }
          doUpdate = true
        }
      } else if (state.phase === phases.endTurn) {
        handle.scoreTurn()
      }
      if (doUpdate) {
        setState({ ...state })
      }
    }
  }, [state])

  const highlightTile = overTile

  return !state ? null : <div id="app">
    <div id="app-header">
      <div id="app-header-left">smallworld!</div>
      <div id="app-header-right">
        <button onClick={() => {
          handle.newGame()
        }}>New Game</button>
      </div>
    </div>
    <div id="score-board">
      <div className="score-board-turn">{isGameOver ? 'Game Over!' : `Turn ${Math.floor(state.turn / state.players.length) + 1}/10`}</div>
      {state.players.map((player, i) => (
        <button className={`score-board-player ${selectedPlayerForDetail === i ? 'selected' : ''}`} key={i} onClick={() => {
          if (selectedPlayerForDetail === i) {
            setSelectedPlayerForDetail(null)
          } else {
            setSelectedPlayerForDetail(i)
          }
        }}>
          Player {i + 1}: <span className="score-board-player-score">{player.score}</span>
        </button>
      ))}
    </div>
    {selectedPlayerForDetail !== null ? (
      <div id="player-detail">
        {state.players[selectedPlayerForDetail].races.map((tribe) => (
          <div className="player-detail-tribe" key={tribe.id}>
            {tribe.power.id !== 'none' ? <>
              <div className="player-detail-tribe-header"><b>{tribe.power.name} {tribe.race.name}</b> - {tribe.active ? 'active' : 'inactive'}</div>
              <div className="player-detail-power-text">{tribe.power.name} ({tribe.power.tokens}): {tribe.power.text}</div>
            </> : (
              <div className="player-detail-tribe-header"><b>{tribe.race.name}</b> - {tribe.active ? 'active' : 'inactive'}</div>
            )}
            <div className="player-detail-race-text">{tribe.race.name}{tribe.active ? ` (${tribe.race.tokens})` : ''}: {tribe.race.text}</div>
          </div>
        ))}
        {state.players[selectedPlayerForDetail].races.length === 0 ? <div className="player-detail-tribe">No tribes</div> : null}
      </div>
    ) : null}
    {isGameOver ? null : <div id="player-info">
      <div id="player-info-header">Turn: Player {state.turn % state.players.length + 1}</div>
      <div id="player-info-header-phase">Phase: {{
        [phases.decideToContinue]: 'Decide to Continue',
        [phases.raceSelection]: 'Tribe Selection',
        [phases.mapInvasion]: 'Map Invasion',
        [phases.redistributeTokens]: 'Redistribute Tokens',
      }[state.phase]}</div>
      <div id="player-info-content">
        <div id="player-info-content-header">
          {state.players[state.turn % state.players.length].races.map((tribe) => (
            <div key={tribe.power.id + tribe.race.id}>{tribe.power.name} {tribe.race.name} ({tribe.active ? 'active' : 'inactive'})</div>
          ))}
        </div>
      </div>
    </div>}
    <div id="map">
      <div id="map-container" className={highlightTile ? 'highlighted' : ''}>
        <canvas id="map-canvas" ref={canvasRef} onPointerMove={handle.overCanvas} onPointerOut={handle.outCanvas} onPointerDown={handle.downCanvas} />
        {highlightTile && <img id="over-tile-image" src={highlightTile.layer.toDataURL()} />}
        {highlightTile && <img id="over-tile-image" src={highlightTile[overState].toDataURL()} />}
        <img id="over-tile-image" src={map.effects.src} />
        {/* {(() => {
          // draw a line between each neighboring tile
          const lines = []
          for (const tile of tiles) {
            for (const neighbor of tile.adjacent) {
              lines.push({
                from: tile.id,
                to: neighbor,
              })
            }
          }
          console.log('lines', lines)

          const tileCentroids = tiles.map((tile) => ({
            id: tile.id,
            centroid: tile.centroid,
          }))

          return <svg style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            zIndex: 1000,
            pointerEvents: 'none',
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}>
            {lines.map((line) => (
              <line x1={tileCentroids.find((centroid) => centroid.id === line.from).centroid.x * scale} y1={tileCentroids.find((centroid) => centroid.id === line.from).centroid.y * scale} x2={tileCentroids.find((centroid) => centroid.id === line.to).centroid.x * scale} y2={tileCentroids.find((centroid) => centroid.id === line.to).centroid.y * scale} stroke="black" strokeWidth="1" key={line.from + line.to} />
            ))}
          </svg>
        })()} */}

        {/* render all tile data */}
        {state?.tileData && tiles.map((tile) => {
          const data = state.tileData[tile.id]
          // TODO: we need to render the tile tokens in a way that makes sense
          
          // for now, simply render the total token count in a circle (if any tokens are present)
          // the circle should be centered on the tile centroid

          // if the active player's active race, color circle black with white text (as opposed to default transparent with black text)
          const activeRace = currentPlayer ? currentPlayer.races.find((race) => race.active) : undefined
          const isActiveRace = activeRace && data.tokens.some((token) => token.race === activeRace.id)

          // color active player's inactive races in gray
          const inactiveRaces = currentPlayer ? currentPlayer.races.filter((race) => !race.active) : []
          const isInactiveRace = inactiveRaces.some((race) => data.tokens.some((token) => token.race === race.id))

          // is active player's race - any:
          const isActivePlayerRace = currentPlayer ? currentPlayer.races.some((race) => data.tokens.some((token) => token.race === race.id)) : false

          // color other inactive races in text gray - include lost tribes (race tokens with no race id)
          // first compile all inactive races
          const allInactiveRaces = state.players.flatMap((player) => player.races).filter((race) => !race.active)
          const isLostTribe = data.tokens.some((token) => token.type.id === 'race' && !token.race)
          const isOtherInactiveRace = isLostTribe ? true : allInactiveRaces.some((race) => data.tokens.some((token) => token.race === race.id))

          // render as circle if token pile contains dragon, hole, or heroic token
          const isCircle = data.tokens.some((token) => token.type.id === 'dragon' || token.type.id === 'hole' || token.type.id === 'heroic')

          const hasMountain = data.tokens.find((token) => token.type.id === 'mountain')
          const hasFortress = data.tokens.find((token) => token.type.id === 'fortress')
          const hasLair = data.tokens.find((token) => token.type.id === 'lair')
          const hasDragon = data.tokens.find((token) => token.type.id === 'dragon')
          const hasHole = data.tokens.find((token) => token.type.id === 'hole')
          const hasHeroic = data.tokens.find((token) => token.type.id === 'heroic')
          const hasBivouacking = data.tokens.find((token) => token.type.id === 'bivouacking')

          let tokenCount = data.tokens.reduce((acc, token) => acc + token.count, 0)
          if (hasMountain) {
            tokenCount -= hasMountain.count
          }
          if (hasFortress) {
            tokenCount -= hasFortress.count
          }
          if (hasLair) {
            tokenCount -= hasLair.count
          }
          if (hasDragon) {
            tokenCount -= hasDragon.count
          }
          if (hasHole) {
            tokenCount -= hasHole.count
          }
          if (hasHeroic) {
            tokenCount -= hasHeroic.count
          }
          if (hasBivouacking) {
            tokenCount -= hasBivouacking.count
          }
          const tokenCountString = tokenCount > 0 ? tokenCount.toString() : ''
          const mountainString = hasMountain ? 'M'.repeat(hasMountain.count) : ''
          const fortressString = hasFortress ? 'F'.repeat(hasFortress.count) : ''
          const lairString = hasLair ? 'L'.repeat(hasLair.count) : ''
          const dragonString = hasDragon ? 'D'.repeat(hasDragon.count) : ''
          const holeString = hasHole ? 'G'.repeat(hasHole.count) : ''
          const heroicString = hasHeroic ? 'H'.repeat(hasHeroic.count) : ''
          const bivouackingString = hasBivouacking ? 'B'.repeat(hasBivouacking.count) : ''
          const tempNonTribeString = mountainString + fortressString + lairString + dragonString + holeString + heroicString + bivouackingString
          const finalNonTribeString = tempNonTribeString//tempNonTribeString.length > 1 ? 'X' : tempNonTribeString

          const isSoleMountain = hasMountain && tokenCount === 0

          if (data.tokens.length > 0) {
            return <div className="tile-data" key={tile.id} style={{
              left: tile.centroid.x * scale,
              top: tile.centroid.y * scale,
            }}>
              <div className={isCircle ? 'tile-data-circle' : 'tile-data-square'} style={{
                width: `${scale * 10}px`,
                height: `${scale * 10}px`,
                transform: `translate(-50%, -50%)`,
                // color: isActiveRace ? 'white' : isInactiveRace ? 'white' : isOtherInactiveRace ? 'black' : 'black',
                // backgroundColor: isActiveRace ? 'black' : isInactiveRace ? '#666666' : isOtherInactiveRace ? '#66666633' : '#00000033',
                // borderColor: isActiveRace ? 'black' : isInactiveRace ? '#666666' : isOtherInactiveRace ? '#666666' : 'black',
                color: isActivePlayerRace ? 'black': 'black',
                backgroundColor: isSoleMountain ? 'white' : isActivePlayerRace ? 'gold' : '#b67631',
                border: 'none',
                boxShadow: '0 0 2px 0 #ffffff inset, 0 0 1px 1px #000000',
                filter: isOtherInactiveRace ? 'grayscale(100%)' : 'none',
              }}>
                {tokenCountString}{finalNonTribeString}
              </div>
            </div>
          }
          return null
        })}
      </div>
      <Tray state={state} overTile={overTile} isGameOver={isGameOver} hasNegativeExtraTokens={hasNegativeExtraTokens}
        canSorcererConvert={canSorcererConvert} selectingSorcererTarget={selectingSorcererTarget}
        canDistributeEncampments={canDistributeEncampments} encampmentsToDistribute={encampmentsToDistribute}
        canFortify={canFortify} selectingFortifyTarget={selectingFortifyTarget}
        canDistributeHeroes={canDistributeHeroes} heroesToDistribute={heroesToDistribute}
        canDragonAttack={canDragonAttack} selectingDragonAttackTarget={selectingDragonAttackTarget}
        isActuallyInactiveGhouls={isActuallyInactiveGhouls}
        redistributionMode={redistributionMode}
        outer={handle} />
    </div>
  </div>
}

export default App
