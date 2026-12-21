// B1692: the game shows the chosen season whatever the date; the date's own season is still told apart.
import test from 'node:test'
import assert from 'node:assert/strict'
import {chosen,seasons,season} from '../public/season.js'

test('B1692 the chosen season is spring, and the calendar still says winter in December',()=>{
  assert.equal(chosen,'spring')
  assert.ok(seasons[chosen])
  assert.equal(season(new Date('2026-12-21T12:00:00Z')),'winter')
  assert.equal(season(new Date('2026-04-21T12:00:00Z')),'spring')
})
