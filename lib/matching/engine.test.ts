import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { scoreItemPair, type MatchableItem } from './engine.ts';
import { computeTextSimilarity } from './text.ts';
import { computeLocationScore, haversineDistanceMeters } from './geo.ts';
import { computeTimeScore } from './time.ts';
import { computeImageSimilarity } from './image.ts';

const baseLostBottle: MatchableItem = {
  id: 'lost-1',
  type: 'lost',
  title: 'Blue insulated water bottle',
  category: 'bottle',
  description: 'Navy blue HydroFlask stainless steel water bottle left on 2nd floor table',
  colors: ['blue'],
  brand: 'HydroFlask',
  imageHash: '0f0f0f0f0f0f0f0f',
  colorHist: [0.05, 0.05, 0.7, 0.1, 0.05, 0.05, 0, 0, 0, 0, 0, 0],
  eventTime: '2026-12-10T09:00:00.000Z',
  locationName: 'Main Library',
  lat: 37.4282,
  lng: -122.1705,
};

const matchingFoundFlask: MatchableItem = {
  id: 'found-1',
  type: 'found',
  title: 'Navy HydroFlask tumbler',
  category: 'bottle',
  description: 'Found a cobalt blue insulated flask near the library reading desks',
  colors: ['navy'],
  brand: 'HydroFlask',
  imageHash: '0f0f0f0f0f0f0f0e',
  colorHist: [0.05, 0.05, 0.68, 0.12, 0.05, 0.05, 0, 0, 0, 0, 0, 0],
  eventTime: '2026-12-10T10:30:00.000Z',
  locationName: 'Main Library',
  lat: 37.4283,
  lng: -122.1704,
};

describe('Smart Matching Engine', () => {
  it('scores a high-confidence match using synonyms, color normalization, geo, and time', () => {
    const result = scoreItemPair(baseLostBottle, matchingFoundFlask);
    assert.ok(result.score >= 75);
    assert.equal(result.confidence, 'High');
    assert.ok(result.signals.attributes >= 80);
    assert.equal(result.signals.location, 100);
    assert.equal(result.signals.time, 100);
    assert.ok(result.reasons.some((r) => r.toLowerCase().includes('blue')));
    assert.ok(result.reasons.some((r) => r.toLowerCase().includes('hydroflask')));
  });

  it('scores mismatched categories very low', () => {
    const wrongItem: MatchableItem = {
      ...matchingFoundFlask,
      id: 'found-2',
      title: 'Black leather wallet',
      category: 'wallet',
      description: 'Black wallet with credit cards found in sports complex',
      colors: ['black'],
      brand: 'Fossil',
      imageHash: 'ffffffffffffffff',
      colorHist: [0.9, 0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      locationName: 'Sports Complex',
      lat: 37.4254,
      lng: -122.1712,
    };
    const result = scoreItemPair(baseLostBottle, wrongItem);
    assert.ok(result.score < 35);
    assert.equal(result.confidence, 'Low');
  });

  it('handles synonym expansion in TF-IDF text similarity', () => {
    const sim = computeTextSimilarity(
      'Lost white apple airpods near canteen',
      'Found wireless earbuds in white charging case'
    );
    assert.ok(sim > 0.25);
  });

  it('computes accurate haversine distance and proximity scores', () => {
    const dist = haversineDistanceMeters(37.4282, -122.1705, 37.4283, -122.1704);
    assert.ok(dist < 30);

    const loc = computeLocationScore({
      lat1: 37.4282,
      lng1: -122.1705,
      name1: 'Main Library',
      lat2: 37.4283,
      lng2: -122.1704,
      name2: 'Main Library',
    });
    assert.equal(loc.samePlace, true);
    assert.equal(loc.score, 1.0);
  });

  it('penalizes implausible time (found hours before lost)', () => {
    const badTime = computeTimeScore('2026-12-10T12:00:00.000Z', '2026-12-10T08:00:00.000Z');
    assert.equal(badTime.plausible, false);
    assert.ok(badTime.score < 0.2);

    const goodTime = computeTimeScore('2026-12-10T09:00:00.000Z', '2026-12-10T10:30:00.000Z');
    assert.equal(goodTime.plausible, true);
    assert.equal(goodTime.score, 1.0);
  });

  it('computes perceptual hash + color histogram image similarity', () => {
    const high = computeImageSimilarity({
      hashA: '0f0f0f0f0f0f0f0f',
      hashB: '0f0f0f0f0f0f0f0e',
      histA: [0.1, 0.8, 0.1, 0],
      histB: [0.1, 0.78, 0.12, 0],
    });
    assert.notEqual(high, null);
    assert.ok(high! > 0.9);
  });
});
