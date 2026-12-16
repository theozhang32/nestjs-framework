/**
 * 生成 PasswordHasher (scrypt) 口令哈希，用于重置种子用户。
 * 用法: node scripts/hash-password.mjs 'admin123'
 */
import { PasswordHasher } from '@nestjs/authentication';

const plain = process.argv[2];
if (!plain) {
  console.error('Usage: node scripts/hash-password.mjs <password>');
  process.exit(1);
}

const hasher = new PasswordHasher({ logN: 14 });
const hash = await hasher.hash(plain);
console.log(hash);
