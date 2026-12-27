// A minimal zip writer (UTF-8 names, deflate). Dates are fixed, so identical input gives an identical file.
import { crc32, deflateRawSync } from "node:zlib";

/** @param {{name: string, data: Buffer, executable?: boolean}[]} entries */
export function zip(entries) {
  const parts = [], central = [], date = (2026 - 1980) << 9 | 12 << 5 | 1;
  let offset = 0;
  for (const { name, data, executable } of entries) {
    const nameBuf = Buffer.from(name, "utf8"), packed = deflateRawSync(data, { level: 9 });
    const local = Buffer.alloc(30), head = Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6); local.writeUInt16LE(8, 8); local.writeUInt16LE(0, 10); local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc32(data), 14); local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(data.length, 22); local.writeUInt16LE(nameBuf.length, 26);
    head.writeUInt32LE(0x02014b50, 0); head.writeUInt16LE(3 << 8 | 20, 4); local.copy(head, 6, 4, 30);
    head.writeUInt32LE(((executable ? 0o100755 : 0o100644) << 16) >>> 0, 38); head.writeUInt32LE(offset, 42);
    parts.push(local, nameBuf, packed); central.push(head, nameBuf);
    offset += 30 + nameBuf.length + packed.length;
  }
  const dir = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, dir, end]);
}
