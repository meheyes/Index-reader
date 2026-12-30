// Locks the index files for the devices in devices.json and writes them to data/.
// Usage: node tools/publish.mjs <private source folder>
// The source folder (never part of this repository) holds config.json, one JSON
// file per index, and an optional img/ folder. Only locked files are written here.
import {readFileSync as rd,writeFileSync as wr,existsSync as ex,readdirSync as ls,mkdirSync,unlinkSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {gzipSync} from 'node:zlib';
import {createHash,createECDH,createCipheriv,hkdfSync,randomBytes} from 'node:crypto';
const root=resolve(import.meta.dirname,'..'),src=resolve(process.argv[2]||'');
if(!process.argv[2]||src===root||src.startsWith(root+sep))throw Error('Give a source folder outside this repository.');
const cfg=JSON.parse(rd(join(src,'config.json'),'utf8')),devices=JSON.parse(rd(join(root,'devices.json'),'utf8'));
if(!devices.length)throw Error('No device codes in devices.json.');
const b=x=>Buffer.from(x).toString('base64'),seal=(k,d)=>{const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',k,iv);return{iv:b(iv),data:Buffer.concat([c.update(d),c.final(),c.getAuthTag()])}};
const keys=devices.map(c=>{const m=/^IR1\.([A-Za-z0-9+/]{87}=)$/.exec(c);if(!m)throw Error('Bad device code.');const pub=Buffer.from(m[1],'base64');return{pub,id:b(createHash('sha256').update(pub).digest()).slice(0,16)}});
const mf=join(root,'data','manifest.json'),old=ex(mf)?JSON.parse(rd(mf,'utf8')):{files:{}},files={},out=[];
for(const c of cfg.indexes){
 if(!/^[a-z]$/.test(c.id))throw Error('Index ids are single letters.');
 const items=JSON.parse(rd(join(src,c.file),'utf8'));if(!Array.isArray(items)||!items.length)throw Error('Empty index: '+c.id);
 const img={};if(c.images)for(const f of ls(join(src,c.images)))if(f.endsWith('.jpg'))img[f.slice(0,-4)]='data:image/jpeg;base64,'+b(rd(join(src,c.images,f)));
 const {file,images,...info}=c,plain=Buffer.from(JSON.stringify({...info,words:cfg.words,items,img})),v=createHash('sha256').update(plain).digest('hex').slice(0,32),o=old.files[c.id];
 if(o&&o.v===v&&Object.keys(o.keys).sort().join()===keys.map(k=>k.id).sort().join()&&ex(join(root,'data',c.id+'.bin'))){files[c.id]=o;continue}
 const cek=randomBytes(32),body=seal(cek,gzipSync(plain,{level:9})),e=createECDH('prime256v1'),eph=e.generateKeys(),wraps={};
 if(o&&body.data.length<o.size*.7&&!process.argv.includes('--allow-shrink'))throw Error(`Index ${c.id} is much smaller than before. Nothing was written.`);
 for(const k of keys){const kek=Buffer.from(hkdfSync('sha256',e.computeSecret(k.pub),eph,'index-reader v1 '+k.id,32)),w=seal(kek,cek);wraps[k.id]={iv:w.iv,k:b(w.data)}}
 files[c.id]={v,size:body.data.length,iv:body.iv,eph:b(eph),keys:wraps};out.push([c.id,body.data]);
}
mkdirSync(join(root,'data'),{recursive:true});
for(const[id,d]of out)wr(join(root,'data',id+'.bin'),d);
for(const id in old.files)if(!files[id]){unlinkSync(join(root,'data',id+'.bin'));out.push([id])}
if(out.length)wr(mf,JSON.stringify({updated:new Date().toISOString(),files},null,1)+'\n');
console.log(out.length?`Locked ${out.length} changed file(s) for ${keys.length} device(s).`:'No changes.');
