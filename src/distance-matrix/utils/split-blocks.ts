export interface Block {
  start: number;
  /** Exclusive. */
  end: number;
}

/** Splits `total` items into consecutive blocks of at most `size` items. */
export function splitIntoBlocks(total: number, size: number): Block[] {
  const blocks: Block[] = [];
  for (let start = 0; start < total; start += size) {
    blocks.push({ start, end: Math.min(start + size, total) });
  }
  return blocks;
}
