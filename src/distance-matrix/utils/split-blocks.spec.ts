import { splitIntoBlocks } from './split-blocks';

describe('splitIntoBlocks', () => {
  it('returns no blocks for an empty list', () => {
    expect(splitIntoBlocks(0, 25)).toEqual([]);
  });

  it('returns one block when everything fits', () => {
    expect(splitIntoBlocks(10, 25)).toEqual([{ start: 0, end: 10 }]);
  });

  it('splits with a smaller last block', () => {
    expect(splitIntoBlocks(60, 25)).toEqual([
      { start: 0, end: 25 },
      { start: 25, end: 50 },
      { start: 50, end: 60 },
    ]);
  });
});
