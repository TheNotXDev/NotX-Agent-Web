import assert from 'node:assert/strict';
import {createDecipheriv, pbkdf2Sync, webcrypto} from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const source=html.slice(html.indexOf('const vaultFormat='),html.indexOf('// End protected workspace format.'));
const api=vm.runInNewContext(source+';({deriveVault,sealWorkspace,openWorkspace})',{
  crypto:webcrypto,TextEncoder,TextDecoder,btoa,atob
});
const password='test passphrase for fixture';
const workspace={notes:['private test note']};
const vault=await api.deriveVault(password);
assert.equal(vault.key.extractable,false);
const box=await api.sealWorkspace(vault,workspace,'backup');
assert(!JSON.stringify(box).includes(workspace.notes[0]));
assert.notEqual((await api.sealWorkspace(vault,workspace,'backup')).iv,box.iv);
const decode=s=>Buffer.from(s,'base64');
const key=pbkdf2Sync(password,decode(box.salt),600000,32,'sha256');
const decipher=createDecipheriv('aes-256-gcm',key,decode(box.iv));
decipher.setAAD(Buffer.from('notx-protected-v1:backup'));
const ciphertext=decode(box.data);
decipher.setAuthTag(ciphertext.subarray(-16));
assert.deepEqual(JSON.parse(Buffer.concat([decipher.update(ciphertext.subarray(0,-16)),decipher.final()])),workspace);
assert.deepEqual(JSON.parse(JSON.stringify((await api.openWorkspace(password,box,'backup')).workspace)),workspace);
ciphertext[0]^=1;
await assert.rejects(api.openWorkspace(password,{...box,data:ciphertext.toString('base64')},'backup'));
await assert.rejects(api.openWorkspace(password,box,'local'));
await assert.rejects(api.openWorkspace('wrong passphrase',box,'backup'));
console.log('Protected workspace: interoperability, roundtrip, nonce, tampering, context and wrong password passed.');
